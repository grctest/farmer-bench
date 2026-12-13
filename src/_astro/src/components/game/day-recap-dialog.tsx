import { Button } from '@/components/ui/button';
import { describeFarmDelta, type FarmDelta } from '@/game/feedback';
import type { GameSuggestion } from '@/game/suggestions';
import { useFocusTrap } from '@/hooks/use-focus-trap';

export function DayRecapDialog({
  open,
  day,
  nextDay,
  delta,
  suggestions,
  onClose,
}: {
  open: boolean;
  day: number;
  nextDay: number;
  delta: FarmDelta;
  suggestions: readonly GameSuggestion[];
  onClose: () => void;
}) {
  const dialogRef = useFocusTrap<HTMLDivElement>(open);
  if (!open) return null;
  const lines = describeFarmDelta(delta);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={`Day ${day} recap`}
        className="fb-rise w-full max-w-lg rounded-xl border bg-background p-5 shadow-xl"
      >
        <p className="text-xs uppercase tracking-wide text-muted-foreground">
          Day {day} complete
        </p>
        <h2 className="mt-1 text-xl font-semibold">Day {nextDay} begins</h2>
        {lines.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">
            No major changes overnight.
          </p>
        ) : (
          <ul className="mt-2 space-y-0.5 text-sm">
            {lines.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        )}
        <h3 className="mt-4 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
          What to do next
        </h3>
        <ul className="mt-1 space-y-1 text-sm">
          {suggestions.map((suggestion) => (
            <li key={suggestion.id}>
              <span className="font-medium">{suggestion.label}</span>{' '}
              <span className="text-muted-foreground">{suggestion.reason}</span>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex justify-end">
          <Button size="sm" onClick={onClose}>
            Start day {nextDay}
          </Button>
        </div>
      </div>
    </div>
  );
}
