/** Models dairy milking, cooling, mastitis, dry-off, and dump events. */

export interface DairyCow {
  readonly id: string;
  readonly daysInMilk: number;
  readonly peakYieldKg: number;
  readonly somaticCellCount: number;
  readonly mastitisCases: number;
}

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

/** True when the cow should be dried off at the end of lactation. */
export function shouldDryOff(daysInMilk: number, dryPeriodDays = 60): boolean {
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
