import React from 'react';
import { useSystemState } from '../hooks/useSystemState';

export const Dashboard: React.FC = () => {
  const { state, error } = useSystemState();

  if (error) {
    return <div className="p-4 text-red-500">Error: {error}</div>;
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">System Dashboard</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Stats Cards */}
        <Card title="CPU Temperature" value={`${state?.sensors.cpu_temp.toFixed(1) || '--'}°C`} />
        <Card title="GPU Temperature" value={`${state?.sensors.gpu_temp.toFixed(1) || '--'}°C`} />
        <Card title="Fan Mode" value={state?.current_fan_profile || '--'} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-6">
          <h3 className="font-semibold mb-4">Quick Actions</h3>
          <div className="flex gap-4">
            <button className="bg-zinc-800 hover:bg-zinc-700 px-4 py-2 rounded">Refresh</button>
            <button className="bg-zinc-800 hover:bg-zinc-700 px-4 py-2 rounded">Silent Mode</button>
          </div>
        </div>
      </div>
    </div>
  );
};

const Card = ({ title, value }: { title: string, value: string }) => (
  <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-6 flex flex-col gap-2">
    <span className="text-zinc-500 text-sm">{title}</span>
    <span className="text-3xl font-bold text-white tracking-tight">{value}</span>
  </div>
);
