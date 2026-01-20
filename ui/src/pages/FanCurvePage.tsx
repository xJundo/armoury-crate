import React, { useState, useRef, useEffect } from 'react';
import { applyFanCurve } from '../api/rust';
import clsx from 'clsx';

interface Point {
  x: number; // Temp 0-100
  y: number; // Percent 0-100
}

export const FanCurveEditor: React.FC = () => {
  // Default linear curve
  const [points, setPoints] = useState<Point[]>([
    { x: 30, y: 0 },
    { x: 40, y: 10 },
    { x: 50, y: 30 },
    { x: 60, y: 40 },
    { x: 70, y: 50 },
    { x: 80, y: 70 },
    { x: 90, y: 90 },
    { x: 100, y: 100 },
  ]);
  const [draggingIdx, setDraggingIdx] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  // Convert screen coordinates to chart coordinates (0-100)
  const getChartCoords = (e: React.MouseEvent | MouseEvent) => {
    if (!svgRef.current) return { x: 0, y: 0 };
    const rect = svgRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, 100 - ((e.clientY - rect.top) / rect.height) * 100)); // Invert Y
    return { x, y };
  };

  const handleMouseDown = (index: number) => {
    setDraggingIdx(index);
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (draggingIdx === null) return;
      const { y } = getChartCoords(e);

      setPoints(prev => {
        const newPoints = [...prev];
        const current = newPoints[draggingIdx];

        // Reverting to Lock X for robustness in V1 as V1 backend target temps are fixed.
        newPoints[draggingIdx] = { x: current.x, y };

        return newPoints;
      });
    };

    const handleMouseUp = () => {
      setDraggingIdx(null);
    };

    if (draggingIdx !== null) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [draggingIdx]);

  const handleApply = async () => {
    try {
      // Map to backend format { temp, percent }
      const payload = points.map(p => ({ temp: Math.round(p.x), percent: Math.round(p.y) }));
      await applyFanCurve(payload);
      alert("Curve applied successfully!");
    } catch (e) {
      alert("Failed to apply curve: " + e);
    }
  };

  // Generate path for SVG
  const pathD = points.reduce((acc, p, i) => {
    // Simple lines
    // For Bezier, we would calculate control points.
    // Let's do Catmull-Rom or simple L for now.
    const px = p.x;
    const py = 100 - p.y;
    return i === 0 ? `M ${px} ${py}` : `${acc} L ${px} ${py}`;
  }, "");

  // Area fill
  const areaD = `${pathD} L 100 100 L 0 100 Z`;

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-6 max-w-3xl">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold">Fan Curve (CPU)</h2>
        <button
          onClick={handleApply}
          className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded font-medium transition-colors"
        >
          Apply Curve
        </button>
      </div>

      <div className="relative aspect-video bg-zinc-950/50 rounded border border-zinc-800" style={{ height: '400px' }}>
        <svg ref={svgRef} className="w-full h-full overflow-visible" viewBox="0 0 100 100" preserveAspectRatio="none">
          {/* Grid lines */}
          {[0, 20, 40, 60, 80, 100].map(val => (
            <React.Fragment key={val}>
              <line x1="0" y1={val} x2="100" y2={val} stroke="#333" strokeWidth="0.2" />
              <line x1={val} y1="0" x2={val} y2="100" stroke="#333" strokeWidth="0.2" />
            </React.Fragment>
          ))}

          {/* Gradient defs */}
          <defs>
            <linearGradient id="curveGradient" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="rgb(220, 38, 38)" stopOpacity="0.5" />
              <stop offset="100%" stopColor="rgb(220, 38, 38)" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Area */}
          <path d={areaD} fill="url(#curveGradient)" />

          {/* Line */}
          <path d={pathD} fill="none" stroke="rgb(220, 38, 38)" strokeWidth="1" />

          {/* Points */}
          {points.map((p, i) => (
            <circle
              key={i}
              cx={p.x}
              cy={100 - p.y}
              r={draggingIdx === i ? 2 : 1.5}
              className={clsx(
                "cursor-pointer transition-all duration-75",
                draggingIdx === i ? "fill-white stroke-red-500 stroke-[0.5]" : "fill-red-500 hover:fill-white"
              )}
              onMouseDown={(e) => {
                e.preventDefault(); // Prevent text selection
                handleMouseDown(i);
              }}
            />
          ))}
        </svg>

        {/* Labels */}
        <div className="absolute inset-x-0 bottom-[-25px] flex justify-between text-xs text-zinc-500">
          <span>0°C</span>
          <span>50°C</span>
          <span>100°C</span>
        </div>
        <div className="absolute inset-y-0 left-[-30px] flex flex-col justify-between text-xs text-zinc-500 py-0">
          <span>100%</span>
          <span>50%</span>
          <span>0%</span>
        </div>
      </div>

      <div className="mt-4 text-sm text-zinc-400">
        <p>Drag points to adjust. Monotonicity is enforced by backend.</p>
      </div>
    </div>
  );
};
