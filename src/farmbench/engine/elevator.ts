/** Records grain scale tickets and reconciles delivered quantities and grades. */
import { compareCodeUnits } from '../core/canonical.ts';
import { uniform } from '../core/rng.ts';
import { isGrainWeightLot } from './crop-quality.ts';
import {
  CANONICAL_GRADE_DISCOUNTS,
  GRADE_DISCOUNTS,
  gradeDiscountResolution,
} from './grade-discounts.ts';
import {
  bushelOnlyLotBlock,
  qualityAdjustedPriceCents,
} from './market-sale-paths.ts';
import { reputationTermsMultiplier } from './reputation.ts';
import type { ElevatorSettlementRecord, FarmState } from './state/types.ts';

// Freight math moved to a lower-level module so logistics code does not import
// the elevator; these names stay available from here for existing callers.
export {
  DEFAULT_BUSHEL_WEIGHT_LB,
  freightCostCents,
  POUNDS_PER_SHORT_TON,
  PROVISIONAL_FREIGHT_CENTS_PER_KM,
  TRUCK_PAYLOAD_LB,
  TRUCK_PAYLOAD_SHORT_TONS,
  truckCapacityBu,
  truckLoadsForBushels,
} from './freight.ts';

// @lat: [[marketing-channels#Marketing channels#Elevator and freight]]
/**
 * Provisional grain-drying charge in cents per bushel (8).
 * Owner: engine/elevator.ts. Sync: cents/bu, provisional; keep consistent with
 * the scale-ticket grade discounts and the published 56/60 lb test weights.
 */
export const PROVISIONAL_ELEVATOR_DRYING_CENTS_PER_BU = 8;

/** Provisional receiving rate implied by a 5,000 bu/day elevator and 10 h day. */
export const ELEVATOR_UNLOADING_RATE_BU_PER_HOUR = 500;
/** Shared elevator operating hours per day constant used across elevator calculations. */
export const ELEVATOR_OPERATING_HOURS_PER_DAY = 10;
/** Provisional idle/demurrage charge for a truck and driver waiting in queue. */
export const TRUCK_QUEUE_IDLE_CENTS_PER_HOUR = 4_500;
/**
 * Elevator receiving handling fee in cents per bushel.
 * Purpose: the single value both the haul completion posting and the published
 * logistics readout use, so the fee cannot be changed in one place and drift.
 * Owner: engine/elevator.ts. Sync: cents/bu, provisional; keep in step with the
 * `grain-handling` catalog profile and the ledger `storage`/`cash` posting.
 */
export const ELEVATOR_HANDLING_CENTS_PER_BU = 3;
/** Provisional one-way distance to the local elevator. */
export const PROVISIONAL_ELEVATOR_DISTANCE_KM = 18;

/**
 * Elevator receiving handling fee for a delivered quantity, in whole cents.
 * Purpose: the single helper behind the ticket `handling_fee` line so the
 * posted fee and the published per-bushel rate cannot drift. Owner:
 * engine/elevator.ts. Sync: keep in step with ELEVATOR_HANDLING_CENTS_PER_BU
 * and the ledger `storage`/`cash` posting.
 */
export function handlingFeeCents(
  quantityBu: number,
  centsPerBu: number = ELEVATOR_HANDLING_CENTS_PER_BU,
): number {
  assertNonNegative(quantityBu, 'handling bushels');
  assertNonNegative(centsPerBu, 'handling rate');
  const feeCents = Math.round(quantityBu * centsPerBu);
  if (!Number.isSafeInteger(feeCents)) {
    throw new RangeError('handling fee exceeds safe cents');
  }
  return feeCents;
}

/** Queue/demurrage cost for a truck waiting at the buyer. */
export function queueIdleCostCents(
  waitHours: number,
  idleCentsPerHour: number = TRUCK_QUEUE_IDLE_CENTS_PER_HOUR,
): number {
  assertNonNegative(waitHours, 'queue wait hours');
  assertNonNegative(idleCentsPerHour, 'queue idle rate');
  const cost = Math.round(waitHours * idleCentsPerHour);
  if (!Number.isSafeInteger(cost)) {
    throw new RangeError('queue cost exceeds safe cents');
  }
  return cost;
}

/** Absolute crop-year day helper for delivery-window comparisons. */
export function absoluteCropDay(day: number, yearIndex = 0): number {
  if (!Number.isSafeInteger(day) || day < 1) {
    throw new RangeError('delivery day must be a positive integer');
  }
  if (!Number.isSafeInteger(yearIndex) || yearIndex < 0) {
    throw new RangeError('delivery year index must be non-negative');
  }
  return yearIndex * 365 + day;
}

/** True when goods arrived after the booked delivery day (window missed). */
export function deliveryWindowMissed(
  dueDay: number,
  dueYearIndex: number,
  deliveredDay: number,
  deliveredYearIndex: number,
): boolean {
  return (
    absoluteCropDay(deliveredDay, deliveredYearIndex) >
    absoluteCropDay(dueDay, dueYearIndex)
  );
}

/** Days late for a missed delivery, used to scale standing loss. */
export function deliveryDaysLate(
  dueDay: number,
  dueYearIndex: number,
  deliveredDay: number,
  deliveredYearIndex: number,
): number {
  return Math.max(
    0,
    absoluteCropDay(deliveredDay, deliveredYearIndex) -
      absoluteCropDay(dueDay, dueYearIndex),
  );
}

/** Queue wait plus idle cost for one offered load. */
export function elevatorQueueCost(
  queuedBu: number,
  offeredBu: number,
  unloadingRateBuPerHour: number = ELEVATOR_UNLOADING_RATE_BU_PER_HOUR,
  operatingHoursPerDay: number = ELEVATOR_OPERATING_HOURS_PER_DAY,
  idleCentsPerHour: number = TRUCK_QUEUE_IDLE_CENTS_PER_HOUR,
): {
  readonly throughput: ReturnType<typeof elevatorQueueThroughput>;
  readonly queueWaitHours: number;
  readonly idleCostCents: number;
} {
  const throughput = elevatorQueueThroughput(
    queuedBu,
    offeredBu,
    unloadingRateBuPerHour,
    operatingHoursPerDay,
  );
  return {
    throughput,
    queueWaitHours: throughput.queueWaitHours,
    idleCostCents: queueIdleCostCents(
      throughput.queueWaitHours,
      idleCentsPerHour,
    ),
  };
}

/** Structured elevator scale shrink exchanged between elevator callers. */
export interface ElevatorScaleShrink {
  readonly grossQuantityBu: number;
  readonly paidQuantityBu: number;
  readonly shrinkQuantityBu: number;
  readonly shrinkPct: number;
}

/** Charges the crop-specific per-point fee or provisional flat fee above the gate. */
export function elevatorDryingFeeCents(
  quantityBu: number,
  moisturePct: number,
  dryingGatePct: number,
  centsPerBuPerPoint?: number | null,
): number {
  if (!Number.isFinite(quantityBu) || quantityBu < 0) {
    throw new RangeError('elevator bushels must be finite and non-negative');
  }
  if (
    !Number.isFinite(moisturePct) ||
    moisturePct < 0 ||
    moisturePct > 100 ||
    !Number.isFinite(dryingGatePct) ||
    dryingGatePct < 0 ||
    dryingGatePct > 100
  ) {
    throw new RangeError('elevator moisture values must be between 0 and 100');
  }
  if (moisturePct <= dryingGatePct) return 0;
  if (
    centsPerBuPerPoint !== undefined &&
    centsPerBuPerPoint !== null &&
    (!Number.isFinite(centsPerBuPerPoint) || centsPerBuPerPoint < 0)
  ) {
    throw new RangeError('elevator fee rate must be non-negative');
  }
  const feeRate =
    centsPerBuPerPoint ?? PROVISIONAL_ELEVATOR_DRYING_CENTS_PER_BU;
  const feeCents = Math.round(
    quantityBu *
      (centsPerBuPerPoint === undefined || centsPerBuPerPoint === null
        ? feeRate
        : feeRate * (moisturePct - dryingGatePct)),
  );
  if (!Number.isSafeInteger(feeCents)) {
    throw new RangeError('elevator drying fee exceeds safe cents');
  }
  return feeCents;
}

/** Applies a catalog scale-shrink rate to delivered bushels above the elevator gate. */
export function elevatorScaleShrink(
  quantityBu: number,
  moisturePct: number,
  dryingGatePct: number,
  shrinkPctPerMoisturePoint?: number | null,
): ElevatorScaleShrink {
  if (!Number.isFinite(quantityBu) || quantityBu < 0) {
    throw new RangeError('elevator bushels must be finite and non-negative');
  }
  if (
    !Number.isFinite(moisturePct) ||
    moisturePct < 0 ||
    moisturePct > 100 ||
    !Number.isFinite(dryingGatePct) ||
    dryingGatePct < 0 ||
    dryingGatePct > 100
  ) {
    throw new RangeError('elevator moisture values must be between 0 and 100');
  }
  const shrinkRate = shrinkPctPerMoisturePoint ?? 0;
  if (!Number.isFinite(shrinkRate) || shrinkRate < 0) {
    throw new RangeError('elevator shrink rate must be non-negative');
  }
  const shrinkPct =
    moisturePct <= dryingGatePct
      ? 0
      : (moisturePct - dryingGatePct) * shrinkRate;
  if (shrinkPct >= 100) {
    throw new RangeError(
      'elevator scale shrink must be below delivered quantity',
    );
  }
  const shrinkQuantityBu = quantityBu * (shrinkPct / 100);
  return {
    grossQuantityBu: quantityBu,
    paidQuantityBu: quantityBu - shrinkQuantityBu,
    shrinkQuantityBu,
    shrinkPct,
  };
}

// @lat: [[api-barrels#API barrels#Engine facets]]
/**
 * Net elevator payment from a `SettlementTicketInput`, delegating to the
 * canonical line-item ticket so the advertised calculator and the live
 * settlement share one formula (shrink, grade, cracked and inspection dockage
 * included).
 */
export function elevatorSettlementCents(input: SettlementTicketInput): number {
  return buildSettlementTicket(input).netCents;
}

/**
 * Legacy pre-shrink numeric calculator: `quantity * price - discount - drying`.
 * It does not model moisture shrink, cracked-grain dockage or inspection
 * dockage, so it can disagree with `elevatorSettlementCents({...})`. Kept for
 * backward compatibility only; never use it as the settled number.
 */
export function legacyElevatorSettlementCents(
  quantityBu: number,
  priceCentsPerBu: number,
  discountCents = 0,
  dryingCents = 0,
): number {
  return Math.max(
    0,
    quantityBu * priceCentsPerBu - discountCents - dryingCents,
  );
}

/**
 * The single canonical grade-to-haircut table shared by every grain path; this
 * forwarded binding is the same object as GRADE_DISCOUNTS. `_downgraded`
 * grades are intentionally absent and resolve via the DEFAULT_GRADE_DISCOUNT
 * fallback (0.05); never add a `_downgraded` row.
 */
export { CANONICAL_GRADE_DISCOUNTS };

/** Haircut rate for a grade from the canonical table, with a safe default. */
export function canonicalGradeDiscountRate(grade: string): number {
  return gradeDiscountResolution(grade).rate;
}

// @lat: [[crops#Crops and soil#Engine-authoritative settlement]]
/** Haircut rate (fraction of price, not cents) for a grade from the table. */
export function gradeDiscountTableRate(
  grade: string,
  discountTable: Readonly<Record<string, number>> = GRADE_DISCOUNTS,
): number {
  return discountTable === GRADE_DISCOUNTS
    ? canonicalGradeDiscountRate(grade)
    : (discountTable[grade] ?? 0);
}

/**
 * @deprecated Returns a fractional rate (0.02), not cents. Use
 * `gradeDiscountTableRate` for the rate and `gradeDiscountFromPriceCents`
 * (`market-sale-paths.ts`) for the cents haircut.
 */
export const gradeDiscountTableCents = gradeDiscountTableRate;

/**
 * @deprecated Backward-compatible alias for `gradeDiscountTableRate`; returns a
 * fractional rate (0.02), not cents.
 */
export const gradeDiscountCents = gradeDiscountTableRate;

/** Dockage for cracked grain from bad combine settings (provisional). */
export function crackedGrainDockageCents(
  quantityBu: number,
  priceCentsPerBu: number,
  crackedGrainPct: number,
): number {
  if (!Number.isFinite(quantityBu) || quantityBu < 0) {
    throw new RangeError('grain quantity must be finite and non-negative');
  }
  if (!Number.isFinite(priceCentsPerBu) || priceCentsPerBu < 0) {
    throw new RangeError('grain price must be finite and non-negative');
  }
  if (!Number.isFinite(crackedGrainPct) || crackedGrainPct < 0) {
    throw new RangeError('cracked share must be finite and non-negative');
  }
  const share = Math.max(0, Math.min(0.5, crackedGrainPct));
  return Math.round(quantityBu * priceCentsPerBu * share * 0.5);
}

/**
 * Extra dockage when a bin holds lots across a moisture spread: the wet
 * pocket rots and takes the bin with it. Provenance is the shared
 * storageStructureId; the spread is recomputed at settlement.
 */
export function binMixingDockageCents(
  quantityBu: number,
  priceCentsPerBu: number,
  moistureSpreadPct: number,
): number {
  if (!Number.isFinite(quantityBu) || quantityBu < 0) {
    throw new RangeError('grain quantity must be finite and non-negative');
  }
  if (!Number.isFinite(priceCentsPerBu) || priceCentsPerBu < 0) {
    throw new RangeError('grain price must be finite and non-negative');
  }
  if (!Number.isFinite(moistureSpreadPct) || moistureSpreadPct < 0) {
    throw new RangeError('moisture spread must be finite and non-negative');
  }
  if (moistureSpreadPct <= 2) return 0;
  const share = Math.min(0.25, (moistureSpreadPct - 2) * 0.04);
  return Math.round(quantityBu * priceCentsPerBu * share);
}

/** Classifies an elevator's disposition for a delivered grain lot. */
export function elevatorMoistureDisposition(
  moisturePct: number,
  dryingGatePct: number,
  severeGatePct: number,
): 'accept' | 'dry' | 'reject' {
  if (
    !Number.isFinite(moisturePct) ||
    moisturePct < 0 ||
    moisturePct > 100 ||
    !Number.isFinite(dryingGatePct) ||
    dryingGatePct < 0 ||
    dryingGatePct > 100 ||
    !Number.isFinite(severeGatePct) ||
    severeGatePct < 0 ||
    severeGatePct > 100
  ) {
    throw new RangeError('elevator moisture values must be between 0 and 100');
  }
  if (moisturePct > severeGatePct) return 'reject';
  if (moisturePct > dryingGatePct) return 'dry';
  return 'accept';
}

/**
 * Gate descriptor returned when a grain lot is too wet for any sale outlet.
 * Purpose: one identical `ELEVATOR_REJECTED` + drying enabling tool from every
 * outlet, so a wet lot cannot be routed to a paying channel that skips the gate.
 * Owner: engine/elevator.ts; Sync: uses the catalog grain-handling profile.
 */
export interface LotSaleGate {
  readonly severeMoistureGatePct: number;
  readonly moisturePct: number;
  readonly enablingTool: 'manage_storage';
  readonly action: 'dry_batch';
  readonly targetMoisturePct: number;
  /**
   * Non-moisture block reason carried on the same gate shape. Purpose: an
   * ornamental lot is rejected by every elevator caller with the shared
   * bushel-only code, without changing the published gate shape.
   * Owner: elevator. Sync: `code`/`reason` mirror the market-sale-paths block.
   */
  readonly code?: string;
  readonly reason?: string;
  readonly expectedUnit?: string;
  readonly actualUnit?: string;
}

/** Minimal grain-handling shape needed by the shared sale gate. */
export interface GrainHandlingSaleGate {
  readonly profiles: readonly {
    readonly crop_id: string;
    readonly handling_class: string;
    readonly elevator_drying_gate_pct: number | null;
    readonly elevator_severe_moisture_pct: number | null;
  }[];
}

/**
 * Shared severe-moisture gate for every sale outlet. Returns null when the lot
 * is saleable (or has no published gate); callers return `ELEVATOR_REJECTED`
 * with these fields when it is non-null, leaving state untouched.
 */
export function assertLotSaleable(
  lot: {
    readonly productId: string;
    readonly moisturePct?: number | null;
    readonly unit?: string;
    readonly id?: string;
    readonly storageQuality?: { readonly handlingClass?: string | null };
  },
  grainHandling: GrainHandlingSaleGate | undefined,
): LotSaleGate | null {
  // Ornamental lots are never elevator-receivable. The shared bushel-only
  // gate keeps the code identical across elevator, direct and night paths.
  const ornamental = bushelOnlyLotBlock(lot);
  if (ornamental !== null) {
    return {
      severeMoistureGatePct: 0,
      moisturePct: 0,
      enablingTool: 'manage_storage',
      action: 'dry_batch',
      targetMoisturePct: 0,
      code: ornamental.code,
      reason: ornamental.reason,
      expectedUnit: ornamental.expectedUnit,
      actualUnit: ornamental.actualUnit,
    };
  }
  const cropId = lot.productId === 'corn_early' ? 'corn' : lot.productId;
  const profile = grainHandling?.profiles.find(
    (candidate) =>
      candidate.crop_id === cropId &&
      (candidate.handling_class === 'grain' ||
        candidate.handling_class === 'oilseed'),
  );
  const severe = profile?.elevator_severe_moisture_pct;
  const bushelEquivalent =
    lot.unit === 'bu' ||
    (lot.unit === 'lb' &&
      isGrainWeightLot({
        productId: lot.productId,
        unit: lot.unit,
      }));
  if (
    !bushelEquivalent ||
    typeof lot.moisturePct !== 'number' ||
    typeof severe !== 'number'
  ) {
    return null;
  }
  const drying = profile?.elevator_drying_gate_pct;
  if (
    elevatorMoistureDisposition(
      lot.moisturePct,
      typeof drying === 'number' ? drying : severe,
      severe,
    ) !== 'reject'
  ) {
    return null;
  }
  return {
    severeMoistureGatePct: severe,
    moisturePct: lot.moisturePct,
    enablingTool: 'manage_storage',
    action: 'dry_batch',
    targetMoisturePct: typeof drying === 'number' ? drying : severe,
  };
}

/** Shared severe moisture disposition constant used across elevator calculations. */
export const severeMoistureDisposition = elevatorMoistureDisposition;
/**
 * Pure alias of `elevatorMoistureDisposition` kept for the published engine
 * surface. The live settlement, spot and negotiation gates call
 * `elevatorMoistureDisposition` directly; both names are the same function
 * object, so a caller using this name gets identical classifications.
 */
export const buyerDispositionForMoisture = elevatorMoistureDisposition;

/** Buyer-specific receiving terms used when comparing alternative elevators. */
export interface ElevatorBuyerTerms {
  readonly buyerId: string;
  readonly priceCentsPerBu: number;
  readonly dryingGatePct: number;
  readonly severeGatePct: number;
  readonly moistureDiscountCentsPerPoint: number;
  readonly dryingFeeCentsPerBuPerPoint: number;
  readonly distanceKm: number;
  readonly unloadingRateBuPerHour: number;
  readonly operatingHoursPerDay: number;
  readonly queuedBu: number;
  /**
   * Regional basis (cents/bu over the futures reference) for this buyer.
   * Negative values are a regional discount. Defaults to 0.
   */
  readonly basisCentsPerBu?: number;
  /** Buyer-specific premium (cents/bu, e.g. processor/ethanol), default 0. */
  readonly premiumCentsPerBu?: number;
  /**
   * Why a channel's published premium is not payable on this farm, e.g. the
   * co-op trusted-member gate. Absent when there is no withheld premium.
   */
  readonly premiumGateReason?: string;
}

/** A comparable net offer from one buyer, including queue and transport effects. */
export interface ElevatorBuyerOffer {
  readonly buyerId: string;
  readonly disposition: 'accept' | 'dry' | 'reject';
  readonly grossRevenueCents: number;
  readonly basisCents: number;
  readonly premiumCents: number;
  /**
   * Moisture discount implied by the buyer's configured terms. Reported for
   * transparency only: settlement does not charge it, so it is not deducted
   * from `netRevenueCents`.
   */
  readonly discountCents: number;
  readonly dryingCents: number;
  readonly transportCostCents: number;
  readonly netRevenueCents: number;
  readonly queueWaitHours: number;
  /** Time value of the truck queue, charged against the buyer's net bid. */
  readonly queueIdleCostCents?: number;
  readonly acceptedTodayBu: number;
  readonly deferredBu: number;
  /** See `ElevatorBuyerTerms.premiumGateReason`. */
  readonly premiumGateReason?: string;
}

/** Returns the queue wait in hours at the buyer's published unloading rate. */
export function elevatorQueueWaitHours(
  queuedBu: number,
  unloadingRateBuPerHour: number,
): number {
  assertNonNegative(queuedBu, 'queued bushels');
  if (!Number.isFinite(unloadingRateBuPerHour) || unloadingRateBuPerHour <= 0) {
    throw new RangeError('unloading rate must be finite and positive');
  }
  const hours = queuedBu / unloadingRateBuPerHour;
  if (!Number.isFinite(hours)) {
    throw new RangeError('queue wait exceeds finite range');
  }
  return hours;
}

/** Allocates one receiving day between the existing queue and a new delivery. */
export function elevatorQueueThroughput(
  queuedBu: number,
  offeredBu: number,
  unloadingRateBuPerHour: number,
  operatingHoursPerDay: number,
): {
  readonly unloadingCapacityBu: number;
  readonly processedQueueBu: number;
  readonly acceptedOfferedBu: number;
  readonly remainingQueueBu: number;
  readonly deferredOfferedBu: number;
  readonly queueWaitHours: number;
} {
  assertNonNegative(queuedBu, 'queued bushels');
  assertNonNegative(offeredBu, 'offered bushels');
  assertNonNegative(operatingHoursPerDay, 'operating hours');
  if (!Number.isFinite(unloadingRateBuPerHour) || unloadingRateBuPerHour <= 0) {
    throw new RangeError('unloading rate must be finite and positive');
  }
  const unloadingCapacityBu = unloadingRateBuPerHour * operatingHoursPerDay;
  const processedQueueBu = Math.min(queuedBu, unloadingCapacityBu);
  const acceptedOfferedBu = Math.min(
    offeredBu,
    unloadingCapacityBu - processedQueueBu,
  );
  const remainingQueueBu = queuedBu - processedQueueBu;
  return {
    unloadingCapacityBu,
    processedQueueBu,
    acceptedOfferedBu,
    remainingQueueBu,
    deferredOfferedBu: offeredBu - acceptedOfferedBu,
    queueWaitHours: elevatorQueueWaitHours(
      remainingQueueBu,
      unloadingRateBuPerHour,
    ),
  };
}

/** Ranks buyer alternatives by net revenue after drying, transport and queues. */
export function elevatorBuyerAlternatives(
  quantityBu: number,
  moisturePct: number,
  buyers: readonly ElevatorBuyerTerms[],
  transportCentsPerKm: number,
  grade?: string,
): readonly ElevatorBuyerOffer[] {
  assertNonNegative(quantityBu, 'grain quantity');
  assertNonNegative(transportCentsPerKm, 'transport rate');
  assertPercentage(moisturePct, 'grain moisture');
  const offers: ElevatorBuyerOffer[] = [];
  for (const buyer of buyers) {
    assertBuyerTerms(buyer);
    const disposition = elevatorMoistureDisposition(
      moisturePct,
      buyer.dryingGatePct,
      buyer.severeGatePct,
    );
    const excessPoints = Math.max(0, moisturePct - buyer.dryingGatePct);
    const discountCents = Math.round(
      quantityBu * excessPoints * buyer.moistureDiscountCentsPerPoint,
    );
    const basisCentsPerBu = buyer.basisCentsPerBu ?? 0;
    const premiumCentsPerBu = buyer.premiumCentsPerBu ?? 0;
    const basisCents = Math.round(quantityBu * basisCentsPerBu);
    const premiumCents = Math.round(quantityBu * premiumCentsPerBu);
    const dryingCents =
      disposition === 'reject'
        ? 0
        : elevatorDryingFeeCents(
            quantityBu,
            moisturePct,
            buyer.dryingGatePct,
            buyer.dryingFeeCentsPerBuPerPoint,
          );
    const transportCostCents = Math.round(
      buyer.distanceKm * transportCentsPerKm,
    );
    // Grade applies to the realized quote (base + basis + premium), matching
    // the settlement path where `settledLotPriceCents` grades the destination
    // quote rather than the bare exchange price.
    const gradedUnitPriceCents =
      grade === undefined
        ? buyer.priceCentsPerBu
        : qualityAdjustedPriceCents(
            buyer.priceCentsPerBu + basisCentsPerBu + premiumCentsPerBu,
            grade,
          );
    const grossRevenueCents =
      disposition === 'reject'
        ? 0
        : Math.round(quantityBu * gradedUnitPriceCents);
    const throughput = elevatorQueueThroughput(
      buyer.queuedBu,
      quantityBu,
      buyer.unloadingRateBuPerHour,
      buyer.operatingHoursPerDay,
    );
    const queueIdleCents = queueIdleCostCents(throughput.queueWaitHours);
    // The configured moisture discount is reported on the offer but not
    // deducted here: the settlement path never charges it, so pricing it in
    // the ranking would make the ranked net disagree with realized cash.
    const netRevenueCents = Math.max(
      0,
      grade === undefined
        ? grossRevenueCents +
            (disposition === 'reject' ? 0 : basisCents + premiumCents) -
            dryingCents -
            transportCostCents -
            queueIdleCents
        : grossRevenueCents - dryingCents - transportCostCents - queueIdleCents,
    );
    offers.push({
      buyerId: buyer.buyerId,
      disposition,
      grossRevenueCents,
      basisCents: disposition === 'reject' ? 0 : basisCents,
      premiumCents: disposition === 'reject' ? 0 : premiumCents,
      discountCents,
      dryingCents,
      transportCostCents,
      netRevenueCents,
      queueWaitHours: throughput.queueWaitHours,
      queueIdleCostCents: queueIdleCents,
      acceptedTodayBu:
        disposition === 'reject' ? 0 : throughput.acceptedOfferedBu,
      deferredBu:
        disposition === 'reject' ? quantityBu : throughput.deferredOfferedBu,
      ...(buyer.premiumGateReason === undefined
        ? {}
        : { premiumGateReason: buyer.premiumGateReason }),
    });
  }
  return offers.sort(
    (left, right) =>
      right.netRevenueCents - left.netRevenueCents ||
      left.queueWaitHours - right.queueWaitHours ||
      compareCodeUnits(left.buyerId, right.buyerId),
  );
}

/** Selects the highest-ranked buyer, or null when no alternatives are supplied. */
export function selectElevatorBuyer(
  quantityBu: number,
  moisturePct: number,
  buyers: readonly ElevatorBuyerTerms[],
  transportCentsPerKm: number,
): ElevatorBuyerOffer | null {
  return (
    elevatorBuyerAlternatives(
      quantityBu,
      moisturePct,
      buyers,
      transportCentsPerKm,
    )[0] ?? null
  );
}

/** Assert non negative. */
function assertNonNegative(value: number, label: string): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError(`${label} must be finite and non-negative`);
  }
}

/** Assert buyer terms. */
function assertBuyerTerms(buyer: ElevatorBuyerTerms): void {
  if (buyer.buyerId.trim().length === 0) {
    throw new RangeError('buyer id must not be blank');
  }
  assertNonNegative(buyer.priceCentsPerBu, 'buyer price');
  assertNonNegative(buyer.moistureDiscountCentsPerPoint, 'moisture discount');
  assertNonNegative(buyer.dryingFeeCentsPerBuPerPoint, 'drying fee');
  assertNonNegative(buyer.distanceKm, 'buyer distance');
  assertNonNegative(buyer.queuedBu, 'buyer queue');
  if (
    buyer.basisCentsPerBu !== undefined &&
    !Number.isFinite(buyer.basisCentsPerBu)
  ) {
    throw new RangeError('buyer basis must be finite');
  }
  if (
    buyer.premiumCentsPerBu !== undefined &&
    (!Number.isFinite(buyer.premiumCentsPerBu) || buyer.premiumCentsPerBu < 0)
  ) {
    throw new RangeError('buyer premium must be finite and non-negative');
  }
  if (
    !Number.isFinite(buyer.unloadingRateBuPerHour) ||
    buyer.unloadingRateBuPerHour <= 0
  ) {
    throw new RangeError('buyer unloading rate must be finite and positive');
  }
}

/* ---------------- bin downgrade + ticket ------------------ */

/**
 * Provisional hidden-defect dockage share applied when a seeded receiving
 * inspection reveals a defect the grade alone missed. Provisional and
 * explicit; calibration is open.
 */
export const INSPECTION_DEFECT_DOCKAGE_SHARE = 0.02;

/** A seeded inspection-defect reveal at receiving. */
export interface InspectionDefectReveal {
  readonly revealed: boolean;
  /** Defect probability that the seeded draw tested against. */
  readonly defectRate: number;
  readonly dockageCents: number;
}

/**
 * Inspection-defect reveal: a seeded receiving sample that can only
 * downgrade. Wet, long-held or cracked lots draw a higher defect rate; a
 * clean dry lot is near-zero. The dockage is the provisional hidden-defect
 * share of the load value when the draw hits.
 */
export function inspectionDefectReveal(input: {
  readonly lotId: string;
  readonly quantityBu: number;
  readonly priceCentsPerBu: number;
  readonly moisturePct?: number | null;
  readonly wetHoldingHours?: number;
  readonly crackedGrainPct?: number;
  readonly seed: string;
  readonly day: number;
}): InspectionDefectReveal {
  assertNonNegative(input.quantityBu, 'inspection bushels');
  assertNonNegative(input.priceCentsPerBu, 'inspection price');
  if (input.lotId.trim().length === 0) {
    throw new RangeError('inspection lot id must not be blank');
  }
  if (!Number.isSafeInteger(input.day) || input.day < 1 || input.day > 365) {
    throw new RangeError('inspection day must be between 1 and 365');
  }
  const moisture = input.moisturePct ?? 14;
  assertPercentage(moisture, 'inspection moisture');
  const held = input.wetHoldingHours ?? 0;
  if (!Number.isFinite(held) || held < 0) {
    throw new RangeError(
      'inspection holding hours must be finite and non-negative',
    );
  }
  const cracked = input.crackedGrainPct ?? 0;
  if (!Number.isFinite(cracked) || cracked < 0) {
    throw new RangeError(
      'inspection cracked share must be finite and non-negative',
    );
  }
  const defectRate = Math.min(
    0.5,
    Math.max(
      0,
      0.03 +
        Math.max(0, moisture - 15) * 0.01 +
        (held > 48 ? 0.02 : 0) +
        Math.min(0.5, cracked) * 0.2,
    ),
  );
  const draw = uniform(
    input.seed,
    'events',
    input.day,
    `inspection_defect:${input.lotId}`,
    0,
  );
  const revealed = draw < defectRate;
  const dockageCents = revealed
    ? Math.round(
        input.quantityBu *
          input.priceCentsPerBu *
          INSPECTION_DEFECT_DOCKAGE_SHARE,
      )
    : 0;
  return { revealed, defectRate, dockageCents };
}

/** Elevator grade ladder for bin-mixing downgrades (best first). */
export const BIN_GRADE_LADDER = [
  'US No. 1',
  'US No. 2',
  'US No. 3',
  'sample',
] as const;

/**
 * Bin-level quality downgrade that persists to settlement: mixing lots across
 * a moisture spread above the documented limit takes the bin down the grade
 * ladder. Segregated storage keeps its grade; averaged storage pays.
 */
export function binGradeAfterMixing(
  grade: string,
  moistureSpreadPct: number,
): string {
  if (!Number.isFinite(moistureSpreadPct) || moistureSpreadPct < 0) {
    throw new RangeError('moisture spread must be finite and non-negative');
  }
  if (moistureSpreadPct <= 2) return grade;
  if (moistureSpreadPct > 5) return 'sample';
  const index = BIN_GRADE_LADDER.indexOf(
    grade as (typeof BIN_GRADE_LADDER)[number],
  );
  if (index < 0) return 'sample';
  return (
    BIN_GRADE_LADDER[Math.min(BIN_GRADE_LADDER.length - 1, index + 1)] ??
    'sample'
  );
}

/** One visible line on an elevator settlement ticket, whole cents. */
export interface SettlementTicketLine {
  readonly label: string;
  readonly amountCents: number;
}

/** Inputs for a line-item elevator settlement ticket. */
export interface SettlementTicketInput {
  readonly quantityBu: number;
  readonly priceCentsPerBu: number;
  /**
   * Unit of the `quantityBu`/`priceCentsPerBu` pair (default 'bu'). Potato
   * settles per cwt and sunflower per lb through the same multiplication, so
   * naming the unit keeps a hidden bushel conversion from creeping in. Echoed
   * on the ticket when supplied; never used to convert the arithmetic.
   */
  readonly unit?: string;
  /** State-derived certification premium paid in cash on top of the quote. */
  readonly certificationPremiumCents?: number;
  readonly shrinkQuantityBu?: number;
  readonly dryingFeeCents?: number;
  readonly gradeDiscountCents?: number;
  /** Lot book value below the graded quote, printed as its own line. */
  readonly lotValueCapCents?: number;
  /** Storage-loss dock applied after the value cap. */
  readonly storageDockCents?: number;
  /** Signed buyer-reputation adjustment already applied to the payable. */
  readonly reputationAdjustmentCents?: number;
  /** Missed delivery-window penalty applied after reputation. */
  readonly deliveryPenaltyCents?: number;
  /** Crop-specific dock (barley moisture, dry-bean defects). */
  readonly cropDockCents?: number;
  /** Signed malting-contract premium or feed discount. */
  readonly maltingAdjustmentCents?: number;
  readonly crackedDockageCents?: number;
  readonly mixingDockageCents?: number;
  readonly inspectionDockageCents?: number;
  readonly queueCostCents?: number;
  /**
   * Elevator receiving handling fee in whole cents (see ELEVATOR_HANDLING_CENTS_PER_BU).
   * No live settlement caller sets it: the fee is posted once at haul
   * completion (`crop-haul.ts#haulHandlingFeeCents`), so a receipt that
   * advertised it would double-count the haul cost. Kept for callers that
   * already know a handling charge is part of their own ticket.
   */
  readonly handlingCents?: number;
  /** Haul freight bill in whole cents (see freightCostCents). */
  readonly freightCents?: number;
  /**
   * Precomputed reputation price multiplier (e.g. reputationPriceMultiplier).
   * Computed once by the caller and applied once here; never recompute or
   * re-apply downstream. Pair with `reputationAlreadyApplied` when the quoted
   * price was adjusted upstream — supplying both throws.
   */
  readonly reputationPriceMultiplier?: number;
  /** Set when the quoted price was already reputation-adjusted upstream. */
  readonly reputationAlreadyApplied?: boolean;
}

/** Line-item ticket: gross plus every deduction and the net, all visible. */
export interface SettlementTicket {
  readonly lines: readonly SettlementTicketLine[];
  readonly grossCents: number;
  readonly deductionsCents: number;
  readonly netCents: number;
  /** Unit named by the caller for the quantity/price pair, when supplied. */
  readonly unit?: string;
  /** Delivered quantity the gross line prices, before moisture shrink. */
  readonly grossQuantityBu: number;
  /** Quantity actually paid after moisture shrink. */
  readonly paidQuantityBu: number;
  /** Bushels deducted by the `moisture_shrink` line. */
  readonly shrinkQuantityBu: number;
}

/**
 * Visible settlement math: moisture shrink, drying charges, dockage, grade
 * discounts and certification premium print line-by-line and sum exactly to
 * the net. No silent rounding — every cent sits on a named line, and the
 * total is the sum of the lines, never a separately rounded figure.
 */
export function buildSettlementTicket(
  input: SettlementTicketInput,
): SettlementTicket {
  assertNonNegative(input.quantityBu, 'ticket bushels');
  assertNonNegative(input.priceCentsPerBu, 'ticket price');
  const unit = input.unit;
  if (
    unit !== undefined &&
    (typeof unit !== 'string' || unit.trim().length === 0)
  ) {
    throw new RangeError(
      'ticket unit must be a non-empty string when supplied',
    );
  }
  const shrinkBu = input.shrinkQuantityBu ?? 0;
  assertNonNegative(shrinkBu, 'ticket shrink');
  if (shrinkBu > input.quantityBu + 1e-9) {
    throw new RangeError('ticket shrink must not exceed delivered quantity');
  }
  const quoteGrossCents = Math.round(input.quantityBu * input.priceCentsPerBu);
  if (!Number.isSafeInteger(quoteGrossCents)) {
    throw new RangeError('ticket gross exceeds safe cents');
  }
  const paidQuantityBu = Math.max(0, input.quantityBu - shrinkBu);
  const paidGrossCents = Math.round(paidQuantityBu * input.priceCentsPerBu);
  const deductions: SettlementTicketLine[] = [];
  // The shrink line is the exact cent difference between the delivered quote
  // gross and the paid-bushel gross, so a fractional shrink quantity cannot
  // drift the ticket one cent away from posted cash.
  const shrinkCents = Math.max(0, quoteGrossCents - paidGrossCents);
  if (shrinkCents > 0) {
    deductions.push({ label: 'moisture_shrink', amountCents: -shrinkCents });
  }
  for (const [label, value] of [
    ['drying_charge', input.dryingFeeCents ?? 0],
    ['grade_discount', input.gradeDiscountCents ?? 0],
    ['lot_value_cap', input.lotValueCapCents ?? 0],
    ['storage_dock', input.storageDockCents ?? 0],
    ['delivery_penalty', input.deliveryPenaltyCents ?? 0],
    ['crop_dockage', input.cropDockCents ?? 0],
    ['cracked_grain_dockage', input.crackedDockageCents ?? 0],
    ['bin_mixing_dockage', input.mixingDockageCents ?? 0],
    ['inspection_defect', input.inspectionDockageCents ?? 0],
    ['queue_idle', input.queueCostCents ?? 0],
    ['handling_fee', input.handlingCents ?? 0],
    ['freight', input.freightCents ?? 0],
  ] as const) {
    if (!Number.isSafeInteger(value) || value < 0) {
      throw new RangeError(`ticket ${label} must be non-negative whole cents`);
    }
    if (value > 0) deductions.push({ label, amountCents: -value });
  }
  // The reputation multiplier is computed once by the caller and applied once
  // here. A pre-adjusted price plus an explicit multiplier is a second
  // application, so it throws instead of compounding silently.
  if (
    input.reputationPriceMultiplier !== undefined &&
    input.reputationAlreadyApplied === true
  ) {
    throw new RangeError(
      'ticket reputation applied twice: pass either a pre-adjusted price or a multiplier, never both',
    );
  }
  const reputationMultiplier = input.reputationPriceMultiplier ?? 1;
  if (!Number.isFinite(reputationMultiplier) || reputationMultiplier < 0) {
    throw new RangeError(
      'ticket reputation multiplier must be finite and non-negative',
    );
  }
  const reputationAdjustedGrossCents = Math.round(
    quoteGrossCents * reputationMultiplier,
  );
  if (!Number.isSafeInteger(reputationAdjustedGrossCents)) {
    throw new RangeError('ticket gross exceeds safe cents');
  }
  const multiplierReputationDeltaCents =
    reputationAdjustedGrossCents - quoteGrossCents;
  if (
    input.reputationAdjustmentCents !== undefined &&
    !Number.isSafeInteger(input.reputationAdjustmentCents)
  ) {
    throw new RangeError(
      'ticket reputation adjustment must be a whole-cent integer',
    );
  }
  const reputationDeltaCents =
    input.reputationAdjustmentCents ?? multiplierReputationDeltaCents;
  const maltingAdjustmentCents = input.maltingAdjustmentCents ?? 0;
  if (!Number.isSafeInteger(maltingAdjustmentCents)) {
    throw new RangeError(
      'ticket malting adjustment must be a whole-cent integer',
    );
  }
  const certificationPremiumCents = input.certificationPremiumCents ?? 0;
  if (
    !Number.isSafeInteger(certificationPremiumCents) ||
    certificationPremiumCents < 0
  ) {
    throw new RangeError(
      'ticket certification premium must be non-negative whole cents',
    );
  }
  const signedAdjustments = [
    ...(reputationDeltaCents === 0
      ? []
      : [
          {
            label: 'reputation_adjustment',
            amountCents: reputationDeltaCents,
          },
        ]),
    ...(maltingAdjustmentCents === 0
      ? []
      : [
          {
            label: 'malting_adjustment',
            amountCents: maltingAdjustmentCents,
          },
        ]),
  ];
  const lines: SettlementTicketLine[] = [
    { label: 'gross', amountCents: quoteGrossCents },
    ...(certificationPremiumCents > 0
      ? [
          {
            label: 'certification_premium',
            amountCents: certificationPremiumCents,
          },
        ]
      : []),
    ...signedAdjustments,
    ...deductions,
  ];
  const deductionsCents = deductions.reduce(
    (total, line) => total + line.amountCents,
    0,
  );
  const signedAdjustmentTotalCents = signedAdjustments.reduce(
    (total, line) => total + line.amountCents,
    0,
  );
  const grossCents =
    quoteGrossCents + certificationPremiumCents + signedAdjustmentTotalCents;
  if (!Number.isSafeInteger(grossCents)) {
    throw new RangeError('ticket gross exceeds safe cents');
  }
  const netCents = Math.max(0, grossCents + deductionsCents);
  return {
    lines,
    grossCents,
    deductionsCents,
    netCents,
    ...(unit === undefined ? {} : { unit }),
    grossQuantityBu: input.quantityBu,
    paidQuantityBu,
    shrinkQuantityBu: shrinkBu,
  };
}

/**
 * Storage-carry vs spot-carry decision, surfaced not silent: carrying earns
 * the forward price minus storage, shrink and damage; selling now earns spot.
 */
export function storageCarryVsSpot(input: {
  readonly quantityBu: number;
  readonly spotPriceCentsPerBu: number;
  readonly forwardPriceCentsPerBu: number;
  readonly storageCostCentsPerBu: number;
  readonly shrinkCents?: number;
  readonly damageCents?: number;
}): {
  readonly spotNetCents: number;
  readonly carryNetCents: number;
  readonly carryPremiumCents: number;
  readonly decision: 'carry' | 'sell_spot';
} {
  assertNonNegative(input.quantityBu, 'carry bushels');
  for (const [label, value] of [
    ['spot price', input.spotPriceCentsPerBu],
    ['forward price', input.forwardPriceCentsPerBu],
    ['storage cost', input.storageCostCentsPerBu],
  ] as const) {
    if (!Number.isSafeInteger(value) || value < 0) {
      throw new RangeError(`${label} must be non-negative whole cents`);
    }
  }
  const shrink = input.shrinkCents ?? 0;
  const damage = input.damageCents ?? 0;
  for (const [label, value] of [
    ['shrink', shrink],
    ['damage', damage],
  ] as const) {
    if (!Number.isSafeInteger(value) || value < 0) {
      throw new RangeError(`carry ${label} must be non-negative whole cents`);
    }
  }
  const spotNetCents = Math.round(input.quantityBu * input.spotPriceCentsPerBu);
  const carryNetCents = Math.max(
    0,
    Math.round(input.quantityBu * input.forwardPriceCentsPerBu) -
      Math.round(input.quantityBu * input.storageCostCentsPerBu) -
      shrink -
      damage,
  );
  return {
    spotNetCents,
    carryNetCents,
    carryPremiumCents: carryNetCents - spotNetCents,
    decision: carryNetCents > spotNetCents ? 'carry' : 'sell_spot',
  };
}

/** Assert percentage. */
function assertPercentage(value: number, label: string): void {
  if (!Number.isFinite(value) || value < 0 || value > 100) {
    throw new RangeError(`${label} must be between 0 and 100`);
  }
}

/** Inputs for the harvest-intake ceiling: one day of harvest against intake. */
export interface HarvestIntakeCeilingInput {
  /** Grain the combine puts in the yard today (bu). */
  readonly harvestInflowBuPerDay: number;
  /** Installed dryer throughput (bu/h). */
  readonly dryerCapacityBuPerHour: number;
  /** Dryer operating hours available today (h). */
  readonly dryerHoursPerDay: number;
  /** Elevator receiving intake available to the farm today (bu). */
  readonly elevatorIntakeBuPerDay: number;
  /** Free wet-holding bin space before the safe-hours clock binds (bu). */
  readonly freeWetBinBu: number;
}

/** One day of harvest against the dryer + elevator + wet-bin ceiling. */
export interface HarvestIntakeCeiling {
  readonly dryerIntakeBuPerDay: number;
  readonly totalIntakeBuPerDay: number;
  readonly storableBuPerDay: number;
  readonly canStore: boolean;
  readonly overflowBu: number;
  /**
   * True when inflow exceeds the day's intake plus free wet-bin space. The
   * combine must slow or stop (a work-order pause, no loss) or the grain is
   * dumped on the ground (a spoilage event). The pause itself is owned by the
   * scheduler (chunk 23) — this predicate is the combine-side gate it reads.
   */
  readonly pauseCombines: boolean;
  readonly detail: string;
}

// @lat: [[catalog-domains#Catalog domains#Operations catalogs]]
/**
 * Harvest-outruns-drying ceiling (07 §3): inflow above (dryer rate +
 * elevator intake + free wet-bin space) cannot be stored. Arithmetic on
 * published capacities, so a small drying setup fails deterministically.
 */
export function harvestIntakeCeiling(
  input: HarvestIntakeCeilingInput,
): HarvestIntakeCeiling {
  for (const [label, value] of Object.entries(input)) {
    if (!Number.isFinite(value) || value < 0) {
      throw new RangeError(`${label} must be finite and non-negative`);
    }
  }
  const dryerIntakeBuPerDay =
    input.dryerCapacityBuPerHour * input.dryerHoursPerDay;
  const totalIntakeBuPerDay =
    dryerIntakeBuPerDay + input.elevatorIntakeBuPerDay;
  const storableBuPerDay = totalIntakeBuPerDay + input.freeWetBinBu;
  const overflowBu = Math.max(
    0,
    input.harvestInflowBuPerDay - storableBuPerDay,
  );
  const pauseCombines = overflowBu > 1e-9;
  return {
    dryerIntakeBuPerDay,
    totalIntakeBuPerDay,
    storableBuPerDay,
    canStore: !pauseCombines,
    overflowBu,
    pauseCombines,
    detail: pauseCombines
      ? `inflow ${input.harvestInflowBuPerDay} bu exceeds the ${storableBuPerDay} bu intake + wet-bin ceiling by ${overflowBu} bu; pause combines or spoil the overflow`
      : `inflow ${input.harvestInflowBuPerDay} bu fits the ${storableBuPerDay} bu intake + wet-bin ceiling`,
  };
}

/** Settlement grade after bin commingling; night-shrink aging is applied first. */
export function settlementGradeAfterStorage(
  grade: string | null | undefined,
  moistureSpreadPct: number,
): string | null | undefined {
  if (typeof grade !== 'string' || grade.length === 0) return grade;
  return binGradeAfterMixing(grade, moistureSpreadPct);
}

/**
 * Grade-haircut line that reconciles a raw-quote gross (less moisture shrink)
 * with the already-discounted per-unit value actually paid in cash.
 */
export function ticketGradeDiscountCents(
  grossCents: number,
  shrinkCents: number,
  discountedValueCents: number,
): number {
  for (const [label, value] of [
    ['gross', grossCents],
    ['shrink', shrinkCents],
    ['discounted value', discountedValueCents],
  ] as const) {
    if (!Number.isSafeInteger(value) || value < 0) {
      throw new RangeError(`${label} must be non-negative whole cents`);
    }
  }
  return Math.max(0, grossCents - shrinkCents - discountedValueCents);
}

/** Checks a settlement ticket's net against the cash that was actually posted. */
export function settlementCashReconciliation(
  ticket: SettlementTicket,
  cashReceivedCents: number,
): { readonly reconciled: boolean; readonly varianceCents: number } {
  if (!Number.isSafeInteger(cashReceivedCents) || cashReceivedCents < 0) {
    throw new RangeError('cash received must be non-negative whole cents');
  }
  const varianceCents = cashReceivedCents - ticket.netCents;
  return { reconciled: varianceCents === 0, varianceCents };
}

/**
 * Deterministic id for one elevator settlement posting.
 * Purpose: the receipt's replay key is derived from persisted state (lot, crop
 * year/day and the haul work order), never from a caller string, so a retry or
 * a fabricated id cannot credit cash twice. Owner: engine/elevator.ts. Sync:
 * used by the settlement tool and by the persisted-settlement invariant.
 */
export function elevatorSettlementTicketId(input: {
  readonly lotId: string;
  readonly yearIndex: number;
  readonly day: number;
  readonly workOrderId?: string;
}): string {
  if (input.lotId.length === 0) {
    throw new RangeError('settlement ticket lot id must be non-empty');
  }
  if (
    !Number.isSafeInteger(input.yearIndex) ||
    input.yearIndex < 0 ||
    !Number.isSafeInteger(input.day) ||
    input.day < 1 ||
    input.day > 365
  ) {
    throw new RangeError('settlement ticket date must be a valid crop day');
  }
  const workOrderId = input.workOrderId ?? 'manual';
  return `SETTLE-${workOrderId}-${input.yearIndex}-${input.day}-${input.lotId}`;
}

export function persistElevatorSettlement(
  state: FarmState,
  record: ElevatorSettlementRecord,
): { readonly state: FarmState; readonly replayed: boolean } {
  const existing = state.elevator?.settlements ?? [];
  if (existing.some((settlement) => settlement.ticketId === record.ticketId)) {
    return { state, replayed: true };
  }
  return {
    state: {
      ...state,
      elevator: {
        tickets: state.elevator?.tickets ?? 0,
        settlements: [...existing, record],
      },
    },
    replayed: false,
  };
}

/** Resolved per-bushel premium/basis and realized price for a destination. */
export interface DestinationRealizedPrice {
  readonly buyerId: string | undefined;
  readonly premiumCentsPerBu: number;
  readonly basisCentsPerBu: number;
  readonly realizedPriceCentsPerBu: number;
}

/**
 * Folds a ranked destination's premium and basis into the market price so the
 * chosen buyer sets realized revenue. Unknown destinations fall back to the
 * top-ranked offer; no offer means no premium and no basis.
 */
export function destinationRealizedPriceCents(
  marketPriceCentsPerBu: number,
  offers: readonly Pick<
    ElevatorBuyerOffer,
    'buyerId' | 'premiumCents' | 'basisCents'
  >[],
  dest: string | undefined,
  quantityBu: number,
): DestinationRealizedPrice {
  assertNonNegative(marketPriceCentsPerBu, 'elevator market price');
  if (!Number.isFinite(quantityBu) || quantityBu <= 0) {
    throw new RangeError('destination quantity must be positive');
  }
  const selected =
    dest === undefined || dest.length === 0
      ? offers[0]
      : (offers.find((offer) => offer.buyerId === dest) ?? offers[0]);
  const premiumCentsPerBu =
    selected === undefined ? 0 : Math.round(selected.premiumCents / quantityBu);
  const basisCentsPerBu =
    selected === undefined ? 0 : Math.round(selected.basisCents / quantityBu);
  return {
    buyerId: selected?.buyerId,
    premiumCentsPerBu,
    basisCentsPerBu,
    realizedPriceCentsPerBu: Math.max(
      0,
      Math.round(marketPriceCentsPerBu) + premiumCentsPerBu + basisCentsPerBu,
    ),
  };
}

// @lat: [[finance#Finance and capital#Final finance parity pass#Idempotent settlement and observation parity#Once-only settlement keys]]
/**
 * Applies *credit-term* reputation (`reputationTermsMultiplier`, 0.9..1.1) to
 * an already-floored price. The price floor stays authoritative; terms only
 * scale it and never lift a zero bid.
 *
 * Advisory for sale cash: the live spot/elevator price authority is
 * `market-sale-paths.ts#settledLotPriceCents`, which applies the distinct
 * `reputationPriceMultiplier` (0.95..1.05) exactly once. Applying both helpers
 * to one ticket compounds two different multipliers; callers must pick one.
 */
export function applyReputationTermsToSettlement(
  priceCentsPerUnit: number,
  reputationScore: number,
): number {
  if (!Number.isFinite(priceCentsPerUnit) || priceCentsPerUnit < 0) {
    throw new RangeError('settlement price must be finite and non-negative');
  }
  return Math.max(
    0,
    Math.round(priceCentsPerUnit * reputationTermsMultiplier(reputationScore)),
  );
}

/**
 * ADVISORY ticket calculator — NOT the live sale-settlement authority.
 *
 * It prices a credit-terms haircut once (via `applyReputationTermsToSettlement`)
 * and refuses a caller-supplied multiplier so a second application throws. The
 * live spot and `settle_elevator` paths must use `settledLotPriceCents` (the
 * `reputationPriceMultiplier` authority) with `buildSettlementTicket`, never
 * this helper: choosing this one would pay a different standing multiplier.
 * Kept for the published advisory calculator and its parity tests only.
 */
export function elevatorSettlementWithReputation(
  input: SettlementTicketInput,
  reputationScore: number,
): SettlementTicket {
  // Exactly-once: the reputation adjustment is computed once here and passed
  // down as a pre-adjusted price. A caller-supplied multiplier would apply a
  // second time inside `buildSettlementTicket`, so it throws instead of
  // compounding silently.
  if (
    input.reputationPriceMultiplier !== undefined ||
    input.reputationAlreadyApplied === true
  ) {
    throw new RangeError(
      'ticket reputation applied twice: elevatorSettlementWithReputation already adjusts the price',
    );
  }
  const { reputationAlreadyApplied: _ignored, ...rest } = input;
  void _ignored;
  return buildSettlementTicket({
    ...rest,
    priceCentsPerBu: applyReputationTermsToSettlement(
      input.priceCentsPerBu,
      reputationScore,
    ),
    reputationAlreadyApplied: true,
  });
}

/** Farm bookings plus NPC arena slots still queued after today's consumption. */
export function unifiedElevatorQueueBu(
  farmBookedBu: number,
  npcBookedBu: number,
  consumedBu: number,
): number {
  assertNonNegative(farmBookedBu, 'farm bookings');
  assertNonNegative(npcBookedBu, 'NPC bookings');
  assertNonNegative(consumedBu, 'consumed bushels');
  return Math.max(0, farmBookedBu + npcBookedBu - consumedBu);
}

/** Idle cost priced from the unified farm + NPC receiving queue. */
export function unifiedQueueIdleCostCents(input: {
  readonly farmBookedBu: number;
  readonly npcBookedBu: number;
  readonly consumedBu: number;
  readonly offeredBu: number;
  readonly unloadingRateBuPerHour?: number;
  readonly operatingHoursPerDay?: number;
  readonly idleCentsPerHour?: number;
}): ReturnType<typeof elevatorQueueCost> {
  return elevatorQueueCost(
    unifiedElevatorQueueBu(
      input.farmBookedBu,
      input.npcBookedBu,
      input.consumedBu,
    ),
    input.offeredBu,
    input.unloadingRateBuPerHour,
    input.operatingHoursPerDay,
    input.idleCentsPerHour,
  );
}
