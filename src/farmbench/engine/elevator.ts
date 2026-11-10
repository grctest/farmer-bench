/** Records grain scale tickets and reconciles delivered quantities and grades. */
export interface ScaleTicket {
  readonly grossBu: number;
  readonly moisturePct: number;
  readonly testWeight: number;
  readonly discountCents: number;
}

export const PROVISIONAL_ELEVATOR_DRYING_CENTS_PER_BU = 8;

/** Published truck + trailer payload from 24 §10.2 (25 short tons). */
export const TRUCK_PAYLOAD_SHORT_TONS = 25;
export const POUNDS_PER_SHORT_TON = 2_000;
export const TRUCK_PAYLOAD_LB = TRUCK_PAYLOAD_SHORT_TONS * POUNDS_PER_SHORT_TON;
/** Corn test weight; soybean loads use 60 lb/bu in the same published rule. */
export const DEFAULT_BUSHEL_WEIGHT_LB = 56;
/** Provisional receiving rate implied by a 5,000 bu/day elevator and 10 h day. */
export const ELEVATOR_UNLOADING_RATE_BU_PER_HOUR = 500;
export const ELEVATOR_OPERATING_HOURS_PER_DAY = 10;
/** Provisional idle/demurrage charge for a truck and driver waiting in queue. */
export const TRUCK_QUEUE_IDLE_CENTS_PER_HOUR = 4_500;
/** Provisional freight rate per truck per kilometre. */
export const PROVISIONAL_FREIGHT_CENTS_PER_KM = 185;
/** Provisional one-way distance to the local elevator. */
export const PROVISIONAL_ELEVATOR_DISTANCE_KM = 18;

/** Bushel payload of one truck at the published short-ton limit. */
export function truckCapacityBu(
  bushelWeightLb: number = DEFAULT_BUSHEL_WEIGHT_LB,
): number {
  if (!Number.isFinite(bushelWeightLb) || bushelWeightLb <= 0) {
    throw new RangeError('bushel weight must be finite and positive');
  }
  return Math.round(TRUCK_PAYLOAD_LB / bushelWeightLb);
}

/** Number of truckloads needed for a grain quantity. */
export function truckLoadsForBushels(
  bushels: number,
  bushelWeightLb: number = DEFAULT_BUSHEL_WEIGHT_LB,
): number {
  assertNonNegative(bushels, 'haul bushels');
  const capacity = truckCapacityBu(bushelWeightLb);
  if (bushels === 0) return 0;
  return Math.ceil(bushels / capacity);
}

/** Freight bill for a haul after truck-capacity and distance effects. */
export function freightCostCents(
  distanceKm: number,
  loads: number,
  centsPerKm: number = PROVISIONAL_FREIGHT_CENTS_PER_KM,
): number {
  assertNonNegative(distanceKm, 'haul distance');
  assertNonNegative(loads, 'truck loads');
  assertNonNegative(centsPerKm, 'freight rate');
  const cost = Math.round(distanceKm * loads * centsPerKm);
  if (!Number.isSafeInteger(cost)) {
    throw new RangeError('freight cost exceeds safe cents');
  }
  return cost;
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

/** Calculates the net elevator payment after applying the delivery terms and deductions. */
export function elevatorSettlementCents(
  quantityBu: number,
  priceCentsPerBu: number,
  discountCents: number,
  dryingCents: number,
): number {
  return Math.max(
    0,
    quantityBu * priceCentsPerBu - discountCents - dryingCents,
  );
}

/** Calculates the price reduction associated with a grain grade. */
export function gradeDiscountCents(
  grade: string,
  discountTable: Readonly<Record<string, number>>,
): number {
  return discountTable[grade] ?? 0;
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

export const severeMoistureDisposition = elevatorMoistureDisposition;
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
}

/** A comparable net offer from one buyer, including queue and transport effects. */
export interface ElevatorBuyerOffer {
  readonly buyerId: string;
  readonly disposition: 'accept' | 'dry' | 'reject';
  readonly grossRevenueCents: number;
  readonly discountCents: number;
  readonly dryingCents: number;
  readonly transportCostCents: number;
  readonly netRevenueCents: number;
  readonly queueWaitHours: number;
  readonly acceptedTodayBu: number;
  readonly deferredBu: number;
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

/** Ranks buyer alternatives by net revenue after moisture, transport and queues. */
export function elevatorBuyerAlternatives(
  quantityBu: number,
  moisturePct: number,
  buyers: readonly ElevatorBuyerTerms[],
  transportCentsPerKm: number,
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
    const grossRevenueCents =
      disposition === 'reject' ? 0 : quantityBu * buyer.priceCentsPerBu;
    const netRevenueCents = Math.max(
      0,
      grossRevenueCents - discountCents - dryingCents - transportCostCents,
    );
    const throughput = elevatorQueueThroughput(
      buyer.queuedBu,
      quantityBu,
      buyer.unloadingRateBuPerHour,
      buyer.operatingHoursPerDay,
    );
    offers.push({
      buyerId: buyer.buyerId,
      disposition,
      grossRevenueCents,
      discountCents,
      dryingCents,
      transportCostCents,
      netRevenueCents,
      queueWaitHours: throughput.queueWaitHours,
      acceptedTodayBu:
        disposition === 'reject' ? 0 : throughput.acceptedOfferedBu,
      deferredBu:
        disposition === 'reject' ? quantityBu : throughput.deferredOfferedBu,
    });
  }
  return offers.sort(
    (left, right) =>
      right.netRevenueCents - left.netRevenueCents ||
      left.queueWaitHours - right.queueWaitHours ||
      left.buyerId.localeCompare(right.buyerId),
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

function assertNonNegative(value: number, label: string): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError(`${label} must be finite and non-negative`);
  }
}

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
    !Number.isFinite(buyer.unloadingRateBuPerHour) ||
    buyer.unloadingRateBuPerHour <= 0
  ) {
    throw new RangeError('buyer unloading rate must be finite and positive');
  }
}

function assertPercentage(value: number, label: string): void {
  if (!Number.isFinite(value) || value < 0 || value > 100) {
    throw new RangeError(`${label} must be between 0 and 100`);
  }
}
