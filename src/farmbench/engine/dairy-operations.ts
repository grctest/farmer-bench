/** Models dairy milking, cooling, mastitis, dry-off, and dump events. */

export interface DairyCow {
  readonly id: string;
  readonly daysInMilk: number;
  readonly peakYieldKg: number;
  readonly somaticCellCount: number;
  readonly mastitisCases: number;
}

/** Structured milking result exchanged between dairy operations callers. */
export interface MilkingResult {
  readonly milkKg: number;
  readonly dumpedKg: number;
  readonly somaticCellCount: number;
  readonly saleBlocked: boolean;
  readonly blockReason: 'OK' | 'WITHDRAWAL' | 'TEMPERATURE' | 'SCC';
}

/** Standard 305-day lactation curve as a fraction of peak yield. */
export function lactationCurveFraction(daysInMilk: number): number {
  if (!Number.isFinite(daysInMilk) || daysInMilk < 0) {
    throw new RangeError('days in milk must be finite and non-negative');
  }
  if (daysInMilk === 0) return 0;
  if (daysInMilk > 305) return 0;
  const rise = daysInMilk / 305;
  return 1 - Math.exp(-5 * rise);
}

/** Daily yield in kg for twice-daily milking at full routine. */
export function dailyMilkKg(cow: DairyCow, milkingsPerDay = 2): number {
  assertCow(cow);
  if (milkingsPerDay !== 2 && milkingsPerDay !== 3) {
    throw new RangeError('milkings per day must be 2 or 3');
  }
  const frequencyFactor = milkingsPerDay === 3 ? 1.15 : 1;
  return (
    cow.peakYieldKg * lactationCurveFraction(cow.daysInMilk) * frequencyFactor
  );
}

/** Missed-milking penalty: each missed session cuts the next day by 15%. */
export function missedMilkingFactor(missedSessions: number): number {
  if (!Number.isSafeInteger(missedSessions) || missedSessions < 0) {
    throw new RangeError('missed sessions must be a non-negative integer');
  }
  return Math.max(0, 1 - missedSessions * 0.15);
}

/** Bulk-tank cooling: true while milk stays at or below 4 C. */
export function tankCoolingOk(tankTempC: number): boolean {
  if (!Number.isFinite(tankTempC)) {
    throw new RangeError('tank temperature must be finite');
  }
  return tankTempC <= 4;
}

/**
 * Milking outcome with sale blocking: withdrawal, warm-tank temperature, or
 * high-SCC milk is dumped and the sale is blocked.
 */
export function milkAndBlock(
  cow: DairyCow,
  options: {
    readonly milkingsPerDay?: number;
    readonly missedSessions?: number;
    readonly withdrawalActive?: boolean;
    readonly tankTempC?: number;
    readonly sccLimit?: number;
  } = {},
): MilkingResult {
  assertCow(cow);
  const {
    milkingsPerDay = 2,
    missedSessions = 0,
    withdrawalActive = false,
    tankTempC = 3,
    sccLimit = 400,
  } = options;
  const milkKg =
    dailyMilkKg(cow, milkingsPerDay) * missedMilkingFactor(missedSessions);
  if (withdrawalActive) {
    return {
      milkKg: 0,
      dumpedKg: milkKg,
      somaticCellCount: cow.somaticCellCount,
      saleBlocked: true,
      blockReason: 'WITHDRAWAL',
    };
  }
  if (!tankCoolingOk(tankTempC)) {
    return {
      milkKg: 0,
      dumpedKg: milkKg,
      somaticCellCount: cow.somaticCellCount,
      saleBlocked: true,
      blockReason: 'TEMPERATURE',
    };
  }
  if (cow.somaticCellCount > sccLimit) {
    return {
      milkKg: 0,
      dumpedKg: milkKg,
      somaticCellCount: cow.somaticCellCount,
      saleBlocked: true,
      blockReason: 'SCC',
    };
  }
  return {
    milkKg,
    dumpedKg: 0,
    somaticCellCount: cow.somaticCellCount,
    saleBlocked: false,
    blockReason: 'OK',
  };
}

/** Mastitis-driven SCC uplift after a new clinical case. */
export function mastitisSccUplift(
  currentScc: number,
  newCases: number,
): number {
  if (!Number.isFinite(currentScc) || currentScc < 0) {
    throw new RangeError('SCC must be finite and non-negative');
  }
  if (!Number.isSafeInteger(newCases) || newCases < 0) {
    throw new RangeError('new cases must be a non-negative integer');
  }
  return currentScc + newCases * 300;
}

/**
 * True when the cow should be dried off at the end of lactation.
 *
 * The default (`dryPeriodDays = 0`) keeps the tick parity threshold at day
 * 305: `shouldDryOff(lactationDay)` is exactly `lactationDay >= 305`.
 * Callers planning a managed dry period pass it explicitly (e.g. 60 for a
 * 60-day dry period, drying off at day 245).
 */
export function shouldDryOff(daysInMilk: number, dryPeriodDays = 0): boolean {
  if (!Number.isFinite(daysInMilk) || daysInMilk < 0) {
    throw new RangeError('days in milk must be finite and non-negative');
  }
  return daysInMilk >= 305 - dryPeriodDays;
}

/** Rejects dairy records with impossible lactation or SCC values. */
function assertCow(cow: DairyCow): void {
  if (!Number.isFinite(cow.daysInMilk) || cow.daysInMilk < 0) {
    throw new RangeError('days in milk must be finite and non-negative');
  }
  if (!Number.isFinite(cow.peakYieldKg) || cow.peakYieldKg < 0) {
    throw new RangeError('peak yield must be finite and non-negative');
  }
  if (!Number.isFinite(cow.somaticCellCount) || cow.somaticCellCount < 0) {
    throw new RangeError('SCC must be finite and non-negative');
  }
  if (!Number.isSafeInteger(cow.mastitisCases) || cow.mastitisCases < 0) {
    throw new RangeError('mastitis cases must be a non-negative integer');
  }
}

/** Reference milk components used by the provisional component price grid. */
export const MILK_REFERENCE_FAT_PCT = 3.5;
/** Shared milk reference protein pct constant used across dairy operations calculations. */
export const MILK_REFERENCE_PROTEIN_PCT = 3.0;

/** Component discount tiers for somatic cell count (cells/mL). */
export function milkSccDiscountFactor(scc: number): number {
  if (!Number.isFinite(scc) || scc < 0) return 0;
  if (scc <= 200) return 1;
  if (scc <= 400) return Math.max(0, 1 - (scc - 200) / 1000);
  if (scc <= 1000) return Math.max(0, 1 - (scc - 400) / 2000);
  return 0;
}

/** Derived fat/protein percentages from stage of lactation and udder health. */
export function deriveMilkComponents(input: {
  readonly daysInMilk: number;
  readonly scc: number;
  readonly mastitisCases?: number;
}): { readonly fatPct: number; readonly proteinPct: number } {
  const daysInMilk = Number.isFinite(input.daysInMilk)
    ? Math.max(0, input.daysInMilk)
    : 0;
  const scc = Number.isFinite(input.scc) ? Math.max(0, input.scc) : 100;
  const mastitis = Number.isFinite(input.mastitisCases ?? 0)
    ? Math.max(0, input.mastitisCases ?? 0)
    : 0;
  const stage = Math.min(1, Math.max(0, (daysInMilk - 30) / 210));
  const sccDrag = Math.max(0, scc - 200) / 8000;
  const fatPct = clampRange(
    3.2 + stage * 0.8 - mastitis * 0.15 - sccDrag,
    2.5,
    5.5,
  );
  const proteinPct = clampRange(
    2.9 + stage * 0.25 - mastitis * 0.08 - sccDrag / 2,
    2.4,
    4.2,
  );
  return {
    fatPct: Math.round(fatPct * 100) / 100,
    proteinPct: Math.round(proteinPct * 100) / 100,
  };
}

/** Component and SCC price adjustment for one milk settlement. */
export function milkComponentPricing(input: {
  readonly fatPct: number;
  readonly proteinPct: number;
  readonly scc: number;
}): {
  readonly fatPct: number;
  readonly proteinPct: number;
  readonly componentMultiplier: number;
  readonly sccDiscount: number;
  readonly netMultiplier: number;
} {
  const fatPct = Number.isFinite(input.fatPct) ? input.fatPct : 3.5;
  const proteinPct = Number.isFinite(input.proteinPct) ? input.proteinPct : 3.0;
  const fatFactor = 1 + (fatPct - MILK_REFERENCE_FAT_PCT) * 0.08;
  const proteinFactor = 1 + (proteinPct - MILK_REFERENCE_PROTEIN_PCT) * 0.12;
  const componentMultiplier = clampRange(fatFactor * proteinFactor, 0.7, 1.25);
  const sccDiscount = milkSccDiscountFactor(input.scc);
  return {
    fatPct,
    proteinPct,
    componentMultiplier: round3(componentMultiplier),
    sccDiscount: round3(sccDiscount),
    netMultiplier: round3(componentMultiplier * sccDiscount),
  };
}

/** Voluntary waiting period before rebreeding, by breeding species. */
export const REBREEDING_WAIT_DAYS: Readonly<
  Record<'cow' | 'ewe' | 'doe' | 'sow', number>
> = {
  cow: 60,
  ewe: 40,
  doe: 45,
  sow: 21,
};

/** Rebreeding pressure and projected calving interval for an open female. */
export function rebreedingStatus(input: {
  readonly species: 'cow' | 'ewe' | 'doe' | 'sow';
  readonly daysSinceBirth: number;
  readonly gestationDays: number;
  readonly bred?: boolean;
}): {
  readonly species: 'cow' | 'ewe' | 'doe' | 'sow';
  readonly daysSinceBirth: number;
  readonly voluntaryWaitDays: number;
  readonly eligible: boolean;
  readonly daysOpen: number;
  readonly pressure: number;
  readonly projectedCalvingIntervalDays: number;
  readonly targetCalvingIntervalDays: number;
  readonly overdueDays: number;
} {
  const wait = REBREEDING_WAIT_DAYS[input.species];
  const daysSinceBirth = Math.max(0, Math.round(input.daysSinceBirth));
  const gestationDays = Math.max(1, Math.round(input.gestationDays));
  const daysOpen = Math.max(0, daysSinceBirth - wait);
  const projectedCalvingIntervalDays = daysSinceBirth + gestationDays;
  const targetCalvingIntervalDays = wait + gestationDays;
  return {
    species: input.species,
    daysSinceBirth,
    voluntaryWaitDays: wait,
    eligible: input.bred !== true && daysSinceBirth >= wait,
    daysOpen,
    pressure: round3(Math.min(1, daysOpen / 60)),
    projectedCalvingIntervalDays,
    targetCalvingIntervalDays,
    overdueDays: Math.max(
      0,
      projectedCalvingIntervalDays - targetCalvingIntervalDays,
    ),
  };
}

/** Feed and milk trade-off from drying a dairy cow off. */
export function dryOffEconomics(input: {
  readonly daysInMilk: number;
  readonly milkKgPerDay: number;
  readonly feedKgPerHead: number;
  readonly head: number;
  readonly feedValueCentsPerKg?: number;
}): {
  readonly eligible: boolean;
  readonly milkForgoneKgPerDay: number;
  readonly feedSavedKgPerDay: number;
  readonly feedSavedCentsPerDay: number;
} {
  const head = Math.max(0, input.head);
  const feedValue = Math.max(0, input.feedValueCentsPerKg ?? 30);
  const dryFraction = 0.35;
  const feedSavedKgPerDay =
    Math.max(0, input.feedKgPerHead) * dryFraction * head;
  return {
    eligible: input.daysInMilk >= 200,
    milkForgoneKgPerDay: Math.max(0, input.milkKgPerDay) * head,
    feedSavedKgPerDay: Math.round(feedSavedKgPerDay * 100) / 100,
    feedSavedCentsPerDay: Math.round(feedSavedKgPerDay * feedValue),
  };
}

/** Clamp range. */
function clampRange(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

/** Round3. */
function round3(value: number): number {
  return Math.round(value * 1000) / 1000;
}
