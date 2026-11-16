/** Single phase-transition authority: shared budgets, sleep parsing, day advance.
 *
 * Task 01 extracts the pieces of clock ownership that must agree across the
 * dispatcher path, the direct path, lifecycle drivers, and the provider loop:
 * one transition bound per end_day cascade, one sleep-argument parser, one
 * wake-alert reader, and one driver day-advance helper. The per-path advance
 * implementations stay where they are (unifying them is separate work); this
 * module only holds the parts that must be identical.
 */
import { PHASES } from '../engine/clock.ts';
import {
  criticalWakeAlerts,
  type WakeInterrupt,
} from '../engine/realism/zone-observation.ts';
import type { FarmState } from '../engine/state/types.ts';
import type { ToolSession } from './dispatcher.ts';

// @lat: [[runner-internals#Runner internals#Phase control and reflection]]
// @lat: [[simulation#Simulation core#Sleep and multi-day advance]]
/** Hard bound for end_day-style cascades: four phases plus one spare tick.
 *
 * A correct cascade always terminates in at most four transitions; anything
 * beyond that is a stuck clock (e.g. bankruptcy freezing the phase), never a
 * slow day. Both end_day loops share this bound.
 */
export const MAX_END_DAY_TRANSITIONS = PHASES.length + 1;

/** Structured multi-day sleep request exchanged between sleep callers. */
export interface SleepRequest {
  readonly wakeInDays: number;
  readonly interrupt: WakeInterrupt;
}

/** Named sleep wake reason variant used across sleep outcomes.
 *
 * Sleep suppresses reflection windows rather than waking for them: the model
 * chose not to interact for these days, and the evening cascade would
 * otherwise make multi-day sleep unusable on any active farm (nightly activity
 * trips eligibility daily). Suppressed windows are counted in the sleep
 * record; only alerts, bankruptcy wake early.
 */
export type SleepWakeReason =
  | { readonly reason: 'completed' }
  | { readonly reason: 'critical_alert'; readonly alertIds: readonly string[] }
  | { readonly reason: 'bankrupt' };

/** Parses a multi-day sleep request, mirroring the end_phase tool validation.
 *
 * Returns null for single-phase advances (wake_in_days absent or <= 1) and for
 * out-of-range values the tool already rejects; the dispatcher re-derives
 * rather than trusting the tool envelope so both paths share one parser.
 */
export function parseSleepRequest(args: unknown): SleepRequest | null {
  if (args === null || typeof args !== 'object') return null;
  const input = args as Record<string, unknown>;
  const rawWake = input['wake_in_days'] ?? input['wakeInDays'];
  if (
    typeof rawWake !== 'number' ||
    !Number.isSafeInteger(rawWake) ||
    rawWake <= 1 ||
    rawWake > 30
  ) {
    return null;
  }
  const rawInterrupt = input['interrupt'];
  return {
    wakeInDays: rawWake,
    interrupt: rawInterrupt === 'none' ? 'none' : 'critical',
  };
}

/** Wake-worthy alert ids for the current state (empty when quiet). */
export function criticalAlertIds(state: FarmState): readonly string[] {
  return criticalWakeAlerts(state).map((alert) => alert.id);
}

/** Structured day-advance invocation exchanged between day-advance callers. */
export type DayAdvanceInvoke = (
  name: string,
  args?: unknown,
) => Promise<{ readonly code: string }>;

/**
 * Closes the day when — and only when — a reflection window is open.
 *
 * The reflection flag is incidental (daily coop/finance activity usually trips
 * it), so the day count must not depend on it: calling end_day on a quiet
 * morning advances a second full day. Returns the end_day envelope when a
 * reflection window was closed, else null.
 *
 */
export async function closeDayIfReflecting(
  session: ToolSession,
  invoke: DayAdvanceInvoke,
): Promise<{ readonly code: string } | null> {
  if (session.reflectionPhase) {
    return invoke('end_day');
  }
  return null;
}

/**
 * Advances exactly one driver day: three end_phase steps (already morning via
 * the evening cascade), then a reflection-gated day close.
 */
export async function advanceDriverDay(
  session: ToolSession,
  invoke: DayAdvanceInvoke,
): Promise<{ readonly code: string } | null> {
  await invoke('end_phase');
  await invoke('end_phase');
  await invoke('end_phase');
  return closeDayIfReflecting(session, invoke);
}
