import { isDefined } from 'remeda';
import type { UnknownRecord } from 'type-fest';

/** One deadline reduced to what the HUD can pin without guessing. */
// @lat: [[web-client#Web client#Game logic#Deadline pin]]
export interface DeadlinePin {
  readonly kind: string;
  readonly daysUntil?: number;
  readonly severity?: string;
  readonly enablingTool?: string;
  readonly amountCents?: number;
  readonly affectedIds: readonly string[];
  /** True when the engine reports a negative days-remaining value. */
  readonly late: boolean;
}

function record(value: unknown): UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as UnknownRecord)
    : {};
}

function text(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

function number(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value)
    ? value
    : undefined;
}

function pinOf(value: unknown): DeadlinePin | undefined {
  const entry = record(value);
  const kind = text(entry['kind']);
  if (kind === undefined) return undefined;
  const daysUntil = number(entry['daysUntil']);
  const affectedIds = Array.isArray(entry['affectedIds'])
    ? entry['affectedIds'].filter(
        (id): id is string => typeof id === 'string' && id.length > 0,
      )
    : [];
  const amountCents = number(entry['amountCents']);
  const severity = text(entry['severity']);
  const enablingTool = text(entry['enablingTool']);
  return {
    kind,
    ...(daysUntil === undefined ? {} : { daysUntil }),
    ...(severity === undefined ? {} : { severity }),
    ...(enablingTool === undefined ? {} : { enablingTool }),
    ...(amountCents === undefined ? {} : { amountCents }),
    affectedIds,
    late: daysUntil !== undefined && daysUntil < 0,
  };
}

const SEVERITY_RANK: Record<string, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
};

/**
 * The nearest dated deadline, late ones first. Undated deadlines sort last:
 * an unknown date is never shown as due today.
 */
export function nearestDeadline(
  deadlines: readonly unknown[],
): DeadlinePin | undefined {
  const pins = deadlines.map(pinOf).filter(isDefined);
  if (pins.length === 0) return undefined;
  return [...pins].sort((left, right) => {
    const leftDays = left.daysUntil ?? Number.MAX_SAFE_INTEGER;
    const rightDays = right.daysUntil ?? Number.MAX_SAFE_INTEGER;
    if (leftDays !== rightDays) return leftDays - rightDays;
    const leftRank = SEVERITY_RANK[left.severity ?? ''] ?? 9;
    const rightRank = SEVERITY_RANK[right.severity ?? ''] ?? 9;
    return leftRank - rightRank || left.kind.localeCompare(right.kind);
  })[0];
}

/** Deadlines already inside the critical floor (late or due within 7 days). */
export function urgentDeadlineCount(deadlines: readonly unknown[]): number {
  return deadlines
    .map(pinOf)
    .filter(
      (pin): pin is DeadlinePin =>
        pin !== undefined && pin.daysUntil !== undefined && pin.daysUntil <= 7,
    ).length;
}

/** The calendar day by which the player must act on a pinned deadline. */
export function lastActionableDay(
  pin: DeadlinePin | undefined,
  currentDay: number,
): number | undefined {
  if (pin === undefined || pin.daysUntil === undefined) return undefined;
  return currentDay + pin.daysUntil;
}
