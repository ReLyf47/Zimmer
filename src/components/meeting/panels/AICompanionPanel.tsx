import React, { useState } from 'react';
import { Send, Sparkles, X } from 'lucide-react';
import { useZoom } from '../../../store/ZoomContext';

export const AICompanionPanel: React.FC = () => {
  const { participants, meetingChat, captions, meetingInfo, setSidePanel } = useZoom();
  const [summaryOn, setSummaryOn] = useState(true);
  const [prompt, setPrompt] = useState('');
  const [qa, setQa] = useState<{ q: string; a: string }[]>([
    {
      q: 'Catch me up on the meeting so far',
      a: `Currently ${participants.filter((p) => !p.inWaitingRoom).length} participants are in "${meetingInfo.topic}". ${meetingChat.length} chat messages and ${captions.length} transcript lines recorded.`,
    },
  ]);

  const ask = (qText: string) => {
    const q = qText.trim();
    if (!q) return;
    const active = participants.filter((p) => !p.inWaitingRoom);
    const onCam = active.filter((p) => p.cameraOn).length;
    const offCam = active.length - onCam;
    const speakers = active.filter((p) => p.speaking).map((p) => p.name);
    let answer = `In "${meetingInfo.topic}", there are ${active.length} active participants (${onCam} On-Cam, ${offCam} Off-Cam).`;
    if (q.toLowerCase().includes('action')) {
      answer = `Suggested Action Items:\n1. Finalize theme sign-off (${speakers[0] || active[0]?.name}).\n2. Share meeting notes and whiteboard snapshot with team.`;
    } else if (q.toLowerCase().includes('who') || q.toLowerCase().includes('spoke')) {
      answer = speakers.length
        ? `Active speakers right now: ${speakers.join(', ')}.`
        : `No one is actively speaking at this moment.`;
    } else if (meetingChat.length > 0) {
      const last = meetingChat[meetingChat.length - 1];
      answer += ` Latest chat from ${last.senderName}: "${last.text}"`;
    }
    setQa((prev) => [...prev, { q, a: answer }]);
    setPrompt('');
  };

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <div
        style={{
          height: 46,
          padding: '0 14px',
          borderBottom: '1px solid var(--zm-border-subtle-neutral)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          <Sparkles size={15} color="#0E72ED" />
          <strong style={{ fontSize: 14 }}>AI Companion</strong>
        </div>
        <button
          type="button"
          onClick={() => setSidePanel(null)}
          style={{ border: 'none', background: 'transparent', color: 'var(--zm-text-neutral)', padding: 4 }}
        >
          <X size={16} />
        </button>
      </div>

      <div style={{ padding: '10px 14px', borderBottom: '1px solid var(--zm-border-subtle-neutral)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 12.5, fontWeight: 500 }}>Meeting Summary</span>
        <button
          type="button"
          onClick={() => setSummaryOn((v) => !v)}
          className={summaryOn ? 'zm-btn-primary' : 'zm-btn-secondary'}
          style={{ height: 26, padding: '0 10px', fontSize: 11.5 }}
        >
          {summaryOn ? 'Active' : 'Start Summary'}
        </button>
      </div>

      <div className="zm-scroll" style={{ flex: 1, padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {['Catch me up', 'List action items', 'Who is speaking?'].map((qp) => (
            <button
              key={qp}
              type="button"
              className="zm-btn-secondary"
              style={{ height: 26, padding: '0 9px', fontSize: 11.5, borderRadius: 999 }}
              onClick={() => ask(qp)}
            >
              {qp}
            </button>
          ))}
        </div>

        {qa.map((item, idx) => (
          <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div
              style={{
                alignSelf: 'flex-end',
                padding: '7px 11px',
                borderRadius: 10,
                background: '#0E72ED',
                color: '#fff',
                fontSize: 12.5,
              }}
            >
              {item.q}
            </div>
            <div
              style={{
                padding: '9px 11px',
                borderRadius: 10,
                background: 'var(--zm-fill-subtler-neutral)',
                fontSize: 12.5,
                lineHeight: 1.45,
                whiteSpace: 'pre-wrap',
              }}
            >
              {item.a}
            </div>
          </div>
        ))}
      </div>

      <div style={{ padding: 10, borderTop: '1px solid var(--zm-border-subtle-neutral)', display: 'flex', gap: 6 }}>
        <input
          className="zm-input"
          placeholder="Ask AI Companion..."
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') ask(prompt);
          }}
        />
        <button
          type="button"
          className="zm-btn-primary"
          style={{ padding: '0 10px' }}
          onClick={() => ask(prompt)}
        >
          <Send size={14} />
        </button>
      </div>
    </div>
  );
};
