import { invoke } from "@tauri-apps/api/core";

export interface SensorData {
  cpu_temp: number;
  gpu_temp: number;
  fan_rpm: number[];
}

export interface LightingConfig {
  mode: string;
  brightness: number;
}

export interface SystemState {
  current_fan_profile: string;
  sensors: SensorData;
  lighting: LightingConfig;
}

export const getSystemStatus = async (): Promise<SystemState> => {
  return await invoke("get_system_status");
};

export const applyFanCurve = async (
  points: { temp: number; percent: number }[],
): Promise<void> => {
  return await invoke("apply_fan_curve", { payload: { points } });
};

export const setSlashPreview = async (data: Uint8Array): Promise<void> => {
  return await invoke("set_slash_preview", { data: Array.from(data) });
};

export const setAuraPreview = async (
  zone: string,
  color: number,
): Promise<void> => {
  return await invoke("set_aura_preview", { zone, color });
};

import { useEffect } from "react";

// Polling hook helper
export const useSystemPoll = (
  intervalMs: number,
  callback: (state: SystemState) => void,
) => {
  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const state = await getSystemStatus();
        callback(state);
      } catch (e) {
        console.error("Failed to poll system status", e);
      }
    }, intervalMs);
    return () => clearInterval(interval);
  }, [intervalMs, callback]);
};
