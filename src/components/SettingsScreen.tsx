import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import ChatHeader from './ChatHeader';
import { ArrowLeft, Camera, LogOut, Moon, Sun } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { useTheme } from 'next-themes';
import { useAuth } from '@/hooks/useAuth';

interface SettingsScreenProps {
  userId: string;
  onBack: () => void;
}

export default function SettingsScreen({ userId, onBack }: SettingsScreenProps) {
  const { theme, setTheme } = useTheme();
  const { signOut } = useAuth();
  const [username, setUsername] = useState('');
  const [statusBio, setStatusBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    supabase
      .from('profiles')
      .select('username, avatar_url, bio')
      .eq('user_id', userId)
      .maybeSingle()
      .then(({ data }) => {
        if (data) {
          setUsername(data.username || '');
          setAvatarUrl(data.avatar_url);
          setStatusBio(data.bio || 'Hey there! I am using PHZ');
        }
      });
  }, [userId]);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const ext = file.name.split('.').pop();
    const filePath = `${userId}/${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from('avatars').upload(filePath, file, { upsert: true });
    if (error) { toast.error('Failed to upload image'); return; }
    const { data: { publicUrl } } = supabase.storage.from('avatars').getPublicUrl(filePath);
    setAvatarUrl(publicUrl);
    await supabase.from('profiles').update({ avatar_url: publicUrl }).eq('user_id', userId);
    toast.success('Profile picture updated');
  };

  const handleSave = async () => {
    setSaving(true);
    const { error } = await supabase.from('profiles')
      .update({ username, bio: statusBio })
      .eq('user_id', userId);
    if (error) toast.error('Failed to update profile');
    else toast.success('Profile updated');
    setSaving(false);
  };

  const isDark = theme === 'dark';

  return (
    <div className="flex flex-col h-full bg-background">
      <ChatHeader
        left={
          <button onClick={onBack} className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-muted transition-colors text-foreground">
            <ArrowLeft className="w-5 h-5" />
          </button>
        }
        title="Settings"
      />

      <div className="flex-1 overflow-y-auto">
        {/* Avatar section */}
        <div className="bg-card border-b border-border px-6 py-6 flex flex-col items-center gap-3">
          <div className="relative">
            <div className="w-24 h-24 rounded-3xl bg-primary/10 flex items-center justify-center overflow-hidden shadow-md">
              {avatarUrl ? (
                <img src={avatarUrl} className="w-full h-full object-cover" alt="Avatar" />
              ) : (
                <span className="text-primary text-3xl font-bold">{(username || 'U')[0].toUpperCase()}</span>
              )}
            </div>
            <label className="absolute -bottom-1.5 -right-1.5 w-9 h-9 rounded-full bg-primary text-primary-foreground flex items-center justify-center cursor-pointer shadow-lg hover:bg-primary/90 transition-colors">
              <Camera className="w-4 h-4" />
              <input type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} />
            </label>
          </div>
          <div className="text-center">
            <p className="font-semibold text-foreground text-base">{username}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{statusBio}</p>
          </div>
        </div>

        {/* Fields */}
        <div className="p-4 space-y-4">
          {/* Profile section */}
          <div className="bg-card rounded-2xl border border-border overflow-hidden">
            <div className="px-4 pt-4 pb-1">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Profile</p>
            </div>
            <div className="px-4 pb-4 space-y-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">Username</label>
                <Input
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  placeholder="Your username"
                  className="rounded-xl h-11 text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">Status / Bio</label>
                <Input
                  value={statusBio}
                  onChange={e => setStatusBio(e.target.value)}
                  placeholder="Hey there! I am using PHZ"
                  className="rounded-xl h-11 text-sm"
                  maxLength={80}
                />
              </div>
            </div>
          </div>

          {/* Appearance section */}
          <div className="bg-card rounded-2xl border border-border overflow-hidden">
            <div className="px-4 pt-4 pb-1">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Appearance</p>
            </div>
            <button
              onClick={() => setTheme(isDark ? 'light' : 'dark')}
              className="w-full flex items-center justify-between px-4 py-3.5 hover:bg-muted/50 transition-colors"
            >
              <div className="flex items-center gap-3">
                {isDark ? (
                  <Moon className="w-5 h-5 text-primary" />
                ) : (
                  <Sun className="w-5 h-5 text-primary" />
                )}
                <span className="text-sm font-medium text-foreground">Dark Mode</span>
              </div>
              {/* Toggle pill */}
              <div className={`w-11 h-6 rounded-full transition-colors flex items-center px-0.5 ${isDark ? 'bg-primary' : 'bg-muted-foreground/30'}`}>
                <div className={`w-5 h-5 bg-white rounded-full shadow transition-transform ${isDark ? 'translate-x-5' : 'translate-x-0'}`} />
              </div>
            </button>
          </div>

          {/* Save button */}
          <Button
            onClick={handleSave}
            disabled={saving}
            className="w-full rounded-2xl h-12 text-sm font-semibold"
          >
            {saving ? 'Saving…' : 'Save Changes'}
          </Button>

          {/* Logout */}
          <button
            onClick={signOut}
            className="w-full flex items-center justify-center gap-2 py-3 text-destructive text-sm font-medium hover:bg-destructive/5 rounded-2xl transition-colors border border-destructive/20"
          >
            <LogOut className="w-4 h-4" />
            Log Out
          </button>
        </div>
      </div>

      {/* Creator credit */}
      <div className="bg-background border-t border-border px-4 py-3 flex flex-col items-center gap-0.5 shrink-0">
        <span
          className="text-[11px] text-muted-foreground/60"
          style={{ fontStyle: 'italic' }}
        >
          Created by
        </span>
        <span className="text-[12px] font-semibold text-muted-foreground tracking-wide">
          ᴀᴅʀɪᴄᴋᴇ ✦ ᴀɴᴅʏ🎭
        </span>
      </div>
    </div>
  );
}

