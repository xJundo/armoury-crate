use std::sync::{Arc, Mutex};
use serde_json::{Value, json};
use anyhow::{Result, anyhow};
use log::{info, error, warn};

use crate::state::SystemState;
use crate::modules::FeatureModule;

use rog_dbus::zbus_anime::AnimeProxyBlocking;
use rog_dbus::zbus_slash::SlashProxyBlocking;
use rog_dbus::zbus_aura::AuraProxyBlocking;
use zbus::blocking::Connection;
use rog_anime::usb::Brightness;
use rog_slash::SlashMode;
use rog_aura::{AuraModeNum, AuraEffect, Colour, Direction, Speed, AuraZone};

#[derive(Clone)]
pub struct LightingModule {
    anime_proxy: Arc<Mutex<Option<AnimeProxyBlocking<'static>>>>,
    slash_proxy: Arc<Mutex<Option<SlashProxyBlocking<'static>>>>,
    aura_proxy: Arc<Mutex<Option<AuraProxyBlocking<'static>>>>,
}

impl LightingModule {
    pub fn new() -> Self {
        Self {
            anime_proxy: Arc::new(Mutex::new(None)),
            slash_proxy: Arc::new(Mutex::new(None)),
            aura_proxy: Arc::new(Mutex::new(None)),
        }
    }

    fn connect_dbus(&self) -> Result<()> {
        let mut a_proxy = self.anime_proxy.lock().unwrap();
        let mut s_proxy = self.slash_proxy.lock().unwrap();
        let mut au_proxy = self.aura_proxy.lock().unwrap();

        if a_proxy.is_some() && s_proxy.is_some() && au_proxy.is_some() {
            return Ok(());
        }

        info!("Connecting to Lighting DBus interfaces...");
        match Connection::system() {
            Ok(conn) => {
                // AniMe Matrix Proxy
                match AnimeProxyBlocking::new(&conn) {
                    Ok(proxy) => {
                        info!("Connected to AnimeProxy!");
                        *a_proxy = Some(proxy);
                    }
                    Err(e) => warn!("Failed to create AnimeProxy (Optional): {}", e),
                }

                // Slash Lighting Proxy
                match SlashProxyBlocking::new(&conn) {
                    Ok(proxy) => {
                        info!("Connected to SlashProxy!");
                        *s_proxy = Some(proxy);
                    }
                    Err(e) => warn!("Failed to create SlashProxy (Optional): {}", e),
                }

                // Aura Proxy
                match AuraProxyBlocking::new(&conn) {
                    Ok(proxy) => {
                        info!("Connected to AuraProxy!");
                        *au_proxy = Some(proxy);
                    }
                    Err(e) => warn!("Failed to create AuraProxy (Optional): {}", e),
                }
                Ok(())
            }
            Err(e) => {
                error!("Failed to connect to System Bus: {}", e);
                Err(anyhow!(e))
            }
        }
    }

    /// Optimized method for bulk updates (e.g., from visualizer)
    /// This was used in the mock but is still referenced by UI.
    /// We will partially implement it to log data for now, pending full AnimeDataBuffer implementation.
    pub fn update_buffer(&self, raw_data: &[u8]) {
        // In the future, this converts raw_data to rog_anime::AnimeDataBuffer
        // and sends it via self.anime_proxy.write()
        debug_assert!(!raw_data.is_empty());
        // log::trace!("Received buffer update of size: {}", raw_data.len());
    }

    /// Bulk update for Aura keys
    pub fn update_aura_zone(&self, zone: &str, color: u32) {
         // Placeholder for Aura DBus calls (rog_aura)
         log::debug!("Aura Update: Zone {} -> {:06X}", zone, color);
    }
}

impl FeatureModule for LightingModule {
    fn init(&self, _state: Arc<Mutex<SystemState>>) -> anyhow::Result<()> {
        if let Err(e) = self.connect_dbus() {
            warn!("Lighting module running in offline mode: {}", e);
        }
        Ok(())
    }

    fn update(&mut self) {
    }

    fn get_status(&self) -> Value {
        let s_proxy = self.slash_proxy.lock().unwrap();
        let a_proxy = self.anime_proxy.lock().unwrap();
        let au_proxy = self.aura_proxy.lock().unwrap();

        let slash_enabled = if let Some(p) = s_proxy.as_ref() {
            p.enabled().unwrap_or(false)
        } else { false };

        let current_slash_mode = if let Some(p) = s_proxy.as_ref() {
            p.mode().map(|m| format!("{}", m)).unwrap_or("Unknown".to_string())
        } else { "Unknown".to_string() };

        let anime_enabled = if let Some(p) = a_proxy.as_ref() {
            p.enable_display().unwrap_or(false)
        } else { false };

        let (current_aura_mode, current_aura_color) = if let Some(p) = au_proxy.as_ref() {
            let mode = p.led_mode().map(|m| format!("{}", m)).unwrap_or("Unknown".to_string());
            let color = p.led_mode_data().map(|d| d.colour1).unwrap_or(Colour { r:0, g:0, b:0 });
            (mode, format!("#{:02X}{:02X}{:02X}", color.r, color.g, color.b))
        } else { ("Unknown".to_string(), "#000000".to_string()) };

        // Available slash modes as string list
        let slash_modes = vec![
            "Static", "Bounce", "Slash", "Loading", "BitStream", "Transmission",
            "Flow", "Flux", "Phantom", "Spectrum", "Hazard", "Interfacing",
            "Ramp", "GameOver", "Start", "Buzzer"
        ];

        // Available aura modes as string list
        let aura_modes = vec![
            "Static", "Breathe", "RainbowCycle", "RainbowWave", "Stars",
            "Rain", "Highlight", "Laser", "Ripple", "Pulse", "Comet", "Flash"
        ];

        json!({
            "slash_available": s_proxy.is_some(),
            "anime_available": a_proxy.is_some(),
            "slash_enabled": slash_enabled,
            "anime_enabled": anime_enabled,
            "aura_available": au_proxy.is_some(),
            "current_slash_mode": current_slash_mode,
            "available_slash_modes": slash_modes,
            "current_aura_mode": current_aura_mode,
            "current_aura_color": current_aura_color,
            "available_aura_modes": aura_modes
        })
    }

    fn execute_command(&self, command: &str, data: Value) -> anyhow::Result<()> {
        match command {
            "set_slash_brightness" => {
                let proxy_guard = self.slash_proxy.lock().unwrap();
                if let Some(proxy) = proxy_guard.as_ref() {
                    let brightness = data["value"].as_u64().unwrap_or(128) as u8;
                    proxy.set_brightness(brightness)?;
                    info!("Slash brightness set to {}", brightness);
                }
                Ok(())
            }
            "set_anime_brightness" => {
                let proxy_guard = self.anime_proxy.lock().unwrap();
                if let Some(proxy) = proxy_guard.as_ref() {
                    let val = data["value"].as_u64().unwrap_or(128) as u8;
                    let b = Brightness::from(val);
                    proxy.set_brightness(b)?;
                    info!("Anime brightness set to {:?}", val);
                }
                Ok(())
            }
            "enable_slash" => {
                 let proxy_guard = self.slash_proxy.lock().unwrap();
                 if let Some(proxy) = proxy_guard.as_ref() {
                     let enable = data["enable"].as_bool().unwrap_or(true);
                     proxy.set_enabled(enable)?;
                     info!("Slash enabled: {}", enable);
                 }
                 Ok(())
            }
            "set_slash_mode" => {
                let proxy_guard = self.slash_proxy.lock().unwrap();
                if let Some(proxy) = proxy_guard.as_ref() {
                    let mode_str = data["mode"].as_str().ok_or(anyhow!("Missing mode string"))?;
                    use std::str::FromStr;
                    match SlashMode::from_str(mode_str) {
                         Ok(mode) => {
                             proxy.set_mode(mode)?;
                             info!("Slash mode set to {:?}", mode);
                         },
                         Err(_) => warn!("Invalid slash mode: {}", mode_str)
                    }
                }
                Ok(())
            }
            "set_aura_mode" => {
                let proxy_guard = self.aura_proxy.lock().unwrap();
                if let Some(proxy) = proxy_guard.as_ref() {
                     let mode_str = data["mode"].as_str().ok_or(anyhow!("Missing mode string"))?;
                     let color_hex = data["color"].as_str().unwrap_or("#FF0000");

                     // Parse Hex Color
                     let color = if color_hex.starts_with('#') && color_hex.len() == 7 {
                         let r = u8::from_str_radix(&color_hex[1..3], 16).unwrap_or(255);
                         let g = u8::from_str_radix(&color_hex[3..5], 16).unwrap_or(0);
                         let b = u8::from_str_radix(&color_hex[5..7], 16).unwrap_or(0);
                         Colour { r, g, b }
                     } else {
                         Colour { r: 255, g: 0, b: 0 }
                     };

                     // Map string to AuraModeNum (Manual mapping since FromStr isn't derived easily for all variants or might differ)
                     let mode = match mode_str {
                         "Static" => AuraModeNum::Static,
                         "Breathe" => AuraModeNum::Breathe,
                         "RainbowCycle" => AuraModeNum::RainbowCycle,
                         "RainbowWave" => AuraModeNum::RainbowWave,
                         "Stars" => AuraModeNum::Star,
                         "Rain" => AuraModeNum::Rain,
                         "Highlight" => AuraModeNum::Highlight,
                         "Laser" => AuraModeNum::Laser,
                         "Ripple" => AuraModeNum::Ripple,
                         "Pulse" => AuraModeNum::Pulse,
                         "Comet" => AuraModeNum::Comet,
                         "Flash" => AuraModeNum::Flash,
                         _ => AuraModeNum::Static,
                     };

                     // Construct effect
                     let effect = AuraEffect {
                         mode,
                         zone: AuraZone::None, // Global
                         colour1: color,
                         colour2: Colour { r: 0, g: 0, b: 0 }, // Secondary default
                         speed: Speed::Med,
                         direction: Direction::Right,
                     };

                     // Set mode
                     proxy.set_led_mode(mode)?;
                     // Set data
                     proxy.set_led_mode_data(effect)?;

                     info!("Set Aura mode to {} with color {:?}", mode_str, color);
                }
                Ok(())
            }
            _ => Err(anyhow!("Unknown command: {}", command)),
        }
    }
}

