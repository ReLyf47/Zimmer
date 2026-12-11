import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Circle,
  Download,
  Eraser,
  Highlighter,
  Pen,
  Square,
  StickyNote,
  Trash2,
  Undo2,
} from 'lucide-react';
import { useZoom } from '../../store/ZoomContext';

type Tool = 'pen' | 'highlighter' | 'rect' | 'circle' | 'arrow' | 'sticky' | 'eraser';

interface Stroke {
  tool: Tool;
  color: string;
  size: number;
  points: { x: number; y: number }[];
  text?: string;
}

const COLORS = ['#131619', '#0E72ED', '#E8173D', '#268543', '#F59E0B', '#9053C2'];

export const WhiteboardsView: React.FC<{ embedded?: boolean }> = ({ embedded = false }) => {
  const { startWhiteboardShare, inMeeting, startNewMeeting } = useZoom();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [tool, setTool] = useState<Tool>('pen');
  const [color, setColor] = useState('#0E72ED');
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const activeStroke = useRef<Stroke | null>(null);
  const drawing = useRef(false);

  const redraw = (list: Stroke[]) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle dot grid like Zoom Whiteboard
    ctx.fillStyle = '#E5E7EB';
    for (let gx = 24; gx < canvas.width; gx += 28) {
      for (let gy = 24; gy < canvas.height; gy += 28) {
        ctx.fillRect(gx, gy, 2, 2);
      }
    }

    for (const s of list) {
      if (s.points.length === 0) continue;
      ctx.save();
      ctx.strokeStyle = s.tool === 'eraser' ? '#FFFFFF' : s.color;
      ctx.fillStyle = s.color;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = s.tool === 'highlighter' ? 14 : s.tool === 'eraser' ? 22 : s.size;
      if (s.tool === 'highlighter') ctx.globalAlpha = 0.32;

      const p0 = s.points[0];
      const p1 = s.points[s.points.length - 1];

      if (s.tool === 'pen' || s.tool === 'highlighter' || s.tool === 'eraser') {
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        for (let i = 1; i < s.points.length; i++) {
          ctx.lineTo(s.points[i].x, s.points[i].y);
        }
        ctx.stroke();
      } else if (s.tool === 'rect') {
        ctx.strokeRect(p0.x, p0.y, p1.x - p0.x, p1.y - p0.y);
      } else if (s.tool === 'circle') {
        const rx = Math.abs(p1.x - p0.x) / 2;
        const ry = Math.abs(p1.y - p0.y) / 2;
        ctx.beginPath();
        ctx.ellipse((p0.x + p1.x) / 2, (p0.y + p1.y) / 2, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (s.tool === 'arrow') {
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
        const ang = Math.atan2(p1.y - p0.y, p1.x - p0.x);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p1.x - 14 * Math.cos(ang - 0.45), p1.y - 14 * Math.sin(ang - 0.45));
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p1.x - 14 * Math.cos(ang + 0.45), p1.y - 14 * Math.sin(ang + 0.45));
        ctx.stroke();
      } else if (s.tool === 'sticky') {
        ctx.fillStyle = '#FEF08A';
        ctx.shadowColor = 'rgba(0,0,0,0.15)';
        ctx.shadowBlur = 8;
        ctx.fillRect(p0.x, p0.y, 150, 110);
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#1F2937';
        ctx.font = '13px sans-serif';
        ctx.fillText(s.text || 'Sticky Note', p0.x + 12, p0.y + 28, 126);
      }
      ctx.restore();
    }
  };

  useEffect(() => {
    redraw(strokes);
  }, [strokes]);

  const getPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const scaleX = e.currentTarget.width / rect.width;
    const scaleY = e.currentTarget.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0, background: '#F7F9FA', color: '#131619' }}>
      {/* Top Bar */}
      <div
        style={{
          padding: '8px 14px',
          background: '#FFFFFF',
          borderBottom: '1px solid #DFE3E8',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {(
            [
              ['pen', <Pen size={15} key="p" />, 'Pen'],
              ['highlighter', <Highlighter size={15} key="h" />, 'Highlighter'],
              ['rect', <Square size={15} key="r" />, 'Rectangle'],
              ['circle', <Circle size={15} key="c" />, 'Circle'],
              ['arrow', <ArrowUpRight size={15} key="a" />, 'Arrow'],
              ['sticky', <StickyNote size={15} key="s" />, 'Sticky Note'],
              ['eraser', <Eraser size={15} key="e" />, 'Eraser'],
            ] as const
          ).map(([id, icon, tip]) => (
            <button
              key={id}
              type="button"
              title={tip}
              onClick={() => setTool(id)}
              style={{
                width: 34,
                height: 32,
                borderRadius: 8,
                border: '1px solid',
                borderColor: tool === id ? '#0E72ED' : 'transparent',
                background: tool === id ? '#E7F1FD' : 'transparent',
                color: tool === id ? '#0E72ED' : '#323539',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {icon}
            </button>
          ))}

          <div style={{ width: 1, height: 22, background: '#DFE3E8', margin: '0 4px' }} />

          {COLORS.map((c) => (
            <button
              key={c}
              type="button"
              aria-label={`Color ${c}`}
              onClick={() => setColor(c)}
              style={{
                width: 20,
                height: 20,
                borderRadius: '50%',
                border: color === c ? '2px solid #0E72ED' : '1px solid rgba(0,0,0,0.2)',
                background: c,
              }}
            />
          ))}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            type="button"
            className="zm-btn-secondary"
            style={{ height: 30, padding: '0 10px' }}
            onClick={() => setStrokes((s) => s.slice(0, -1))}
          >
            <Undo2 size={14} />
            <span>Undo</span>
          </button>
          <button
            type="button"
            className="zm-btn-secondary"
            style={{ height: 30, padding: '0 10px' }}
            onClick={() => setStrokes([])}
          >
            <Trash2 size={14} />
            <span>Clear</span>
          </button>
          <button
            type="button"
            className="zm-btn-secondary"
            style={{ height: 30, padding: '0 10px' }}
            onClick={() => {
              const url = canvasRef.current?.toDataURL('image/png');
              if (!url) return;
              const a = document.createElement('a');
              a.href = url;
              a.download = 'zoom-whiteboard.png';
              a.click();
            }}
          >
            <Download size={14} />
            <span>PNG</span>
          </button>
          {!embedded && (
            <button
              type="button"
              className="zm-btn-primary"
              style={{ height: 30, padding: '0 12px' }}
              onClick={() => {
                if (!inMeeting) startNewMeeting({ topic: 'Whiteboard Session' });
                startWhiteboardShare();
              }}
            >
              Open in Meeting
            </button>
          )}
        </div>
      </div>

      {/* Canvas */}
      <div style={{ flex: 1, padding: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
        <canvas
          ref={canvasRef}
          width={1280}
          height={720}
          style={{
            width: '100%',
            height: '100%',
            maxWidth: '100%',
            maxHeight: '100%',
            objectFit: 'contain',
            borderRadius: 10,
            boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
            background: '#FFFFFF',
            cursor: 'crosshair',
          }}
          onPointerDown={(e) => {
            const pt = getPos(e);
            if (tool === 'sticky') {
              const text = window.prompt('Sticky note text:', 'Key takeaway') ?? 'Key takeaway';
              setStrokes((prev) => [...prev, { tool: 'sticky', color, size: 3, points: [pt], text }]);
              return;
            }
            drawing.current = true;
            activeStroke.current = { tool, color, size: 3, points: [pt] };
          }}
          onPointerMove={(e) => {
            if (!drawing.current || !activeStroke.current) return;
            const pt = getPos(e);
            activeStroke.current.points.push(pt);
            redraw([...strokes, activeStroke.current]);
          }}
          onPointerUp={() => {
            if (!drawing.current || !activeStroke.current) return;
            drawing.current = false;
            const finished = activeStroke.current;
            activeStroke.current = null;
            setStrokes((prev) => [...prev, finished]);
          }}
        />
      </div>
    </div>
  );
};
