use std::sync::{Arc, Mutex};
use crate::state::SystemState;
use serde_json::Value;

pub mod fan;
pub mod lighting;

pub trait FeatureModule: Send + Sync {
    /// Initialisation (load config, check hardware)
    fn init(&self, state: Arc<Mutex<SystemState>>) -> anyhow::Result<()>;

    /// Periodic update (e.g. read sensors, apply dynamic effects)
    fn update(&mut self);

    /// Get serializable status for UI
    fn get_status(&self) -> Value;

    /// Execute command from UI
    fn execute_command(&self, command: &str, data: Value) -> anyhow::Result<()>;
}

pub struct ModuleManager {
    modules: Vec<Box<dyn FeatureModule>>,
}

impl ModuleManager {
    pub fn new() -> Self {
        Self { modules: Vec::new() }
    }

    pub fn register_module(&mut self, module: Box<dyn FeatureModule>) {
        self.modules.push(module);
    }

    pub fn init_all(&self, state: Arc<Mutex<SystemState>>) -> anyhow::Result<()> {
        for module in &self.modules {
            module.init(state.clone())?;
        }
        Ok(())
    }

    pub fn update_all(&mut self) {
        for module in &mut self.modules {
            module.update();
        }
    }
}
