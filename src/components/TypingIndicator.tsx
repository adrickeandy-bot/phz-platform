export default function TypingIndicator({ name }: { name: string }) {
  return (
    <div className="flex justify-start px-1 py-1">
      <div className="bg-bubble-received rounded-2xl rounded-bl-md px-4 py-2.5 shadow-sm max-w-[160px]">
        <p className="text-[11px] text-muted-foreground mb-1.5 font-medium">{name}</p>
        <div className="flex items-center gap-1">
          <span className="typing-dot w-2 h-2 rounded-full bg-muted-foreground/60 inline-block" />
          <span className="typing-dot w-2 h-2 rounded-full bg-muted-foreground/60 inline-block" />
          <span className="typing-dot w-2 h-2 rounded-full bg-muted-foreground/60 inline-block" />
        </div>
      </div>
    </div>
  );
}

