pub mod state;
pub mod modules;
pub mod config_manager;

use std::sync::{Arc, Mutex};
use std::time::Duration;
use tokio::time::sleep;
use log::{info, error};
use crate::state::SystemState;

pub async fn start_monitoring(state: Arc<Mutex<SystemState>>) {
    info!("Starting monitoring loop...");

    tokio::spawn(async move {
        loop {
            // Mock sensor update for Phase 2
            {
                if let Ok(mut state_guard) = state.lock() {
                    state_guard.sensors.cpu_temp = 45.0 + (rand::random::<f64>() * 10.0);
                    state_guard.sensors.gpu_temp = 40.0 + (rand::random::<f64>() * 5.0);
                } else {
                    error!("Failed to lock SystemState");
                }
            }
            sleep(Duration::from_secs(2)).await;
        }
    });
}

