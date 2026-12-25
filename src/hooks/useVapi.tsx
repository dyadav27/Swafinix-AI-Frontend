import { useCallback, useEffect, useRef, useState } from 'react';
import Vapi from '@vapi-ai/web';

interface VapiConfig {
  publicKey: string;
  assistantId: string;
  baseUrl?: string;
}

type Turn = { role: 'user' | 'assistant'; content: string };
type Phase = 'idle' | 'connecting' | 'active';

export const useVapi = ({ publicKey, assistantId, baseUrl }: VapiConfig) => {
  const current = useRef<Vapi | null>(null);
  const [phase, setPhase] = useState<Phase>('idle');
  const [error, setError] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<Turn[]>([]);

  const endCall = useCallback(() => {
    const client = current.current;
    current.current = null;
    setPhase('idle');
    client?.stop();
  }, []);

  useEffect(() => () => {
    const client = current.current;
    current.current = null;
    client?.stop();
  }, []);

  const startCall = useCallback(async (onTurns?: (turns: Turn[]) => void) => {
    if (current.current) return;
    if (!publicKey || !assistantId) {
      setError('Voice needs a Vapi public key and assistant ID. You can still type.');
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Voice needs microphone access on HTTPS or localhost.');
      return;
    }
    setPhase('connecting');
    setError(null);
    setChatMessages([]);
    const failure = 'Voice connection failed. Check microphone permission and your connection, then retry.';
    try {
      const client = new Vapi(publicKey, baseUrl || undefined);
      current.current = client;
      const finish = (problem?: string) => {
        if (current.current !== client) return;
        endCall();
        if (problem) setError(problem);
      };
      client.on('call-start', () => {
        if (current.current !== client) return client.stop();
        setPhase('active');
      });
      client.on('call-end', () => finish());
      client.on('error', () => finish(failure));

      // Prefer full snapshots when available. Otherwise append only final speech.

      let turns: Turn[] = [];
      client.on('message', event => {
        if (current.current !== client) return;
        if (event.type === 'conversation-update' && Array.isArray(event.conversation)) {
          const next = event.conversation.filter((item: Turn) =>
            (item.role === 'user' || item.role === 'assistant') &&
            typeof item.content === 'string' && item.content.trim());
          if (!next.length) return;
          if (next.filter((t: Turn) => t.role === "user").length < turns.filter(t => t.role === "user").length) return;
          turns = next.map(({ role, content }: Turn) => ({ role, content }));
        } else if (event.type === 'transcript' && event.transcriptType === 'final'
          && (event.role === 'user' || event.role === 'assistant') && event.transcript?.trim()) {
          const previous = turns[turns.length - 1];
          if (previous?.role === event.role && previous.content.trim() === event.transcript.trim()) return;
          turns = [...turns, { role: event.role, content: event.transcript }];
        } else return;
        setChatMessages(turns);
        onTurns?.(turns);
      });
      const call = await client.start(assistantId);
      if (current.current !== client) client.stop();
      else if (!call) finish(failure);
    } catch {
      endCall();
      setError(failure);
    }
  }, [publicKey, assistantId, baseUrl, endCall]);

  const announce = useCallback((message: string) => { current.current?.say(message); }, []);

  return { startCall, endCall, announce, chatMessages, error,
    isSessionActive: phase === 'active', isLoading: phase === 'connecting' };
};
