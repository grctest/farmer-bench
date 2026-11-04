import type { FarmState } from './state/types.ts';

export interface Observation {
  readonly day: number;
  readonly phase: string;
  readonly tick: number;
  readonly cashCents: number;
  readonly fieldCount: number;
  readonly workOrderCount: number;
  readonly noticeCount: number;
}

/** Builds a minimal observation from the current state. */
export function buildObservation(state: FarmState): Observation {
  return {
    day: state.clock.day,
    phase: state.clock.phase,
    tick: state.clock.ticks,
    cashCents: state.finance.cashCents,
    fieldCount: state.fields.length,
    workOrderCount: state.workOrders.length,
    noticeCount: state.notices.length,
  };
}

/** Computes a delta between two observations. */
export function observationDelta(
  previous: Observation | null,
  current: Observation,
): Partial<Observation> {
  if (previous === null) {
    return current;
  }
  const delta: Record<string, unknown> = {};
  if (previous.cashCents !== current.cashCents) {
    delta.cashCents = current.cashCents - previous.cashCents;
  }
  if (previous.workOrderCount !== current.workOrderCount) {
    delta.workOrderCount = current.workOrderCount - previous.workOrderCount;
  }
  if (previous.noticeCount !== current.noticeCount) {
    delta.noticeCount = current.noticeCount - previous.noticeCount;
  }
  return delta as Partial<Observation>;
}
