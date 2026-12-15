import { SESSION_SPAN_DAYS } from '@bench/providers/job-limits.ts';
import type { ReactElement } from 'react';

// @lat: [[operator-dashboard#Web client#Components#Session Span Field]]
/** Session span selector: simulated days sharing one provider conversation. */
export function SessionSpanField({
  value,
  onChange,
}: {
  readonly value: string;
  readonly onChange: (value: string) => void;
}): ReactElement {
  return (
    <div className="block text-sm">
      <span className="mb-1 block text-muted-foreground">Session span</span>
      <select
        aria-label="Session span"
        className="w-full rounded border bg-background px-2 py-1"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {SESSION_SPAN_DAYS.map((days) => (
          <option key={days} value={String(days)}>
            {days === 1 ? '1 day (default)' : `${days} days`}
          </option>
        ))}
      </select>
      <p className="mt-1 text-xs text-muted-foreground">
        How many simulated days share one conversation before the context
        resets. Longer spans keep more history in every request.
      </p>
    </div>
  );
}
