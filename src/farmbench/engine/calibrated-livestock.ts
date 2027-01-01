/** Calibrated livestock, dairy, apiary, disease and machinery values (central Iowa
 * build, editions 2024/2025 & 2025/2026), keyed by named band tests. Provisional:
 * species lifecycle baselines, Wood's lactation curve, SCC gates, bloom calendar,
 * withdrawal clocks, and machinery/labor/bin/transport figures. */
export const CALIBRATED_LIVESTOCK_SOURCE = {
  source:
    'Central Iowa livestock baselines and equipment/labor benchmarks as supplied in Plan 29',
  edition: '2024/2025 & 2025/2026',
  applicableRange: 'Story County / central Iowa farm enterprises',
  tolerancePct: 10,
} as const;

/** Validates a finite non-negative numeric input. */
function assertNonNegative(value: number, label: string): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError(`${label} must be finite and non-negative`);
  }
}

/**
 * Approved species lifecycle baselines (Plan 29 §E), plus the working dog and
 * the stage-scoped swine roles. A swine herd is one catalog species but three
 * production stages, so nursery, finisher and sow each keep their own entry.
 */
export type CalibratedSpeciesId =
  | 'swine_finish'
  | 'swine_nursery'
  | 'swine_sow'
  | 'beef_feedlot'
  | 'beef_cow_calf'
  | 'broiler'
  | 'layer'
  | 'sheep'
  | 'guardian_dog';

/** Calibrated species lifecycle baseline. */
export interface SpeciesLifecycleBaseline {
  readonly daysToMarket: number;
  readonly feedConversionRatio: number;
  readonly dailyMortalityRate: number;
  readonly manureKgPerHeadPerDay: number;
  /** Live weight entering the stage (kg/head); populated for swine roles. */
  readonly entryWeightKg?: number;
  /** Live weight completing the stage (kg/head); populated for swine roles. */
  readonly marketWeightKg?: number;
  /** Catalog product the cull/processing outlet mints for this role. */
  readonly cullProductId?: string;
}

export const SPECIES_LIFECYCLE_BASELINES: Readonly<
  Record<CalibratedSpeciesId, SpeciesLifecycleBaseline>
> = {
  swine_finish: {
    daysToMarket: 120,
    feedConversionRatio: 3,
    dailyMortalityRate: 0.0003,
    manureKgPerHeadPerDay: 1.5,
    entryWeightKg: 25,
    marketWeightKg: 140,
    cullProductId: 'pork',
  },
  // Provisional (estimate/low): the 15-55 lb nursery stage, about six weeks
  // from weaning to finisher entry. A culled nursery pig sells as `piglet`.
  swine_nursery: {
    daysToMarket: 42,
    feedConversionRatio: 1.8,
    dailyMortalityRate: 0.0005,
    manureKgPerHeadPerDay: 0.8,
    entryWeightKg: 7,
    marketWeightKg: 25,
    cullProductId: 'piglet',
  },
  // Provisional (estimate/low): a breeding sow runs a 160-day farrowing
  // interval at maintenance-heavy intake, so her FCR is far worse than a
  // finisher's; cull sows settle through the pork outlet.
  swine_sow: {
    daysToMarket: 160,
    feedConversionRatio: 6,
    dailyMortalityRate: 0.0002,
    manureKgPerHeadPerDay: 2.2,
    entryWeightKg: 135,
    marketWeightKg: 220,
    cullProductId: 'pork',
  },
  beef_feedlot: {
    daysToMarket: 180,
    feedConversionRatio: 6,
    dailyMortalityRate: 0.0002,
    manureKgPerHeadPerDay: 20,
  },
  beef_cow_calf: {
    daysToMarket: 540,
    feedConversionRatio: 6,
    dailyMortalityRate: 0.0001,
    manureKgPerHeadPerDay: 25,
  },
  broiler: {
    daysToMarket: 63,
    feedConversionRatio: 1.8,
    dailyMortalityRate: 0.0007,
    manureKgPerHeadPerDay: 0.03,
  },
  layer: {
    daysToMarket: 540,
    feedConversionRatio: 2.2,
    dailyMortalityRate: 0.0002,
    manureKgPerHeadPerDay: 0.025,
  },
  sheep: {
    daysToMarket: 150,
    feedConversionRatio: 5,
    dailyMortalityRate: 0.0002,
    manureKgPerHeadPerDay: 1,
  },
  // Provisional (estimate/low): a working adult is not finished for market and
  // the 0.5 kg/day manure rate is the catalog value; keeps the storage seam
  // from mapping dogs to the 25 kg/day beef baseline. Manure must stay equal to
  // animals.json `daily_manure_kg_per_head` for dogs.
  guardian_dog: {
    daysToMarket: 0,
    feedConversionRatio: 3,
    dailyMortalityRate: 0.0002,
    manureKgPerHeadPerDay: 0.5,
  },
};

const SPECIES_ID_ALIASES: Readonly<Record<string, string>> = {
  ewe: 'sheep',
  ram: 'sheep',
  lamb: 'sheep',
  cow: 'beef_cow_calf',
  beef: 'beef_cow_calf',
  beef_cow: 'beef_cow_calf',
  dairy: 'dairy_cow',
  feeder: 'feedlot',
  feeder_cattle: 'feedlot',
  feedlot_cattle: 'feedlot',
  beef_feedlot: 'feedlot',
  pig: 'swine',
  hog: 'swine',
  swine_finish: 'swine',
  nursery: 'swine_nursery',
  sow: 'swine_sow',
  hen: 'layer',
  layers: 'layer',
  chicken: 'broiler',
  meat_chicken: 'broiler',
  dog: 'guardian_dog',
  bee: 'bees',
};

const ENGINE_SPECIES_TO_CALIBRATED: Readonly<
  Record<string, CalibratedSpeciesId>
> = {
  layer: 'layer',
  broiler: 'broiler',
  sheep: 'sheep',
  swine: 'swine_finish',
  swine_nursery: 'swine_nursery',
  swine_sow: 'swine_sow',
  feedlot: 'beef_feedlot',
  beef_cow_calf: 'beef_cow_calf',
  dog: 'guardian_dog',
  guardian_dog: 'guardian_dog',
};

// @lat: [[livestock-systems#Livestock systems#Nutrition and growth]]
export function normalizeLivestockSpeciesId(speciesId: string): string {
  const key = speciesId.trim().toLowerCase();
  return SPECIES_ID_ALIASES[key] ?? key;
}

/** Normalizes an engine herd species id to a calibrated baseline id. */
export function normalizeCalibratedSpeciesId(
  speciesId: string,
): CalibratedSpeciesId | undefined {
  return ENGINE_SPECIES_TO_CALIBRATED[normalizeLivestockSpeciesId(speciesId)];
}

/**
 * Species key behind a production role: nursery and sow herds are still swine
 * for the species-keyed housing, ration and market tables. Purpose: a role id
 * must resolve to its base species instead of missing the table entirely.
 */
export function baseLivestockSpeciesId(speciesId: string): string {
  const normalized = normalizeLivestockSpeciesId(speciesId);
  return normalized === 'swine_nursery' || normalized === 'swine_sow'
    ? 'swine'
    : normalized;
}

/** One role resolved to its stage baseline. */
export interface ResolvedLivestockRole {
  readonly roleId: CalibratedSpeciesId;
  readonly baseline: SpeciesLifecycleBaseline;
}

/**
 * The single role-to-baseline resolver. Every reader (feed conversion, growth,
 * cull product) goes through this so nursery and sow can never silently
 * collapse back onto the finisher entry.
 */
export function resolveLivestockRoleBaseline(
  speciesId: string,
): ResolvedLivestockRole | undefined {
  const roleId = normalizeCalibratedSpeciesId(speciesId);
  if (roleId === undefined) return undefined;
  return { roleId, baseline: SPECIES_LIFECYCLE_BASELINES[roleId] };
}

/** Persisted herd facts the swine role derivation may read. */
export interface LivestockRoleInput {
  readonly speciesId: string;
  readonly sowHead?: number;
  readonly avgWeightKg?: number;
  readonly daysSinceBirth?: number;
}

/**
 * Derives a swine production role from persisted state only: an explicit role
 * id wins, a herd carrying sows is a sow herd, light or young stock is nursery
 * stock, and the rest are finishers. Callers consult the role (not the
 * collapsed `swine` species) for housing caps and sale gates.
 */
export function livestockRoleForHerd(
  input: LivestockRoleInput,
): CalibratedSpeciesId | undefined {
  const roleId = normalizeCalibratedSpeciesId(input.speciesId);
  if (roleId === undefined) return undefined;
  if (roleId !== 'swine_finish') return roleId;
  if ((input.sowHead ?? 0) > 0) return 'swine_sow';
  const nursery = SPECIES_LIFECYCLE_BASELINES.swine_nursery;
  if (
    input.avgWeightKg !== undefined &&
    input.avgWeightKg <= (nursery.marketWeightKg ?? 0)
  ) {
    return 'swine_nursery';
  }
  if (
    input.daysSinceBirth !== undefined &&
    input.daysSinceBirth <= (nursery.daysToMarket ?? 0) + 21
  ) {
    return 'swine_nursery';
  }
  return 'swine_finish';
}

/** Role baseline for a persisted herd, or undefined for an unknown species. */
export function resolveLivestockRoleForHerd(
  input: LivestockRoleInput,
): ResolvedLivestockRole | undefined {
  const roleId = livestockRoleForHerd(input);
  if (roleId === undefined) return undefined;
  return { roleId, baseline: SPECIES_LIFECYCLE_BASELINES[roleId] };
}

/**
 * Housing cap for a role id resolved through its base species. Callers pass
 * their published cap table so the engine keeps its tools boundary, and a role
 * can never fall through to an unrelated unknown-species default.
 */
export function housingCapForLivestockRole(
  speciesId: string,
  caps: Readonly<Record<string, number>>,
  fallback = 100,
): number {
  return caps[baseLivestockSpeciesId(speciesId)] ?? fallback;
}

/** Returns the calibrated feed conversion ratio used by livestock ticks. */
export function calibratedFeedConversionRatio(
  speciesId: string,
): number | undefined {
  return resolveLivestockRoleBaseline(speciesId)?.baseline.feedConversionRatio;
}

/** Catalog product the cull outlet mints for a role, when it has one. */
export function calibratedCullProductId(speciesId: string): string | undefined {
  return resolveLivestockRoleBaseline(speciesId)?.baseline.cullProductId;
}

/**
 * Cull product for a persisted herd, resolved through its swine production
 * role (nursery -> piglet, finisher/sow -> pork) so the sale paths cannot
 * collapse a nursery pen onto the finisher pork outlet.
 */
export function herdCullProductId(
  input: LivestockRoleInput,
): string | undefined {
  const role = livestockRoleForHerd(input);
  if (role === undefined) return undefined;
  return calibratedCullProductId(role);
}

/** Feed required in kg for a target gain in kg at the calibrated FCR. */
export function feedForGainKg(
  species: CalibratedSpeciesId,
  gainKg: number,
): number {
  assertNonNegative(gainKg, 'gain');
  return gainKg * SPECIES_LIFECYCLE_BASELINES[species].feedConversionRatio;
}

// @lat: [[livestock#Livestock and apiary#Herds]]
/** Expected survivors after a number of days at the calibrated mortality. */
export function survivorsAfterDays(
  species: CalibratedSpeciesId,
  head: number,
  days: number,
): number {
  assertNonNegative(head, 'head');
  assertNonNegative(days, 'days');
  const rate = SPECIES_LIFECYCLE_BASELINES[species].dailyMortalityRate;
  return Math.max(0, head * (1 - rate) ** days);
}

export function cohortSurvivorProjection(
  species: CalibratedSpeciesId,
  head: number,
  days: number,
): {
  readonly head: number;
  readonly projectedSurvivors: number;
  readonly projectedLosses: number;
  readonly advisoryOnly: true;
} {
  const projectedSurvivors = survivorsAfterDays(species, head, days);
  return {
    head,
    projectedSurvivors,
    projectedLosses: Math.max(0, head - projectedSurvivors),
    advisoryOnly: true,
  };
}

/** Manure generated in kg over a number of days at the calibrated rate. */
export function manureForDays(
  species: CalibratedSpeciesId,
  head: number,
  days: number,
): number {
  assertNonNegative(head, 'head');
  assertNonNegative(days, 'days');
  return (
    head * SPECIES_LIFECYCLE_BASELINES[species].manureKgPerHeadPerDay * days
  );
}

// --- Dairy -----------------------------------------------------------------

// @lat: [[livestock#Livestock and apiary#Dairy and processing]]
/** Calibrated dairy lactation and component pricing rules (Plan 29 §E). */
export const CALIBRATED_DAIRY = {
  lactationDays: 305,
  dryPeriodDays: 60,
  peakYieldLbPerDay: { min: 85, max: 100 },
  daysToPeak: { min: 50, max: 60 },
  // Wood 305-day total at the peak-band midpoint (92.5 lb/day) is ~23,453 lb,
  // so the published RHA band matches the curve it is derived from.
  rollingHerdAverageLbPerYear: { min: 23_000, max: 25_500 },
  classIiiBaseCentsPerCwt: { min: 1750, max: 1950 },
  proteinBasePct: 3.1,
  proteinAdjustmentCentsPerLb: 210,
  butterfatBasePct: 3.8,
  butterfatAdjustmentCentsPerLb: 245,
  sccPremiumCentsPerCwt: 40,
  sccPremiumMaxSomaticCellsPerMl: 100_000,
  sccPenaltyCentsPerCwt: -75,
  sccPenaltyMinCellsPerMl: 350_000,
  sccPenaltyMaxCellsPerMl: 500_000,
  sccRejectCellsPerMl: 750_000,
} as const;

/**
 * Wood's lactation yield in lb/day: Y(t) = a * t^b * e^(-c*t). Shape
 * parameters put the peak inside days 50-60; scale parameter a is solved from
 * the calibrated peak target.
 */
export function woodLactationYieldLbPerDay(
  dayInMilk: number,
  peakLbPerDay: number,
): number {
  assertNonNegative(dayInMilk, 'day in milk');
  assertNonNegative(peakLbPerDay, 'peak yield');
  const b = 0.2;
  const c = 0.0035;
  if (dayInMilk === 0) return 0;
  if (dayInMilk >= CALIBRATED_DAIRY.lactationDays) return 0;
  const peakDay = b / c;
  const shapeAtPeak = peakDay ** b * Math.exp(-c * peakDay);
  const shape = dayInMilk ** b * Math.exp(-c * dayInMilk);
  return (peakLbPerDay * shape) / shapeAtPeak;
}

/** Protein premium/discount in cents per cwt against the 3.1% base. */
export function proteinPriceAdjustmentCentsPerCwt(proteinPct: number): number {
  if (!Number.isFinite(proteinPct) || proteinPct < 0) {
    throw new RangeError('protein percent must be finite and non-negative');
  }
  return Math.round(
    ((Math.round(proteinPct * 100) - CALIBRATED_DAIRY.proteinBasePct * 100) *
      CALIBRATED_DAIRY.proteinAdjustmentCentsPerLb) /
      100,
  );
}

/** Butterfat premium/discount in cents per cwt against the 3.8% base. */
export function butterfatPriceAdjustmentCentsPerCwt(
  butterfatPct: number,
): number {
  if (!Number.isFinite(butterfatPct) || butterfatPct < 0) {
    throw new RangeError('butterfat percent must be finite and non-negative');
  }
  return Math.round(
    ((Math.round(butterfatPct * 100) -
      CALIBRATED_DAIRY.butterfatBasePct * 100) *
      CALIBRATED_DAIRY.butterfatAdjustmentCentsPerLb) /
      100,
  );
}

/**
 * Somatic-cell-count price adjustment in cents per cwt: premium at or below
 * 100k, a continuous monotone penalty ramp across 100k-350k, the published
 * 350-500k penalty band, a further ramp across 500k-750k, and rejection at or
 * above 750k cells/mL or a positive antibiotic screen.
 */
export function sccPriceAdjustmentCentsPerCwt(input: {
  readonly somaticCellsPerMl: number;
  readonly antibioticScreenPositive: boolean;
}): { readonly adjustmentCentsPerCwt: number; readonly rejected: boolean } {
  if (
    !Number.isFinite(input.somaticCellsPerMl) ||
    input.somaticCellsPerMl < 0
  ) {
    throw new RangeError('somatic cell count must be finite and non-negative');
  }
  if (
    input.antibioticScreenPositive ||
    input.somaticCellsPerMl >= CALIBRATED_DAIRY.sccRejectCellsPerMl
  ) {
    return { adjustmentCentsPerCwt: 0, rejected: true };
  }
  if (
    input.somaticCellsPerMl <= CALIBRATED_DAIRY.sccPremiumMaxSomaticCellsPerMl
  ) {
    return {
      adjustmentCentsPerCwt: CALIBRATED_DAIRY.sccPremiumCentsPerCwt,
      rejected: false,
    };
  }
  if (
    input.somaticCellsPerMl >= CALIBRATED_DAIRY.sccPenaltyMinCellsPerMl &&
    input.somaticCellsPerMl <= CALIBRATED_DAIRY.sccPenaltyMaxCellsPerMl
  ) {
    return {
      adjustmentCentsPerCwt: CALIBRATED_DAIRY.sccPenaltyCentsPerCwt,
      rejected: false,
    };
  }
  const premium = CALIBRATED_DAIRY.sccPremiumCentsPerCwt;
  const penalty = CALIBRATED_DAIRY.sccPenaltyCentsPerCwt;
  const premiumMax = CALIBRATED_DAIRY.sccPremiumMaxSomaticCellsPerMl;
  const penaltyMin = CALIBRATED_DAIRY.sccPenaltyMinCellsPerMl;
  const penaltyMax = CALIBRATED_DAIRY.sccPenaltyMaxCellsPerMl;
  const reject = CALIBRATED_DAIRY.sccRejectCellsPerMl;
  // 100k-350k: ramp from the premium down to the penalty so every step up in
  // SCC moves the price (the old 0-adjustment gap gave no decision signal).
  if (input.somaticCellsPerMl < penaltyMin) {
    const t =
      (input.somaticCellsPerMl - premiumMax) / (penaltyMin - premiumMax);
    return {
      adjustmentCentsPerCwt: Math.round(premium + (penalty - premium) * t),
      rejected: false,
    };
  }
  // 500k-750k: keep punishing higher SCC right up to the calibrated reject.
  const t = (input.somaticCellsPerMl - penaltyMax) / (reject - penaltyMax);
  return {
    adjustmentCentsPerCwt: Math.round(penalty + (penalty * 2 - penalty) * t),
    rejected: false,
  };
}

export const DAIRY_DRY_OFF_LACTATION_DAY =
  CALIBRATED_DAIRY.lactationDays - CALIBRATED_DAIRY.dryPeriodDays;

/** True once the 60-day dry-off must start (day 245 of a 305-day lactation). */
export function dairyDryOffDue(dayInMilk: number): boolean {
  if (!Number.isSafeInteger(dayInMilk) || dayInMilk < 0) {
    throw new RangeError('day in milk must be a non-negative safe integer');
  }
  return dayInMilk >= DAIRY_DRY_OFF_LACTATION_DAY;
}

/** Calibrated peak daily yield in kg (band midpoint, lb converted to kg). */
export function calibratedPeakYieldKg(): number {
  const poundsPerKg = 2.20462;
  return (
    (CALIBRATED_DAIRY.peakYieldLbPerDay.min +
      CALIBRATED_DAIRY.peakYieldLbPerDay.max) /
    2 /
    poundsPerKg
  );
}

// --- Apiary ----------------------------------------------------------------

// @lat: [[livestock#Livestock and apiary#Apiary]]
/** Calibrated bloom calendar (Plan 29 §E), month/day bounds. */
export const APIARY_BLOOM_CALENDAR = [
  {
    forage: 'dandelion',
    startMonth: 4,
    startDay: 15,
    endMonth: 5,
    endDay: 20,
  },
  {
    forage: 'white_alsike_clover',
    startMonth: 6,
    startDay: 1,
    endMonth: 7,
    endDay: 15,
  },
  {
    forage: 'sweetclover_alfalfa',
    startMonth: 6,
    startDay: 20,
    endMonth: 8,
    endDay: 10,
  },
  {
    forage: 'goldenrod_aster',
    startMonth: 8,
    startDay: 25,
    endMonth: 10,
    endDay: 15,
  },
] as const;

/** Calibrated apiary economics (Plan 29 §E), cents and lb per hive. */
export const CALIBRATED_APIARY = {
  surplusHoneyLbPerHivePerYear: { min: 55, max: 75 },
  winterReserveLbPerHive: 60,
  localPriceCentsPerLb: 500,
  bulkPriceCentsPerLb: 220,
  varroaTreatmentCentsPerHive: 800,
  varroaEfficacyPct: { min: 80, max: 95 },
  varroaWithdrawalDays: 56,
  winterLossPct: { min: 25, max: 35 },
  queenReplacementCents: 4500,
  pollinationContractCentsPerHive: { min: 6500, max: 9000 },
} as const;

/** Surplus honey revenue per hive in cents at the band midpoint price. */
export function surplusHoneyRevenueCentsPerHive(
  channel: 'local' | 'bulk',
): number {
  const midpointLb =
    (CALIBRATED_APIARY.surplusHoneyLbPerHivePerYear.min +
      CALIBRATED_APIARY.surplusHoneyLbPerHivePerYear.max) /
    2;
  return Math.round(
    midpointLb *
      (channel === 'local'
        ? CALIBRATED_APIARY.localPriceCentsPerLb
        : CALIBRATED_APIARY.bulkPriceCentsPerLb),
  );
}

// @lat: [[environmental-systems#Environmental systems#Environmental readiness integration]]
/** Expected surviving hives after a winter at the band-midpoint loss. */
export function apiaryWinterSurvivors(hives: number): number {
  assertNonNegative(hives, 'hives');
  const midpointLossPct =
    (CALIBRATED_APIARY.winterLossPct.min +
      CALIBRATED_APIARY.winterLossPct.max) /
    2;
  return Math.max(0, hives * (1 - midpointLossPct / 100));
}

/** Winter ration in kg from the calibrated 60 lb/hive reserve. */
export function calibratedWinterRationKg(): number {
  return CALIBRATED_APIARY.winterReserveLbPerHive / 2.20462;
}

/** Pollination fee per hive at the calibrated band midpoint. */
export function calibratedPollinationFeeCentsPerHive(): number {
  return Math.round(
    (CALIBRATED_APIARY.pollinationContractCentsPerHive.min +
      CALIBRATED_APIARY.pollinationContractCentsPerHive.max) /
      2,
  );
}

/** Varroa treatment dose cost from the calibrated band. */
export function calibratedVarroaTreatmentCentsPerHive(): number {
  return CALIBRATED_APIARY.varroaTreatmentCentsPerHive;
}

/** Varroa treatment efficacy (0..1) at the calibrated band midpoint. */
export function calibratedVarroaEfficacy(): number {
  return (
    (CALIBRATED_APIARY.varroaEfficacyPct.min +
      CALIBRATED_APIARY.varroaEfficacyPct.max) /
    2 /
    100
  );
}

/** Queen replacement price from the calibrated band. */
export function calibratedQueenReplacementCents(): number {
  return CALIBRATED_APIARY.queenReplacementCents;
}

/**
 * Winter colony-loss fraction from the calibrated band, modulated by the
 * colony's preparation: feed deficit, mite load and queen status all raise it,
 * while a full ration and a treated, queenright colony sit at the band floor.
 */
export function winterLossFraction(input: {
  readonly feedDeficitKg?: number;
  readonly rationKg?: number;
  readonly miteLevel?: number;
  readonly queenStatus?: string;
}): number {
  const { min, max } = CALIBRATED_APIARY.winterLossPct;
  const base = (min + max) / 2 / 100;
  const ration = Math.max(0.001, input.rationKg ?? calibratedWinterRationKg());
  const feedShare = Math.max(
    0,
    Math.min(1, (input.feedDeficitKg ?? 0) / ration),
  );
  const miteShare = Math.max(0, Math.min(1, input.miteLevel ?? 0));
  const queenless = input.queenStatus === 'queenless' ? 0.15 : 0;
  const loss = base + 0.2 * feedShare + 0.25 * miteShare + queenless;
  return Math.max(0, Math.min(0.9, Math.round(loss * 1000) / 1000));
}

// --- Reportable disease and withdrawals ------------------------------------

/** Calibrated reportable-disease responses (Plan 29 §E). */
export const CALIBRATED_DISEASE_RESPONSE = {
  asfSwine: {
    standstillMiles: 3,
    traceBackLockDays: 30,
  },
  dairyHpai: {
    isolationRequired: true,
    milkHoldDays: 14,
  },
  poultryHpai: {
    depopulate: true,
    controlZoneMiles: 6.2,
    indemnityApplies: true,
    // Acute HPAI is a catastrophic die-off, not an ordinary 14-day quarantine:
    // the calibrated share of a flock lost on the first night of a severity-1
    // outbreak before the remaining birds are depopulated.
    acuteMortalityPerDay: 0.5,
  },
} as const;

/** Antibiotic withdrawal clocks in days (Plan 29 §E). */
export const ANTIBIOTIC_WITHDRAWAL_DAYS = {
  injectableMinDays: 18,
  injectableMaxDays: 28,
  medicatedFeedMinDays: 5,
  medicatedFeedMaxDays: 7,
  milkDiscardMinHours: 72,
  milkDiscardMaxHours: 96,
} as const;

/** Injectable withdrawal day at the band midpoint. */
export function injectableWithdrawalDays(): number {
  return (
    (ANTIBIOTIC_WITHDRAWAL_DAYS.injectableMinDays +
      ANTIBIOTIC_WITHDRAWAL_DAYS.injectableMaxDays) /
    2
  );
}

/** Medicated-feed withdrawal day at the band midpoint. */
export function medicatedFeedWithdrawalDays(): number {
  return (
    (ANTIBIOTIC_WITHDRAWAL_DAYS.medicatedFeedMinDays +
      ANTIBIOTIC_WITHDRAWAL_DAYS.medicatedFeedMaxDays) /
    2
  );
}

/** Grade-A beta-lactam milk discard window at the band midpoint, hours. */
export function milkDiscardHours(): number {
  return (
    (ANTIBIOTIC_WITHDRAWAL_DAYS.milkDiscardMinHours +
      ANTIBIOTIC_WITHDRAWAL_DAYS.milkDiscardMaxHours) /
    2
  );
}

// --- Machinery, labor, bins, transport -------------------------------------

// @lat: [[machinery-labor#Machinery, labor, and stores#Machinery wear]]
/** Calibrated machinery, labor, bin and transport values (Plan 29 §E). */
export const CALIBRATED_MACHINERY = {
  isuCustomRates: true,
  averageWageCentsPerHour: 1910,
  benefitsLoadingPct: { min: 12, max: 15 },
  binCapitalCostCentsPerBu: { min: 400, max: 550 },
  dryingFuelGalPerBuPerPoint: { min: 0.018, max: 0.022 },
  grossVehicleWeightLb: 80_000,
  springFrostAxleLimitLb: { min: 10_000, max: 15_000 },
  springFrostMonths: [2, 3, 4],
  farmCdlExemptionAirMiles: 150,
} as const;

/** Hourly wage loaded with benefits at the band midpoint. */
export function loadedWageCentsPerHour(): number {
  const midpointBenefitsPct =
    (CALIBRATED_MACHINERY.benefitsLoadingPct.min +
      CALIBRATED_MACHINERY.benefitsLoadingPct.max) /
    2;
  return Math.round(
    CALIBRATED_MACHINERY.averageWageCentsPerHour *
      (1 + midpointBenefitsPct / 100),
  );
}

/** LP drying fuel per bu per point at the band midpoint. */
export function dryingFuelGalPerBuPerPoint(): number {
  return (
    Math.round(
      ((CALIBRATED_MACHINERY.dryingFuelGalPerBuPerPoint.min +
        CALIBRATED_MACHINERY.dryingFuelGalPerBuPerPoint.max) /
        2) *
        10000,
    ) / 10000
  );
}

/** True inside the Feb-Apr spring frost window (months 2-4). */
export function springFrostRestrictionsActive(month: number): boolean {
  if (!Number.isInteger(month) || month < 1 || month > 12) {
    throw new RangeError('month must be an integer from 1 to 12');
  }
  return (CALIBRATED_MACHINERY.springFrostMonths as readonly number[]).includes(
    month,
  );
}

/** Axle load in lb allowed under spring frost restrictions, or unconstrained. */
export function axleLimitLb(month: number): number | null {
  if (!springFrostRestrictionsActive(month)) return null;
  return CALIBRATED_MACHINERY.springFrostAxleLimitLb.max;
}
