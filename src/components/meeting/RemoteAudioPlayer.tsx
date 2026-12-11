import React, { useEffect, useRef } from 'react';
import { useZoom } from '../../store/ZoomContext';
import { applyAudioSink } from '../../utils/mediaDevices';

interface PeerAudioUnitProps {
  peerId: string;
  stream: MediaStream;
  speakerId: string;
  onSpeakingChange: (peerId: string, speaking: boolean) => void;
}

const PeerAudioUnit: React.FC<PeerAudioUnitProps> = ({
  peerId,
  stream,
  speakerId,
  onSpeakingChange,
}) => {
  const audioRef = useRef<HTMLAudioElement>(null);
  const lastTrackIdsRef = useRef<string>('');

  const audioTrackIds = stream
    .getAudioTracks()
    .map((t) => t.id)
    .sort()
    .join(',');

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    if (!audioTrackIds) {
      if (el.srcObject) el.srcObject = null;
      lastTrackIdsRef.current = '';
      return;
    }
    if (lastTrackIdsRef.current !== audioTrackIds) {
      lastTrackIdsRef.current = audioTrackIds;
      el.srcObject = new MediaStream(stream.getAudioTracks());
      el.play().catch(() => {});
    }
  }, [stream, audioTrackIds]);

  useEffect(() => {
    void applyAudioSink(audioRef.current, speakerId);
  }, [speakerId, audioTrackIds]);

  useEffect(() => {
    if (!audioTrackIds) {
      onSpeakingChange(peerId, false);
      return;
    }
    let ctx: AudioContext | null = null;
    let timer = 0;
    try {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return;
      ctx = new Ctx();
      const audioOnlyStream = new MediaStream(stream.getAudioTracks());
      const src = ctx.createMediaStreamSource(audioOnlyStream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      src.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      timer = window.setInterval(() => {
        analyser.getByteFrequencyData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) sum += data[i];
        const avg = sum / data.length / 255;
        onSpeakingChange(peerId, avg > 0.045);
      }, 130);
    } catch {
      // ignore if AudioContext cannot attach
    }
    return () => {
      if (timer) window.clearInterval(timer);
      onSpeakingChange(peerId, false);
      ctx?.close().catch(() => {});
    };
  }, [peerId, stream, audioTrackIds, onSpeakingChange]);

  return <audio ref={audioRef} autoPlay playsInline style={{ display: 'none' }} />;
};

export const RemoteAudioPlayer: React.FC = () => {
  const { inMeeting, remoteStreams, settings, setRemoteSpeaking } = useZoom();

  if (!inMeeting) return null;

  return (
    <div aria-hidden="true" style={{ display: 'none' }}>
      {Object.entries(remoteStreams).map(([peerId, stream]) => (
        <PeerAudioUnit
          key={peerId}
          peerId={peerId}
          stream={stream}
          speakerId={settings.selectedSpeakerId}
          onSpeakingChange={setRemoteSpeaking}
        />
      ))}
    </div>
  );
};
