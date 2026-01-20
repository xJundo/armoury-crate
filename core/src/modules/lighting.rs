use std::sync::{Arc, Mutex};
use serde_json::{Value, json};
use anyhow::{Result, anyhow};
use log::{info, error, warn};

use crate::state::SystemState;
use crate::modules::FeatureModule;

use rog_dbus::zbus_anime::AnimeProxyBlocking;
use rog_dbus::zbus_slash::SlashProxyBlocking;
use zbus::blocking::Connection;
use rog_anime::usb::Brightness;

#[derive(Clone)]
pub struct LightingModule {
    anime_proxy: Arc<Mutex<Option<AnimeProxyBlocking<'static>>>>,
    slash_proxy: Arc<Mutex<Option<SlashProxyBlocking<'static>>>>,
}

impl LightingModule {
    pub fn new() -> Self {
        Self {
            anime_proxy: Arc::new(Mutex::new(None)),
            slash_proxy: Arc::new(Mutex::new(None)),
        }
    }

    fn connect_dbus(&self) -> Result<()> {
        let mut a_proxy = self.anime_proxy.lock().unwrap();
        let mut s_proxy = self.slash_proxy.lock().unwrap();

        if a_proxy.is_some() && s_proxy.is_some() {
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

        let slash_enabled = if let Some(p) = s_proxy.as_ref() {
            p.enabled().unwrap_or(false)
        } else { false };

        let anime_enabled = if let Some(p) = a_proxy.as_ref() {
            p.enable_display().unwrap_or(false)
        } else { false };

        json!({
            "slash_available": s_proxy.is_some(),
            "anime_available": a_proxy.is_some(),
            "slash_enabled": slash_enabled,
            "anime_enabled": anime_enabled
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
            _ => Err(anyhow!("Unknown command: {}", command)),
        }
    }
}
