import React, { useState } from 'react';
import { Plus, Users, X } from 'lucide-react';
import { useZoom } from '../../../store/ZoomContext';
import { ZoomDialog } from '../../common/ZoomDialog';

export const PollsModal: React.FC = () => {
  const {
    activeModal,
    setActiveModal,
    polls,
    addPoll,
    launchPoll,
    votePoll,
    simulatePollVotes,
    endPoll,
    sharePollResults,
  } = useZoom();

  const [creating, setCreating] = useState(false);
  const [question, setQuestion] = useState('');
  const [opt1, setOpt1] = useState('');
  const [opt2, setOpt2] = useState('');
  const [opt3, setOpt3] = useState('');

  return (
    <ZoomDialog
      open={activeModal === 'polls'}
      onClose={() => setActiveModal(null)}
      titleId="polls-modal-title"
      width={540}
    >
      <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14, maxHeight: '85vh' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 id="polls-modal-title" style={{ margin: 0, fontSize: 18 }}>
            Polls / Quizzes
          </h2>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <button
              type="button"
              className="zm-btn-secondary"
              style={{ height: 28, padding: '0 10px', fontSize: 12 }}
              onClick={() => setCreating((v) => !v)}
            >
              <Plus size={13} />
              <span>{creating ? 'Cancel' : 'Create Poll'}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveModal(null)}
              style={{ border: 'none', background: 'transparent', color: 'var(--zm-text-neutral)' }}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {creating && (
          <div style={{ padding: 14, borderRadius: 10, background: 'var(--zm-fill-subtler-neutral)', display: 'flex', flexDirection: 'column', gap: 8 }}>
            <input className="zm-input" placeholder="Question..." value={question} onChange={(e) => setQuestion(e.target.value)} />
            <input className="zm-input" placeholder="Option 1" value={opt1} onChange={(e) => setOpt1(e.target.value)} />
            <input className="zm-input" placeholder="Option 2" value={opt2} onChange={(e) => setOpt2(e.target.value)} />
            <input className="zm-input" placeholder="Option 3 (optional)" value={opt3} onChange={(e) => setOpt3(e.target.value)} />
            <button
              type="button"
              className="zm-btn-primary"
              onClick={() => {
                if (!question.trim() || !opt1.trim() || !opt2.trim()) return;
                const opts = [opt1, opt2, opt3]
                  .filter((x) => x.trim())
                  .map((text, idx) => ({ id: `o-${Date.now()}-${idx}`, text: text.trim(), votes: 0 }));
                addPoll({
                  title: question.trim().slice(0, 32),
                  question: question.trim(),
                  status: 'draft',
                  options: opts,
                  resultsShared: false,
                });
                setCreating(false);
                setQuestion('');
                setOpt1('');
                setOpt2('');
                setOpt3('');
              }}
            >
              Save Poll
            </button>
          </div>
        )}

        <div className="zm-scroll" style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 14 }}>
          {polls.map((poll) => {
            const totalVotes = poll.options.reduce((a, b) => a + b.votes, 0);
            return (
              <div
                key={poll.id}
                style={{
                  padding: 16,
                  borderRadius: 12,
                  border: '1px solid var(--zm-border-subtle-neutral)',
                  background: 'var(--zm-surface-card)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <span style={{ fontSize: 11.5, fontWeight: 700, textTransform: 'uppercase', color: poll.status === 'active' ? '#268543' : 'var(--zm-text-neutral)' }}>
                    {poll.status} · {totalVotes} votes
                  </span>
                </div>
                <div style={{ fontWeight: 600, fontSize: 14.5, marginBottom: 12 }}>{poll.question}</div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {poll.options.map((opt) => {
                    const pct = totalVotes > 0 ? Math.round((opt.votes / totalVotes) * 100) : 0;
                    const chosen = poll.myVoteOptionId === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={poll.status !== 'active'}
                        onClick={() => votePoll(poll.id, opt.id, true)}
                        style={{
                          position: 'relative',
                          overflow: 'hidden',
                          padding: '9px 12px',
                          borderRadius: 8,
                          border: chosen ? '1.5px solid #0E72ED' : '1px solid var(--zm-border-subtle-neutral)',
                          background: 'var(--zm-fill-subtler-neutral)',
                          color: 'var(--zm-text-stronger)',
                          textAlign: 'left',
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontSize: 13,
                        }}
                      >
                        <span
                          style={{
                            position: 'absolute',
                            left: 0,
                            top: 0,
                            bottom: 0,
                            width: `${pct}%`,
                            background: 'rgba(14, 114, 237, 0.16)',
                            transition: 'width 240ms ease',
                          }}
                        />
                        <span style={{ position: 'relative', fontWeight: chosen ? 600 : 400 }}>
                          {opt.text}
                        </span>
                        <span style={{ position: 'relative', fontWeight: 600 }}>
                          {opt.votes} ({pct}%)
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
                  {poll.status === 'draft' && (
                    <button type="button" className="zm-btn-primary" style={{ height: 30 }} onClick={() => launchPoll(poll.id)}>
                      Launch Poll
                    </button>
                  )}
                  {poll.status === 'active' && (
                    <>
                      <button type="button" className="zm-btn-secondary" style={{ height: 30 }} onClick={() => simulatePollVotes(poll.id)}>
                        <Users size={13} />
                        <span>Simulate Participant Votes</span>
                      </button>
                      <button type="button" className="zm-btn-danger" style={{ height: 30 }} onClick={() => endPoll(poll.id)}>
                        End Poll
                      </button>
                    </>
                  )}
                  {poll.status === 'ended' && (
                    <button
                      type="button"
                      className="zm-btn-primary"
                      style={{ height: 30 }}
                      onClick={() => sharePollResults(poll.id, !poll.resultsShared)}
                    >
                      {poll.resultsShared ? 'Stop Sharing Results' : 'Share Results'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </ZoomDialog>
  );
};
