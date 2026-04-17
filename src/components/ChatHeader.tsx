import { ReactNode } from 'react';

interface ChatHeaderProps {
  left?: ReactNode;
  title?: string;
  subtitle?: string;
  right?: ReactNode;
  /** Show the PHZ branded title instead of a plain text title */
  branded?: boolean;
  /** Make the title clickable (e.g. for group info) */
  onTitleClick?: () => void;
}

export default function ChatHeader({
  left,
  title,
  subtitle,
  right,
  branded = false,
  onTitleClick,
}: ChatHeaderProps) {
  return (
    <header className="bg-card border-b border-border px-3 py-2.5 flex items-center justify-between shrink-0 z-10">
      {/* Left slot */}
      <div className="flex items-center gap-2 min-w-0 flex-1">
        {left && <div className="shrink-0">{left}</div>}

        {branded ? (
          /* Instagram-style branded header */
          <div className="flex items-center gap-2">
            {/* Mini logo */}
            <div className="w-8 h-8 rounded-xl bg-primary flex items-center justify-center shadow-sm shadow-primary/30">
              <svg viewBox="0 0 40 40" fill="none" className="w-5 h-5" xmlns="http://www.w3.org/2000/svg">
                <path d="M4 32 L14 16 L20 22 L26 12 L36 32 Z" fill="white" fillOpacity="0.95" />
                <path d="M14 32 L20 22 L26 32 Z" fill="white" fillOpacity="0.5" />
              </svg>
            </div>
            <span
              className="font-bold text-lg text-foreground tracking-tight"
              style={{ fontFamily: "'Inter', sans-serif" }}
            >
              Plateau High Zone&nbsp;🎭
            </span>
          </div>
        ) : (
          /* Normal title */
          <div
            className={`min-w-0 ${onTitleClick ? 'cursor-pointer' : ''}`}
            onClick={onTitleClick}
          >
            <h1 className="font-semibold text-[15px] text-foreground truncate leading-tight">
              {title}
            </h1>
            {subtitle && (
              <p className="text-xs text-muted-foreground truncate leading-tight">{subtitle}</p>
            )}
          </div>
        )}
      </div>

      {/* Right slot */}
      {right && (
        <div className="flex items-center gap-1 shrink-0 ml-2">{right}</div>
      )}
    </header>
  );
}
