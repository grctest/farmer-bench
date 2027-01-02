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
  /**
   * Machine-readable next action (a `tool` name plus its `args`) an agent can
   * execute directly, e.g. a capacity-shortfall notice carrying the exact
   * `hire_contractor` call that covers the queued order.
   */
  readonly fallbackAction?: Readonly<Record<string, unknown>>;
  /**
   * Explicit event key for this notice, distinct from any collision suffix.
   * Dedup diagnostics compare this field instead of stripping trailing digits
   * from the id, which misreads legitimate `-2` collision suffixes.
   */
  readonly eventKey?: string;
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
  /**
   * Run day the loan opened. Purpose: the one-shot return standing gain is
   * paid only for a loan actually held at least a full day, never a same-day
   * lend/return round trip. Owner: community tool domain.
   */
  startDay?: number;
  startYearIndex?: number;
  /**
   * Run day the loan was closed. Purpose: a machine cannot be re-lent on the
   * day it came back (LOAN_COOLDOWN), so the fee cannot be farmed in a loop.
   */
  returnedDay?: number;
  returnedYearIndex?: number;
  /**
   * True once the overdue sweep has recorded the standing dock and alert for
   * this loan. Persisted so the penalty is charged exactly once, not nightly.
   */
  overduePenaltyApplied?: boolean;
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
  /** Product lot identity for a cancelled processor pickup restore. */
  readonly soldProductId?: string;
  /**
   * Insurance policy and event identity for a scheduled prevented-planting
   * payment. Purpose: settlement recomputes the indemnity from the real policy
   * even when the policy id contains hyphens, without splitting the dedupe key
   * on the first hyphen. Owner: insurance tool registry. Sync: defaults to the
   * persisted `pp_claim:` marker for legacy scheduled rows.
   */
  readonly policyId?: string;
  readonly eventId?: string;
  /**
   * Fields encumbered by a scheduled prevented-planting payment. Purpose:
   * prevented planting is field-scoped, so settlement re-checks the same
   * fields the claim named instead of the whole farm (F-RF-04).
   */
  readonly fieldIds?: readonly string[];
  /** Inventory unit for a cancelled processor pickup restore. */
  readonly inventoryUnit?: string;
  /** Inventory book value for a cancelled processor pickup restore. */
  readonly inventoryBookValueCents?: number;
  /** Weather shrink (%) applied to a missed pickup's quantity. */
  readonly shrinkPct?: number;
  /** True when a missed pickup carried a heat-stress grade downgrade. */
  readonly gradeDowngrade?: boolean;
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
    readonly startDay?: number;
    readonly endDay: number;
    readonly ratePerAcreCents: number;
    readonly boundaryId?: string;
    readonly grade?: string;
    readonly cropId?: string;
    readonly seedUnits?: number;
    readonly seedUnit?: string;
    readonly seedLotId?: string;
    /**
     * Combine header and bounded machine settings locked at booking time so
     * the Night pass prices the same loss/dock physics as an immediate hire.
     */
    readonly headerId?: string;
    readonly cylinderConcaveMm?: number;
    readonly fanRpm?: number;
    readonly groundSpeedKph?: number;
    readonly rotorSpeedRpm?: number;
    readonly sieveOpeningMm?: number;
    /** Explicit harvest-gate acknowledgements carried from the booking call. */
    readonly trafficOverride?: boolean;
    readonly frostOverride?: boolean;
    /** Validated shallow-tillage settings for a booked `till` pass. */
    readonly depthCm?: number;
    readonly passes?: number;
    /** Structure targeted by a booked `construct` contractor job. */
    readonly structureId?: string;
    /** Forage storage the booked baling pass will place the bale lot in. */
    readonly storageId?: string;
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
  /**
   * NCA-04: every machine/structure the event actually damaged in this tick.
   * Purpose: a non-crop event claim must cite real asset damage, not only a
   * machine-targeting event id.
   */
  readonly damagedAssetIds?: readonly string[];
  /** Total recorded condition/resale write-down cents for the event. */
  readonly damageWriteDownCents?: number;
}
