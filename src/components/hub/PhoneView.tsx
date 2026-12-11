import React, { useEffect, useState } from 'react';
import {
  Delete,
  Mic,
  MicOff,
  Pause,
  Phone,
  PhoneCall,
  PhoneIncoming,
  PhoneMissed,
  PhoneOff,
  PhoneOutgoing,
  Voicemail,
} from 'lucide-react';
import { useZoom } from '../../store/ZoomContext';
import { playDtmf } from '../../utils/sounds';

const DIAL_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];

export const PhoneView: React.FC = () => {
  const { phoneCalls, addPhoneCall, showToast } = useZoom();
  const [number, setNumber] = useState('');
  const [tab, setTab] = useState<'history' | 'voicemail' | 'sms'>('history');
  const [activeCall, setActiveCall] = useState<{ number: string; muted: boolean; hold: boolean; sec: number } | null>(null);
  const [smsText, setSmsText] = useState('');
  const [smsMessages, setSmsMessages] = useState([
    { id: 's1', from: 'Maya Lin', text: 'Running 3 minutes late, starting Zoom now!', mine: false },
  ]);

  useEffect(() => {
    if (!activeCall) return;
    const id = window.setInterval(() => {
      setActiveCall((c) => (c ? { ...c, sec: c.sec + 1 } : null));
    }, 1000);
    return () => window.clearInterval(id);
  }, [Boolean(activeCall)]);

  const startCall = (targetNum: string) => {
    const clean = targetNum.trim();
    if (!clean) return;
    setActiveCall({ number: clean, muted: false, hold: false, sec: 0 });
  };

  const endCall = () => {
    if (!activeCall) return;
    const mins = Math.floor(activeCall.sec / 60);
    const secs = activeCall.sec % 60;
    addPhoneCall({
      name: activeCall.number,
      number: activeCall.number,
      direction: 'outbound',
      duration: `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`,
      timestamp: 'Just now',
    });
    setActiveCall(null);
  };

  return (
    <div style={{ flex: 1, display: 'flex', minHeight: 0, background: 'var(--zm-bg-default)' }}>
      {/* Left History/Voicemail/SMS */}
      <aside
        style={{
          width: 340,
          borderRight: '1px solid var(--zm-border-subtle-neutral)',
          background: 'var(--zm-bg-neutral)',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <div style={{ display: 'flex', padding: 10, gap: 6, borderBottom: '1px solid var(--zm-border-subtle-neutral)' }}>
          {(
            [
              ['history', 'History'],
              ['voicemail', 'Voicemail (1)'],
              ['sms', 'SMS'],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => setTab(k)}
              style={{
                flex: 1,
                border: 'none',
                borderRadius: 7,
                padding: '7px 8px',
                background: tab === k ? 'var(--zm-fill-subtler-primary)' : 'transparent',
                color: tab === k ? 'var(--zm-text-primary)' : 'var(--zm-text-strong)',
                fontSize: 12.5,
                fontWeight: 600,
              }}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="zm-scroll" style={{ flex: 1, padding: 10 }}>
          {tab === 'history' &&
            phoneCalls.map((c) => (
              <div
                key={c.id}
                style={{
                  padding: '10px 12px',
                  borderRadius: 10,
                  marginBottom: 6,
                  background: 'var(--zm-surface-card)',
                  border: '1px solid var(--zm-border-subtle-neutral)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  {c.direction === 'missed' ? (
                    <PhoneMissed size={16} color="#E8173D" />
                  ) : c.direction === 'inbound' ? (
                    <PhoneIncoming size={16} color="#268543" />
                  ) : (
                    <PhoneOutgoing size={16} color="#0E72ED" />
                  )}
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 13 }}>{c.name}</div>
                    <div style={{ fontSize: 11.5, color: 'var(--zm-text-neutral)' }}>
                      {c.number} · {c.timestamp}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  className="zm-btn-secondary"
                  style={{ height: 28, padding: '0 8px' }}
                  onClick={() => startCall(c.number)}
                  aria-label={`Call ${c.name}`}
                >
                  <Phone size={13} />
                </button>
              </div>
            ))}

          {tab === 'voicemail' && (
            <div
              style={{
                padding: 14,
                borderRadius: 10,
                background: 'var(--zm-surface-card)',
                border: '1px solid var(--zm-border-subtle-neutral)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                <Voicemail size={16} color="#0E72ED" />
                <strong style={{ fontSize: 13 }}>Sofia Patel</strong>
                <span style={{ fontSize: 11, color: 'var(--zm-text-neutral)', marginLeft: 'auto' }}>
                  0:24
                </span>
              </div>
              <p style={{ margin: 0, fontSize: 12.5, color: 'var(--zm-text-strong)' }}>
                &ldquo;Hi! Just checking if we have the 50-person roster ready for the Q4 town hall.&rdquo;
              </p>
            </div>
          )}

          {tab === 'sms' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, height: '100%' }}>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
                {smsMessages.map((s) => (
                  <div
                    key={s.id}
                    style={{
                      alignSelf: s.mine ? 'flex-end' : 'flex-start',
                      maxWidth: '85%',
                      padding: '8px 11px',
                      borderRadius: 10,
                      background: s.mine ? '#0E72ED' : 'var(--zm-fill-subtle-neutral)',
                      color: s.mine ? '#fff' : 'var(--zm-text-stronger)',
                      fontSize: 12.5,
                    }}
                  >
                    {!s.mine && <div style={{ fontSize: 10.5, fontWeight: 600, marginBottom: 2 }}>{s.from}</div>}
                    {s.text}
                  </div>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <input
                  className="zm-input"
                  value={smsText}
                  onChange={(e) => setSmsText(e.target.value)}
                  placeholder="Send SMS..."
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && smsText.trim()) {
                      setSmsMessages((prev) => [...prev, { id: String(Date.now()), from: 'You', text: smsText.trim(), mine: true }]);
                      setSmsText('');
                    }
                  }}
                />
                <button
                  type="button"
                  className="zm-btn-primary"
                  onClick={() => {
                    if (!smsText.trim()) return;
                    setSmsMessages((prev) => [...prev, { id: String(Date.now()), from: 'You', text: smsText.trim(), mine: true }]);
                    setSmsText('');
                  }}
                >
                  Send
                </button>
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Right Dialpad / Active Call */}
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        {activeCall ? (
          <div
            style={{
              width: 320,
              padding: 28,
              borderRadius: 18,
              background: '#131619',
              color: '#ffffff',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 16,
              boxShadow: '0 16px 40px rgba(0,0,0,0.35)',
            }}
          >
            <PhoneCall size={32} color="#23D959" />
            <div style={{ fontSize: 18, fontWeight: 600 }}>{activeCall.number}</div>
            <div style={{ fontSize: 13, color: '#98A0A9' }}>
              {activeCall.hold ? 'On Hold' : 'Connected'} ·{' '}
              {String(Math.floor(activeCall.sec / 60)).padStart(2, '0')}:
              {String(activeCall.sec % 60).padStart(2, '0')}
            </div>
            <div style={{ display: 'flex', gap: 14, marginTop: 8 }}>
              <button
                type="button"
                onClick={() => setActiveCall((c) => (c ? { ...c, muted: !c.muted } : null))}
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: '50%',
                  border: 'none',
                  background: activeCall.muted ? '#E8173D' : '#27282B',
                  color: '#fff',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {activeCall.muted ? <MicOff size={20} /> : <Mic size={20} />}
              </button>
              <button
                type="button"
                onClick={() => setActiveCall((c) => (c ? { ...c, hold: !c.hold } : null))}
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: '50%',
                  border: 'none',
                  background: activeCall.hold ? '#0E72ED' : '#27282B',
                  color: '#fff',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Pause size={20} />
              </button>
              <button
                type="button"
                onClick={endCall}
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: '50%',
                  border: 'none',
                  background: '#E8173D',
                  color: '#fff',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <PhoneOff size={20} />
              </button>
            </div>
          </div>
        ) : (
          <div style={{ width: 280, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              <input
                className="zm-input"
                style={{ height: 42, fontSize: 17, textAlign: 'center', fontWeight: 600 }}
                value={number}
                onChange={(e) => setNumber(e.target.value)}
                placeholder="Enter name or number"
              />
              {number && (
                <button
                  type="button"
                  className="zm-btn-secondary"
                  style={{ height: 42, padding: '0 10px' }}
                  onClick={() => setNumber((n) => n.slice(0, -1))}
                  aria-label="Backspace"
                >
                  <Delete size={16} />
                </button>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
              {DIAL_KEYS.map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => {
                    playDtmf(k);
                    setNumber((n) => n + k);
                  }}
                  style={{
                    height: 54,
                    borderRadius: 12,
                    border: '1px solid var(--zm-border-subtle-neutral)',
                    background: 'var(--zm-fill-subtler-neutral)',
                    color: 'var(--zm-text-stronger)',
                    fontSize: 19,
                    fontWeight: 600,
                  }}
                >
                  {k}
                </button>
              ))}
            </div>

            <button
              type="button"
              className="zm-btn-primary"
              style={{ height: 44, borderRadius: 999, background: '#268543' }}
              onClick={() => {
                if (!number.trim()) showToast('Enter a phone number first');
                else startCall(number);
              }}
            >
              <Phone size={18} />
              <span>Call</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
