/** Builds compact agent-visible observations and deltas from internal farm state. */
import type { FarmState } from './state/types.ts';

export interface Observation {
  readonly day: number;
  readonly phase: string;
  readonly tick: number;
  readonly cashCents: number;
  readonly fieldCount: number;
  readonly workOrderCount: number;
  readonly noticeCount: number;
  readonly workOrderIds: readonly string[];
  readonly noticeCodes: readonly string[];
}

/** Builds an agent-visible observation from the current state. */
export function buildObservation(state: FarmState): Observation {
  return {
    day: state.clock.day,
    phase: state.clock.phase,
    tick: state.clock.ticks,
    cashCents: state.finance.cashCents,
    fieldCount: state.fields.length,
    workOrderCount: state.workOrders.length,
    noticeCount: state.notices.length,
    workOrderIds: state.workOrders.map((order) => order.id),
    noticeCodes: state.notices.map((notice) => notice.code),
  };
}

/** Returns changed counters, or the full current observation when no baseline exists. */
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
