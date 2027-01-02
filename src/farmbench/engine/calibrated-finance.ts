// @lat: [[finance#Finance and capital#Credit and debt]]
import { runDayFromJanDayOfYear } from '../core/calendar.ts';

/**
 * Plan 29 Batch 3 calibrated market, insurance, program, tax, lender and land
 * values. These are Story County / central Iowa values, editions 2024/2025 &
 * 2025/2026. Every table names its source basis, units, applicable range and
 * tolerance band; every value is keyed by a named band test.
 */
export const CALIBRATED_FINANCE_SOURCE = {
  source:
    'Iowa State Extension / RMA / FSA / NRCS / ISU FINBIN as supplied in Plan 29',
  edition: '2024/2025 & 2025/2026',
  applicableRange: 'Story County / central Iowa',
  tolerancePct: 5,
} as const;

/** Validates a finite non-negative numeric input. */
function assertNonNegative(value: number, label: string): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError(`${label} must be finite and non-negative`);
  }
}

/** Midpoint of an inclusive calibrated band. */
function calibratedBandMidpoint(minimum: number, maximum: number): number {
  assertNonNegative(minimum, 'band minimum');
  assertNonNegative(maximum, 'band maximum');
  return (minimum + maximum) / 2;
}

// --- Marketing contracts -------------------------------------------------

// @lat: [[marketing-channels#Marketing channels#Forward contracts and collections]]
/**
 * Elevator contract fee bands, cents per bushel (Plan 29 §C). Exchange-traded
 * futures carry their own expiry-aware per-side basis-point band because a
 * deferred contract holds more clearing/carry risk than a near one; options
 * remain flat at the exchange fee. All bands are central Iowa, editions
 * 2024/2025 & 2025/2026, tolerance ±0.5¢/bu, named band test
 * `contract-fee-bands`.
 */
export const CONTRACT_FEE_BANDS = {
  htaLock: { minCentsPerBu: 2, maxCentsPerBu: 4 },
  htaRoll: { minCentsPerBu: 3, maxCentsPerBu: 5 },
  htaShortfallCancellation: { minCentsPerBu: 10, maxCentsPerBu: 15 },
  basisLock: { minCentsPerBu: 0, maxCentsPerBu: 2 },
  minimumPricePremium: { minCentsPerBu: 15, maxCentsPerBu: 30 },
  minimumPriceService: { centsPerBu: 4 },
  deferredPayStorage: { centsPerBuPerMonth: 5 },
  /** Per-side futures exchange fee, basis points of notional by days to expiry. */
  futuresExpiry: { nearMaxDays: 90, nearBps: 1, deferredBps: 2 },
} as const;

/**
 * Futures per-side exchange fee rate for a contract with `daysToExpiry` days
 * left. A near contract pays the published near band; a deferred contract
 * pays the deferred band. Owner: calibrated-finance. Sync: `EXCHANGE_FEE_BPS`
 * mirrors the near band in `markets.ts`.
 */
export function futuresExpiryFeeBps(daysToExpiry: number): number {
  const band = CONTRACT_FEE_BANDS.futuresExpiry;
  const days = Number.isFinite(daysToExpiry) ? Math.max(0, daysToExpiry) : 0;
  return days <= band.nearMaxDays ? band.nearBps : band.deferredBps;
}

/**
 * Published bounds for caller-supplied contract terms. A min-price floor may
 * sit within `floorBandBps` of the engine forward quote, and a basis spread
 * may sit within `basisMaxAbsCentsPerBu` of the delivery reference. The engine
 * clamps out-of-band values instead of letting them set a payable price.
 */
export const FORWARD_TERM_BANDS = {
  floorBandBps: 1000,
  basisMaxAbsCentsPerBu: 50,
} as const;

/** HTA futures-lock fee at the band midpoint. */
export function htaLockFeeCentsPerBu(): number {
  return calibratedBandMidpoint(
    CONTRACT_FEE_BANDS.htaLock.minCentsPerBu,
    CONTRACT_FEE_BANDS.htaLock.maxCentsPerBu,
  );
}

/** HTA roll fee at the band midpoint (spread is charged separately). */
export function htaRollFeeCentsPerBu(): number {
  return calibratedBandMidpoint(
    CONTRACT_FEE_BANDS.htaRoll.minCentsPerBu,
    CONTRACT_FEE_BANDS.htaRoll.maxCentsPerBu,
  );
}

/** Shortfall cancellation fee at the band midpoint (plus replacement spread). */
export function htaShortfallCancellationFeeCentsPerBu(): number {
  return calibratedBandMidpoint(
    CONTRACT_FEE_BANDS.htaShortfallCancellation.minCentsPerBu,
    CONTRACT_FEE_BANDS.htaShortfallCancellation.maxCentsPerBu,
  );
}

/** Basis-lock fee at the band midpoint. */
export function basisLockFeeCentsPerBu(): number {
  return calibratedBandMidpoint(
    CONTRACT_FEE_BANDS.basisLock.minCentsPerBu,
    CONTRACT_FEE_BANDS.basisLock.maxCentsPerBu,
  );
}

/** Minimum-price option premium at the band midpoint. */
export function minimumPricePremiumCentsPerBu(): number {
  return calibratedBandMidpoint(
    CONTRACT_FEE_BANDS.minimumPricePremium.minCentsPerBu,
    CONTRACT_FEE_BANDS.minimumPricePremium.maxCentsPerBu,
  );
}

/** Minimum-price service fee, flat per bushel. */
export function minimumPriceServiceFeeCentsPerBu(): number {
  return CONTRACT_FEE_BANDS.minimumPriceService.centsPerBu;
}

/**
 * Deferred-payment storage/service fee. Post-Jan 1 deferred-payment checks
 * carry no fee, so a payment made after Jan 1 has no storage charge.
 */
export function deferredPayStorageFeeCents(
  quantityBu: number,
  storageMonths: number,
  paymentAfterJan1: boolean,
): number {
  assertNonNegative(quantityBu, 'quantity');
  assertNonNegative(storageMonths, 'storage months');
  if (paymentAfterJan1) return 0;
  return Math.round(
    quantityBu *
      storageMonths *
      CONTRACT_FEE_BANDS.deferredPayStorage.centsPerBuPerMonth,
  );
}

/** Published deferred-pay storage fee per bushel per storage month. */
export function deferredPayStorageFeeCentsPerBuPerMonth(): number {
  return CONTRACT_FEE_BANDS.deferredPayStorage.centsPerBuPerMonth;
}

// --- Crop insurance ------------------------------------------------------

// @lat: [[information-programs#Information, programs, and insurance#Insurance]]
/**
 * RMA revenue-protection profiles, Story County 2025/2026: prices in cents/bu,
 * APH in bu/ac, premiums in cents/ac by coverage level, final-planting days as
 * day-of-year, prevented-planting factors of the guarantee. Tolerance ±1¢/bu
 * price, ±2 bu/ac APH, ±10¢/ac premium. `corn_early` is provisional: APH is the
 * 195 bu/ac ceiling × the early SKU's 0.96 yield factor, full-season corn prices.
 */
export const RMA_CROP_PROFILES = {
  corn: {
    projectedPriceCentsPerBu: 462,
    harvestPriceCentsPerBu: 475,
    aphBuPerAcre: 205,
    producerPremiumCentsPerAcre: {
      65: 415,
      75: 765,
      80: 1285,
      85: 2375,
    },
    finalPlantingDay: 151,
    preventedPlantingFactor: 0.55,
  },
  corn_early: {
    projectedPriceCentsPerBu: 462,
    harvestPriceCentsPerBu: 475,
    aphBuPerAcre: 187.2,
    producerPremiumCentsPerAcre: {
      65: 415,
      75: 765,
      80: 1285,
      85: 2375,
    },
    finalPlantingDay: 155,
    preventedPlantingFactor: 0.55,
  },
  soybean: {
    projectedPriceCentsPerBu: 1109,
    harvestPriceCentsPerBu: 1263,
    aphBuPerAcre: 62,
    producerPremiumCentsPerAcre: {
      65: 265,
      75: 505,
      80: 870,
      85: 1525,
    },
    finalPlantingDay: 166,
    preventedPlantingFactor: 0.6,
  },
  // Provisional oilseed profile (estimate/low). Sunflower is quoted in ¢/lb, so
  // price and APH use the catalog 30 lb/bu basis: 25¢/lb × 30 = 750¢/bu and
  // 2200 lb/ac ÷ 30 = 73.33 bu/ac. Day-165 final planting matches the non-RMA calendar; premiums stay provisional pending a crop-specific RMA rating.
  sunflower: {
    projectedPriceCentsPerBu: 750,
    harvestPriceCentsPerBu: 750,
    aphBuPerAcre: 2200 / 30,
    producerPremiumCentsPerAcre: {
      65: 400,
      75: 700,
      80: 1050,
      85: 1800,
    },
    finalPlantingDay: 165,
    preventedPlantingFactor: 0.55,
  },
  // Provisional canola profile (estimate/low). Price and APH are the catalog
  // 1050 cents/bu spot reference and 60 bu/ac ceiling; day-140 final planting
  // matches the non-RMA calendar so prevented-planting claims settle through the live insurance seam; premiums are provisional pending RMA rating.
  canola: {
    projectedPriceCentsPerBu: 1050,
    harvestPriceCentsPerBu: 1050,
    aphBuPerAcre: 60,
    producerPremiumCentsPerAcre: {
      65: 350,
      75: 600,
      80: 950,
      85: 1650,
    },
    finalPlantingDay: 140,
    preventedPlantingFactor: 0.55,
  },
  // Provisional dry-bean profile (estimate/low). Dry beans are quoted in ¢/lb,
  // so price and APH use the catalog 60 lb/bu basis: 35¢/lb × 60 = 2100¢/bu and
  // 2000 lb/ac ÷ 60 = 33.33 bu/ac. Day-170 final planting matches the non-RMA
  // extension calendar so prevented-planting claims settle through the live
  // insurance seam; premiums stay provisional pending a crop-specific RMA rating.
  dry_bean: {
    projectedPriceCentsPerBu: 2100,
    harvestPriceCentsPerBu: 2100,
    aphBuPerAcre: 2000 / 60,
    producerPremiumCentsPerAcre: {
      65: 300,
      75: 520,
      80: 800,
      85: 1400,
    },
    finalPlantingDay: 170,
    preventedPlantingFactor: 0.6,
  },
  // Provisional sorghum profile (estimate/low). Price and APH are the catalog
  // 450 cents/bu spot reference and 110 bu/ac ceiling; day-170 final planting
  // matches the non-RMA calendar so enrollment and prevented-planting claims
  // settle through the live insurance seam; premiums are provisional pending a
  // crop-specific RMA rating.
  sorghum: {
    projectedPriceCentsPerBu: 450,
    harvestPriceCentsPerBu: 450,
    aphBuPerAcre: 110,
    producerPremiumCentsPerAcre: {
      65: 320,
      75: 560,
      80: 880,
      85: 1500,
    },
    finalPlantingDay: 170,
    preventedPlantingFactor: 0.6,
  },
} as const;

export type RmaCropId = keyof typeof RMA_CROP_PROFILES;
export type RmaCoverageLevel = 65 | 75 | 80 | 85;

/** RMA calendar deadlines and claim rules (Plan 29 §C), Jan-based day-of-year. */
export const RMA_DEADLINES = {
  salesClosingDay: 74,
  acreageReportDay: 196,
  premiumDueDay: 227,
  noticeOfLossDays: 3,
  dec10CutoffDay: 344,
  latePlantingMaxDays: 25,
  latePlantingLossPctPerDay: 1,
  adjusterHoldDays: 7,
} as const;

/**
 * Crop-year run day for a published Jan-based RMA deadline.
 * Purpose: the run clock starts March 1, so comparing a raw Jan day-of-year
 * with `clock.day` is 59 days late. Owner: calibrated finance. Sync:
 * RMA_DEADLINES stays Jan-based; every run-day comparison or observation
 * converts through this one helper.
 */
export function rmaDeadlineRunDay(janDay: number): number {
  return runDayFromJanDayOfYear(janDay);
}

/** Enterprise-unit producer premium, cents per acre. */
export function rmaProducerPremiumCentsPerAcre(
  crop: RmaCropId,
  coverage: RmaCoverageLevel,
): number {
  const profile = RMA_CROP_PROFILES[crop];
  const premium = profile.producerPremiumCentsPerAcre[coverage];
  if (premium === undefined) {
    throw new RangeError(`unsupported RMA coverage level: ${String(coverage)}`);
  }
  return premium;
}

/** Crop-specific final-planting day-of-year. */
export function rmaFinalPlantingDay(crop: RmaCropId): number {
  return RMA_CROP_PROFILES[crop].finalPlantingDay;
}

/** Crop-specific prevented-planting factor. */
export function rmaPreventedPlantingFactor(crop: RmaCropId): number {
  return RMA_CROP_PROFILES[crop].preventedPlantingFactor;
}

/** Harvest price used for indemnity replacement, cents per bushel. */
export function rmaHarvestPriceCentsPerBu(crop: RmaCropId): number {
  return RMA_CROP_PROFILES[crop].harvestPriceCentsPerBu;
}

/**
 * Claim timeliness under the 72-hour notice and Dec 10 hard cutoff. A claim
 * discovered after the cutoff is late even if reported within three days.
 */
export function rmaClaimTimeliness(input: {
  readonly lossDay: number;
  readonly reportedDay: number;
}): { readonly timely: boolean; readonly reason: string } {
  if (
    !Number.isSafeInteger(input.lossDay) ||
    !Number.isSafeInteger(input.reportedDay)
  ) {
    throw new RangeError('claim days must be safe integers');
  }
  if (input.lossDay > rmaDeadlineRunDay(RMA_DEADLINES.dec10CutoffDay)) {
    return { timely: false, reason: 'after_dec10_hard_cutoff' };
  }
  if (input.reportedDay - input.lossDay > RMA_DEADLINES.noticeOfLossDays) {
    return { timely: false, reason: 'late_72_hour_notice' };
  }
  return { timely: true, reason: 'timely' };
}

// --- FSA ARC/PLC ---------------------------------------------------------

// @lat: [[information-programs#Information, programs, and insurance#Final program readout]]
/** 2026 FSA effective reference prices, cents per bushel (Plan 29 §C). */
export const FSA_CALIBRATED_REFERENCE_CENTS = {
  corn: 442,
  soybean: 1071,
  winter_wheat: 635,
  oats: 240,
} as const;

/** 2026 FSA sign-up window in the published Jan-based calendar (Sep 16 - Dec 11). */
export const FSA_SIGNUP_START_CALENDAR_DAY = 259;
export const FSA_SIGNUP_END_CALENDAR_DAY = 345;

/**
 * Published sign-up window converted to the March-1 run clock.
 * Purpose: the calendar window must be compared to run days, not raw Jan
 * day-of-year, so it matches the RMA deadline conversion (F-RF-06).
 */
export const FSA_SIGNUP_START_RUN_DAY = runDayFromJanDayOfYear(
  FSA_SIGNUP_START_CALENDAR_DAY,
);
export const FSA_SIGNUP_END_RUN_DAY = runDayFromJanDayOfYear(
  FSA_SIGNUP_END_CALENDAR_DAY,
);

/** 2026 FSA program rules (Plan 29 §C); signup days are run days. */
export const FSA_CALIBRATED_RULES = {
  signupStartDay: FSA_SIGNUP_START_RUN_DAY,
  signupEndDay: FSA_SIGNUP_END_RUN_DAY,
  signupStartCalendarDay: FSA_SIGNUP_START_CALENDAR_DAY,
  signupEndCalendarDay: FSA_SIGNUP_END_CALENDAR_DAY,
  baseAcreFactorPct: 85,
  arcRevenueGuaranteePct: 86,
  arcMaxPaymentPct: 10,
  paymentCapCents: 12_500_000,
  agiLimitCents: 90_000_000,
  sequestrationPct: 5.7,
} as const;

/** True on run days inside the Sep 16 - Dec 11 sign-up window (run days 200-286). */
export function fsaSignupOpen(day: number): boolean {
  if (!Number.isSafeInteger(day)) {
    throw new RangeError('sign-up day must be a safe integer');
  }
  return (
    day >= FSA_CALIBRATED_RULES.signupStartDay &&
    day <= FSA_CALIBRATED_RULES.signupEndDay
  );
}

/** 5.7% sequestration reduction, in cents. */
export function fsaSequestrationCents(grossCents: number): number {
  assertNonNegative(grossCents, 'gross payment');
  return Math.round(grossCents * (FSA_CALIBRATED_RULES.sequestrationPct / 100));
}

/** Net payment after the sequestration cut. */
export function fsaNetPaymentCents(grossCents: number): number {
  return grossCents - fsaSequestrationCents(grossCents);
}

// @lat: [[information-programs#Information, programs, and insurance#Programs]]
/** Legacy early FSA enrolment deadline retained as one named election window. */
export const FSA_DEADLINE_BASIS_DAY = 30;

/**
 * The two windows in which an ARC/PLC election is accepted: the legacy early
 * deadline and the published Sep 16 - Dec 11 sign-up window. Readouts and the
 * live handler both resolve this single window list instead of publishing a
 * day-30 basis beside a day-345 signup deadline.
 */
export const FSA_ELECTION_WINDOWS = [
  { startDay: 1, endDay: FSA_DEADLINE_BASIS_DAY },
  {
    startDay: FSA_CALIBRATED_RULES.signupStartDay,
    endDay: FSA_CALIBRATED_RULES.signupEndDay,
  },
] as const;

/** True when an ARC/PLC election may be filed on this crop day. */
export function fsaElectionWindowOpen(day: number): boolean {
  if (!Number.isSafeInteger(day) || day < 1 || day > 365) {
    throw new RangeError('FSA election day must be a crop day from 1 to 365');
  }
  return FSA_ELECTION_WINDOWS.some(
    (window) => day >= window.startDay && day <= window.endDay,
  );
}

/** Authoritative deadline for an election attempted on the current crop day. */
export function fsaElectionDeadlineFor(day: number): number {
  if (!Number.isSafeInteger(day) || day < 1 || day > 365) {
    throw new RangeError('FSA election day must be a crop day from 1 to 365');
  }
  const open = FSA_ELECTION_WINDOWS.find(
    (window) => day >= window.startDay && day <= window.endDay,
  );
  if (open !== undefined) return open.endDay;
  const next = FSA_ELECTION_WINDOWS.find((window) => window.startDay > day);
  if (next !== undefined) return next.endDay;
  return FSA_ELECTION_WINDOWS[FSA_ELECTION_WINDOWS.length - 1].endDay;
}

export function fsaAuthoritativeDeadlineDay(): number {
  return fsaElectionDeadlineFor(FSA_CALIBRATED_RULES.signupStartDay);
}

export function eqipReimbursementLagDays(): number {
  return calibratedBandMidpoint(
    CALIBRATED_PROGRAMS.eqip.reimbursementLagMinDays,
    CALIBRATED_PROGRAMS.eqip.reimbursementLagMaxDays,
  );
}

// --- Conservation programs ----------------------------------------------

/** Calibrated EQIP/IDALS/CRP terms (Plan 29 §C), central Iowa. */
export const CALIBRATED_PROGRAMS = {
  eqip: {
    minRateCentsPerAcre: 3400,
    maxRateCentsPerAcre: 4200,
    contractYears: 3,
    aggregateCapCents: 45_000_000,
    reimbursementLagMinDays: 60,
    reimbursementLagMaxDays: 120,
  },
  idals: { rateCentsPerAcre: 2500, maxAcres: 160 },
  crp: {
    minRentalCentsPerAcre: 24_500,
    maxRentalCentsPerAcre: 29_000,
    minContractYears: 10,
    maxContractYears: 15,
    annualCapCents: 5_000_000,
    paymentMonth: 10,
    noCommercialUseWithoutEmergency: true,
  },
} as const;

/** EQIP cover-crop rate at the band midpoint, cents per acre. */
export function eqipCoverCropRateCentsPerAcre(): number {
  return calibratedBandMidpoint(
    CALIBRATED_PROGRAMS.eqip.minRateCentsPerAcre,
    CALIBRATED_PROGRAMS.eqip.maxRateCentsPerAcre,
  );
}

/** IDALS first-time cover-crop payment, capped at 160 acres. */
export function idalsCoverCropPaymentCents(acres: number): number {
  assertNonNegative(acres, 'acres');
  return (
    Math.min(acres, CALIBRATED_PROGRAMS.idals.maxAcres) *
    CALIBRATED_PROGRAMS.idals.rateCentsPerAcre
  );
}

/** CRP Story County rental rate at the band midpoint, cents per acre/year. */
export function crpRentalCentsPerAcre(): number {
  return calibratedBandMidpoint(
    CALIBRATED_PROGRAMS.crp.minRentalCentsPerAcre,
    CALIBRATED_PROGRAMS.crp.maxRentalCentsPerAcre,
  );
}

export const CRP_PAYMENT_DAY = 200;

// @lat: [[finance-night#Night finance internals#Transfers and compliance]]
export function crpPaymentDay(): number {
  return (
    Math.round(((CALIBRATED_PROGRAMS.crp.paymentMonth - 1) / 12) * 365) + 1
  );
}

/** Published mid-band CRP contract length in crop years. */
export function crpContractYears(): number {
  return Math.round(
    (CALIBRATED_PROGRAMS.crp.minContractYears +
      CALIBRATED_PROGRAMS.crp.maxContractYears) /
      2,
  );
}

/**
 * Published CRP annual rental for an acreage, before the program cap.
 * Purpose: both enrollment quotes and the Night posting must price from the
 * same calibrated band instead of an inline provisional rate. Owner:
 * calibrated-finance. Sync: the cap and band come from CALIBRATED_PROGRAMS.crp.
 */
export function crpAnnualPaymentCents(acres: number): number {
  assertNonNegative(acres, 'CRP acres');
  return Math.min(
    CALIBRATED_PROGRAMS.crp.annualCapCents,
    Math.round(acres * crpRentalCentsPerAcre()),
  );
}

// --- Simplified tax -------------------------------------------------------

/** Calibrated simplified tax rules (Plan 29 §C). */
export const CALIBRATED_TAX = {
  section179CapCents: 122_000_000,
  section179PhaseOutCents: 305_000_000,
  bonusDepreciationPctByYear: { 2025: 40, 2026: 20 },
  macrsLifeYears: {
    machinery: 7,
    grain_bin: 10,
    single_purpose_structure: 10,
  },
  prepaidInputCapPct: 50,
  qualifiedFarmIncomeSharePct: 200 / 3,
  mar1FilingDay: 1,
  agAssessmentMinCentsPerAcre: 3200,
  agAssessmentMaxCentsPerAcre: 4200,
} as const;

/**
 * Section 179 deduction: full eligible spend up to the cap, the full cap
 * until spending crosses the $3,050,000 phase-out threshold, then a
 * dollar-for-dollar reduction to zero.
 */
export function section179DeductionCents(eligibleSpendCents: number): number {
  assertNonNegative(eligibleSpendCents, 'eligible spend');
  const { section179CapCents: cap, section179PhaseOutCents: threshold } =
    CALIBRATED_TAX;
  if (eligibleSpendCents <= cap) return eligibleSpendCents;
  if (eligibleSpendCents <= threshold) return cap;
  return Math.max(0, cap - (eligibleSpendCents - threshold));
}

/** Bonus depreciation percentage by tax year (0 outside 2025/2026). */
export function bonusDepreciationPct(taxYear: number): number {
  return (
    CALIBRATED_TAX.bonusDepreciationPctByYear[
      taxYear as keyof typeof CALIBRATED_TAX.bonusDepreciationPctByYear
    ] ?? 0
  );
}

/** MACRS recovery period in years by asset class. */
export function macrsLifeYears(
  assetClass: keyof typeof CALIBRATED_TAX.macrsLifeYears,
): number {
  return CALIBRATED_TAX.macrsLifeYears[assetClass];
}

/** Prepaid-input deduction cap: 50% of non-prepaid deductible expenses. */
export function prepaidInputCapCents(
  nonPrepaidDeductibleCents: number,
): number {
  assertNonNegative(nonPrepaidDeductibleCents, 'deductible expenses');
  return Math.round(
    nonPrepaidDeductibleCents * (CALIBRATED_TAX.prepaidInputCapPct / 100),
  );
}

/** Qualified farmer: at least two-thirds of gross income from farming. */
export function isQualifiedFarmer(
  farmIncomeCents: number,
  totalIncomeCents: number,
): boolean {
  assertNonNegative(farmIncomeCents, 'farm income');
  if (!Number.isFinite(totalIncomeCents) || totalIncomeCents <= 0) {
    return false;
  }
  return (
    (farmIncomeCents / totalIncomeCents) * 100 >=
    CALIBRATED_TAX.qualifiedFarmIncomeSharePct
  );
}

/** Story County ag assessment at the band midpoint, cents per acre. */
export function agAssessmentCentsPerAcre(): number {
  return calibratedBandMidpoint(
    CALIBRATED_TAX.agAssessmentMinCentsPerAcre,
    CALIBRATED_TAX.agAssessmentMaxCentsPerAcre,
  );
}

// --- Lenders --------------------------------------------------------------

/** Calibrated lender products and commercial-denial triggers (Plan 29 §C). */
export const CALIBRATED_LENDERS = {
  commercialOperating: {
    minRatePct: 7.75,
    maxRatePct: 8.75,
    primeSpreadPct: 1,
    // Covenant-breach step-ups are applied after the normal band clamp and
    // capped here, so a breach stays observable in the charged rate without
    // the line becoming unbounded.
    crisisMaxRatePct: 10.75,
    termYears: 1,
    blanketLien: true,
  },
  equipmentTerm: {
    minRatePct: 6.75,
    maxRatePct: 7.75,
    minYears: 5,
    maxYears: 7,
    downPaymentPct: 20,
    purchaseMoneySecurityInterest: true,
  },
  fsaDirectOperating: {
    maxCents: 40_000_000,
    ratePct: 5.375,
    minYears: 1,
    maxYears: 7,
  },
  fsaDirectOwnership: {
    maxCents: 60_000_000,
    ratePct: 6.25,
    maxYears: 40,
  },
  fsaGuaranteed: {
    maxCents: 255_800_000,
    primeSpreadPct: 1.5,
    federalGuaranteePct: 90,
  },
  denialTriggers: {
    minWorkingCapitalRatio: 0.1,
    maxDebtToAsset: 0.7,
    minDscr: 1.15,
  },
} as const;

/** Inputs to the commercial-denial / FSA-fallback screen. */
export interface LenderUnderwritingInputs {
  readonly workingCapitalRatio: number;
  readonly debtToAsset: number;
  readonly dscr: number;
}

/** Commercial denial reason, or null when the loan clears the screen. */
export function commercialDenialReason(
  input: LenderUnderwritingInputs,
): string | null {
  const denialTriggers = CALIBRATED_LENDERS.denialTriggers;
  if (!Number.isFinite(input.workingCapitalRatio)) {
    throw new RangeError('working capital ratio must be finite');
  }
  if (!Number.isFinite(input.debtToAsset)) {
    throw new RangeError('debt-to-asset must be finite');
  }
  if (!Number.isFinite(input.dscr)) {
    throw new RangeError('DSCR must be finite');
  }
  if (input.workingCapitalRatio < denialTriggers.minWorkingCapitalRatio) {
    return 'working_capital_below_0_10';
  }
  if (input.debtToAsset > denialTriggers.maxDebtToAsset) {
    return 'debt_to_asset_above_0_70';
  }
  if (input.dscr < denialTriggers.minDscr) {
    return 'dscr_below_1_15';
  }
  return null;
}

/** FSA fallback product when a commercial application is denied. */
export function fsaFallbackProduct(
  input: LenderUnderwritingInputs,
): 'government_direct' | 'government_guaranteed' | null {
  return commercialDenialReason(input) === null
    ? null
    : input.debtToAsset > CALIBRATED_LENDERS.denialTriggers.maxDebtToAsset
      ? 'government_guaranteed'
      : 'government_direct';
}

// --- Land, rent and benchmarks -------------------------------------------

/** Story County cash rent, farmland value and FINBIN top-20% benchmarks. */
export const STORY_COUNTY_LAND = {
  cashRentCentsPerAcre: {
    overall: 27_000,
    highCsr2Over85: 33_000,
    medium: 28_500,
    low: 24_500,
  },
  farmlandValueCentsPerAcre: { min: 1_180_000, max: 1_250_000 },
  finbinTop20Percent: {
    netFarmIncomeCentsPerAcre: { min: 12_000, max: 18_000 },
    operatingMarginPctMin: 20,
    assetTurnoverPctMin: 25,
    termDebtCoverageMin: 1.5,
  },
} as const;

/** Input to ranked conservation-program awards. */
export interface ProgramApplicationRankInput {
  readonly id: string;
  readonly conservationBenefitScore: number;
  readonly costCentsPerAcre: number;
}

/**
 * Ranked award order (Plan 29 §C): highest conservation-benefit score first,
 * ties broken by lowest cost per acre. Implements the EQIP ranked selection.
 */
export function rankProgramApplications(
  applications: readonly ProgramApplicationRankInput[],
): readonly string[] {
  for (const application of applications) {
    if (
      typeof application.id !== 'string' ||
      application.id.length === 0 ||
      !Number.isFinite(application.conservationBenefitScore) ||
      !Number.isFinite(application.costCentsPerAcre)
    ) {
      throw new RangeError(
        'program applications need an id, finite benefit score and finite cost',
      );
    }
  }
  return [...applications]
    .sort(
      (left, right) =>
        right.conservationBenefitScore - left.conservationBenefitScore ||
        left.costCentsPerAcre - right.costCentsPerAcre,
    )
    .map((application) => application.id);
}

/**
 * Cash rent by CSR2 productivity tier. The plan fixes high above CSR2 85;
 * the medium/low split at CSR2 70 is an undocumented interpolation between
 * the $285 and $245 bands and is reported, not calibrated.
 */
export function storyCountyCashRentCentsPerAcre(csr2: number): number {
  if (!Number.isFinite(csr2) || csr2 < 0) {
    throw new RangeError('CSR2 must be finite and non-negative');
  }
  const tiers = STORY_COUNTY_LAND.cashRentCentsPerAcre;
  if (csr2 > 85) return tiers.highCsr2Over85;
  if (csr2 >= 70) return tiers.medium;
  return tiers.low;
}

/** FINBIN top-20% benchmark screen with explicit unmet reasons. */
export function finbinTop20PercentStatus(input: {
  readonly netFarmIncomeCentsPerAcre: number;
  readonly operatingMarginPct: number;
  readonly assetTurnoverPct: number;
  readonly termDebtCoverage: number;
}): { readonly meets: boolean; readonly gaps: readonly string[] } {
  const benchmark = STORY_COUNTY_LAND.finbinTop20Percent;
  const gaps: string[] = [];
  if (
    input.netFarmIncomeCentsPerAcre < benchmark.netFarmIncomeCentsPerAcre.min
  ) {
    gaps.push('net_farm_income_below_120');
  }
  if (input.operatingMarginPct < benchmark.operatingMarginPctMin) {
    gaps.push('operating_margin_below_20');
  }
  if (input.assetTurnoverPct < benchmark.assetTurnoverPctMin) {
    gaps.push('asset_turnover_below_25');
  }
  if (input.termDebtCoverage < benchmark.termDebtCoverageMin) {
    gaps.push('term_debt_coverage_below_1_50');
  }
  return { meets: gaps.length === 0, gaps };
}

/** Story County farmland value midpoint, cents per acre. */
export function farmlandValueCentsPerAcre(): number {
  return calibratedBandMidpoint(
    STORY_COUNTY_LAND.farmlandValueCentsPerAcre.min,
    STORY_COUNTY_LAND.farmlandValueCentsPerAcre.max,
  );
}
