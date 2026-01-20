import React, { useRef, useState, useEffect } from 'react';
import { setSlashPreview } from '../api/rust';
import { Play, Square, Plus, Trash2, Eraser, PenTool } from 'lucide-react';
import clsx from 'clsx';

const WIDTH = 30;
const HEIGHT = 10;
const SCALE = 20;

const SlashPage = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [color, setColor] = useState("#ff0000");
  const [tool, setTool] = useState<'brush' | 'eraser'>('brush');

  // Animation State
  const [frames, setFrames] = useState<Uint8Array[]>([new Uint8Array(WIDTH * HEIGHT * 3)]);
  const [currentFrameIdx, setCurrentFrameIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  const lastSentRef = useRef<number>(0);

  // Load frame onto canvas
  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;

    const frameData = frames[currentFrameIdx];

    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, WIDTH * SCALE, HEIGHT * SCALE);

    // Draw frame data
    for (let y = 0; y < HEIGHT; y++) {
      for (let x = 0; x < WIDTH; x++) {
        const idx = (y * WIDTH + x) * 3;
        const r = frameData[idx];
        const g = frameData[idx + 1];
        const b = frameData[idx + 2];
        if (r || g || b) {
          ctx.fillStyle = `rgb(${r},${g},${b})`;
          ctx.fillRect(x * SCALE, y * SCALE, SCALE, SCALE);
        }
      }
    }

    // Use Grid Overlay
    drawGrid(ctx);

    // Send preview immediately when frame changes
    setSlashPreview(frameData).catch(console.error);

  }, [currentFrameIdx, frames]); // Check frames dep efficiency later

  // Animation Loop
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (isPlaying) {
      interval = setInterval(() => {
        setCurrentFrameIdx(curr => (curr + 1) % frames.length);
      }, 100); // 10 FPS animation
    }
    return () => clearInterval(interval);
  }, [isPlaying, frames.length]);

  const drawGrid = (ctx: CanvasRenderingContext2D) => {
    ctx.lineWidth = 1;
    ctx.strokeStyle = "rgba(40, 40, 40, 0.5)";
    ctx.beginPath();
    for (let x = 0; x <= WIDTH; x++) maxLine(ctx, x * SCALE, 0, x * SCALE, HEIGHT * SCALE);
    for (let y = 0; y <= HEIGHT; y++) maxLine(ctx, 0, y * SCALE, WIDTH * SCALE, y * SCALE);
    ctx.stroke();
  };

  const maxLine = (ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number) => {
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
  }

  const updateFrameData = (ctx: CanvasRenderingContext2D) => {
    const buffer = new Uint8Array(WIDTH * HEIGHT * 3);
    const { data } = ctx.getImageData(0, 0, WIDTH * SCALE, HEIGHT * SCALE);

    // Downsample visual canvas to buffer
    // Note: ctx.getImageData returns flattened RGBA for every physical pixel
    // We need to sample our logical grid cells.

    for (let y = 0; y < HEIGHT; y++) {
      for (let x = 0; x < WIDTH; x++) {
        // Sample center of cell
        const pxIndex = ((y * SCALE + SCALE / 2) * (WIDTH * SCALE) + (x * SCALE + SCALE / 2)) * 4;
        const idx = (y * WIDTH + x) * 3;

        buffer[idx] = data[pxIndex];
        buffer[idx + 1] = data[pxIndex + 1];
        buffer[idx + 2] = data[pxIndex + 2];
      }
    }

    // Update current frame in state
    const newFrames = [...frames];
    newFrames[currentFrameIdx] = buffer;
    setFrames(newFrames);

    // Send to hardware (throttled)
    const now = Date.now();
    if (now - lastSentRef.current > 30) {
      setSlashPreview(buffer).catch(console.error);
      lastSentRef.current = now;
    }
  }

  const draw = (x: number, y: number) => {
    const ctx = canvasRef.current?.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    // Snap to grid
    const gridX = Math.floor(x / SCALE);
    const gridY = Math.floor(y / SCALE);

    if (gridX >= 0 && gridX < WIDTH && gridY >= 0 && gridY < HEIGHT) {
      ctx.fillStyle = tool === 'eraser' ? "#000000" : color;
      ctx.fillRect(gridX * SCALE, gridY * SCALE, SCALE, SCALE);
      // Redraw grid on top (inefficient but works for 300 pixels)
      drawGrid(ctx); // Actually this kills per-pixel perf, relying on updateFrameData to repaint all on next render is better?
      // But we need feedback.
      updateFrameData(ctx);
    }
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDrawing(true);
    const rect = canvasRef.current!.getBoundingClientRect();
    draw(e.clientX - rect.left, e.clientY - rect.top);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDrawing) return;
    const rect = canvasRef.current!.getBoundingClientRect();
    draw(e.clientX - rect.left, e.clientY - rect.top);
  };

  const addFrame = () => {
    // Dup current frame
    const newFrames = [...frames];
    newFrames.splice(currentFrameIdx + 1, 0, new Uint8Array(frames[currentFrameIdx]));
    setFrames(newFrames);
    setCurrentFrameIdx(currentFrameIdx + 1);
  }

  const deleteFrame = () => {
    if (frames.length <= 1) {
      const empty = new Uint8Array(WIDTH * HEIGHT * 3);
      setFrames([empty]);
      return;
    }
    const newFrames = frames.filter((_, i) => i !== currentFrameIdx);
    setFrames(newFrames);
    if (currentFrameIdx >= newFrames.length) setCurrentFrameIdx(newFrames.length - 1);
  }

  return (
    <div className="p-6 text-white h-full flex flex-col">
      <header className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Slash Lighting Editor</h1>
        <div className="flex bg-zinc-800 rounded-lg p-1">
          <button
            onClick={() => setIsPlaying(!isPlaying)}
            className={clsx("p-2 rounded hover:bg-zinc-700 transition", isPlaying && "text-red-500")}
          >
            {isPlaying ? <Square fill="currentColor" size={20} /> : <Play fill="currentColor" size={20} />}
          </button>
        </div>
      </header>

      <div className="flex gap-6 flex-1">
        {/* Tools */}
        <div className="w-48 flex flex-col gap-4">
          <div className="bg-zinc-900 p-4 rounded-xl border border-zinc-800 space-y-4">
            <label className="text-xs text-gray-500 font-bold uppercase tracking-wider">Tools</label>
            <div className="flex gap-2">
              <button onClick={() => setTool('brush')} className={clsx("p-3 rounded bg-zinc-800 border border-zinc-700", tool === 'brush' && "border-red-500 text-red-500")}>
                <PenTool size={20} />
              </button>
              <button onClick={() => setTool('eraser')} className={clsx("p-3 rounded bg-zinc-800 border border-zinc-700", tool === 'eraser' && "border-red-500 text-red-500")}>
                <Eraser size={20} />
              </button>
            </div>

            <div>
              <label className="text-xs text-gray-500 font-bold uppercase tracking-wider block mb-2">Color</label>
              <input type="color" value={color} onChange={e => setColor(e.target.value)} className="w-full h-10 bg-zinc-800 rounded cursor-pointer" />
            </div>
          </div>

          <div className="bg-zinc-900 p-4 rounded-xl border border-zinc-800 flex-1">
            <label className="text-xs text-gray-500 font-bold uppercase tracking-wider block mb-2">Timeline ({frames.length} frames)</label>
            <div className="flex flex-col gap-2 overflow-y-auto max-h-64">
              {frames.map((_, idx) => (
                <div
                  key={idx}
                  onClick={() => setCurrentFrameIdx(idx)}
                  className={clsx(
                    "p-2 rounded border cursor-pointer text-sm flex justify-between items-center",
                    idx === currentFrameIdx ? "bg-red-500/20 border-red-500 text-white" : "bg-zinc-800 border-zinc-700 text-zinc-400"
                  )}
                >
                  <span>Frame {idx + 1}</span>
                </div>
              ))}
            </div>
            <div className="flex gap-2 mt-4">
              <button onClick={addFrame} className="flex-1 py-2 bg-zinc-800 hover:bg-zinc-700 rounded border border-zinc-700 flex justify-center"><Plus size={16} /></button>
              <button onClick={deleteFrame} className="flex-1 py-2 bg-zinc-800 hover:bg-red-900/50 rounded border border-zinc-700 flex justify-center hover:border-red-500"><Trash2 size={16} /></button>
            </div>
          </div>
        </div>

        {/* Canvas Area */}
        <div className="flex-1 flex flex-col items-center justify-center bg-zinc-950 rounded-xl border border-zinc-900 relative checkered-bg">
          <div className="relative shadow-2xl shadow-red-900/10">
            {/* Bezel */}
            <div className="absolute -inset-2 bg-zinc-800 rounded-lg -z-10"></div>
            <canvas
              ref={canvasRef}
              width={WIDTH * SCALE}
              height={HEIGHT * SCALE}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={() => setIsDrawing(false)}
              onMouseLeave={() => setIsDrawing(false)}
              className="cursor-crosshair block bg-black rounded"
              style={{ imageRendering: 'pixelated' }}
            />
          </div>
          <div className="mt-8 text-zinc-500 text-sm font-mono">
            {(WIDTH)} x {(HEIGHT)} Matrix • Frame {currentFrameIdx + 1}/{frames.length}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SlashPage;
