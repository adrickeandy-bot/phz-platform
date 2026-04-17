import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import ChatHeader from './ChatHeader';
import { ArrowLeft, Check, Users } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

interface Profile {
  user_id: string;
  username: string;
  avatar_url: string | null;
  is_online: boolean;
  bio: string | null;
}

interface GroupCreateScreenProps {
  userId: string;
  onBack: () => void;
  onOpenChat: (conversationId: string, name: string) => void;
}

export default function GroupCreateScreen({ userId, onBack, onOpenChat }: GroupCreateScreenProps) {
  const [contacts, setContacts] = useState<Profile[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [groupName, setGroupName] = useState('');
  const [creating, setCreating] = useState(false);
  const [search, setSearch] = useState('');

  useEffect(() => {
    supabase
      .from('profiles')
      .select('user_id, username, avatar_url, is_online, bio')
      .neq('user_id', userId)
      .then(({ data }) => { if (data) setContacts(data); });
  }, [userId]);

  const toggle = (uid: string) => {
    setSelected(prev =>
      prev.includes(uid) ? prev.filter(id => id !== uid) : [...prev, uid]
    );
  };

  const createGroup = async () => {
    if (!groupName.trim()) { toast.error('Please enter a group name'); return; }
    if (selected.length < 1) { toast.error('Select at least 1 member'); return; }
    setCreating(true);

    const { data: conv, error } = await supabase
      .from('conversations')
      .insert({ type: 'group', name: groupName.trim() })
      .select('id')
      .single();

    if (error || !conv) { toast.error('Failed to create group'); setCreating(false); return; }

    await supabase.from('conversation_participants').insert({ conversation_id: conv.id, user_id: userId });

    for (const uid of selected) {
      await supabase.from('conversation_participants').insert({ conversation_id: conv.id, user_id: uid });
    }

    toast.success('Group created!');
    onOpenChat(conv.id, groupName.trim());
  };

  const filtered = contacts.filter(c =>
    c.username.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex flex-col h-full bg-background">
      <ChatHeader
        left={
          <button onClick={onBack} className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-muted transition-colors text-foreground">
            <ArrowLeft className="w-5 h-5" />
          </button>
        }
        title="New Group"
        subtitle={selected.length > 0 ? `${selected.length} selected` : 'Select members'}
      />

      <div className="bg-card border-b border-border px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-primary/10 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5 text-primary" />
          </div>
          <Input
            placeholder="Group name…"
            value={groupName}
            onChange={e => setGroupName(e.target.value)}
            className="flex-1 border-0 bg-muted rounded-2xl h-10 text-sm"
          />
        </div>
      </div>

      {selected.length > 0 && (
        <div className="flex flex-wrap gap-2 px-4 py-2.5 bg-card border-b border-border">
          {selected.map(uid => {
            const c = contacts.find(x => x.user_id === uid);
            return (
              <span
                key={uid}
                onClick={() => toggle(uid)}
                className="bg-primary/10 text-primary text-xs font-medium px-3 py-1.5 rounded-full cursor-pointer hover:bg-primary/20 transition-colors flex items-center gap-1"
              >
                {c?.username || 'User'}
                <span className="opacity-60">✕</span>
              </span>
            );
          })}
        </div>
      )}

      <div className="px-3 py-2 bg-card border-b border-border">
        <Input
          placeholder="Search users…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="rounded-2xl bg-muted border-0 h-9 text-sm"
        />
      </div>

      <div className="flex-1 overflow-y-auto">
        {filtered.map(c => {
          const isSelected = selected.includes(c.user_id);
          return (
            <div
              key={c.user_id}
              onClick={() => toggle(c.user_id)}
              className="flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-muted/40 active:bg-muted/60 transition-colors"
            >
              <div className="relative shrink-0">
                <div className="w-11 h-11 rounded-full bg-primary/10 flex items-center justify-center overflow-hidden">
                  {c.avatar_url ? (
                    <img src={c.avatar_url} className="w-full h-full object-cover" alt="" />
                  ) : (
                    <span className="text-primary font-bold">{(c.username || 'U')[0].toUpperCase()}</span>
                  )}
                </div>
                <span className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-card ${c.is_online ? 'bg-online' : 'bg-offline'}`} />
              </div>

              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">{c.username || 'User'}</p>
                {c.bio && (
                  <p className="text-xs text-muted-foreground truncate">{c.bio}</p>
                )}
              </div>

              <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors shrink-0 ${
                isSelected ? 'bg-primary border-primary' : 'border-muted-foreground/30'
              }`}>
                {isSelected && <Check className="w-3.5 h-3.5 text-primary-foreground" />}
              </div>
            </div>
          );
        })}

        {filtered.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 gap-2 text-muted-foreground">
            <p className="text-sm">No users found</p>
          </div>
        )}
      </div>

      <div className="px-4 py-4 bg-card border-t border-border shrink-0">
        <Button
          onClick={createGroup}
          disabled={creating || !groupName.trim() || selected.length < 1}
          className="w-full rounded-2xl h-12 text-sm font-semibold"
        >
          {creating ? 'Creating…' : `Create Group${selected.length > 0 ? ` (${selected.length + 1})` : ''}`}
        </Button>
      </div>
    </div>
  );
}

