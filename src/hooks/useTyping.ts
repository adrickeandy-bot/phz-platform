import { useEffect, useRef, useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface TypingUser { userId: string; username: string; }

export function useTyping(conversationId: string, userId: string, username: string) {
  const [typingUsers, setTypingUsers] = useState<TypingUser[]>([]);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  useEffect(() => {
    const channel = supabase.channel(`typing-${conversationId}`);
    channelRef.current = channel;

    channel
      .on('broadcast', { event: 'typing' }, ({ payload }) => {
        if (payload.userId === userId) return;
        setTypingUsers(prev => {
          const exists = prev.find(u => u.userId === payload.userId);
          if (payload.isTyping) {
            return exists ? prev : [...prev, { userId: payload.userId, username: payload.username }];
          }
          return prev.filter(u => u.userId !== payload.userId);
        });
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [conversationId, userId]);

  const startTyping = useCallback(() => {
    channelRef.current?.send({ type: 'broadcast', event: 'typing', payload: { userId, username, isTyping: true } });
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => stopTyping(), 3000);
  }, [userId, username]);

  const stopTyping = useCallback(() => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    channelRef.current?.send({ type: 'broadcast', event: 'typing', payload: { userId, username, isTyping: false } });
  }, [userId, username]);

  return { typingUsers, startTyping, stopTyping };
}

