import type { WindowKind } from '@/game/perennial-plan';
import {
  DEFAULT_YEAR_DAYS,
  workWindowState,
  workWindowText,
} from '@/game/work-window';

// @lat: [[operator-dashboard#Web client#Components#Work window strip]]
/**
 * One work window drawn on the crop-year strip: the optimum band (split in
 * two when the window wraps the year boundary), a today marker and the days
 * left or late. One surface for planting, harvest, cut, thin, prune, shatter
 * and clamp windows.
 */
export function WorkWindowStrip({
  id,
  kind,
  label,
  startDay,
  endDay,
  currentDay,
  yearDays = DEFAULT_YEAR_DAYS,
}: {
  id: string;
  kind: WindowKind | string;
  label: string;
  startDay: number;
  endDay: number;
  currentDay: number;
  yearDays?: number;
}) {
  const state = workWindowState(
    { id, kind, label, startDay, endDay },
    currentDay,
    yearDays,
  );
  const tone = state.open
    ? 'border-success bg-success/30'
    : state.daysLate > 0
      ? 'border-destructive bg-destructive/25'
      : 'border-muted-foreground/40 bg-muted-foreground/20';
  const text = workWindowText(state);
  return (
    <div className="space-y-0.5">
      <div
        role="img"
        aria-label={`${label}: ${text}`}
        className="relative h-2 w-full overflow-hidden rounded bg-muted"
      >
        {state.bands.map((band, index) => (
          <span
            key={`band-${index}`}
            data-band={index}
            className={`absolute inset-y-0 border-x ${tone}`}
            style={{
              left: `${band.startPct}%`,
              width: `${Math.max(0.5, band.endPct - band.startPct)}%`,
            }}
          />
        ))}
        <span
          data-today="true"
          className="absolute inset-y-0 w-0.5 bg-foreground"
          style={{ left: `${state.todayPct}%` }}
          title={`Today, day ${currentDay}`}
        />
      </div>
      <p className="text-[10px] text-muted-foreground">{text}</p>
    </div>
  );
}
