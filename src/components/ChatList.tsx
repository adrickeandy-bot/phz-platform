import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import ChatHeader from './ChatHeader';
import { Menu, Plus, Search, Settings, Users, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { format } from 'date-fns';

interface ConversationItem {
  id: string;
  name: string;
  avatar_url: string | null;
  lastMessage: string;
  lastTime: string;
  unreadCount: number;
  type: string;
}

interface ChatListProps {
  userId: string;
  onOpenChat: (id: string, name: string) => void;
  onOpenSidebar: () => void;
  onOpenContacts: () => void;
  onOpenSettings: () => void;
  onCreateGroup: () => void;
}

export default function ChatList({
  userId,
  onOpenChat,
  onOpenSidebar,
  onOpenContacts,
  onOpenSettings,
  onCreateGroup,
}: ChatListProps) {
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [search, setSearch] = useState('');
  const [fabOpen, setFabOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const loadConversations = async () => {
    const { data: participations } = await supabase
      .from('conversation_participants')
      .select('conversation_id')
      .eq('user_id', userId);

    if (!participations?.length) {
      setConversations([]);
      return;
    }

    const convIds = participations.map(p => p.conversation_id);
    const { data: convs } = await supabase
      .from('conversations')
      .select('id, name, type')
      .in('id', convIds);

    if (!convs) return;

    const items: ConversationItem[] = [];

    for (const conv of convs) {
      let name = conv.name || 'Chat';
      let avatar_url = null;

      // Handle Private Chat Name & Avatar
      if (conv.type === 'private') {
        const { data: parts } = await supabase
          .from('conversation_participants')
          .select('user_id')
          .eq('conversation_id', conv.id)
          .neq('user_id', userId)
          .maybeSingle();

        if (parts) {
          const { data: profile } = await supabase
            .from('profiles')
            .select('username, avatar_url')
            .eq('user_id', parts.user_id)
            .maybeSingle();
          
          if (profile) {
            name = profile.username || 'User';
            avatar_url = profile.avatar_url;
          }
        }
      }

      // Fetch Last Message
      const { data: msgs } = await supabase
        .from('messages')
        .select('content, created_at, type, deleted_at')
        .eq('conversation_id', conv.id)
        .order('created_at', { ascending: false })
        .limit(1);

      // Fetch Unread Count
      const { count } = await supabase
        .from('messages')
        .select('id', { count: 'exact', head: true })
        .eq('conversation_id', conv.id)
        .neq('sender_id', userId)
        .is('read_at', null);

      const lastMsg = msgs?.[0];
      let preview = 'No messages yet';
      if (lastMsg) {
        if (lastMsg.deleted_at) preview = 'This message was deleted';
        else if (lastMsg.type === 'voice') preview = '🎤 Voice message';
        else if (lastMsg.type === 'image') preview = '📷 Photo';
        else if (lastMsg.type === 'file') preview = '📎 File';
        else preview = lastMsg.content;
      }

      items.push({
        id: conv.id,
        name,
        avatar_url,
        lastMessage: preview,
        lastTime: lastMsg?.created_at || '',
        unreadCount: count || 0,
        type: conv.type,
      });
    }

    // Sort by most recent message
    items.sort((a, b) => {
      const timeA = a.lastTime ? new Date(a.lastTime).getTime() : 0;
      const timeB = b.lastTime ? new Date(b.lastTime).getTime() : 0;
      return timeB - timeA;
    });

    setConversations(items);
  };

  useEffect(() => {
    loadConversations();

    const channel = supabase
      .channel('chat-list-updates')
      .on('postgres_changes', { 
        event: '*', 
        schema: 'public', 
        table: 'messages' 
      }, loadConversations)
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [userId]);

  const filtered = conversations.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex flex-col h-full bg-background">
      <ChatHeader
        branded
        left={
          <button onClick={onOpenSidebar} className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-muted transition-colors text-foreground">
            <Menu className="w-5 h-5" />
          </button>
        }
        right={
          <div className="flex items-center gap-0.5">
            <button onClick={() => { setSearchOpen(s => !s); setSearch(''); }} className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-muted transition-colors text-foreground">
              {searchOpen ? <X className="w-5 h-5" /> : <Search className="w-5 h-5" />}
            </button>
            <button onClick={onOpenSettings} className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-muted transition-colors text-foreground">
              <Settings className="w-5 h-5" />
            </button>
          </div>
        }
      />

      {searchOpen && (
        <div className="px-3 py-2 bg-card border-b border-border">
          <Input
            placeholder="Search conversations…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            autoFocus
            className="rounded-2xl bg-muted border-0 h-9 text-sm"
          />
        </div>
      )}

      <div className="flex-1 overflow-y-auto">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-muted-foreground text-sm gap-2 py-20">
            <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center mb-2">
              <Users className="w-6 h-6 text-muted-foreground" />
            </div>
            <p className="font-medium">No conversations yet</p>
            <p className="text-xs">Tap + to start chatting</p>
          </div>
        ) : (
          filtered.map(conv => (
            <div
              key={conv.id}
              onClick={() => onOpenChat(conv.id, conv.name)}
              className="flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-muted/40 transition-colors active:bg-muted/60 border-b border-border/10"
            >
              {/* Avatar Section */}
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center shrink-0 overflow-hidden">
                {conv.avatar_url ? (
                  <img src={conv.avatar_url} className="w-full h-full object-cover" alt="" />
                ) : conv.type === 'group' ? (
                  <Users className="w-5 h-5 text-primary" />
                ) : (
                  <span className="text-primary font-bold text-lg">{conv.name[0]?.toUpperCase()}</span>
                )}
              </div>

              {/* Text Info Section */}
              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-baseline">
                  <span className="font-semibold text-foreground text-[14px] truncate">{conv.name}</span>
                  <span className="text-[10px] text-muted-foreground shrink-0 ml-2">
                    {conv.lastTime ? format(new Date(conv.lastTime), 'HH:mm') : ''}
                  </span>
                </div>
                <div className="flex justify-between items-center mt-0.5">
                  <p className="text-xs text-muted-foreground truncate pr-2">{conv.lastMessage}</p>
                  {conv.unreadCount > 0 && (
                    <span className="bg-primary text-primary-foreground text-[10px] font-bold min-w-[18px] h-[18px] rounded-full flex items-center justify-center px-1 shrink-0">
                      {conv.unreadCount}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="fixed bottom-6 right-5 z-30 flex flex-col items-end gap-2">
        {fabOpen && (
          <div className="flex flex-col gap-2 mb-1 items-end animate-in fade-in slide-in-from-bottom-2 duration-200">
            <div className="flex items-center gap-2" onClick={() => { setFabOpen(false); onOpenContacts(); }}>
              <span className="text-xs font-medium text-foreground bg-card rounded-xl px-2.5 py-1 shadow border border-border">New Chat</span>
              <div className="w-11 h-11 rounded-full bg-card shadow-lg border border-border flex items-center justify-center hover:scale-105 transition-transform">
                <Plus className="w-5 h-5 text-primary" />
              </div>
            </div>
            <div className="flex items-center gap-2" onClick={() => { setFabOpen(false); onCreateGroup(); }}>
              <span className="text-xs font-medium text-foreground bg-card rounded-xl px-2.5 py-1 shadow border border-border">New Group</span>
              <div className="w-11 h-11 rounded-full bg-card shadow-lg border border-border flex items-center justify-center hover:scale-105 transition-transform">
                <Users className="w-5 h-5 text-primary" />
              </div>
            </div>
          </div>
        )}
        <button
          onClick={() => setFabOpen(!fabOpen)}
          className={`w-14 h-14 rounded-full bg-primary text-primary-foreground shadow-lg flex items-center justify-center transition-all duration-200 ${fabOpen ? 'rotate-45' : ''}`}
        >
          <Plus className="w-6 h-6" />
        </button>
      </div>
    </div>
  );
}

