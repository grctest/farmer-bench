import type { TurnContext } from '@/api/types.ts';
import { money } from '@/lib/format';

// @lat: [[operator-dashboard#Web client#Game logic#Farm delta feedback]]
export interface FarmSnapshot {
  readonly day: number;
  readonly phase: string;
  readonly cashCents: number;
  readonly inboxCount: number;
  readonly alertCount: number;
  readonly deadlineCount: number;
}

export interface FarmDelta {
  readonly changed: boolean;
  readonly cashDeltaCents: number;
  readonly newMessages: number;
  readonly alertDelta: number;
  readonly deadlineDelta: number;
  readonly dayChanged: boolean;
  readonly phaseChanged: boolean;
}

const NO_DELTA: FarmDelta = {
  changed: false,
  cashDeltaCents: 0,
  newMessages: 0,
  alertDelta: 0,
  deadlineDelta: 0,
  dayChanged: false,
  phaseChanged: false,
};

export function snapshotFromContext(
  context: TurnContext | undefined,
  inboxCount: number,
): FarmSnapshot | undefined {
  if (context === undefined) return undefined;
  return {
    day: context.session.day,
    phase: context.session.phase,
    cashCents: context.finance.cashCents,
    inboxCount,
    alertCount: context.alerts.length,
    deadlineCount: context.deadlines.length,
  };
}

export function computeFarmDelta(
  before: FarmSnapshot | undefined,
  after: FarmSnapshot | undefined,
): FarmDelta {
  if (before === undefined || after === undefined) return NO_DELTA;
  const cashDeltaCents = after.cashCents - before.cashCents;
  const newMessages = Math.max(0, after.inboxCount - before.inboxCount);
  const alertDelta = after.alertCount - before.alertCount;
  const deadlineDelta = after.deadlineCount - before.deadlineCount;
  const dayChanged = after.day !== before.day;
  const phaseChanged = after.phase !== before.phase;
  return {
    changed:
      cashDeltaCents !== 0 ||
      newMessages > 0 ||
      alertDelta !== 0 ||
      deadlineDelta !== 0 ||
      dayChanged ||
      phaseChanged,
    cashDeltaCents,
    newMessages,
    alertDelta,
    deadlineDelta,
    dayChanged,
    phaseChanged,
  };
}

export function describeFarmDelta(delta: FarmDelta): string[] {
  const lines: string[] = [];
  if (delta.dayChanged || delta.phaseChanged) {
    lines.push('The clock moved to a new phase.');
  }
  if (delta.cashDeltaCents !== 0) {
    lines.push(
      `Cash ${delta.cashDeltaCents > 0 ? '+' : '-'}${money(
        Math.abs(delta.cashDeltaCents),
      )}`,
    );
  }
  if (delta.newMessages > 0) {
    lines.push(
      `${delta.newMessages} new message${delta.newMessages === 1 ? '' : 's'}`,
    );
  }
  if (delta.alertDelta !== 0) {
    lines.push(
      delta.alertDelta > 0
        ? `${delta.alertDelta} more alert${delta.alertDelta === 1 ? '' : 's'}`
        : `${Math.abs(delta.alertDelta)} alert${
            Math.abs(delta.alertDelta) === 1 ? '' : 's'
          } cleared`,
    );
  }
  if (delta.deadlineDelta !== 0) {
    lines.push(
      delta.deadlineDelta > 0
        ? `${delta.deadlineDelta} new deadline${
            delta.deadlineDelta === 1 ? '' : 's'
          }`
        : `${Math.abs(delta.deadlineDelta)} deadline${
            Math.abs(delta.deadlineDelta) === 1 ? '' : 's'
          } cleared`,
    );
  }
  return lines;
}
