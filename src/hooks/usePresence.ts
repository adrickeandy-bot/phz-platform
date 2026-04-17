import { useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

export function usePresence(userId: string | undefined) {
  useEffect(() => {
    if (!userId) return;

    const setOnline = () =>
      supabase.from('profiles').update({ is_online: true }).eq('user_id', userId);

    const setOffline = () =>
      supabase.from('profiles').update({
        is_online: false,
        last_seen: new Date().toISOString(),
      }).eq('user_id', userId);

    // Set status to online when hook mounts
    setOnline();

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') setOnline();
      else setOffline();
    };

    window.addEventListener('beforeunload', setOffline);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      setOffline();
      window.removeEventListener('beforeunload', setOffline);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [userId]);
}

