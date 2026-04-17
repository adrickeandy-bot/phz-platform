import { useAuth } from '@/hooks/useAuth';
import AuthScreen from '@/components/AuthScreen';
import ChatApp from '@/components/ChatApp';

export default function Index() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-primary/10 animate-pulse" />
          <p className="text-sm text-muted-foreground">Loading…</p>
        </div>
      </div>
    );
  }

  return user ? <ChatApp /> : <AuthScreen />;
}

