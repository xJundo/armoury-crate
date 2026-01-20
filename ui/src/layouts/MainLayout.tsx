import React from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useSystemState } from '../hooks/useSystemState';
import { Fan, Zap, LayoutDashboard, Settings, Keyboard, Activity, Save } from 'lucide-react';
import clsx from 'clsx';
import { invoke } from '@tauri-apps/api/core';

export const MainLayout: React.FC = () => {
  const { state } = useSystemState();

  const handleSave = async () => {
    try {
      await invoke('save_profile');
      alert("Profile saved successfully!");
    } catch (e) {
      alert("Failed to save: " + e);
    }
  };

  return (
    <div className="flex h-screen bg-zinc-950 text-white font-sans selection:bg-red-500 selection:text-white">
      {/* Sidebar */}
      <nav className="w-64 bg-zinc-900 border-r border-zinc-800 flex flex-col p-4">
        <div className="mb-8 flex items-center gap-2">
          <div className="w-8 h-8 bg-red-600 rounded-sm flex items-center justify-center transform rotate-3">
            <Zap size={20} className="text-white" />
          </div>
          <span className="font-bold text-xl tracking-wider">ZEPHYRUS</span>
        </div>

        <div className="space-y-1 flex-1">
          <NavItem to="/" icon={<LayoutDashboard size={20} />} label="Dashboard" />
          <NavItem to="/fans" icon={<Fan size={20} />} label="Fans & Power" />
          <NavItem to="/slash" icon={<Activity size={20} />} label="Slash Lighting" />
          <NavItem to="/aura" icon={<Keyboard size={20} />} label="Aura Keyboard" />
        </div>

        <div className="mt-auto pt-4 border-t border-zinc-800 flex flex-col gap-2">
          <button
            onClick={handleSave}
            className="flex items-center gap-3 px-3 py-2.5 rounded-md text-zinc-400 hover:bg-zinc-800 hover:text-white transition-all w-full text-left"
          >
            <Save size={20} />
            <span>Save Profile</span>
          </button>
          <NavItem to="/settings" icon={<Settings size={20} />} label="Settings" />
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Header / Status Bar */}
        <header className="h-16 bg-zinc-900/50 border-b border-zinc-800 flex items-center px-6 justify-between backdrop-blur-md">
          <h1 className="font-semibold text-lg text-zinc-400">Control Deck</h1>

          <div className="flex items-center gap-6 text-sm font-medium">
            <div className="flex items-center gap-2">
              <span className="text-zinc-500">CPU</span>
              <span className={clsx("px-2 py-0.5 rounded",
                (state?.sensors.cpu_temp || 0) > 80 ? "bg-red-500/20 text-red-500" : "bg-emerald-500/20 text-emerald-500"
              )}>
                {(state?.sensors.cpu_temp || 0).toFixed(1)}°C
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-zinc-500">GPU</span>
              <span className={clsx("px-2 py-0.5 rounded",
                (state?.sensors.gpu_temp || 0) > 80 ? "bg-red-500/20 text-red-500" : "bg-emerald-500/20 text-emerald-500"
              )}>
                {(state?.sensors.gpu_temp || 0).toFixed(1)}°C
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-zinc-500">Profile</span>
              <span className="text-white uppercase tracking-wider text-xs border border-zinc-700 px-2 py-1 rounded">
                {state?.current_fan_profile || "Unknown"}
              </span>
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-auto p-6">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

const NavItem = ({ to, icon, label }: { to: string, icon: React.ReactNode, label: string }) => (
  <NavLink
    to={to}
    className={({ isActive }) => clsx(
      "flex items-center gap-3 px-3 py-2.5 rounded-md transition-all duration-200",
      isActive
        ? "bg-red-600 text-white shadow-lg shadow-red-900/20"
        : "text-zinc-400 hover:bg-zinc-800 hover:text-white"
    )}
  >
    {icon}
    <span>{label}</span>
  </NavLink>
);
