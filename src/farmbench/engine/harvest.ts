/** Resolves crop harvest quantity, quality, nutrient settlement, and field outcomes. */
import { readyTickAfterDays } from './machinery.ts';
import type { DailyQualityRecord } from './phenology.ts';

/**
 * One idempotency marker shared by completion-time and Night combine loss:
 * once a harvested lot has been charged, no later pass may charge it again.
 */
declare module './state/types.ts' {
  interface InventoryLotState {
    readonly combineLossApplied?: boolean;
  }
}

/** True once the single authoritative combine-loss writer has settled a lot. */
export function hasCombineLossApplied(lot: {
  readonly combineLossApplied?: boolean;
}): boolean {
  return lot.combineLossApplied === true;
}

/**
 * Scheduler adapter: reads the same single-writer marker from an order effect
 * so activation can refuse a second loss application without importing lot
 * internals.
 */
export function combineLossAppliedOnOrder(order: {
  readonly effectData?: { readonly combineLossApplied?: boolean } | undefined;
}): boolean {
  return order.effectData?.combineLossApplied === true;
}

/** Structured harvest lot input exchanged between harvest callers. */
export interface HarvestLotInput {
  readonly id: string;
  readonly cropId: string;
  readonly harvestedQuantity: number;
  readonly unit: string;
  readonly moisturePct?: number | null;
  readonly testWeight?: number | null;
  readonly grade?: string | null;
  readonly valueCentsPerUnit: number;
  readonly headerMismatch?: boolean;
  /** Set by the single completion-time combine-loss writer. */
  readonly combineLossApplied?: boolean;
  readonly harvestReport?: CropHarvestReport;
}

/** Structured crop harvest report exchanged between harvest callers. */
export interface CropHarvestReport {
  readonly yieldPotentialPerAcre: number;
  readonly biologicalYieldPerAcre: number;
  readonly harvestedYieldPerAcre: number;
  readonly cumulativeDailyQuality: number;
  readonly qualityHistory: readonly DailyQualityRecord[];
  /** Combine loss wiring (06): rotor loss and cracked grain from settings. */
  readonly rotorLossPct?: number;
  readonly crackedGrainPct?: number;
  /** Forage maturity wiring (06): feed factor at cut. */
  readonly forageFeedFactor?: number;
  /** Malting wiring (06): protein/moisture/germination at harvest. */
  readonly proteinPct?: number;
  readonly germinationPct?: number;
  /** PHI wiring: the harvest fell inside a spray's pre-harvest interval. */
  readonly phiViolated?: boolean;
  /** Disease-timing wiring (04): protectant at the susceptible window. */
  readonly sprayedAtHead?: boolean;
  readonly sprayedProtectant?: boolean;
  readonly diseasePressure?: number;
  /** Bee-hazard wiring (04): bloom spray with colonies foraging. */
  readonly beeHazardLoss?: boolean;
  readonly rockIngestionDowntimeDays?: number;
}

/** Structured inventory lot exchanged between harvest callers. */
export interface InventoryLot {
  readonly id: string;
  readonly productId: string;
  readonly quantity: number;
  readonly unit: string;
  readonly moisturePct: number | null;
  readonly testWeight: number | null;
  readonly grade: string | null;
  readonly valueCents: number;
  readonly harvestReport?: CropHarvestReport;
  readonly combineLossApplied?: boolean;
}

// @lat: [[crops#Crops and soil#Yield and harvest]]
/** Estimates moisture after air-drying for a given number of days. */
export function drydownMoisture(
  initialMoisturePct: number,
  days: number,
  ratePctPerDay: number = 0.5,
): number {
  assertPercentage(initialMoisturePct, 'initial moisture');
  if (!Number.isFinite(days) || days < 0) {
    throw new RangeError('drydown days must be finite and non-negative');
  }
  if (!Number.isFinite(ratePctPerDay) || ratePctPerDay < 0) {
    throw new RangeError('drydown rate must be finite and non-negative');
  }
  const moisture = initialMoisturePct - days * ratePctPerDay;
  if (!Number.isFinite(moisture)) {
    throw new RangeError('drydown result must be finite');
  }
  const floor = Math.min(8, initialMoisturePct);
  return Math.max(
    floor,
    Math.min(initialMoisturePct, Math.round(moisture * 10) / 10),
  );
}

/** Assigns a grade based on moisture and test weight. */
export function harvestGrade(
  moisturePct: number,
  testWeightLbPerBu: number,
  maxMoisturePct: number = 15.5,
  minTestWeight: number = 54,
): string {
  assertPercentage(moisturePct, 'harvest moisture');
  assertPercentage(maxMoisturePct, 'maximum moisture');
  if (!Number.isFinite(testWeightLbPerBu) || testWeightLbPerBu < 0) {
    throw new RangeError('test weight must be finite and non-negative');
  }
  if (!Number.isFinite(minTestWeight) || minTestWeight < 0) {
    throw new RangeError('minimum test weight must be finite and non-negative');
  }
  if (moisturePct > maxMoisturePct) return 'high moisture';
  if (testWeightLbPerBu < minTestWeight) return 'light test weight';
  if (testWeightLbPerBu >= 58) return 'US No. 1';
  return 'US No. 2';
}

/** Applies a moisture discount to a price per unit. */
export function moistureDiscountCents(
  priceCentsPerUnit: number,
  moisturePct: number,
  standardMoisturePct: number = 15.5,
  discountPerPct: number = 0.02,
): number {
  if (!Number.isSafeInteger(priceCentsPerUnit) || priceCentsPerUnit < 0) {
    throw new RangeError('unit price must be non-negative whole cents');
  }
  assertPercentage(moisturePct, 'harvest moisture');
  assertPercentage(standardMoisturePct, 'standard moisture');
  if (
    !Number.isFinite(discountPerPct) ||
    discountPerPct < 0 ||
    discountPerPct > 1
  ) {
    throw new RangeError('moisture discount rate must be between 0 and 1');
  }
  if (moisturePct <= standardMoisturePct) return 0;
  const excess = moisturePct - standardMoisturePct;
  const discount = Math.round(priceCentsPerUnit * excess * discountPerPct);
  if (!Number.isSafeInteger(discount)) {
    throw new RangeError('moisture discount exceeds safe cents');
  }
  return discount;
}

/** Bounded combine settings carried on a harvest effect (foundation seam 06). */
export interface CombineSettingsInput {
  readonly cylinderConcaveMm?: number | undefined;
  /** Alias for `cylinderConcaveMm`; explicit value wins when both set. */
  readonly concaveClearanceMm?: number | undefined;
  readonly fanRpm?: number | undefined;
  /** Alias for `fanRpm`; explicit value wins when both set. */
  readonly fanSpeedRpm?: number | undefined;
  readonly groundSpeedKph?: number | undefined;
  readonly rotorSpeedRpm?: number | undefined;
  readonly sieveOpeningMm?: number | undefined;
}

/** Rotor loss plus cracked grain from combine settings (provisional). */
export interface CombineLossOutcome {
  readonly rotorLossPct: number;
  readonly crackedGrainPct: number;
  readonly dockageCentsPerBu: number;
}

/**
 * Converts combine settings into rotor loss and cracked-grain dockage.
 * Fast ground speed throws saleable yield out the back; a tight
 * cylinder/concave and hot fan crack grain and earn dockage at settlement.
 * Moisture/test-weight grading stays the floor; this only adds loss on top.
 */
export function combineLossFromSettings(
  input: CombineSettingsInput,
  priceCentsPerBu = 500,
): CombineLossOutcome {
  const cylinder = input.cylinderConcaveMm ?? input.concaveClearanceMm;
  const fan = input.fanRpm ?? input.fanSpeedRpm;
  const speed = input.groundSpeedKph;
  const rotor = input.rotorSpeedRpm;
  const sieve = input.sieveOpeningMm;
  let rotorLoss = 0;
  let cracked = 0;
  if (cylinder !== undefined) {
    if (!Number.isFinite(cylinder))
      throw new RangeError('cylinder gap must be finite');
    if (cylinder < 3) cracked += (3 - cylinder) * 0.04;
    if (cylinder > 20) rotorLoss += (cylinder - 20) * 0.15;
  }
  if (fan !== undefined) {
    if (!Number.isFinite(fan)) throw new RangeError('fan speed must be finite');
    if (fan > 1200) cracked += ((fan - 1200) / 100) * 0.015;
    if (fan < 600) rotorLoss += ((600 - fan) / 100) * 0.3;
    if (fan > 1300) rotorLoss += ((fan - 1300) / 100) * 0.2;
  }
  if (speed !== undefined) {
    if (!Number.isFinite(speed))
      throw new RangeError('ground speed must be finite');
    // Above ~7 kph rotor loss climbs steeply; below 3 kph only time burns.
    if (speed > 7) rotorLoss += (speed - 7) * 0.9;
    if (speed > 10) rotorLoss += (speed - 10) * 1.2;
  }
  if (rotor !== undefined) {
    if (!Number.isFinite(rotor))
      throw new RangeError('rotor speed must be finite');
    if (rotor > 1100) cracked += ((rotor - 1100) / 100) * 0.02;
    if (rotor < 600) rotorLoss += ((600 - rotor) / 100) * 0.25;
  }
  if (sieve !== undefined) {
    if (!Number.isFinite(sieve))
      throw new RangeError('sieve opening must be finite');
    if (sieve < 6) rotorLoss += (6 - sieve) * 0.4;
    if (sieve > 20) cracked += (sieve - 20) * 0.005;
  }
  rotorLoss = Math.max(0, Math.min(25, rotorLoss));
  cracked = Math.max(0, Math.min(0.5, cracked));
  const dockageCentsPerBu = Math.round(priceCentsPerBu * cracked * 0.5);
  return {
    rotorLossPct: Math.round(rotorLoss * 100) / 100,
    crackedGrainPct: Math.round(cracked * 10_000) / 10_000,
    dockageCentsPerBu,
  };
}

/** Validates combine settings against the bounded envelope (foundation seams). */
export function combineSettingsInBounds(input: CombineSettingsInput): boolean {
  const cylinder = input.cylinderConcaveMm ?? input.concaveClearanceMm;
  const fan = input.fanRpm ?? input.fanSpeedRpm;
  if (cylinder !== undefined && (cylinder < 0 || cylinder > 30)) {
    return false;
  }
  if (fan !== undefined && (fan < 400 || fan > 1500)) {
    return false;
  }
  if (
    input.groundSpeedKph !== undefined &&
    (input.groundSpeedKph < 2 || input.groundSpeedKph > 12)
  ) {
    return false;
  }
  return true;
}

/* ---------------- header, rock trap, forage ------------------ */

/** Field-loss share when the wrong header runs a crop (provisional). */
export const HEADER_MISMATCH_LOSS_PCT = 18;

/** Dockage rate on the surviving bushels after a header mismatch. */
export const HEADER_MISMATCH_DOCKAGE_RATE = 0.05;

/** Outcome of running a crop under a header-compatibility decision. */
export interface HeaderMismatchOutcome {
  readonly lossPct: number;
  readonly dockageCentsPerBu: number;
}

/**
 * Wrong-header economics reusing the catalog crop-scope decision: a
 * compatible header loses nothing; a mismatched header shells and cracks —
 * field loss plus dockage on what reaches the ticket. The scope table itself
 * stays in the catalog/activation path; this only prices the failure.
 */
export function headerMismatchOutcome(
  compatible: boolean,
  priceCentsPerBu = 500,
): HeaderMismatchOutcome {
  if (!Number.isSafeInteger(priceCentsPerBu) || priceCentsPerBu < 0) {
    throw new RangeError('grain price must be non-negative whole cents');
  }
  if (compatible) return { lossPct: 0, dockageCentsPerBu: 0 };
  return {
    lossPct: HEADER_MISMATCH_LOSS_PCT,
    dockageCentsPerBu: Math.round(
      priceCentsPerBu * HEADER_MISMATCH_DOCKAGE_RATE,
    ),
  };
}

/** Reads the header-mismatch stamp carried on a work-order effect. */
export function effectHeaderMismatch(effectData: object): boolean {
  return (
    (effectData as { readonly headerMismatch?: boolean }).headerMismatch ===
    true
  );
}

/**
 * One header-compatibility verdict for order creation. An incompatible header
 * must be refused before booking so the priced mismatch branch in
 * `harvestToInventory` cannot be reached by an order that was never legal.
 */
export function headerMismatchAtOrder(input: {
  readonly requestedHeaderId: string | undefined;
  readonly machineHeaderId: string | undefined;
  readonly compatibleHeaderIds?: readonly string[];
}): { readonly code: string; readonly enablingTool: string } | undefined {
  const requested = input.requestedHeaderId?.trim();
  if (requested === undefined || requested.length === 0) return undefined;
  const compatible =
    input.compatibleHeaderIds !== undefined &&
    input.compatibleHeaderIds.includes(requested);
  const machineMatch =
    input.machineHeaderId === undefined || input.machineHeaderId === requested;
  return compatible && machineMatch
    ? undefined
    : { code: 'IMPLEMENT_INCOMPATIBLE', enablingTool: 'configure_machine' };
}

/** Rock-ingestion repair bill without a trap (provisional). */
export const ROCK_INGESTION_DAMAGE_CENTS = 25_000;

/** Downtime after rock ingestion without a trap, days (provisional). */
export const ROCK_INGESTION_DOWNTIME_DAYS = 2;

/** Damage bill plus downtime when rock meets the rotor. */
export interface RockIngestionOutcome {
  readonly damageCostCents: number;
  readonly downtimeDays: number;
}

/**
 * Rock-trap economics on the combine work path: an engaged trap (the
 * RockTrapState seam) shrugs rock; ingestion without it posts a damage bill
 * plus downtime through the machinery path. No new state — one pricing.
 */
export function rockIngestionOutcome(input: {
  readonly trapEngaged: boolean;
  readonly rockPresent: boolean;
}): RockIngestionOutcome {
  if (!input.rockPresent || input.trapEngaged) {
    return { damageCostCents: 0, downtimeDays: 0 };
  }
  return {
    damageCostCents: ROCK_INGESTION_DAMAGE_CENTS,
    downtimeDays: ROCK_INGESTION_DOWNTIME_DAYS,
  };
}

/** Holds a harvest machine out of service after an un-trapped rock ingestion. */
export function applyHarvestDowntime<
  T extends { readonly machineId: string; readonly readyTick?: number },
>(
  machines: readonly T[],
  machineId: string | null | undefined,
  currentTick: number,
  downtimeDays: number,
): readonly T[] {
  if (downtimeDays <= 0 || machineId === null || machineId === undefined) {
    return machines;
  }
  const readyTick = readyTickAfterDays(currentTick, downtimeDays);
  return machines.map((machine) =>
    machine.machineId === machineId
      ? { ...machine, readyTick: Math.max(machine.readyTick ?? 0, readyTick) }
      : machine,
  );
}

/** Early-cut quality premium (provisional). */
export const FORAGE_EARLY_PREMIUM = 1.08;

/**
 * Forage price factor from cut timing and weather: early pays a quality
 * premium, late takes a bulk discount per delayed day, and a rained-on
 * windrow takes a further grade-loss haircut. Feeding value stays in
 * forageMaturityFeedFactor; this only prices the lot.
 */
export function foragePriceFactor(input: {
  readonly daysDelayed: number;
  readonly rainedOn: boolean;
}): number {
  if (!Number.isFinite(input.daysDelayed)) {
    throw new RangeError('forage delay must be finite');
  }
  const delay = Math.max(0, input.daysDelayed);
  const timing =
    delay === 0 ? FORAGE_EARLY_PREMIUM : Math.max(0.75, 1 - delay * 0.015);
  const weather = input.rainedOn ? 0.85 : 1;
  return Math.round(timing * weather * 1000) / 1000;
}

/**
 * Rained-on grade loss reusing the haymaking grade ladder: one step down,
 * sample stays sample.
 */
export function forageGradeAfterRain(grade: string, rainedOn: boolean): string {
  if (!rainedOn) return grade;
  if (grade === 'US No. 1') return 'US No. 2';
  if (grade === 'US No. 2') return 'sample';
  return grade;
}

/** Rejects percentage values outside the supported range. */
function assertPercentage(value: number, label: string): void {
  if (!Number.isFinite(value) || value < 0 || value > 100) {
    throw new RangeError(`${label} must be between 0 and 100`);
  }
}

/** Converts a harvested yield into a canonical inventory lot. */
export function harvestToInventory(input: HarvestLotInput): InventoryLot {
  if (
    input.id.trim().length === 0 ||
    input.cropId.trim().length === 0 ||
    input.unit.trim().length === 0 ||
    !Number.isFinite(input.harvestedQuantity) ||
    input.harvestedQuantity < 0 ||
    !Number.isSafeInteger(input.valueCentsPerUnit) ||
    input.valueCentsPerUnit < 0
  ) {
    throw new RangeError('harvest lot ID, quantity, or value is invalid');
  }
  const mismatch =
    input.headerMismatch === true
      ? headerMismatchOutcome(false, input.valueCentsPerUnit)
      : undefined;
  const quantity = Math.round(
    input.harvestedQuantity *
      (mismatch === undefined ? 1 : 1 - mismatch.lossPct / 100),
  );
  if (!Number.isSafeInteger(quantity)) {
    throw new RangeError('harvested quantity exceeds the safe integer range');
  }
  const moisturePct = input.moisturePct ?? null;
  if (moisturePct !== null) {
    assertPercentage(moisturePct, 'harvest moisture');
  }
  const testWeight = input.testWeight ?? null;
  if (testWeight !== null && (!Number.isFinite(testWeight) || testWeight < 0)) {
    throw new RangeError('harvest test weight must be finite and non-negative');
  }
  const grade = input.grade ?? null;
  if (grade !== null && grade.trim().length === 0) {
    throw new RangeError('harvest grade must not be empty');
  }
  const valueCents = Math.round(
    quantity *
      Math.max(0, input.valueCentsPerUnit - (mismatch?.dockageCentsPerBu ?? 0)),
  );
  if (!Number.isSafeInteger(valueCents)) {
    throw new RangeError('harvest lot value exceeds safe cents');
  }
  return {
    id: input.id,
    productId: input.cropId,
    quantity,
    unit: input.unit,
    moisturePct,
    testWeight,
    grade,
    valueCents,
    ...(input.combineLossApplied === true
      ? { combineLossApplied: true as const }
      : {}),
    ...(input.harvestReport === undefined
      ? {}
      : { harvestReport: input.harvestReport }),
  };
}

/** Observable realized grain quality read back from a stored lot. */
export interface GrainLotQualityRead {
  readonly lotId: string;
  readonly grade: string | null;
  readonly moisturePct: number | null;
  readonly proteinPct: number | null;
  readonly testWeightLbPerBu: number | null;
  readonly phiViolated: boolean;
}

/**
 * Read helper exposing the realized protein and test weight carried on a lot
 * (not only inside its harvest report). Harvest stores these values at grade
 * formation; observation/sale tools outside this engine seam can project them.
 */
export function readGrainLotQuality(lot: {
  readonly id: string;
  readonly grade?: string | null;
  readonly moisturePct?: number | null;
  readonly testWeight?: number | null;
  readonly proteinPct?: number | null;
  readonly harvestReport?: {
    readonly proteinPct?: number;
    readonly phiViolated?: boolean;
  } | null;
}): GrainLotQualityRead {
  const reportedProtein = lot.harvestReport?.proteinPct;
  return {
    lotId: lot.id,
    grade: lot.grade ?? null,
    moisturePct: lot.moisturePct ?? null,
    proteinPct:
      typeof lot.proteinPct === 'number'
        ? lot.proteinPct
        : typeof reportedProtein === 'number'
          ? reportedProtein
          : null,
    testWeightLbPerBu:
      typeof lot.testWeight === 'number' ? lot.testWeight : null,
    phiViolated: lot.harvestReport?.phiViolated === true,
  };
}

/**
 * Published wet-grain discount preview. The canonical cash path applies the
 * grade table, scale shrink and drying fee; this helper surfaces the documented
 * per-point moisture rule alongside a field-drydown projection so the two
 * published moisture helpers reach the live settlement view without being
 * double-counted against cash.
 */
export function moistureSettlementPreview(
  priceCentsPerBu: number,
  moisturePct: number,
  standardMoisturePct = 15.5,
  drydownDays = 0,
): {
  readonly moistureDiscountCents: number;
  readonly projectedMoisturePct: number;
} {
  return {
    moistureDiscountCents: moistureDiscountCents(
      priceCentsPerBu,
      moisturePct,
      standardMoisturePct,
    ),
    projectedMoisturePct: drydownMoisture(moisturePct, drydownDays),
  };
}
