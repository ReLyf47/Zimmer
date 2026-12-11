import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, PenTool, Play, Pause, Square } from 'lucide-react';
import { useZoom } from '../../store/ZoomContext';
import { Participant } from '../../types/zoom';
import { ZoomIcon } from '../common/ZoomIcon';
import { WhiteboardsView } from '../hub/WhiteboardsView';
import { VideoTile } from './VideoTile';

function computeOptimalGrid(count: number, stageW: number, stageH: number, gap = 8) {
  if (count <= 0 || stageW <= 0 || stageH <= 0) {
    return { cols: 1, rows: 1, tileW: 320, tileH: 180 };
  }
  let bestCols = 1;
  let bestRows = count;
  let bestArea = 0;
  let bestW = 0;
  let bestH = 0;

  for (let cols = 1; cols <= Math.min(count, 8); cols++) {
    const rows = Math.ceil(count / cols);
    const maxW = (stageW - gap * (cols - 1)) / cols;
    const maxH = (stageH - gap * (rows - 1)) / rows;
    if (maxW <= 0 || maxH <= 0) continue;
    let w = maxW;
    let h = (w * 9) / 16;
    if (h > maxH) {
      h = maxH;
      w = (h * 16) / 9;
    }
    const area = w * h;
    if (area > bestArea) {
      bestArea = area;
      bestCols = cols;
      bestRows = rows;
      bestW = w;
      bestH = h;
    }
  }
  return {
    cols: bestCols,
    rows: bestRows,
    tileW: Math.floor(bestW),
    tileH: Math.floor(bestH),
  };
}

export const VideoStage: React.FC<{ onQuickChatAs?: (p: Participant) => void }> = ({
  onQuickChatAs,
}) => {
  const {
    participants,
    me,
    viewLayout,
    immersiveScene,
    galleryPage,
    setGalleryPage,
    settings,
    shareState,
    localScreenStream,
    remoteScreenStream,
    toggleSharePause,
    toggleAnnotate,
    stopShare,
    setShareSlideIndex,
    breakoutOpen,
    currentBreakoutRoomId,
  } = useZoom();

  const activeScreenStream = localScreenStream || remoteScreenStream;
  const isMyShare = !shareState.sharerId || shareState.sharerId === me?.id;

  const stageRef = useRef<HTMLDivElement>(null);
  const screenVideoRef = useRef<HTMLVideoElement>(null);
  const annotateCanvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const [annotateColor, setAnnotateColor] = useState('#E8173D');
  const [size, setSize] = useState({ w: 960, h: 540 });

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setSize({
          w: Math.max(200, entry.contentRect.width - 28),
          h: Math.max(160, entry.contentRect.height - 64),
        });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const vid = screenVideoRef.current;
    if (vid && activeScreenStream) {
      vid.srcObject = activeScreenStream;
      vid.play().catch(() => {});
    }
  }, [activeScreenStream, shareState.active]);

  // Filter visible participants (Waiting room, Breakout room, Hide self, Hide non-video)
  const visibleParticipants = useMemo(() => {
    let list = participants.filter((p) => !p.inWaitingRoom);
    if (breakoutOpen && currentBreakoutRoomId) {
      list = list.filter((p) => p.isMe || p.breakoutRoomId === currentBreakoutRoomId);
    }
    if (settings.hideSelfView) {
      list = list.filter((p) => !p.isMe);
    }
    if (settings.hideNonVideoParticipants) {
      list = list.filter((p) => p.cameraOn);
    }
    if (list.length === 0 && participants.length > 0) {
      list = [participants[0]];
    }
    // Zoom ordering: Spotlighted -> Pinned -> Hand Raised -> Active Speaker -> Camera On -> Off-Cam
    return [...list].sort((a, b) => {
      if (Boolean(a.spotlighted) !== Boolean(b.spotlighted)) return a.spotlighted ? -1 : 1;
      if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
      if (a.handRaised !== b.handRaised) return a.handRaised ? -1 : 1;
      if (a.speaking !== b.speaking) return a.speaking ? -1 : 1;
      if (a.cameraOn !== b.cameraOn) return a.cameraOn ? -1 : 1;
      return 0;
    });
  }, [
    participants,
    breakoutOpen,
    currentBreakoutRoomId,
    settings.hideSelfView,
    settings.hideNonVideoParticipants,
  ]);

  const perPage = settings.maxGalleryPerPage;
  const totalPages = Math.max(1, Math.ceil(visibleParticipants.length / perPage));
  const safePage = Math.min(galleryPage, totalPages - 1);

  useEffect(() => {
    if (galleryPage !== safePage) setGalleryPage(safePage);
  }, [galleryPage, safePage, setGalleryPage]);

  const pageSlice = useMemo(() => {
    const start = safePage * perPage;
    return visibleParticipants.slice(start, start + perPage);
  }, [visibleParticipants, safePage, perPage]);

  const grid = useMemo(
    () => computeOptimalGrid(pageSlice.length, size.w, size.h, 8),
    [pageSlice.length, size.w, size.h]
  );

  // Screen Sharing View
  if (shareState.active) {
    return (
      <div
        ref={stageRef}
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          padding: '44px 14px 12px',
          gap: 10,
          minHeight: 0,
        }}
      >
        {/* Top Green/Red Sharing Status Pill */}
        <div
          style={{
            alignSelf: 'center',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '5px 12px',
            borderRadius: 8,
            background: '#1E2125',
            border: '1px solid #3B3F44',
            fontSize: 12.5,
            zIndex: 24,
          }}
        >
          <span
            style={{
              padding: '2px 8px',
              borderRadius: 4,
              background: shareState.paused ? '#B36200' : '#268543',
              color: '#fff',
              fontWeight: 600,
              fontSize: 11.5,
            }}
          >
            {shareState.paused
              ? 'Screen sharing is paused'
              : `${shareState.sharerName} is sharing: ${shareState.title}`}
          </span>
          {isMyShare && (
            <>
              <button
                type="button"
                onClick={toggleSharePause}
                style={{ border: 'none', background: 'rgba(255,255,255,0.1)', color: '#fff', borderRadius: 5, padding: '3px 8px', fontSize: 11.5, display: 'inline-flex', alignItems: 'center', gap: 4 }}
              >
                {shareState.paused ? <Play size={12} /> : <Pause size={12} />}
                <span>{shareState.paused ? 'Resume' : 'Pause'}</span>
              </button>
              <button
                type="button"
                onClick={toggleAnnotate}
                style={{
                  border: 'none',
                  background: shareState.annotating ? '#0E72ED' : 'rgba(255,255,255,0.1)',
                  color: '#fff',
                  borderRadius: 5,
                  padding: '3px 8px',
                  fontSize: 11.5,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                <PenTool size={12} />
                <span>Annotate</span>
              </button>
              <button
                type="button"
                onClick={stopShare}
                style={{
                  border: 'none',
                  background: '#E8173D',
                  color: '#fff',
                  borderRadius: 5,
                  padding: '3px 10px',
                  fontSize: 11.5,
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                <Square size={11} />
                <span>Stop Share</span>
              </button>
            </>
          )}
        </div>

        <div style={{ flex: 1, display: 'flex', gap: 10, minHeight: 0 }}>
          {/* Shared Content Canvas */}
          <div
            style={{
              flex: 1,
              position: 'relative',
              borderRadius: 10,
              overflow: 'hidden',
              background: '#0F1114',
              border: '2px solid #268543',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {shareState.mode === 'screen' && activeScreenStream && (
              <video
                ref={screenVideoRef}
                autoPlay
                playsInline
                muted
                style={{ width: '100%', height: '100%', objectFit: 'contain' }}
              />
            )}
            {shareState.mode === 'whiteboard' && <WhiteboardsView embedded />}
            {shareState.mode === 'image' && shareState.mediaUrl && (
              <img
                src={shareState.mediaUrl}
                alt={shareState.title}
                style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
              />
            )}
            {shareState.mode === 'video' && shareState.mediaUrl && (
              <video
                src={shareState.mediaUrl}
                controls
                autoPlay
                loop
                style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
              />
            )}
            {shareState.mode === 'slides' && shareState.slides && (
              <div style={{ width: '100%', height: '100%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <img
                  src={shareState.slides[shareState.slideIndex || 0]}
                  alt={`Slide ${(shareState.slideIndex || 0) + 1}`}
                  style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                />
                <div
                  style={{
                    position: 'absolute',
                    bottom: 12,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '4px 10px',
                    borderRadius: 8,
                    background: 'rgba(0,0,0,0.7)',
                  }}
                >
                  <button
                    type="button"
                    disabled={(shareState.slideIndex || 0) <= 0}
                    onClick={() => setShareSlideIndex((shareState.slideIndex || 0) - 1)}
                    style={{ border: 'none', background: 'transparent', color: '#fff' }}
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <span style={{ fontSize: 12 }}>
                    Slide {(shareState.slideIndex || 0) + 1} / {shareState.slides.length}
                  </span>
                  <button
                    type="button"
                    disabled={(shareState.slideIndex || 0) >= shareState.slides.length - 1}
                    onClick={() => setShareSlideIndex((shareState.slideIndex || 0) + 1)}
                    style={{ border: 'none', background: 'transparent', color: '#fff' }}
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            )}

            {/* Annotation Overlay */}
            {shareState.annotating && (
              <>
                <canvas
                  ref={annotateCanvasRef}
                  width={1280}
                  height={720}
                  style={{
                    position: 'absolute',
                    inset: 0,
                    width: '100%',
                    height: '100%',
                    cursor: 'crosshair',
                    zIndex: 10,
                  }}
                  onPointerDown={(e) => {
                    const c = annotateCanvasRef.current;
                    if (!c) return;
                    const ctx = c.getContext('2d');
                    if (!ctx) return;
                    const r = c.getBoundingClientRect();
                    const x = ((e.clientX - r.left) / r.width) * c.width;
                    const y = ((e.clientY - r.top) / r.height) * c.height;
                    drawingRef.current = true;
                    ctx.strokeStyle = annotateColor;
                    ctx.lineWidth = 4;
                    ctx.lineCap = 'round';
                    ctx.beginPath();
                    ctx.moveTo(x, y);
                  }}
                  onPointerMove={(e) => {
                    if (!drawingRef.current) return;
                    const c = annotateCanvasRef.current;
                    if (!c) return;
                    const ctx = c.getContext('2d');
                    if (!ctx) return;
                    const r = c.getBoundingClientRect();
                    ctx.lineTo(
                      ((e.clientX - r.left) / r.width) * c.width,
                      ((e.clientY - r.top) / r.height) * c.height
                    );
                    ctx.stroke();
                  }}
                  onPointerUp={() => {
                    drawingRef.current = false;
                  }}
                />
                <div
                  style={{
                    position: 'absolute',
                    top: 10,
                    left: '50%',
                    transform: 'translateX(-50%)',
                    zIndex: 12,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '5px 10px',
                    borderRadius: 8,
                    background: '#232528',
                    border: '1px solid #3B3F44',
                  }}
                >
                  {['#E8173D', '#0E72ED', '#23D959', '#F59E0B', '#FFFFFF'].map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setAnnotateColor(c)}
                      style={{
                        width: 16,
                        height: 16,
                        borderRadius: '50%',
                        border: annotateColor === c ? '2px solid #fff' : 'none',
                        background: c,
                      }}
                    />
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      const c = annotateCanvasRef.current;
                      c?.getContext('2d')?.clearRect(0, 0, c.width, c.height);
                    }}
                    style={{
                      border: 'none',
                      borderRadius: 5,
                      padding: '2px 7px',
                      background: 'rgba(255,255,255,0.14)',
                      color: '#fff',
                      fontSize: 11,
                    }}
                  >
                    Clear
                  </button>
                </div>
              </>
            )}
          </div>

          {/* Right Participant Strip */}
          <div
            className="zm-scroll"
            style={{
              width: 210,
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            {visibleParticipants.slice(0, 8).map((p) => (
              <div key={p.id} style={{ width: '100%', aspectRatio: '16 / 9', flexShrink: 0 }}>
                <VideoTile participant={p} compact onSendChatAs={onQuickChatAs} />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Speaker View
  if (viewLayout === 'speaker') {
    const primary = visibleParticipants[0];
    const strip = visibleParticipants.slice(1, 8);
    return (
      <div
        ref={stageRef}
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          padding: '44px 16px 12px',
          gap: 10,
          minHeight: 0,
        }}
      >
        {strip.length > 0 && (
          <div
            className="zm-scroll"
            style={{
              display: 'flex',
              justifyContent: 'center',
              gap: 8,
              height: 108,
              flexShrink: 0,
            }}
          >
            {strip.map((p) => (
              <div key={p.id} style={{ height: '100%', aspectRatio: '16 / 9', flexShrink: 0 }}>
                <VideoTile participant={p} compact onSendChatAs={onQuickChatAs} />
              </div>
            ))}
          </div>
        )}
        <div
          style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: 0,
          }}
        >
          {primary && (
            <div
              style={{
                width: '100%',
                height: '100%',
                maxWidth: 'calc((100vh - 240px) * 16 / 9)',
                aspectRatio: '16 / 9',
              }}
            >
              <VideoTile participant={primary} onSendChatAs={onQuickChatAs} />
            </div>
          )}
        </div>
      </div>
    );
  }

  // Multi-speaker View
  if (viewLayout === 'multi-speaker') {
    const featured = visibleParticipants.slice(0, Math.min(4, visibleParticipants.length));
    const rest = visibleParticipants.slice(featured.length, 16);
    return (
      <div
        ref={stageRef}
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          padding: '44px 16px 12px',
          gap: 10,
          minHeight: 0,
        }}
      >
        <div
          style={{
            flex: 1,
            display: 'grid',
            gridTemplateColumns: `repeat(${featured.length <= 2 ? featured.length : 2}, minmax(0, 1fr))`,
            gap: 10,
            minHeight: 0,
          }}
        >
          {featured.map((p) => (
            <VideoTile key={p.id} participant={p} onSendChatAs={onQuickChatAs} />
          ))}
        </div>
        {rest.length > 0 && (
          <div style={{ display: 'flex', justifyContent: 'center', gap: 8, height: 96, flexShrink: 0 }}>
            {rest.slice(0, 7).map((p) => (
              <div key={p.id} style={{ height: '100%', aspectRatio: '16 / 9' }}>
                <VideoTile participant={p} compact onSendChatAs={onQuickChatAs} />
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Immersive View
  if (viewLayout === 'immersive') {
    const sceneBg =
      immersiveScene === 'auditorium'
        ? 'radial-gradient(circle at 50% 25%, #2D3548 0%, #151923 68%, #0B0D12 100%)'
        : immersiveScene === 'boardroom'
          ? 'linear-gradient(180deg, #2B2520 0%, #1B1612 65%, #3E2A1E 100%)'
          : 'radial-gradient(circle at 50% 60%, #4A2518 0%, #1F120E 70%, #0E0907 100%)';

    const seated = visibleParticipants.slice(0, 12);
    return (
      <div
        ref={stageRef}
        style={{
          flex: 1,
          background: sceneBg,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '48px 24px 20px',
          position: 'relative',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 46,
            fontSize: 12,
            letterSpacing: 1.5,
            textTransform: 'uppercase',
            opacity: 0.55,
          }}
        >
          Immersive Scene · {immersiveScene}
        </div>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: 14,
            maxWidth: 1060,
          }}
        >
          {seated.map((p) => (
            <div key={p.id} style={{ width: 210, aspectRatio: '16 / 9' }}>
              <VideoTile participant={p} compact onSendChatAs={onQuickChatAs} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Default: Gallery View (Dynamic Optimal Grid + Zoom 25/49 Pagination Arrows)
  return (
    <div
      ref={stageRef}
      style={{
        flex: 1,
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '44px 16px 14px',
        minHeight: 0,
      }}
    >
      {totalPages > 1 && safePage > 0 && (
        <button
          type="button"
          aria-label="Previous gallery page"
          onClick={() => setGalleryPage((p) => Math.max(0, p - 1))}
          style={{
            position: 'absolute',
            left: 10,
            zIndex: 18,
            border: 'none',
            background: 'transparent',
            padding: 0,
          }}
        >
          <ZoomIcon src="/zoom-assets/video/pageflip/btn_left_normal.svg" size={42} />
        </button>
      )}

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${grid.cols}, ${grid.tileW}px)`,
          gridAutoRows: `${grid.tileH}px`,
          gap: 8,
          justifyContent: 'center',
          alignContent: 'center',
        }}
      >
        {pageSlice.map((p) => (
          <VideoTile
            key={p.id}
            participant={p}
            width={grid.tileW}
            height={grid.tileH}
            onSendChatAs={onQuickChatAs}
          />
        ))}
      </div>

      {totalPages > 1 && safePage < totalPages - 1 && (
        <button
          type="button"
          aria-label="Next gallery page"
          onClick={() => setGalleryPage((p) => Math.min(totalPages - 1, p + 1))}
          style={{
            position: 'absolute',
            right: 10,
            zIndex: 18,
            border: 'none',
            background: 'transparent',
            padding: 0,
          }}
        >
          <ZoomIcon src="/zoom-assets/video/pageflip/btn_right_normal.svg" size={42} />
        </button>
      )}

      {totalPages > 1 && (
        <div
          style={{
            position: 'absolute',
            bottom: 8,
            padding: '2px 10px',
            borderRadius: 999,
            background: 'rgba(0,0,0,0.55)',
            fontSize: 11.5,
            color: '#DFE3E8',
          }}
        >
          {safePage + 1}/{totalPages} ({visibleParticipants.length} participants)
        </div>
      )}
    </div>
  );
};
