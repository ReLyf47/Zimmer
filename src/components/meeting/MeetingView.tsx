import React, { useState } from 'react';
import { useZoom } from '../../store/ZoomContext';
import { Participant } from '../../types/zoom';
import { MeetingBottomBar } from './MeetingBottomBar';
import { MeetingTopBar } from './MeetingTopBar';
import { VideoStage } from './VideoStage';
import { AICompanionPanel } from './panels/AICompanionPanel';
import { MeetingChatPanel } from './panels/MeetingChatPanel';
import { MeetingNotesDocsPanel } from './panels/MeetingNotesDocsPanel';
import { ParticipantsPanel } from './panels/ParticipantsPanel';
import { TranscriptPanel } from './panels/TranscriptPanel';

export const MeetingView: React.FC = () => {
  const {
    sidePanel,
    floatingReactions,
    captionsEnabled,
    captions,
    settings,
    breakoutBroadcast,
    setSidePanel,
  } = useZoom();

  const [quickChatSenderId, setQuickChatSenderId] = useState<string | null>(null);

  const handleQuickChatAs = (p: Participant) => {
    setQuickChatSenderId(p.id);
    setSidePanel('chat');
  };

  const latestCaption = captions[captions.length - 1];
  const captionFontPx =
    settings.captionsFontSize === 'small' ? 13 : settings.captionsFontSize === 'large' ? 18 : 15;

  return (
    <div className="zm-meeting-stage">
      <div style={{ flex: 1, display: 'flex', minHeight: 0, position: 'relative' }}>
        {/* Video Stage Area */}
        <div style={{ flex: 1, position: 'relative', display: 'flex', flexDirection: 'column', minWidth: 0 }}>
          <MeetingTopBar />

          {breakoutBroadcast && (
            <div
              style={{
                position: 'absolute',
                top: 46,
                left: '50%',
                transform: 'translateX(-50%)',
                zIndex: 30,
                padding: '8px 16px',
                borderRadius: 10,
                background: 'rgba(14, 114, 237, 0.92)',
                color: '#fff',
                fontSize: 13,
                fontWeight: 600,
                boxShadow: '0 8px 24px rgba(0,0,0,0.35)',
              }}
            >
              Broadcast from Host: {breakoutBroadcast}
            </div>
          )}

          <VideoStage onQuickChatAs={handleQuickChatAs} />

          {/* Floating Emoji Reactions (/qml/MeetingFloatReactionPanel.qml) */}
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              pointerEvents: 'none',
              overflow: 'hidden',
              zIndex: 24,
            }}
          >
            {floatingReactions.map((fr) => (
              <div
                key={fr.id}
                className="zm-float-reaction"
                style={{
                  position: 'absolute',
                  bottom: 16,
                  left: `${fr.xPercent}%`,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                }}
              >
                <span style={{ fontSize: 34, filter: 'drop-shadow(0 3px 8px rgba(0,0,0,0.45))' }}>
                  {fr.emoji}
                </span>
                <span
                  style={{
                    fontSize: 10.5,
                    padding: '1px 6px',
                    borderRadius: 999,
                    background: 'rgba(0,0,0,0.65)',
                    color: '#fff',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {fr.senderName}
                </span>
              </div>
            ))}
          </div>

          {/* Live Captions Overlay */}
          {captionsEnabled && (
            <div
              style={{
                position: 'absolute',
                bottom: 14,
                left: '50%',
                transform: 'translateX(-50%)',
                maxWidth: '75%',
                padding: '8px 14px',
                borderRadius: 8,
                background: 'rgba(0, 0, 0, 0.78)',
                color: '#FFFFFF',
                fontSize: captionFontPx,
                lineHeight: 1.4,
                zIndex: 23,
                textAlign: 'center',
                boxShadow: '0 4px 16px rgba(0,0,0,0.4)',
              }}
            >
              {latestCaption ? (
                <>
                  <strong style={{ color: '#4793F1' }}>{latestCaption.speakerName}: </strong>
                  <span>{latestCaption.text}</span>
                </>
              ) : (
                <span style={{ opacity: 0.75 }}>
                  Live captions enabled — turn on speaking simulation or add lines in Full Transcript.
                </span>
              )}
            </div>
          )}
        </div>

        {/* Right Docked 340px Side Panel */}
        {sidePanel && (
          <aside
            style={{
              width: 340,
              minWidth: 320,
              background: 'var(--zm-bg-default)',
              color: 'var(--zm-text-stronger)',
              borderLeft: '1px solid var(--zm-border-subtle-neutral)',
              display: 'flex',
              flexDirection: 'column',
              minHeight: 0,
              zIndex: 24,
            }}
          >
            {sidePanel === 'participants' && <ParticipantsPanel />}
            {sidePanel === 'chat' && (
              <MeetingChatPanel initialSenderId={quickChatSenderId} />
            )}
            {sidePanel === 'ai-companion' && <AICompanionPanel />}
            {sidePanel === 'transcript' && <TranscriptPanel />}
            {(sidePanel === 'notes' || sidePanel === 'docs' || sidePanel === 'apps') && (
              <MeetingNotesDocsPanel mode={sidePanel} />
            )}
          </aside>
        )}
      </div>

      <MeetingBottomBar />
    </div>
  );
};
