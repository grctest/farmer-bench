import { useState } from 'react';
import type { TurnContext } from '@/api/types.ts';
import { Button } from '@/components/ui/button';
import type { FarmDelta } from '@/game/feedback';
import { useFocusTrap } from '@/hooks/use-focus-trap';
import { money } from '@/lib/format';

// @lat: [[operator-dashboard#Web client#Components#Day clock and sleep dialog]]
/** The four interactive phases in engine order; Night is non-interactive. */
export const DAY_PHASES = ['morning', 'afternoon', 'evening', 'night'] as const;
export type DayPhase = (typeof DAY_PHASES)[number];

export interface DayClockState {
  readonly phase: string;
  readonly nextPhase: string;
  readonly day: number;
  readonly yearIndex: number;
  readonly horizonDays: number;
  readonly remainingDays: number;
  readonly night: boolean;
  /** One sentence about the next boundary and what crossing it does. */
  readonly boundaryLine: string;
}

/** Where the clock is and what the next boundary does, from the session only. */
export function dayClockState(context: TurnContext): DayClockState {
  const session = context.session;
  const index = DAY_PHASES.indexOf(session.phase as DayPhase);
  const nextPhase =
    index < 0
      ? 'morning'
      : (DAY_PHASES[(index + 1) % DAY_PHASES.length] ?? 'morning');
  const remainingDays = Math.max(0, session.horizonDays - session.day);
  const night = session.phase === 'night';
  const boundaryLine = night
    ? 'Night is settling: reads and previews stay open, changes wait for morning.'
    : index < 0
      ? `Next boundary: ${nextPhase}.`
      : nextPhase === 'night'
        ? 'Next: night. Ending evening runs the Night tick and wakes you in the morning.'
        : `Next: ${nextPhase}.`;
  return {
    phase: session.phase,
    nextPhase,
    day: session.day,
    yearIndex: session.yearIndex,
    horizonDays: session.horizonDays,
    remainingDays,
    night,
    boundaryLine,
  };
}

/**
 * Clamps a requested multi-day sleep to the engine's 1-30 range and the
 * season horizon the session reports. `pinned` says the horizon cut it.
 */
export function clampSleepDays(
  context: TurnContext,
  days: number,
): { days: number; pinned: boolean } {
  const remaining = Math.max(
    1,
    context.session.horizonDays - context.session.day,
  );
  const max = Math.min(30, remaining);
  const wanted = Math.max(1, Math.round(days));
  const clamped = Math.min(wanted, max);
  return { days: clamped, pinned: wanted > clamped };
}

/** Morning day the sleeper wakes on if the full sleep runs (never past horizon). */
export function wakeDay(context: TurnContext, days: number): number {
  return Math.min(
    context.session.horizonDays,
    context.session.day + Math.max(1, days),
  );
}

/**
 * Boundary receipt: what the last refresh changed, in plain words. Reads the
 * client delta and the engine's settled day result; a line with no source is
 * omitted rather than shown as zero.
 */
export function boundaryReceiptLines(
  delta: FarmDelta | undefined,
  nightClose: TurnContext['nightClose'],
): string[] {
  const lines: string[] = [];
  if (nightClose !== undefined) {
    lines.push(
      `Day ${nightClose.day} settled: ${money(nightClose.netCents)} net from ${nightClose.postingCount} posting${nightClose.postingCount === 1 ? '' : 's'}`,
    );
    const orders = nightClose.completedWorkOrders.length;
    if (orders > 0) {
      lines.push(`${orders} work order${orders === 1 ? '' : 's'} completed`);
    }
    const failed = nightClose.failedWorkOrders?.length ?? 0;
    if (failed > 0) lines.push(`${failed} work order(s) failed`);
    const due = nightClose.dueYesterday?.length ?? 0;
    if (due > 0) lines.push(`${due} obligation(s) came due`);
  }
  if (delta !== undefined) {
    if (delta.cashDeltaCents !== 0) {
      lines.push(
        `Cash ${delta.cashDeltaCents > 0 ? '+' : ''}${money(delta.cashDeltaCents)}`,
      );
    }
    if (delta.alertDelta !== 0) {
      lines.push(
        `${delta.alertDelta > 0 ? '+' : ''}${delta.alertDelta} alert${Math.abs(delta.alertDelta) === 1 ? '' : 's'}`,
      );
    }
    if (delta.deadlineDelta !== 0) {
      lines.push(
        `${delta.deadlineDelta > 0 ? '+' : ''}${delta.deadlineDelta} deadline${Math.abs(delta.deadlineDelta) === 1 ? '' : 's'}`,
      );
    }
  }
  return lines;
}

/**
 * Sleep dialog: one phase, one day, or a 1-30 day sleep with an interrupt
 * choice. The day stepper never promises more than the season has left, and
 * the confirm counts the days it will simulate.
 */
export function SleepDialog({
  open,
  context,
  busy,
  onCancel,
  onNextPhase,
  onNextDay,
  onSleepDays,
}: {
  open: boolean;
  context: TurnContext;
  busy: boolean;
  onCancel: () => void;
  onNextPhase: () => void;
  onNextDay: () => void;
  onSleepDays: (days: number, interrupt: 'critical' | 'none') => void;
}) {
  const [days, setDays] = useState(2);
  const [interrupt, setInterrupt] = useState<'critical' | 'none'>('critical');
  const dialogRef = useFocusTrap<HTMLDivElement>(open);
  if (!open) return null;
  const clock = dayClockState(context);
  const clamped = clampSleepDays(context, days);
  const wake = wakeDay(context, clamped.days);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Sleep"
        className="fb-rise w-full max-w-md rounded-xl border bg-background p-5 shadow-xl"
      >
        <p className="text-xs uppercase tracking-wide text-muted-foreground">
          Day {clock.day} · {clock.phase}
        </p>
        <h2 className="mt-1 text-xl font-semibold">Sleep</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {clock.boundaryLine} Night is not interactive: the farm settles
          between evening and morning and a sleep cannot be undone.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={busy}
            onClick={onNextPhase}
          >
            Next phase ({clock.nextPhase})
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={busy}
            onClick={onNextDay}
          >
            Next morning
          </Button>
        </div>
        <div className="mt-4 space-y-2 rounded border p-2">
          <div className="flex items-center justify-between gap-2 text-sm">
            <span className="font-medium">Sleep several days</span>
            <span className="text-xs text-muted-foreground">
              engine simulates each day
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              aria-label="One day fewer"
              disabled={busy || clamped.days <= 1}
              onClick={() => setDays(Math.max(1, clamped.days - 1))}
            >
              -
            </Button>
            <span className="min-w-16 text-center text-lg font-semibold tabular-nums">
              {clamped.days} day{clamped.days === 1 ? '' : 's'}
            </span>
            <Button
              size="sm"
              variant="outline"
              aria-label="One day more"
              disabled={
                busy ||
                clamped.days >= Math.min(30, Math.max(1, clock.remainingDays))
              }
              onClick={() => setDays(clamped.days + 1)}
            >
              +
            </Button>
            <span className="text-xs text-muted-foreground">
              wake on day {wake}
            </span>
          </div>
          {clamped.pinned ? (
            <p className="text-[11px] text-warning">
              Pinned to the season end: only {clock.remainingDays} day
              {clock.remainingDays === 1 ? '' : 's'} remain in this season.
            </p>
          ) : null}
          <fieldset className="space-y-1 text-xs">
            <legend className="text-[11px] uppercase tracking-wide text-muted-foreground">
              Wake early
            </legend>
            <label className="flex items-center gap-2">
              <input
                type="radio"
                name="sleep-interrupt"
                checked={interrupt === 'critical'}
                onChange={() => setInterrupt('critical')}
              />
              On critical alerts (recommended)
            </label>
            <label className="flex items-center gap-2">
              <input
                type="radio"
                name="sleep-interrupt"
                checked={interrupt === 'none'}
                onChange={() => setInterrupt('none')}
              />
              Never interrupt - sleep the full span
            </label>
          </fieldset>
          <Button
            size="sm"
            disabled={busy}
            onClick={() => onSleepDays(clamped.days, interrupt)}
          >
            Sleep {clamped.days} day{clamped.days === 1 ? '' : 's'}
          </Button>
        </div>
        <div className="mt-4 flex justify-end">
          <Button size="sm" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        </div>
      </div>
    </div>
  );
}
