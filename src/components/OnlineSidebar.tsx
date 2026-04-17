import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { X } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface Profile {
  user_id: string;
  username: string;
  avatar_url: string | null;
  is_online: boolean;
  last_seen: string | null;
  bio: string | null;
}

export default function OnlineSidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [profiles, setProfiles] = useState<Profile[]>([]);

  useEffect(() => {
    if (!open) return;
    supabase
      .from('profiles')
      .select('user_id, username, avatar_url, is_online, last_seen, bio')
      .then(({ data }) => { if (data) setProfiles(data); });
  }, [open]);

  const online = profiles.filter(p => p.is_online);
  const offline = profiles.filter(p => !p.is_online);

  const Avatar = ({ p }: { p: Profile }) => (
    <div className="relative shrink-0">
      <div className="w-11 h-11 rounded-full bg-primary/10 flex items-center justify-center overflow-hidden">
        {p.avatar_url ? (
          <img src={p.avatar_url} className="w-full h-full object-cover" alt="" />
        ) : (
          <span className="text-primary font-semibold">{(p.username || 'U')[0].toUpperCase()}</span>
        )}
      </div>
      <span className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-card ${p.is_online ? 'bg-online' : 'bg-offline'}`} />
    </div>
  );

  return (
    <>
      <div
        className={`fixed top-0 left-0 h-full w-72 bg-card shadow-2xl z-50 transition-transform duration-300 flex flex-col ${open ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className="flex items-center justify-between px-4 py-4 border-b border-border shrink-0">
          <h3 className="font-bold text-foreground text-base">Users</h3>
          <button onClick={onClose} className="w-8 h-8 rounded-full hover:bg-muted flex items-center justify-center transition-colors">
            <X className="w-4 h-4 text-muted-foreground" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-1">
          {online.length > 0 && (
            <>
              <p className="text-[11px] font-semibold text-online uppercase tracking-wider px-2 py-1">
                Online — {online.length}
              </p>
              {online.map(p => (
                <div key={p.user_id} className="flex items-center gap-3 px-2 py-2.5 rounded-2xl hover:bg-muted/50 transition-colors">
                  <Avatar p={p} />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{p.username || 'User'}</p>
                    {p.bio && (
                      <p className="text-[11px] text-muted-foreground truncate">{p.bio}</p>
                    )}
                  </div>
                </div>
              ))}
            </>
          )}

          {offline.length > 0 && (
            <>
              <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider px-2 py-1 mt-3">
                Offline — {offline.length}
              </p>
              {offline.map(p => (
                <div key={p.user_id} className="flex items-center gap-3 px-2 py-2.5 rounded-2xl hover:bg-muted/50 transition-colors opacity-75">
                  <Avatar p={p} />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{p.username || 'User'}</p>
                    <p className="text-[11px] text-muted-foreground truncate">
                      {p.last_seen
                        ? `last seen ${formatDistanceToNow(new Date(p.last_seen), { addSuffix: true })}`
                        : p.bio || 'Offline'}
                    </p>
                  </div>
                </div>
              ))}
            </>
          )}

          {profiles.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-8">No users found</p>
          )}
        </div>
      </div>
    </>
  );
}

