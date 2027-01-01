/**
 * Event breadth, magnitude and staging helpers.
 *
 * The catalog carries probabilities and durations; this module turns those
 * facts into observed magnitudes, staged disclosure and objective summaries.
 * It does not apply hidden causal effects beyond the scaled factors below.
 */

import type { EventState } from './state/types.ts';

/** Named event stage variant used across events breadth. */
export type EventStage = 'watch' | 'warning' | 'onset' | 'active' | 'resolved';

/** Provisional magnitude bands by event family. */
export const EVENT_MAGNITUDES: Readonly<
  Record<string, { readonly low: number; readonly high: number }>
> = {
  drought: { low: 0.55, high: 1.15 },
  heat_wave: { low: 0.5, high: 1.1 },
  heat_dome: { low: 0.7, high: 1.3 },
  cold_snap: { low: 0.45, high: 1.05 },
  frost: { low: 0.35, high: 0.85 },
  hail: { low: 0.45, high: 1.05 },
  derecho: { low: 0.8, high: 1.4 },
  wind: { low: 0.45, high: 1.05 },
  flood: { low: 0.65, high: 1.25 },
  market_crash: { low: 0.55, high: 1.35 },
  price_spike: { low: 0.45, high: 1.15 },
  fuel_spike: { low: 0.35, high: 0.95 },
  fuel_shortage: { low: 0.35, high: 0.95 },
  power_outage: { low: 0.5, high: 1.1 },
  input_shortage: { low: 0.45, high: 0.95 },
  stock_out: { low: 0.45, high: 1.05 },
  breakdown: { low: 0.25, high: 0.95 },
  pest_outbreak: { low: 0.35, high: 0.95 },
  livestock_disease: { low: 0.45, high: 1.15 },
  fox_raid: { low: 0.25, high: 0.85 },
  wildlife: { low: 0.25, high: 0.75 },
  predator_pressure: { low: 0.35, high: 0.95 },
  forage_failure: { low: 0.45, high: 1.05 },
  cooler_failure: { low: 0.35, high: 0.85 },
  fire: { low: 0.55, high: 1.25 },
  theft: { low: 0.25, high: 0.75 },
  winter_storm: { low: 0.45, high: 1.15 },
  neighbour_drift_complaint: { low: 0.75, high: 1.5 },
  neighbour_odour_complaint: { low: 0.25, high: 0.75 },
  neighbour_runoff_complaint: { low: 0.35, high: 0.85 },
  neighbour_noise_complaint: { low: 0.2, high: 0.65 },
  trespass: { low: 0.25, high: 0.75 },
  crop_damage: { low: 0.3, high: 0.9 },
  replant_squeeze: { low: 0.45, high: 1.05 },
};

// @lat: [[events-markets#Markets and risks#Event magnitude and breadth]]
/** Severity fallback when an event has no explicit magnitude band. */
export function eventMagnitude(
  eventId: string,
  severity: string,
  rawSeverity?: number,
): number {
  const band = EVENT_MAGNITUDES[eventId];
  const magnitude =
    band !== undefined
      ? rawSeverity !== undefined && Number.isFinite(rawSeverity)
        ? band.low +
          (band.high - band.low) * Math.max(0, Math.min(1, rawSeverity))
        : (band.low + band.high) / 2
      : severity === 'high'
        ? 1
        : severity === 'medium'
          ? 0.6
          : 0.3;
  return Math.round(Math.min(EVENT_MAGNITUDE_CEILING, magnitude) * 100) / 100;
}

/** Calibrated ceiling for observed event magnitude multipliers. */
export const EVENT_MAGNITUDE_CEILING = 1.5;

/**
 * Converts an active event window into a staged disclosure. A reveal lead of
 * 25% of the duration creates a watch, then warning, then onset at the start.
 */
export function eventStage(
  event: Pick<EventState, 'startTick' | 'expiresAtTick'>,
  currentTick: number,
): EventStage {
  if (!Number.isSafeInteger(currentTick) || currentTick < 0) {
    throw new RangeError('current tick must be a non-negative integer');
  }
  if (
    !Number.isSafeInteger(event.startTick) ||
    event.startTick < 0 ||
    !Number.isSafeInteger(event.expiresAtTick) ||
    event.expiresAtTick < event.startTick
  ) {
    throw new RangeError('event window is invalid');
  }
  const duration = Math.max(1, event.expiresAtTick - event.startTick);
  const reveal = event.startTick - Math.ceil(duration * 0.25);
  const warning = event.startTick - Math.ceil(duration * 0.1);
  if (currentTick < reveal) return 'watch';
  if (currentTick < warning) return 'warning';
  if (currentTick < event.startTick) return 'warning';
  if (currentTick === event.startTick) return 'onset';
  if (currentTick < event.expiresAtTick) return 'active';
  return 'resolved';
}

/** Stock-out impact factor for an input or product shortage event. */
export function stockOutImpact(input: {
  readonly eventId: string;
  readonly severity: string;
  readonly daysOut: number;
}): { readonly priceMultiplier: number; readonly availabilityPct: number } {
  if (!Number.isFinite(input.daysOut) || input.daysOut < 0) {
    throw new RangeError('days out must be finite and non-negative');
  }
  const magnitude = eventMagnitude(input.eventId, input.severity);
  const priceMultiplier =
    Math.round((1 + magnitude * Math.min(1, input.daysOut / 14)) * 1000) / 1000;
  const availabilityPct = Math.round(
    Math.max(0, 100 - magnitude * Math.min(100, input.daysOut * 8)),
  );
  return { priceMultiplier, availabilityPct };
}

/** Highest compound multiplier overlapping active hazards can apply. */
export const EVENT_LOSS_COMPOUND_CEILING = 2;

/** Asset/financial loss factor for a quoted exposure in cents. */
export function eventLossCents(input: {
  readonly eventId: string;
  readonly severity: string;
  /** Raw campaign/step severity 0..1 used for band interpolation. */
  readonly rawSeverity?: number | undefined;
  readonly exposureCents: number;
  /** Optional compounding multiplier from overlapping active hazards. */
  readonly compoundFactor?: number | undefined;
}): number {
  if (!Number.isSafeInteger(input.exposureCents) || input.exposureCents < 0) {
    throw new RangeError('exposure must be a non-negative integer');
  }
  const factor =
    input.compoundFactor === undefined
      ? 1
      : Number.isFinite(input.compoundFactor) && input.compoundFactor >= 1
        ? Math.min(EVENT_LOSS_COMPOUND_CEILING, input.compoundFactor)
        : 1;
  return Math.round(
    input.exposureCents *
      Math.min(
        1,
        eventMagnitude(input.eventId, input.severity, input.rawSeverity),
      ) *
      factor,
  );
}

/** Objective event summary row with stage and magnitude, never causality. */
export interface EventSummaryRow {
  readonly id: string;
  readonly eventId: string;
  readonly name: string;
  readonly yearIndex: number;
  readonly day: number;
  readonly phase: EventState['phase'];
  readonly severity: EventState['severity'];
  readonly stage: EventStage;
  readonly magnitude: number;
  readonly affectedSystems: readonly string[];
  readonly statement: string;
}

/** Summarises recorded events with stage and magnitude for observation tools. */
export function summarizeEventBreadth(
  events: readonly EventState[],
  currentTick: number,
): readonly EventSummaryRow[] {
  return events.map((event) => {
    const stage = eventStage(event, currentTick);
    const magnitude = eventMagnitude(
      event.eventId,
      event.severity,
      event.rawSeverity,
    );
    return {
      id: event.id,
      eventId: event.eventId,
      name: event.name,
      yearIndex: event.yearIndex,
      day: event.day,
      phase: event.phase,
      severity: event.severity,
      stage,
      magnitude,
      affectedSystems: event.affectedSystems,
      statement: `${event.name} was recorded on year ${event.yearIndex}, day ${event.day}, phase ${event.phase}; stage ${stage}; severity ${event.severity}; magnitude ${magnitude}; affected systems: ${event.affectedSystems.join(', ')}.`,
    };
  });
}
