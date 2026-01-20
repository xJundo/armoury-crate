use std::sync::{Arc, Mutex};
use zcd_core::state::SystemState;
use zcd_core::modules::ModuleManager;
use zcd_core::modules::fan::FanControlModule;
use zcd_core::modules::lighting::LightingModule;
use zcd_core::modules::FeatureModule;
use zcd_core::config_manager::{ConfigManager, UserConfig};
use tauri::{Manager, State};

#[tauri::command]
fn get_system_status(state: State<Arc<Mutex<SystemState>>>) -> Result<SystemState, String> {
    state.lock().map(|s| s.clone()).map_err(|e| e.to_string())
}

#[tauri::command]
fn save_profile(
    state: State<Arc<Mutex<SystemState>>>,
    config_manager: State<Arc<Mutex<ConfigManager>>>
) -> Result<(), String> {
    let state_lock = state.lock().map_err(|e| e.to_string())?;
    let config = UserConfig {
        fan_profile: state_lock.current_fan_profile.clone(),
        lighting: state_lock.lighting.clone(),
    };

    let mgr = config_manager.lock().map_err(|e| e.to_string())?;
    mgr.save(&config).map_err(|e| e.to_string())
}

#[tauri::command]
fn apply_fan_curve(
    fan_module: State<Arc<Mutex<FanControlModule>>>,
    payload: serde_json::Value
) -> Result<(), String> {
    let module = fan_module.lock().map_err(|e| e.to_string())?;
    module.execute_command("apply_curve", payload).map_err(|e| e.to_string())
}

#[tauri::command]
fn set_slash_preview(
    lighting_module: State<Arc<Mutex<LightingModule>>>,
    data: Vec<u8>
) -> Result<(), String> {
    let module = lighting_module.lock().map_err(|e| e.to_string())?;
    module.update_buffer(&data);
    Ok(())
}

#[tauri::command]
fn set_aura_preview(
    lighting_module: State<Arc<Mutex<LightingModule>>>,
    zone: String,
    color: u32
) -> Result<(), String> {
    let module = lighting_module.lock().map_err(|e| e.to_string())?;
    module.update_aura_zone(&zone, color);
    Ok(())
}

// Learn more about Tauri commands at https://tauri.app/develop/calling-rust/
#[tauri::command]
fn greet(name: &str) -> String {
    format!("Hello, {}! You've been greeted from Rust!", name)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            greet,
            get_system_status,
            save_profile,
            apply_fan_curve,
            set_slash_preview,
            set_aura_preview
        ])
        .setup(|app| {
            // Load Config
            let config_manager = ConfigManager::new();
            let user_config = config_manager.load();

            // Hydrate State
            let mut initial_state = SystemState::new();
            initial_state.current_fan_profile = user_config.fan_profile;
            initial_state.lighting = user_config.lighting;

            let state = Arc::new(Mutex::new(initial_state));

            // Create modules
            // We keep a dedicated Arc reference for specific commands (like FanControl)
            let fan_module = Arc::new(Mutex::new(FanControlModule::new()));
            let lighting_module = LightingModule::new();
            let lighting_state = Arc::new(Mutex::new(lighting_module.clone()));

            let mut module_manager_inner = ModuleManager::new();
            // Register internal logic
            module_manager_inner.register_module(Box::new(FanControlModule::new()));
            module_manager_inner.register_module(Box::new(lighting_module)); // Passes one clone/copy

            // Initialize modules
            if let Err(e) = module_manager_inner.init_all(state.clone()) {
                eprintln!("Failed to init modules: {}", e);
            }
            let module_manager = Arc::new(Mutex::new(module_manager_inner));

             // Spawn the background polling loop
            let inputs_clone = module_manager.clone();

            tauri::async_runtime::spawn(async move {
                let mut interval = tokio::time::interval(std::time::Duration::from_secs(1));
                loop {
                    interval.tick().await;
                    {
                         // In a real app, we would iterate generic inputs here
                         // For now, simpler Daemon logic
                         let mut mgr = inputs_clone.lock().unwrap();
                         mgr.update_all();
                    }
                }
            });

            app.manage(state);
            app.manage(fan_module);
            app.manage(lighting_state); // Manage the lighting state for commands
            app.manage(Arc::new(Mutex::new(config_manager))); // Manage config
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
