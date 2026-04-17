import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  const navigate = useNavigate();
  return (
    <div className="flex h-screen flex-col items-center justify-center gap-4 bg-background">
      <p className="text-6xl font-bold text-primary">404</p>
      <p className="text-muted-foreground">Page not found</p>
      <Button onClick={() => navigate('/')} className="rounded-xl">Go Home</Button>
    </div>
  );
}

