import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import ChatHeader from './ChatHeader';
import { ArrowLeft, Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';

interface Profile {
  user_id: string;
  username: string;
  avatar_url: string | null;
  is_online: boolean;
  bio: string | null;
}

interface ContactListProps {
  userId: string;
  onBack: () => void;
  onOpenChat: (conversationId: string, name: string) => void;
}

export default function ContactList({ userId, onBack, onOpenChat }: ContactListProps) {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    supabase
      .from('profiles')
      .select('user_id, username, avatar_url, is_online, bio')
      .neq('user_id', userId)
      .then(({ data }) => { if (data) setProfiles(data); });
  }, [userId]);

  const openOrCreateChat = async (otherUserId: string, otherUsername: string) => {
    setLoading(true);

    const { data: myParts } = await supabase
      .from('conversation_participants')
      .select('conversation_id')
      .eq('user_id', userId);

    const { data: theirParts } = await supabase
      .from('conversation_participants')
      .select('conversation_id')
      .eq('user_id', otherUserId);

    if (myParts && theirParts) {
      const myIds = new Set(myParts.map(p => p.conversation_id));
      const shared = theirParts.find(p => myIds.has(p.conversation_id));

      if (shared) {
        const { data: conv } = await supabase
          .from('conversations')
          .select('id, type')
          .eq('id', shared.conversation_id)
          .eq('type', 'private')
          .maybeSingle();

        if (conv) {
          setLoading(false);
          onOpenChat(conv.id, otherUsername);
          return;
        }
      }
    }

    const { data: conv, error } = await supabase
      .from('conversations')
      .insert({ type: 'private' })
      .select('id')
      .single();

    if (error || !conv) {
      toast.error('Could not start chat');
      setLoading(false);
      return;
    }

    await supabase.from('conversation_participants').insert({ conversation_id: conv.id, user_id: userId });
    await supabase.from('conversation_participants').insert({ conversation_id: conv.id, user_id: otherUserId });

    setLoading(false);
    onOpenChat(conv.id, otherUsername);
  };

  const filtered = profiles.filter(p =>
    p.username.toLowerCase().includes(search.toLowerCase())
  );

  const online = filtered.filter(p => p.is_online);
  const offline = filtered.filter(p => !p.is_online);

  const UserRow = ({ p }: { p: Profile }) => (
    <div
      onClick={() => !loading && openOrCreateChat(p.user_id, p.username)}
      className="flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-muted/40 active:bg-muted/60 transition-colors"
    >
      <div className="relative shrink-0">
        <div className="w-11 h-11 rounded-full bg-primary/10 flex items-center justify-center overflow-hidden">
          {p.avatar_url ? (
            <img src={p.avatar_url} className="w-full h-full object-cover" alt="" />
          ) : (
            <span className="text-primary font-bold">{(p.username || 'U')[0].toUpperCase()}</span>
          )}
        </div>
        <span className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-card ${p.is_online ? 'bg-online' : 'bg-offline'}`} />
      </div>
      <div className="min-w-0">
        <p className="text-sm font-semibold text-foreground truncate">{p.username || 'User'}</p>
        {p.bio && (
          <p className="text-xs text-muted-foreground truncate">{p.bio}</p>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex flex-col h-full bg-background">
      <ChatHeader
        left={
          <button onClick={onBack} className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-muted transition-colors text-foreground">
            <ArrowLeft className="w-5 h-5" />
          </button>
        }
        title="New Chat"
        subtitle={`${profiles.length} users`}
      />

      <div className="px-3 py-2 bg-card border-b border-border">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search users…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9 rounded-2xl bg-muted border-0 h-9 text-sm"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {online.length > 0 && (
          <>
            <p className="text-[11px] font-semibold text-online uppercase tracking-wider px-4 py-2">
              Online — {online.length}
            </p>
            {online.map(p => <UserRow key={p.user_id} p={p} />)}
          </>
        )}
        {offline.length > 0 && (
          <>
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider px-4 py-2 mt-1">
              Offline — {offline.length}
            </p>
            {offline.map(p => <UserRow key={p.user_id} p={p} />)}
          </>
        )}
        {filtered.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 gap-2 text-muted-foreground">
            <p className="text-sm font-medium">No users found</p>
            <p className="text-xs">Try a different search</p>
          </div>
        )}
      </div>
    </div>
  );
}

