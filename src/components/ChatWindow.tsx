import { useEffect, useRef, useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import ChatHeader from './ChatHeader';
import TypingIndicator from './TypingIndicator';
import VoicePlayer from './VoicePlayer';
import { useTyping } from '@/hooks/useTyping';
import {
  ArrowLeft, Send, Paperclip, Mic, Check, CheckCheck,
  X, Smile, Search, Reply, Trash2,
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import data from '@emoji-mart/data';
import Picker from '@emoji-mart/react';
import { format } from 'date-fns';

interface Message {
  id: string;
  sender_id: string;
  content: string;
  created_at: string;
  read_at: string | null;
  type: string;
  file_url: string | null;
  deleted_at: string | null;
}

interface ChatWindowProps {
  userId: string;
  username: string;
  conversationId: string;
  conversationName: string;
  onBack: () => void;
}

export default function ChatWindow({
  userId,
  username,
  conversationId,
  conversationName,
  onBack,
}: ChatWindowProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [recording, setRecording] = useState(false);
  
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const { typingUsers, startTyping, stopTyping } = useTyping(conversationId, userId, username);

  const scrollToBottom = useCallback(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, []);

  // 1. Load Messages & Subscribe to Realtime
  useEffect(() => {
    const fetchMessages = async () => {
      const { data } = await supabase
        .from('messages')
        .select('*')
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: true });
      if (data) setMessages(data as Message[]);
      setTimeout(scrollToBottom, 100);
    };

    fetchMessages();

    const channel = supabase
      .channel(`chat:${conversationId}`)
      .on('postgres_changes', 
        { event: 'INSERT', schema: 'public', table: 'messages', filter: `conversation_id=eq.${conversationId}` }, 
        (payload) => {
          const newMsg = payload.new as Message;
          setMessages((prev) => {
            if (prev.find(m => m.id === newMsg.id)) return prev;
            return [...prev, newMsg];
          });
          setTimeout(scrollToBottom, 50);
        }
      )
      .on('postgres_changes', 
        { event: 'UPDATE', schema: 'public', table: 'messages', filter: `conversation_id=eq.${conversationId}` }, 
        (payload) => {
          setMessages((prev) => prev.map(m => m.id === payload.new.id ? { ...m, ...payload.new } : m));
        }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [conversationId, scrollToBottom]);

  // 2. Handle File Uploads
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const fileExt = file.name.split('.').pop();
    const filePath = `${userId}/${Math.random()}.${fileExt}`;

    const { error: uploadError } = await supabase.storage
      .from('chat_files')
      .upload(filePath, file);

    if (uploadError) {
      toast.error("Upload failed");
      return;
    }

    const { data: { publicUrl } } = supabase.storage.from('chat_files').getPublicUrl(filePath);

    await supabase.from('messages').insert({
      conversation_id: conversationId,
      sender_id: userId,
      content: file.name,
      type: file.type.startsWith('image/') ? 'image' : 'file',
      file_url: publicUrl
    });
  };

  // 3. Handle Voice Recording
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
      chunksRef.current = [];
      
      recorder.ondataavailable = (e) => chunksRef.current.push(e.data);
      recorder.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const filePath = `voice/${userId}/${Date.now()}.webm`;
        const { data } = await supabase.storage.from('chat_files').upload(filePath, blob);
        
        if (data) {
          const { data: { publicUrl } } = supabase.storage.from('chat_files').getPublicUrl(filePath);
          await supabase.from('messages').insert({
            conversation_id: conversationId,
            sender_id: userId,
            content: '🎤 Voice message',
            type: 'voice',
            file_url: publicUrl
          });
        }
      };

      recorder.start();
      mediaRecorderRef.current = recorder;
      setRecording(true);
    } catch (err) {
      toast.error("Mic access denied");
    }
  };

  const stopRecording = () => {
    mediaRecorderRef.current?.stop();
    setRecording(false);
  };

  // 4. Send Text Message
  const sendMessage = async () => {
    if (!input.trim() || sending) return;
    const text = input.trim();
    setInput('');
    setSending(true);
    stopTyping();

    const { error } = await supabase.from('messages').insert({
      conversation_id: conversationId,
      sender_id: userId,
      content: text,
      type: 'text'
    });

    if (error) {
      toast.error("Failed to send");
      setInput(text);
    }
    setSending(false);
  };

  return (
    <div className="flex flex-col h-full bg-[#0B141A] text-white">
      <ChatHeader 
        left={<button onClick={onBack}><ArrowLeft className="w-6 h-6" /></button>}
        title={conversationName}
        subtitle={typingUsers.length > 0 ? "typing..." : "online"}
      />

      {/* Messages Scroll Area */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-2">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.sender_id === userId ? 'justify-end' : 'justify-start'}`}>
            <div className={`relative max-w-[80%] p-2 rounded-lg shadow-sm ${
              msg.sender_id === userId ? 'bg-[#005C4B] rounded-tr-none' : 'bg-[#202C33] rounded-tl-none'
            }`}>
              {msg.type === 'image' && <img src={msg.file_url!} className="rounded mb-1 max-h-60 w-full object-cover" />}
              {msg.type === 'voice' && <VoicePlayer src={msg.file_url!} isMine={msg.sender_id === userId} />}
              <p className="text-[14px] leading-relaxed pr-10">{msg.content}</p>
              <div className="flex justify-end items-center gap-1 mt-1">
                <span className="text-[10px] opacity-60">{format(new Date(msg.created_at), 'HH:mm')}</span>
                {msg.sender_id === userId && (
                  msg.read_at ? <CheckCheck className="w-3 h-3 text-blue-400" /> : <Check className="w-3 h-3 opacity-60" />
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Emoji Picker Overlay */}
      {showEmojiPicker && (
        <div className="absolute bottom-16 left-4 z-50">
          <Picker 
            data={data} 
            onEmojiSelect={(e: any) => setInput(prev => prev + e.native)} 
            theme="dark" 
            onOutsideClick={() => setShowEmojiPicker(false)}
          />
        </div>
      )}

      {/* Input Section */}
      <div className="p-2 bg-[#202C33] flex items-center gap-2">
        <button onClick={() => setShowEmojiPicker(!showEmojiPicker)} className="p-2 text-[#8696A0] hover:text-white">
          <Smile className="w-6 h-6" />
        </button>

        <button onClick={() => fileInputRef.current?.click()} className="p-2 text-[#8696A0] hover:text-white">
          <Paperclip className="w-6 h-6 -rotate-45" />
        </button>
        <input type="file" ref={fileInputRef} hidden onChange={handleFileUpload} />

        <Input 
          className="flex-1 bg-[#2A3942] border-none rounded-full h-10 text-white placeholder:text-[#8696A0] focus-visible:ring-0"
          placeholder="Type a message"
          value={input}
          onChange={(e) => { setInput(e.target.value); startTyping(); }}
          onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
        />

        {input.trim() ? (
          <button onClick={sendMessage} className="bg-[#00A884] p-2.5 rounded-full text-white">
            <Send className="w-5 h-5" />
          </button>
        ) : (
          <button 
            onMouseDown={startRecording} 
            onMouseUp={stopRecording}
            onTouchStart={startRecording}
            onTouchEnd={stopRecording}
            className={`p-2.5 rounded-full text-white transition-all ${recording ? 'bg-red-500 scale-125' : 'bg-[#00A884]'}`}
          >
            <Mic className="w-5 h-5" />
          </button>
        )}
      </div>
    </div>
  );
}

