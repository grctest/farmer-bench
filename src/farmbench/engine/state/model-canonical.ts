/** Provides per-domain canonical envelopes and round trips for persisted models. */
import type { ApiaryState } from '../bees.ts';
import type { LedgerState } from '../ledger.ts';
import type { MarketState } from '../markets.ts';
import type { WorkOrderState } from '../scheduler/work-orders.ts';
import {
  type CanonicalEnvelope,
  encodeCanonical,
  hashCanonical,
  roundTripCanonical,
  toCanonical,
} from './canonical.ts';
import type {
  EventState,
  FieldState,
  FinanceState,
  HerdState,
  InventoryLotState,
  LandParcelState,
  MachineState,
  NoticeState,
  ScheduledItemState,
  StructureState,
} from './types.ts';

/** Domain models that own an explicit canonical round-trip contract. */
export interface StateModelMap {
  readonly field: FieldState;
  readonly machine: MachineState;
  readonly inventory_lot: InventoryLotState;
  readonly structure: StructureState;
  readonly herd: HerdState;
  readonly apiary: ApiaryState;
  readonly parcel: LandParcelState;
  readonly ledger: LedgerState;
  readonly market: MarketState;
  readonly work_order: WorkOrderState;
  readonly notice: NoticeState;
  readonly scheduled: ScheduledItemState;
  readonly event: EventState;
  readonly finance: FinanceState;
}

/** Named state model kind variant used across model canonical. */
export type StateModelKind = keyof StateModelMap;

// @lat: [[state-model#State model#Model canonicalization]]
/** Wraps one domain model in the versioned canonical envelope. */
export function toModelCanonical<K extends StateModelKind>(
  kind: K,
  payload: StateModelMap[K],
): CanonicalEnvelope<StateModelMap[K]> {
  return toCanonical(kind, payload);
}

/** Encodes one domain model to canonical bytes. */
export function encodeModel<K extends StateModelKind>(
  kind: K,
  payload: StateModelMap[K],
): string {
  return encodeCanonical(kind, payload);
}

/** Hashes one domain model independently of key insertion order. */
export function hashModel<K extends StateModelKind>(
  kind: K,
  payload: StateModelMap[K],
): string {
  return hashCanonical(kind, payload);
}

/** Round-trips one domain model through canonical JSON, preserving its payload. */
export function roundTripModel<K extends StateModelKind>(
  kind: K,
  payload: StateModelMap[K],
): StateModelMap[K] {
  return roundTripCanonical(kind, payload);
}
