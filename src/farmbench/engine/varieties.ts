/** Models seed varieties, relative maturity, and trait tradeoffs. */

export interface Variety {
  readonly id: string;
  readonly cropId: string;
  readonly relativeMaturityDays: number;
  readonly gddToMaturity: number;
  readonly coldTolerance: number;
  readonly droughtTolerance: number;
  readonly diseaseResistance: number;
  readonly seedCostCentsPerAcre: number;
  readonly yieldPotentialFactor: number;
}

/** Structured variety choice exchanged between varieties callers. */
export interface VarietyChoice {
  readonly variety: Variety;
  readonly expectedYieldFactor: number;
  readonly coldRiskFactor: number;
  readonly reason: string;
}

/** Representative commercial maturities; ratings are provisional magnitudes. */
export const VARIETIES: readonly Variety[] = [
  {
    id: 'corn-95rm',
    cropId: 'corn',
    relativeMaturityDays: 95,
    gddToMaturity: 1250,
    coldTolerance: 0.7,
    droughtTolerance: 0.5,
    diseaseResistance: 0.6,
    seedCostCentsPerAcre: 9800,
    yieldPotentialFactor: 0.92,
  },
  {
    id: 'corn-105rm',
    cropId: 'corn',
    relativeMaturityDays: 105,
    gddToMaturity: 1400,
    coldTolerance: 0.5,
    droughtTolerance: 0.6,
    diseaseResistance: 0.6,
    seedCostCentsPerAcre: 10500,
    yieldPotentialFactor: 1.0,
  },
  {
    id: 'corn-115rm',
    cropId: 'corn',
    relativeMaturityDays: 115,
    gddToMaturity: 1550,
    coldTolerance: 0.35,
    droughtTolerance: 0.65,
    diseaseResistance: 0.55,
    seedCostCentsPerAcre: 11200,
    yieldPotentialFactor: 1.06,
  },
  {
    id: 'soybean-2.0mg',
    cropId: 'soybean',
    relativeMaturityDays: 105,
    gddToMaturity: 1300,
    coldTolerance: 0.55,
    droughtTolerance: 0.55,
    diseaseResistance: 0.65,
    seedCostCentsPerAcre: 6200,
    yieldPotentialFactor: 0.95,
  },
  {
    id: 'soybean-2.8mg',
    cropId: 'soybean',
    relativeMaturityDays: 118,
    gddToMaturity: 1450,
    coldTolerance: 0.4,
    droughtTolerance: 0.6,
    diseaseResistance: 0.6,
    seedCostCentsPerAcre: 6600,
    yieldPotentialFactor: 1.0,
  },
  {
    id: 'winter-wheat-early',
    cropId: 'winter_wheat',
    relativeMaturityDays: 300,
    gddToMaturity: 1800,
    coldTolerance: 0.9,
    droughtTolerance: 0.5,
    diseaseResistance: 0.6,
    seedCostCentsPerAcre: 3800,
    yieldPotentialFactor: 1.0,
  },
];

// @lat: [[enterprise-economics#Enterprise economics#Varieties and soil grading]]
/** Lists varieties registered for a crop. */
export function varietiesForCrop(cropId: string): Variety[] {
  return VARIETIES.filter((variety) => variety.cropId === cropId);
}

/**
 * Full-season versus late/cold-stress tradeoff: ranks varieties by expected
 * yield after discounting frost risk against remaining season GDD.
 */
export function rankVarieties(
  cropId: string,
  remainingSeasonGdd: number,
  frostRisk: number,
): VarietyChoice[] {
  if (!Number.isFinite(remainingSeasonGdd) || remainingSeasonGdd < 0) {
    throw new RangeError(
      'remaining season GDD must be finite and non-negative',
    );
  }
  if (!Number.isFinite(frostRisk) || frostRisk < 0 || frostRisk > 1) {
    throw new RangeError('frost risk must be between 0 and 1');
  }
  return varietiesForCrop(cropId)
    .map((variety) => {
      const maturityShortfall = Math.max(
        0,
        (variety.gddToMaturity - remainingSeasonGdd) / variety.gddToMaturity,
      );
      const coldRisk = frostRisk * (1 - variety.coldTolerance);
      const expectedYieldFactor =
        variety.yieldPotentialFactor *
        (1 - maturityShortfall) *
        (1 - coldRisk * 0.5);
      return {
        variety,
        expectedYieldFactor,
        coldRiskFactor: coldRisk,
        reason:
          maturityShortfall > 0
            ? 'late maturity discounted against remaining GDD'
            : coldRisk > 0.2
              ? 'cold tolerance discounted under frost risk'
              : 'full-season potential retained',
      };
    })
    .sort(
      (firstVariety, secondVariety) =>
        secondVariety.expectedYieldFactor - firstVariety.expectedYieldFactor,
    );
}

/** Germination factor from soil temperature and seed vigor. */
export function germinationFactor(
  soilTempC: number,
  minGerminationTempC: number,
  seedVigor = 1,
): number {
  if (!Number.isFinite(soilTempC) || !Number.isFinite(minGerminationTempC)) {
    throw new RangeError('germination temperatures must be finite');
  }
  if (!Number.isFinite(seedVigor) || seedVigor < 0 || seedVigor > 1) {
    throw new RangeError('seed vigor must be between 0 and 1');
  }
  if (soilTempC < minGerminationTempC) return 0;
  const warmth = Math.min(1, (soilTempC - minGerminationTempC) / 8 + 0.5);
  return Math.max(0, Math.min(1, warmth)) * seedVigor;
}

/** Maturity day for a planting day and relative maturity length. */
export function maturityDay(
  plantingDay: number,
  relativeMaturityDays: number,
): number {
  if (!Number.isInteger(plantingDay) || plantingDay < 1 || plantingDay > 365) {
    throw new RangeError('planting day must be an integer within 1-365');
  }
  if (!Number.isFinite(relativeMaturityDays) || relativeMaturityDays <= 0) {
    throw new RangeError('relative maturity must be finite and positive');
  }
  return ((plantingDay - 1 + Math.round(relativeMaturityDays)) % 365) + 1;
}
