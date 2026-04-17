import { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { usePresence } from '@/hooks/usePresence';
import { supabase } from '@/integrations/supabase/client';
import ChatList from './ChatList';
import ChatWindow from './ChatWindow';
import ContactList from './ContactList';
import SettingsScreen from './SettingsScreen';
import GroupCreateScreen from './GroupCreateScreen';
import OnlineSidebar from './OnlineSidebar';

export type Screen = 'chat-list' | 'chat-window' | 'contacts' | 'settings' | 'create-group';

export default function ChatApp() {
  const { user } = useAuth();
  const [screen, setScreen] = useState<Screen>('chat-list');
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [activeConversationName, setActiveConversationName] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [myUsername, setMyUsername] = useState('');

  // Updates online status and last_seen
  usePresence(user?.id);

  useEffect(() => {
    if (!user) return;

    // Fetch the current user's profile info
    const fetchProfile = async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('username')
        .eq('user_id', user.id)
        .maybeSingle();

      if (error) {
        console.error('Error fetching profile:', error);
      } else if (data) {
        setMyUsername(data.username || 'User');
      }
    };

    fetchProfile();
  }, [user]);

  // If there is no authenticated user, show nothing
  if (!user) return null;

  const openChat = (conversationId: string, name: string) => {
    setActiveConversationId(conversationId);
    setActiveConversationName(name);
    setScreen('chat-window');
  };

  return (
    <div className="relative h-screen w-full overflow-hidden bg-background">
      {/* Sidebar backdrop / Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/30 z-40 backdrop-blur-sm animate-in fade-in duration-200"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Left Sidebar showing users */}
      <OnlineSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {/* Screen: Main Conversation List */}
      {screen === 'chat-list' && (
        <ChatList
          userId={user.id}
          onOpenChat={openChat}
          onOpenSidebar={() => setSidebarOpen(true)}
          onOpenContacts={() => setScreen('contacts')}
          onOpenSettings={() => setScreen('settings')}
          onCreateGroup={() => setScreen('create-group')}
        />
      )}

      {/* Screen: Active Chat Room */}
      {screen === 'chat-window' && activeConversationId && (
        <ChatWindow
          userId={user.id}
          username={myUsername}
          conversationId={activeConversationId}
          conversationName={activeConversationName}
          onBack={() => setScreen('chat-list')}
          onConversationRenamed={(name) => setActiveConversationName(name)}
        />
      )}

      {/* Screen: Select Contact for New Private Chat */}
      {screen === 'contacts' && (
        <ContactList
          userId={user.id}
          onBack={() => setScreen('chat-list')}
          onOpenChat={openChat}
        />
      )}

      {/* Screen: Profile Settings */}
      {screen === 'settings' && (
        <SettingsScreen userId={user.id} onBack={() => setScreen('chat-list')} />
      )}

      {/* Screen: Create Group and select members */}
      {screen === 'create-group' && (
        <GroupCreateScreen
          userId={user.id}
          onBack={() => setScreen('chat-list')}
          onOpenChat={openChat}
        />
      )}
    </div>
  );
}

