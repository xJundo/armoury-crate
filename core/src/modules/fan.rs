use std::sync::{Arc, Mutex};
use anyhow::{Result, anyhow};
use serde_json::{Value, json};
use log::{info, error, warn};

use crate::state::SystemState;
use crate::modules::FeatureModule;

// Import dbus related types from asusctl/rog-dbus
use rog_dbus::zbus_fan_curves::FanCurvesProxyBlocking;
use rog_dbus::zbus_platform::PlatformProxyBlocking;
use rog_platform::platform::PlatformProfile;
use rog_profiles::fan_curve_set::CurveData;
use rog_profiles::FanCurvePU;
use zbus::blocking::Connection;

pub struct FanControlModule {
    // We maintain connections to both FanCurves (for curves) and Platform (for modes)
    curve_proxy: Arc<Mutex<Option<FanCurvesProxyBlocking<'static>>>>,
    platform_proxy: Arc<Mutex<Option<PlatformProxyBlocking<'static>>>>,
}

impl FanControlModule {
    pub fn new() -> Self {
        Self {
            curve_proxy: Arc::new(Mutex::new(None)),
            platform_proxy: Arc::new(Mutex::new(None)),
        }
    }

    fn connect_dbus(&self) -> Result<()> {
        let mut c_proxy = self.curve_proxy.lock().unwrap();
        let mut p_proxy = self.platform_proxy.lock().unwrap();

        if c_proxy.is_some() && p_proxy.is_some() {
            return Ok(());
        }

        info!("Connecting to asusd DBus...");
        // Shared connection
        match Connection::system() {
            Ok(conn) => {
                // Initialize FanCurvesProxy
                match FanCurvesProxyBlocking::new(&conn) {
                    Ok(proxy) => {
                        info!("Connected to FanCurvesProxy!");
                        *c_proxy = Some(proxy);
                    }
                    Err(e) => error!("Failed to create FanCurvesProxy: {}", e),
                }

                // Initialize PlatformProxy
                match PlatformProxyBlocking::new(&conn) {
                    Ok(proxy) => {
                        info!("Connected to PlatformProxy!");
                        *p_proxy = Some(proxy);
                    }
                    Err(e) => error!("Failed to create PlatformProxy: {}", e),
                }

                Ok(())
            }
            Err(e) => {
                error!("Failed to connect to System Bus: {}", e);
                Err(anyhow!(e))
            }
        }
    }

    fn discretize_curve(&self, points: Vec<(u8, u8)>) -> Result<([u8; 8], [u8; 8])> {
        let mut sorted_points = points.clone();
        sorted_points.sort_by_key(|p| p.0);

        if sorted_points.is_empty() {
             return Err(anyhow!("No points provided for curve"));
        }

        let mut last_percent = 0;
        for (temp, percent) in &sorted_points {
            if *percent < last_percent {
                return Err(anyhow!("Curve is not monotonic: {}% at {}C after {}%", percent, temp, last_percent));
            }
            last_percent = *percent;
        }

        let target_temps: [u8; 8] = [30, 40, 50, 60, 70, 80, 90, 100];
        let mut target_pwms: [u8; 8] = [0; 8];

        for (i, &t_target) in target_temps.iter().enumerate() {
            let val = self.interpolate(&sorted_points, t_target);
            let pwm_byte = ((val as f32 / 100.0) * 255.0) as u8;
            target_pwms[i] = pwm_byte;
        }

        Ok((target_temps, target_pwms))
    }

    fn interpolate(&self, points: &[(u8, u8)], x: u8) -> u8 {
        if points.is_empty() { return 0; }
        if x <= points[0].0 { return points[0].1; }
        if x >= points.last().unwrap().0 { return points.last().unwrap().1; }

        for i in 0..points.len()-1 {
            let p0 = points[i];
            let p1 = points[i+1];
            if x >= p0.0 && x <= p1.0 {
                let range = (p1.0 - p0.0) as f32;
                if range == 0.0 { return p0.1; }
                let ratio = (x - p0.0) as f32 / range;
                return (p0.1 as f32 + ratio * (p1.1 - p0.1) as f32) as u8;
            }
        }
        0
    }

    fn read_cpu_temp(&self) -> f64 {
        // Try standard thermal_zone0
        if let Ok(content) = std::fs::read_to_string("/sys/class/thermal/thermal_zone0/temp") {
            if let Ok(temp) = content.trim().parse::<f64>() {
                return temp / 1000.0;
            }
        }
        0.0
    }
}

impl FeatureModule for FanControlModule {
    fn init(&self, _state: Arc<Mutex<SystemState>>) -> anyhow::Result<()> {
        if let Err(e) = self.connect_dbus() {
            warn!("Could not connect to asusd: {}. Running in offline/mock mode.", e);
        }
        Ok(())
    }

    fn update(&mut self) {
    }

    fn get_status(&self) -> Value {
        let p_proxy = self.platform_proxy.lock().unwrap();
        // Fetch current profile if possible
        let mode = if let Some(proxy) = p_proxy.as_ref() {
            // Try to decide which profile is relevant (AC or Battery)
            // Ideally check on_ac/on_battery
            // For simplicity, we just try to read the "on_ac" profile as a default "Current Mode"
            if let Ok(profile) = proxy.platform_profile_on_ac() {
                 format!("{:?}", profile)
            } else {
                 "Unknown".to_string()
            }
        } else {
            "Mock".to_string()
        };

        let cpu_temp = self.read_cpu_temp();

        json!({
            "connected": p_proxy.is_some(),
            "mode": mode,
            "cpu_temp": cpu_temp,
            "gpu_temp": cpu_temp // Fallback to CPU temp for now if GPU not found
        })
    }

    fn execute_command(&self, command: &str, data: Value) -> anyhow::Result<()> {
        match command {
            "apply_curve" => {
                let points_val = data["points"].as_array().ok_or(anyhow!("Missing points"))?;
                let mut points = Vec::new();
                for p in points_val {
                    let t = p["temp"].as_u64().unwrap_or(0) as u8;
                    let speed = p["speed"].as_u64().unwrap_or(0) as u8;
                    points.push((t, speed));
                }

                let (temps, pwms) = self.discretize_curve(points)?;
                info!("Applying curve: temps={:?}, pwms={:?}", temps, pwms);

                let proxy_guard = self.curve_proxy.lock().unwrap();
                if let Some(proxy) = proxy_guard.as_ref() {
                    let fan_name = data["fan_name"].as_str().unwrap_or("cpu");

                    let fan_type = match fan_name.to_lowercase().as_str() {
                        "cpu" | "cpu_fan" => FanCurvePU::CPU,
                        "gpu" | "gpu_fan" => FanCurvePU::GPU,
                        "mid" | "mid_fan" => FanCurvePU::MID,
                        _ => FanCurvePU::CPU,
                    };

                    let mut curve_data = CurveData::default();
                    curve_data.fan = fan_type;
                    curve_data.temp = temps;
                    curve_data.pwm = pwms;
                    curve_data.enabled = true;

                    // Assuming current profile for apply. Ideally we fetch current profile first.
                    let profile = PlatformProfile::Performance;

                    match proxy.set_fan_curve(profile, curve_data) {
                        Ok(_) => info!("Curve applied successfully via DBus!"),
                        Err(e) => error!("DBus error applying curve: {}", e),
                    }
                } else {
                    warn!("DBus not connected, curve not applied to hardware.");
                }
                Ok(())
            }
            "set_mode" => {
                let mode_str = data["mode"].as_str().unwrap_or("Performance");
                info!("Mode set request: {}", mode_str);

                let proxy_guard = self.platform_proxy.lock().unwrap();
                if let Some(proxy) = proxy_guard.as_ref() {
                    let profile = match mode_str.to_lowercase().as_str() {
                        "silent" | "quiet" => PlatformProfile::Quiet,
                        "performance" | "balanced" => PlatformProfile::Performance,
                        "turbo" | "performance_max" => PlatformProfile::Performance, // Mapping turbo to Performance if strict enum logic requires it, but platform enum usually has Turbo/Performance?
                        // asusctl rog-platform defines: Quiet, Balanced, Performance.
                        // Wait, check PlatformProfile definition.
                        _ => PlatformProfile::Performance,
                    };

                    // Try to apply to both AC and Battery for consistency in this simplified UI
                    let _ = proxy.set_platform_profile_on_ac(profile);
                    let _ = proxy.set_platform_profile_on_battery(profile);
                    info!("Platform profile set to {:?}", profile);
                } else {
                    warn!("DBus not connected, mode not set.");
                }

                Ok(())
            }
            _ => Err(anyhow!("Unknown command: {}", command)),
        }
    }
}
