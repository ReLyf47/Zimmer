import React, { useState } from 'react';
import { Send, X } from 'lucide-react';
import { useZoom } from '../../../store/ZoomContext';
import { ZoomDialog } from '../../common/ZoomDialog';

export const BreakoutRoomsModal: React.FC = () => {
  const {
    activeModal,
    setActiveModal,
    breakoutRooms,
    breakoutOpen,
    currentBreakoutRoomId,
    setCurrentBreakoutRoomId,
    createBreakoutRooms,
    assignParticipantToBreakout,
    openAllBreakoutRooms,
    closeAllBreakoutRooms,
    broadcastBreakoutMessage,
    participants,
  } = useZoom();

  const [roomCount, setRoomCount] = useState(2);
  const [broadcastText, setBroadcastText] = useState('');

  const nonHost = participants.filter((p) => !p.isMe && !p.inWaitingRoom);

  return (
    <ZoomDialog
      open={activeModal === 'breakout'}
      onClose={() => setActiveModal(null)}
      titleId="breakout-rooms-title"
      width={620}
    >
      <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14, maxHeight: '85vh' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 id="breakout-rooms-title" style={{ margin: 0, fontSize: 18 }}>
            Breakout Rooms {breakoutOpen ? '(In Progress)' : ''}
          </h2>
          <button
            type="button"
            onClick={() => setActiveModal(null)}
            style={{ border: 'none', background: 'transparent', color: 'var(--zm-text-neutral)' }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Create / Recreate Bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: 10,
            borderRadius: 10,
            background: 'var(--zm-fill-subtler-neutral)',
            fontSize: 13,
          }}
        >
          <span>Create</span>
          <input
            type="number"
            min={1}
            max={20}
            value={roomCount}
            onChange={(e) => setRoomCount(Number(e.target.value))}
            className="zm-input"
            style={{ width: 64, height: 30 }}
          />
          <span>rooms</span>
          <button
            type="button"
            className="zm-btn-secondary"
            style={{ height: 30 }}
            onClick={() => createBreakoutRooms(roomCount, true)}
          >
            Auto-Assign
          </button>
          <button
            type="button"
            className="zm-btn-secondary"
            style={{ height: 30 }}
            onClick={() => createBreakoutRooms(roomCount, false)}
          >
            Assign Manually
          </button>
        </div>

        {/* Room List */}
        <div className="zm-scroll" style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 10 }}>
          {breakoutRooms.map((room) => {
            const members = nonHost.filter((p) => p.breakoutRoomId === room.id);
            const isHere = currentBreakoutRoomId === room.id;
            return (
              <div
                key={room.id}
                style={{
                  borderRadius: 10,
                  border: '1px solid var(--zm-border-subtle-neutral)',
                  padding: 12,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <strong>
                    {room.name} ({members.length})
                  </strong>
                  {breakoutOpen && (
                    <button
                      type="button"
                      className={isHere ? 'zm-btn-secondary' : 'zm-btn-primary'}
                      style={{ height: 26, padding: '0 10px', fontSize: 12 }}
                      onClick={() => {
                        setCurrentBreakoutRoomId(isHere ? null : room.id);
                        setActiveModal(null);
                      }}
                    >
                      {isHere ? 'Leave Room' : 'Join'}
                    </button>
                  )}
                </div>

                {members.length === 0 ? (
                  <div style={{ fontSize: 12, color: 'var(--zm-text-neutral)' }}>No participants assigned</div>
                ) : (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {members.map((m) => (
                      <div
                        key={m.id}
                        style={{
                          padding: '4px 8px',
                          borderRadius: 999,
                          background: 'var(--zm-fill-subtle-neutral)',
                          fontSize: 12,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                        }}
                      >
                        <span>{m.name}</span>
                        <select
                          aria-label={`Move ${m.name}`}
                          value={m.breakoutRoomId || ''}
                          onChange={(e) =>
                            assignParticipantToBreakout(m.id, e.target.value || null)
                          }
                          style={{ fontSize: 11, border: 'none', background: 'transparent', color: 'var(--zm-text-primary)' }}
                        >
                          <option value="">Unassign</option>
                          {breakoutRooms.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {/* Unassigned */}
          {nonHost.some((p) => !p.breakoutRoomId) && (
            <div style={{ padding: 10, borderRadius: 10, border: '1px dashed var(--zm-border-neutral)' }}>
              <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 6 }}>
                Unassigned ({nonHost.filter((p) => !p.breakoutRoomId).length})
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {nonHost
                  .filter((p) => !p.breakoutRoomId)
                  .map((p) => (
                    <div key={p.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, padding: '3px 8px', borderRadius: 999, background: 'var(--zm-fill-subtler-neutral)' }}>
                      <span>{p.name}</span>
                      <select
                        value=""
                        onChange={(e) => assignParticipantToBreakout(p.id, e.target.value || null)}
                        style={{ fontSize: 11, border: 'none', background: 'transparent', color: 'var(--zm-text-primary)' }}
                      >
                        <option value="">Assign...</option>
                        {breakoutRooms.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>

        {/* Broadcast & Open/Close */}
        {breakoutOpen && (
          <div style={{ display: 'flex', gap: 6 }}>
            <input
              className="zm-input"
              placeholder="Broadcast a message to all rooms..."
              value={broadcastText}
              onChange={(e) => setBroadcastText(e.target.value)}
            />
            <button
              type="button"
              className="zm-btn-primary"
              onClick={() => {
                if (!broadcastText.trim()) return;
                broadcastBreakoutMessage(broadcastText.trim());
                setBroadcastText('');
              }}
            >
              <Send size={13} />
              <span>Broadcast</span>
            </button>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          {breakoutOpen ? (
            <button type="button" className="zm-btn-danger" onClick={closeAllBreakoutRooms}>
              Close All Rooms
            </button>
          ) : (
            <button type="button" className="zm-btn-primary" onClick={openAllBreakoutRooms}>
              Open All Rooms
            </button>
          )}
        </div>
      </div>
    </ZoomDialog>
  );
};
