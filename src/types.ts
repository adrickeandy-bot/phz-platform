export interface Profile {
  id: string;
  user_id: string;
  username: string;
  avatar_url: string | null;
  bio: string | null; // Updated from status_bio
  is_online: boolean;
  last_seen: string | null;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  type: 'text' | 'image' | 'file' | 'voice';
  created_at: string;
  read_at: string | null;
  deleted_at: string | null;
}

export interface Conversation {
  id: string;
  name: string | null;
  type: 'private' | 'group';
  created_at: string;
}

