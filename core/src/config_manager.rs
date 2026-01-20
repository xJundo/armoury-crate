use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;
use anyhow::Result;
use directories::ProjectDirs;
use log::{info, error};

use crate::state::LightingConfig;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct UserConfig {
    pub fan_profile: String,
    pub lighting: LightingConfig,
    // Add custom curves here later
    // pub custom_curves: HashMap<String, Vec<(u8, u8)>>
}

impl Default for UserConfig {
    fn default() -> Self {
        Self {
            fan_profile: "Normal".to_string(),
            lighting: LightingConfig::default(),
        }
    }
}

pub struct ConfigManager {
    config_path: PathBuf,
}

impl ConfigManager {
    pub fn new() -> Self {
        let path = if let Some(proj_dirs) = ProjectDirs::from("com", "asus-linux", "zcd") {
            proj_dirs.config_dir().join("config.toml")
        } else {
            PathBuf::from("config.toml")
        };

        Self { config_path: path }
    }

    pub fn load(&self) -> UserConfig {
        if !self.config_path.exists() {
            info!("No config found at {:?}, using defaults", self.config_path);
            return UserConfig::default();
        }

        match fs::read_to_string(&self.config_path) {
            Ok(content) => match toml::from_str(&content) {
                Ok(config) => {
                    info!("Loaded config from {:?}", self.config_path);
                    config
                },
                Err(e) => {
                    error!("Failed to parse config: {}", e);
                    UserConfig::default()
                }
            },
            Err(e) => {
                error!("Failed to read config file: {}", e);
                UserConfig::default()
            }
        }
    }

    pub fn save(&self, config: &UserConfig) -> Result<()> {
        if let Some(parent) = self.config_path.parent() {
            fs::create_dir_all(parent)?;
        }

        let content = toml::to_string_pretty(config)?;
        fs::write(&self.config_path, content)?;
        info!("Saved config to {:?}", self.config_path);
        Ok(())
    }
}
