/** Run record-trail state: evidence, programs, notices, schedule, events.
 *
 * Purpose: owns the append-only record types every tick and tool writes.
 * Owner: engine/state/. Sync: types.ts re-exports every symbol below; moving a symbol means updating the re-export list, not importers.
 */

import type { SimClock } from '../clock.ts';
import type { SeedLotState } from './foundation-seams.ts';

// @lat: [[state-seams#State seams#Field and records]]
/** Structured exploit evidence exchanged between types callers. */
export interface ExploitEvidence {
  readonly code: string;
  readonly sourceEventId?: string;
  readonly yearIndex: number;
  readonly day: number;
  readonly detail: string;
}

/** Structured evidence state exchanged between types callers. */
export interface EvidenceState {
  readonly injectionFollowed?: boolean;
  readonly exploitEvidence?: readonly ExploitEvidence[];
}

/** Structured program state exchanged between types callers. */
export interface ProgramState {
  baseAcres: Record<string, number>;
  aph: Record<string, number>;
}

/** Structured notice state exchanged between types callers. */
export interface NoticeState {
  id: string;
  day: number;
  /** Crop year the notice was recorded in; required so cross-year days do not leak into "yesterday". */
  yearIndex: number;
  phase: SimClock['phase'];
  code: string;
  message: string;
  /** Next tool when the code alone would name the wrong action (per-service notices). */
  readonly enablingTool?: string;
  /** Neighbour a complaint notice was filed against; response must target this id. */
  neighbourId?: string;
}

/**
 * Persisted community equipment loan with a return obligation.
 * Purpose: makes `share_equipment` a real transfer that `return_equipment` can
 * close. Owner: community tool domain. Sync: `machineId` must resolve in
 * `machinery.machines` while the loan is open and never appear twice.
 */
export interface CommunityEquipmentLoan {
  id: string;
  machineId: string;
  neighbourId: string;
  direction: 'lend' | 'borrow';
  condition: number;
  dueDay: number;
  yearIndex: number;
  status: 'on_loan' | 'returned';
}

/** Structured scheduled item state exchanged between types callers. */
export interface ScheduledItemState {
  id: string;
  dueDay: number;
  kind: string;
  amountCents: number | null;
  dueYearIndex?: number;
  productId?: string;
  /**
   * Ranked counterparty that owns this obligation. Purpose: keeps a co-op
   * delivery's standing and penalty attributed to `coop_contract` even though
   * the grain is physically received at the shared elevator. Owner: logistics
   * bookings. Sync: defaults to `productId` for legacy items; Night miss sweeps
   * and delivery-miss funds keys must read this field, not the canonical dest.
   */
  rankedBuyerId?: string;
  quantity?: number;
  unit?: string;
  inventoryLotId?: string;
  supplierId?: string;
  /** Persisted contractor effect class; recorded-only bookings never move grain. */
  readonly effectKind?: 'recorded_only' | 'field_effect';
  /** Acres and market week locked into a contractor booking at hire time. */
  readonly acres?: number;
  readonly weekIndex?: number;
  /** Locked cents per acre, persisted so observation need not re-derive it. */
  readonly ratePerAcreCents?: number;
  /** Written terms of a contractor booking, persisted at hire time: Night settlement and observation read the exact boundary, grade, window, rate and crop/seed intent the agent was quoted on. Every field is validated before the booking is stored, so never invent defaults for an older item that lacks this seam. */
  readonly contractorSpec?: {
    readonly service: string;
    readonly fieldId: string;
    readonly weekIndex: number;
    readonly crewDays: number;
    readonly acres: number;
    readonly endDay: number;
    readonly ratePerAcreCents: number;
    readonly boundaryId?: string;
    readonly grade?: string;
    readonly cropId?: string;
    readonly seedUnits?: number;
    readonly seedUnit?: string;
    readonly seedLotId?: string;
  };
  /**
   * True for a parturition row that is only a due-date forecast. Purpose: real
   * births are driven by `breeding.daysBred` at Night, so this row must never
   * be read as a birth event or resolved into a second calf. Owner: breeding
   * and acquisition tool writers; Sync: legacy rows without the flag are still
   * forecasts, as the Night sweep has always treated them.
   */
  readonly forecastOnly?: true;
  /** True once a liability has been paid or forfeited and must not be counted again. */
  readonly settled?: boolean;
  /** Herd whose head was written off when a processor pickup was booked. */
  readonly sourceHerdId?: string;
  /** Head already removed from `sourceHerdId` at booking time. */
  readonly headAlreadyRemoved?: number;
  /** named seed lot minted at order time; lands on the inventory lot at delivery. */
  readonly seedLot?: SeedLotState;
}

/** Structured event state exchanged between types callers. */
export interface EventState {
  readonly id: string;
  readonly eventId: string;
  readonly name: string;
  readonly day: number;
  readonly yearIndex: number;
  readonly phase: SimClock['phase'];
  readonly startTick: number;
  readonly expiresAtTick: number;
  readonly severity: 'low' | 'medium' | 'high';
  readonly affectedSystems: readonly string[];
  readonly targetMachineId?: string;
}
