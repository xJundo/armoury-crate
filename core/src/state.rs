use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct SensorData {
    pub cpu_temp: f64,
    pub gpu_temp: f64,
    pub fan_rpm: Vec<u32>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct LightingConfig {
    pub mode: String,
    pub brightness: u8,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct SystemState {
    pub current_fan_profile: String,
    pub sensors: SensorData,
    pub lighting: LightingConfig,
}

impl SystemState {
    pub fn new() -> Self {
        Self {
            current_fan_profile: "Normal".to_string(),
            sensors: SensorData::default(),
            lighting: LightingConfig::default(),
        }
    }
}
