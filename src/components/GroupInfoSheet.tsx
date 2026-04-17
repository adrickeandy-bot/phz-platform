import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { X, Pencil, Check, Users, Calendar } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { format } from 'date-fns';

interface Member {
  user_id: string;
  username: string;
  avatar_url: string | null;
  is_online: boolean;
  bio: string | null; // Added to match schema
}

interface GroupInfoSheetProps {
  conversationId: string;
  conversationName: string;
  userId: string;
  onClose: () => void;
  onRenamed: (name: string) => void;
}

export default function GroupInfoSheet({
  conversationId,
  conversationName,
  userId,
  onClose,
  onRenamed,
}: GroupInfoSheetProps) {
  const [members, setMembers] = useState<Member[]>([]);
  const [createdAt, setCreatedAt] = useState('');
  const [editing, setEditing] = useState(false);
  const [newName, setNewName] = useState(conversationName);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    // Load conversation metadata
    supabase
      .from('conversations')
      .select('created_at')
      .eq('id', conversationId)
      .maybeSingle()
      .then(({ data }) => {
        if (data) setCreatedAt(data.created_at);
      });

    // Load members
    supabase
      .from('conversation_participants')
      .select('user_id')
      .eq('conversation_id', conversationId)
      .then(async ({ data: parts }) => {
        if (!parts?.length) return;
        const ids = parts.map((p) => p.user_id);

        const { data: profiles } = await supabase
          .from('profiles')
          .select('user_id, username, avatar_url, is_online, bio') // Updated selection
          .in('user_id', ids);

        if (profiles) setMembers(profiles as Member[]);
      });
  }, [conversationId]);

  const handleRename = async () => {
    if (!newName.trim()) return;
    setSaving(true);
    const { error } = await supabase
      .from('conversations')
      .update({ name: newName.trim() })
      .eq('id', conversationId);

    if (error) {
      toast.error('Failed to rename group');
    } else {
      toast.success('Group renamed');
      onRenamed(newName.trim());
      setEditing(false);
    }
    setSaving(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" onClick={onClose}>
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
      <div
        className="relative w-full max-w-lg bg-card rounded-t-3xl shadow-2xl max-h-[85vh] flex flex-col animate-in slide-in-from-bottom-4 duration-300"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Handle */}
        <div className="flex justify-center pt-3 pb-1 shrink-0">
          <div className="w-10 h-1 rounded-full bg-muted-foreground/25" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-border shrink-0">
          <h2 className="font-bold text-foreground text-base">Group Info</h2>
          <button onClick={onClose} className="w-8 h-8 rounded-full hover:bg-muted flex items-center justify-center">
            <X className="w-4 h-4 text-muted-foreground" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {/* Group name section */}
          <div className="px-5 py-4 border-b border-border">
            <div className="flex items-center gap-3 mb-1">
              <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center">
                <Users className="w-6 h-6 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                {editing ? (
                  <div className="flex items-center gap-2">
                    <Input
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      className="rounded-xl h-9 text-sm flex-1"
                      autoFocus
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleRename();
                      }}
                    />
                    <button
                      onClick={handleRename}
                      disabled={saving}
                      className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center hover:bg-primary/90 disabled:opacity-50"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => {
                        setEditing(false);
                        setNewName(conversationName);
                      }}
                      className="w-8 h-8 rounded-full hover:bg-muted flex items-center justify-center"
                    >
                      <X className="w-4 h-4 text-muted-foreground" />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <p className="font-bold text-foreground text-lg truncate">{conversationName}</p>
                    <button
                      onClick={() => setEditing(true)}
                      className="w-7 h-7 rounded-full hover:bg-muted flex items-center justify-center shrink-0"
                    >
                      <Pencil className="w-3.5 h-3.5 text-muted-foreground" />
                    </button>
                  </div>
                )}
                {createdAt && (
                  <div className="flex items-center gap-1 mt-0.5">
                    <Calendar className="w-3 h-3 text-muted-foreground" />
                    <p className="text-xs text-muted-foreground">
                      Created {format(new Date(createdAt), 'MMMM d, yyyy')}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Members section */}
          <div className="px-5 py-3">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
              {members.length} Members
            </p>
            <div className="space-y-1">
              {members.map((m) => (
                <div key={m.user_id} className="flex items-center gap-3 py-2">
                  <div className="relative shrink-0">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center overflow-hidden">
                      {m.avatar_url ? (
                        <img src={m.avatar_url} className="w-full h-full object-cover" alt="" />
                      ) : (
                        <span className="text-primary font-semibold text-sm">
                          {(m.username || 'U')[0].toUpperCase()}
                        </span>
                      )}
                    </div>
                    <span
                      className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-card ${
                        m.is_online ? 'bg-online' : 'bg-offline'
                      }`}
                    />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-foreground">{m.username || 'User'}</p>
                    {m.user_id === userId && <p className="text-[11px] text-muted-foreground">You</p>}
                    {m.bio && m.user_id !== userId && (
                      <p className="text-[11px] text-muted-foreground truncate max-w-[200px]">{m.bio}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

