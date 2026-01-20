import React, { useRef, useState } from 'react';
import { setAuraPreview } from '../api/rust';
import { MousePointer2 } from 'lucide-react';

// Simplified SVG Geom for a TKL-ish layout
const KEYS = [
  { id: 'ESC', x: 0, y: 0, w: 1, label: 'ESC' },
  { id: 'F1', x: 2, y: 0, w: 1, label: 'F1' },
  { id: 'F2', x: 3, y: 0, w: 1, label: 'F2' },
  { id: 'F3', x: 4, y: 0, w: 1, label: 'F3' },
  { id: 'F4', x: 5, y: 0, w: 1, label: 'F4' },
  { id: 'F5', x: 6.5, y: 0, w: 1, label: 'F5' },
  { id: 'F6', x: 7.5, y: 0, w: 1, label: 'F6' },
  { id: 'F7', x: 8.5, y: 0, w: 1, label: 'F7' },
  { id: 'F8', x: 9.5, y: 0, w: 1, label: 'F8' },
  { id: 'F9', x: 11, y: 0, w: 1, label: 'F9' },
  { id: 'F10', x: 12, y: 0, w: 1, label: 'F10' },
  { id: 'F11', x: 13, y: 0, w: 1, label: 'F11' },
  { id: 'F12', x: 14, y: 0, w: 1, label: 'F12' },
  { id: 'DEL', x: 15.25, y: 0, w: 1.25, label: 'DEL' },

  { id: 'GRAVE', x: 0, y: 1.5, w: 1, label: '`' },
  { id: '1', x: 1, y: 1.5, w: 1, label: '1' },
  { id: '2', x: 2, y: 1.5, w: 1, label: '2' },
  { id: '3', x: 3, y: 1.5, w: 1, label: '3' },
  { id: '4', x: 4, y: 1.5, w: 1, label: '4' },
  { id: '5', x: 5, y: 1.5, w: 1, label: '5' },
  { id: '6', x: 6, y: 1.5, w: 1, label: '6' },
  { id: '7', x: 7, y: 1.5, w: 1, label: '7' },
  { id: '8', x: 8, y: 1.5, w: 1, label: '8' },
  { id: '9', x: 9, y: 1.5, w: 1, label: '9' },
  { id: '0', x: 10, y: 1.5, w: 1, label: '0' },
  { id: 'MINUS', x: 11, y: 1.5, w: 1, label: '-' },
  { id: 'EQUALS', x: 12, y: 1.5, w: 1, label: '=' },
  { id: 'BKSP', x: 13, y: 1.5, w: 2.5, label: 'BACKSPACE' }, // ANSI

  { id: 'TAB', x: 0, y: 2.5, w: 1.5, label: 'TAB' },
  { id: 'Q', x: 1.5, y: 2.5, w: 1, label: 'Q' },
  { id: 'W', x: 2.5, y: 2.5, w: 1, label: 'W' },
  { id: 'E', x: 3.5, y: 2.5, w: 1, label: 'E' },
  { id: 'R', x: 4.5, y: 2.5, w: 1, label: 'R' },
  { id: 'T', x: 5.5, y: 2.5, w: 1, label: 'T' },
  { id: 'Y', x: 6.5, y: 2.5, w: 1, label: 'Y' },
  { id: 'U', x: 7.5, y: 2.5, w: 1, label: 'U' },
  { id: 'I', x: 8.5, y: 2.5, w: 1, label: 'I' },
  { id: 'O', x: 9.5, y: 2.5, w: 1, label: 'O' },
  { id: 'P', x: 10.5, y: 2.5, w: 1, label: 'P' },
  { id: 'LBRACK', x: 11.5, y: 2.5, w: 1, label: '[' },
  { id: 'RBRACK', x: 12.5, y: 2.5, w: 1, label: ']' },
  { id: 'BSLASH', x: 13.5, y: 2.5, w: 2, label: '\\' }, // ANSI

  { id: 'CAPS', x: 0, y: 3.5, w: 1.75, label: 'CAPS' },
  { id: 'A', x: 1.75, y: 3.5, w: 1, label: 'A' },
  { id: 'S', x: 2.75, y: 3.5, w: 1, label: 'S' },
  { id: 'D', x: 3.75, y: 3.5, w: 1, label: 'D' },
  { id: 'F', x: 4.75, y: 3.5, w: 1, label: 'F' },
  { id: 'G', x: 5.75, y: 3.5, w: 1, label: 'G' },
  { id: 'H', x: 6.75, y: 3.5, w: 1, label: 'H' },
  { id: 'J', x: 7.75, y: 3.5, w: 1, label: 'J' },
  { id: 'K', x: 8.75, y: 3.5, w: 1, label: 'K' },
  { id: 'L', x: 9.75, y: 3.5, w: 1, label: 'L' },
  { id: 'SEMI', x: 10.75, y: 3.5, w: 1, label: ';' },
  { id: 'QUOTE', x: 11.75, y: 3.5, w: 1, label: '\'' },
  { id: 'ENTER', x: 12.75, y: 3.5, w: 2.75, label: 'ENTER' },

  { id: 'LSHIFT', x: 0, y: 4.5, w: 2.25, label: 'SHIFT' },
  { id: 'Z', x: 2.25, y: 4.5, w: 1, label: 'Z' },
  { id: 'X', x: 3.25, y: 4.5, w: 1, label: 'X' },
  { id: 'C', x: 4.25, y: 4.5, w: 1, label: 'C' },
  { id: 'V', x: 5.25, y: 4.5, w: 1, label: 'V' },
  { id: 'B', x: 6.25, y: 4.5, w: 1, label: 'B' },
  { id: 'N', x: 7.25, y: 4.5, w: 1, label: 'N' },
  { id: 'M', x: 8.25, y: 4.5, w: 1, label: 'M' },
  { id: 'COMMA', x: 9.25, y: 4.5, w: 1, label: ',' },
  { id: 'DOT', x: 10.25, y: 4.5, w: 1, label: '.' },
  { id: 'SLASH', x: 11.25, y: 4.5, w: 1, label: '/' },
  { id: 'RSHIFT', x: 12.25, y: 4.5, w: 3.25, label: 'SHIFT' },

  { id: 'LCTRL', x: 0, y: 5.5, w: 1.25, label: 'CTRL' },
  { id: 'WIN', x: 1.25, y: 5.5, w: 1.25, label: 'WIN' },
  { id: 'LALT', x: 2.5, y: 5.5, w: 1.25, label: 'ALT' },
  { id: 'SPACE', x: 3.75, y: 5.5, w: 6.25, label: '' },
  { id: 'RALT', x: 10, y: 5.5, w: 1.25, label: 'ALT' },
  { id: 'FN', x: 11.25, y: 5.5, w: 1.25, label: 'FN' },
  { id: 'RCTRL', x: 12.5, y: 5.5, w: 1.25, label: 'CTRL' },

  // Arrows (shifted down a bit visually or inline)
  { id: 'UP', x: 14, y: 4.5, w: 1, label: '↑' },
  { id: 'LEFT', x: 13, y: 5.5, w: 1, label: '←' },
  { id: 'DOWN', x: 14, y: 5.5, w: 1, label: '↓' },
  { id: 'RIGHT', x: 15, y: 5.5, w: 1, label: '→' },
];

const UNIT = 50; // pixels per key unit
const GAP = 4;

const AuraPage = () => {
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set());
  const [color, setColor] = useState("#00ff00");
  const [keyColors, setKeyColors] = useState<Record<string, string>>({});

  // Lasso Selection
  const [lassoStart, setLassoStart] = useState<{ x: number, y: number } | null>(null);
  const [lassoCurrent, setLassoCurrent] = useState<{ x: number, y: number } | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const handleKeyClick = (keyId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const multi = e.ctrlKey || e.metaKey;
    const newSet = new Set(multi ? selectedKeys : []);

    if (multi && selectedKeys.has(keyId)) {
      newSet.delete(keyId);
    } else {
      newSet.add(keyId);
    }
    setSelectedKeys(newSet);
  };

  const applyColorToSelection = () => {
    const cInt = parseInt(color.replace('#', ''), 16);
    const newColors = { ...keyColors };

    selectedKeys.forEach(key => {
      setAuraPreview(key, cInt).catch(console.error);
      newColors[key] = color;
    });
    setKeyColors(newColors);
  };

  const applyColorGlobal = () => {
    const cInt = parseInt(color.replace('#', ''), 16);
    const newColors = { ...keyColors };
    KEYS.forEach(k => {
      setAuraPreview(k.id, cInt);
      newColors[k.id] = color;
    });
    setKeyColors(newColors);
  };

  // Lasso Logic
  const handleMouseDown = (e: React.MouseEvent) => {
    // Start lasso only if clicking background
    const svgRect = svgRef.current!.getBoundingClientRect();
    const x = e.clientX - svgRect.left;
    const y = e.clientY - svgRect.top;
    setLassoStart({ x, y });
    setLassoCurrent({ x, y });

    if (!e.ctrlKey) {
      setSelectedKeys(new Set());
    }
  }

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!lassoStart) return;
    const svgRect = svgRef.current!.getBoundingClientRect();
    const x = e.clientX - svgRect.left;
    const y = e.clientY - svgRect.top;
    setLassoCurrent({ x, y });
  }

  const handleMouseUp = () => {
    if (lassoStart && lassoCurrent) {
      // Calculate selection
      const x1 = Math.min(lassoStart.x, lassoCurrent.x);
      const y1 = Math.min(lassoStart.y, lassoCurrent.y);
      const x2 = Math.max(lassoStart.x, lassoCurrent.x);
      const y2 = Math.max(lassoStart.y, lassoCurrent.y);

      // Find intersecting keys
      const newSelection = new Set(selectedKeys);
      KEYS.forEach(k => {
        const kx = k.x * UNIT + GAP / 2;
        const ky = k.y * UNIT + GAP / 2;
        const kw = k.w * UNIT - GAP;
        const kh = UNIT - GAP; // Height is always 1 unit (approx)

        // Intersection test
        if (x1 < kx + kw && x2 > kx &&
          y1 < ky + kh && y2 > ky) {
          newSelection.add(k.id);
        }
      });
      setSelectedKeys(newSelection);
    }
    setLassoStart(null);
    setLassoCurrent(null);
  }

  return (
    <div className="p-6 text-white h-full flex flex-col">
      <h1 className="text-2xl font-bold mb-4">Aura Keyboard Mapper</h1>

      <div className="flex gap-6 mb-6 bg-gray-800 p-4 rounded-lg items-center">
        <div className="flex flex-col gap-1">
          <label className="text-xs text-gray-400">Target Color</label>
          <input
            type="color"
            value={color}
            onChange={e => setColor(e.target.value)}
            className="h-10 w-24 bg-gray-700 rounded cursor-pointer"
          />
        </div>

        <div className="flex gap-2">
          <button
            onClick={applyColorToSelection}
            disabled={selectedKeys.size === 0}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:bg-gray-700 disabled:text-gray-500 rounded font-semibold transition-colors"
          >
            Apply ({selectedKeys.size})
          </button>
          <button
            onClick={applyColorGlobal}
            className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded font-semibold border border-gray-600"
          >
            Fill All
          </button>
          <button
            onClick={() => setSelectedKeys(new Set())}
            className="px-4 py-2 text-gray-400 hover:text-white"
          >
            Clear
          </button>
        </div>

        <div className="ml-auto text-sm text-gray-500 flex items-center gap-2">
          <MousePointer2 size={16} />
          <span>Lasso Select Supported</span>
        </div>
      </div>

      <div className="flex-1 flex justify-center items-center bg-zinc-950 rounded-xl border border-gray-700 p-8 overflow-auto select-none">
        <svg
          ref={svgRef}
          width={17 * UNIT}
          height={7 * UNIT}
          className="border-2 border-zinc-800 rounded-xl bg-black shadow-2xl"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        >
          {/* Keys */}
          {KEYS.map(k => {
            const isSelected = selectedKeys.has(k.id);
            const currColor = keyColors[k.id] || '#222222';

            return (
              <g
                key={k.id}
                transform={`translate(${k.x * UNIT}, ${k.y * UNIT})`}
                onClick={(e) => handleKeyClick(k.id, e)}
                className="cursor-pointer hover:brightness-125 transition duration-75"
              >
                <rect
                  x={GAP / 2} y={GAP / 2}
                  width={k.w * UNIT - GAP}
                  height={UNIT - GAP}
                  rx={4} ry={4}
                  fill={currColor}
                  stroke={isSelected ? 'white' : 'transparent'}
                  strokeWidth={2}
                />
                <text
                  x={k.w * UNIT / 2}
                  y={UNIT / 2}
                  dy={4}
                  textAnchor="middle"
                  fill={isSelected ? 'white' : '#888'}
                  fontSize={10}
                  fontWeight="bold"
                  pointerEvents="none"
                >
                  {k.label}
                </text>
              </g>
            );
          })}

          {/* Lasso Rect */}
          {lassoStart && lassoCurrent && (
            <rect
              x={Math.min(lassoStart.x, lassoCurrent.x)}
              y={Math.min(lassoStart.y, lassoCurrent.y)}
              width={Math.abs(lassoCurrent.x - lassoStart.x)}
              height={Math.abs(lassoCurrent.y - lassoStart.y)}
              fill="rgba(59, 130, 246, 0.2)"
              stroke="#3b82f6"
              strokeWidth={1}
              strokeDasharray="4"
            />
          )}
        </svg>
      </div>
    </div>
  );
};

export default AuraPage;
