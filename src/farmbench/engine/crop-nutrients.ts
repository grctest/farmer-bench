/** Applies crop nutrient demand to soil and settles nutrient exports at harvest. */

import type { SimClock } from './clock.ts';
import { burnFactorsForSoil } from './nutrient-burn.ts';
import {
  type CropNutrient,
  type CropNutrientAmounts,
  cropNitrogenFixationFraction,
  cropNutrientRemovalKgHa,
  cropNutrientYieldScale,
  cropPotentialNutrientUptakeKgHa,
  cropUptakeBaseline,
  cropUptakeShapes,
  nutrientDemandForGddInterval,
} from './nutrient-demand.ts';
import type { CropStand } from './phenology.ts';
import {
  applyNutrientFlux,
  nutrientSufficiency,
  type SoilState,
} from './soil.ts';
import {
  AMENDMENT_PROFILES,
  type AmendmentId,
  amendmentDurationDays,
} from './soil-amendments.ts';
import type { FieldState } from './state/field-state.ts';
import {
  nitrogenStressFactor,
  waterStressCropIdFor,
  waterStressStageFor,
} from './yield.ts';

/** Sim clock ticks per day (PHASES x night/day settlement). */
const TICKS_PER_DAY = 4;

/**
 * Slow-release amendment N credit for one tick, amortized across each
 * application's documented persistence so a single application can never
 * bank more than its published catalog credit over its whole window.
 */
export function amendmentNitrogenCreditPerTick(
  field: FieldState,
  clock: SimClock,
): number {
  const now = clock.yearIndex * 365 + clock.day;
  let total = 0;
  for (const record of field.amendments ?? []) {
    const profile = AMENDMENT_PROFILES[record.amendmentId as AmendmentId];
    if (profile === undefined) continue;
    const creditKgHa = record.nitrogenCreditKgHa ?? profile.nitrogenCreditKgHa;
    if (creditKgHa <= 0) continue;
    const start = record.appliedYearIndex * 365 + record.appliedDay;
    const durationDays = amendmentDurationDays(record);
    const end = start + durationDays;
    if (now < start || now > end) continue;
    const windowTicks = Math.max(1, durationDays * TICKS_PER_DAY);
    total += creditKgHa / windowTicks;
  }
  return total;
}

/** Structured crop nutrient uptake result exchanged between crop nutrients callers. */
export interface CropNutrientUptakeResult {
  readonly soil: SoilState;
  readonly nutrientQuality: number;
  readonly soilUptakeKgHa: CropNutrientAmounts;
  /** Nitrogen fixed this tick (not drawn from the soil pool). */
  readonly fixedNitrogenKgHa: number;
  /** Evidence status of the provisional uptake/sufficiency magnitudes. */
  readonly calibration?: ReturnType<typeof nutrientCalibrationHooks>;
}

/** Structured crop nutrient settlement exchanged between crop nutrients callers. */
export interface CropNutrientSettlement {
  readonly soil: SoilState;
  readonly exportedKgHa: CropNutrientAmounts;
  readonly returnedKgHa: CropNutrientAmounts;
  /** Fixed nitrogen returned to soil after harvest export (never a minted add). */
  readonly fixedNitrogenCreditKgHa: number;
}

const NUTRIENTS: readonly CropNutrient[] = [
  'nitrogen',
  'phosphorus',
  'potassium',
];

// @lat: [[crop-operations#Crop operations#Nutrient uptake and settlement]]
/**
 * Nitrogen-to-quality coupling at fruit set: excess N grows vines in pumpkins and
 * dry beans, while corn at tasselling (VT) is penalised when soil N supply falls
 * short of total demand. Returns a 0..1 factor (1 = no penalty).
 */
export function nitrogenFruitSetFactor(
  cropId: string,
  soilNitrogenKgHa: number,
  totalNitrogenDemandKgHa: number,
  stage?: string,
): number {
  if (!Number.isFinite(soilNitrogenKgHa) || soilNitrogenKgHa < 0) {
    throw new RangeError('soil nitrogen must be finite and non-negative');
  }
  if (
    !Number.isFinite(totalNitrogenDemandKgHa) ||
    totalNitrogenDemandKgHa < 0
  ) {
    throw new RangeError('nitrogen demand must be finite and non-negative');
  }
  if (
    cropId !== 'pumpkin' &&
    cropId !== 'dry_bean' &&
    cropId !== 'corn' &&
    cropId !== 'corn_early'
  ) {
    return 1;
  }
  if (totalNitrogenDemandKgHa <= 0) return 1;
  const ratio = soilNitrogenKgHa / totalNitrogenDemandKgHa;
  if (cropId === 'pumpkin' || cropId === 'dry_bean') {
    if (ratio <= 1.25) return 1;
    return Math.max(0.5, 1 - (ratio - 1.25) * 0.35);
  }
  if (waterStressStageFor(waterStressCropIdFor(cropId), stage) === 'VT_R1') {
    return Math.max(0, Math.min(1, ratio));
  }
  return 1;
}

/**
 * Malting-barley grain protein from the N program: rate, timing and soil
 * supply. Late/top-dress N pushes protein harder than base N. Provisional
 * response surface feeding maltingBarleyQuality's 9-12.5% acceptance band.
 */
export function barleyProteinPctFromNitrogen(input: {
  readonly nitrogenRateLbAc: number;
  readonly nitrogenTiming?: 'pre_plant' | 'side_dress' | 'top_dress';
  readonly soilNSupplyLbAc?: number;
}): number {
  if (!Number.isFinite(input.nitrogenRateLbAc) || input.nitrogenRateLbAc < 0) {
    throw new RangeError('nitrogen rate must be finite and non-negative');
  }
  const supply = Math.max(0, input.soilNSupplyLbAc ?? 20);
  const timingUplift =
    input.nitrogenTiming === 'top_dress'
      ? 1.6
      : input.nitrogenTiming === 'side_dress'
        ? 1.2
        : 1;
  const effectiveN = supply + input.nitrogenRateLbAc * timingUplift;
  const protein = 9.5 + (effectiveN - 60) * 0.022;
  return Math.round(Math.max(7, Math.min(16, protein)) * 100) / 100;
}

/**
 * P/K response and MRTN band calibration hooks. The Liebig
 * P/K sufficiency response and the corn MRTN bands are live in settlement
 * and recommendations, but every magnitude stays provisional pending the
 * external external review — no calibrated rate table is implied.
 */
export function nutrientCalibrationHooks(): {
  readonly phosphorusResponse: {
    readonly mechanism: 'liebig_sufficiency';
    readonly evidenceStatus: 'provisional';
  };
  readonly potassiumResponse: {
    readonly mechanism: 'liebig_sufficiency';
    readonly evidenceStatus: 'provisional';
  };
  readonly mrtnBand: {
    readonly mechanism: 'price_ratio_band';
    readonly evidenceStatus: 'provisional';
    readonly review: 'external-review-pending';
  };
} {
  return {
    phosphorusResponse: {
      mechanism: 'liebig_sufficiency',
      evidenceStatus: 'provisional',
    },
    potassiumResponse: {
      mechanism: 'liebig_sufficiency',
      evidenceStatus: 'provisional',
    },
    mrtnBand: {
      mechanism: 'price_ratio_band',
      evidenceStatus: 'provisional',
      review: 'external-review-pending',
    },
  };
}

// @lat: [[nutrient-herd-detail#Nutrient management and herd detail#Uptake shapes]]
/** Applies GDD-distributed crop demand and returns Liebig nutrient sufficiency. */
export function applyCropNutrientUptake(
  soil: SoilState,
  stand: CropStand,
  gddIncrement: number,
): CropNutrientUptakeResult {
  if (!Number.isFinite(gddIncrement) || gddIncrement < 0) {
    throw new RangeError('crop nutrient GDD increment must be non-negative');
  }
  const baseline = cropUptakeBaseline(stand.cropId);
  const shapes = cropUptakeShapes(stand.cropId);
  if (baseline === null || shapes === null) {
    throw new TypeError(`crop ${stand.cropId} has no nutrient demand profile`);
  }
  const biomassFraction =
    stand.gddTarget > 0
      ? Math.max(0, Math.min(1, stand.gddAccrued / stand.gddTarget)) *
        Math.max(0, Math.min(1, stand.plantingFitness))
      : 0;
  const yieldScale = cropNutrientYieldScale({
    cropId: stand.cropId,
    yieldPotentialPerAcre: stand.yieldPotentialPerAcre,
    yieldUnit: stand.yieldUnit,
    biomassFraction,
  });
  const soilUptake: Record<CropNutrient, number> = {
    nitrogen: 0,
    phosphorus: 0,
    potassium: 0,
  };
  const sufficiency: Record<CropNutrient, number> = {
    nitrogen: 1,
    phosphorus: 1,
    potassium: 1,
  };
  let fixedNitrogenKgHa = 0;
  for (const nutrient of NUTRIENTS) {
    const total = cropPotentialNutrientUptakeKgHa(
      stand.cropId,
      nutrient,
      yieldScale,
    );
    if (total === null) {
      throw new TypeError(
        `crop ${stand.cropId} has no ${nutrient} uptake baseline`,
      );
    }
    const potential = nutrientDemandForGddInterval(
      total,
      stand.gddAccrued,
      stand.gddAccrued + gddIncrement,
      stand.gddTarget,
      shapes[nutrient],
    );
    const fixation =
      nutrient === 'nitrogen'
        ? potential *
          cropNitrogenFixationFraction(stand.cropId, soil.nitrogenKgHa)
        : 0;
    if (nutrient === 'nitrogen') fixedNitrogenKgHa = fixation;
    const soilDemand = potential - fixation;
    const pool =
      nutrient === 'nitrogen'
        ? soil.nitrogenKgHa
        : nutrient === 'phosphorus'
          ? soil.phosphorusKgHa
          : soil.potassiumKgHa;
    const uptake = Math.min(soilDemand, pool);
    soilUptake[nutrient] = uptake;
    // Single writer for the N sufficiency channel: `nitrogenStressFactor`
    // owns the supply-ratio clamp, so no second stress multiply is applied
    // downstream in agronomy's daily quality sample.
    sufficiency[nutrient] =
      nutrient === 'nitrogen' && potential > 0
        ? nitrogenStressFactor((uptake + fixation) / potential)
        : nutrientSufficiency(uptake + fixation, potential);
  }

  const updatedSoil = applyNutrientFlux(soil, {
    applied: {},
    cropUptake: {
      nitrogenKgHa: soilUptake.nitrogen,
      phosphorusKgHa: soilUptake.phosphorus,
      potassiumKgHa: soilUptake.potassium,
    },
    losses: {},
  });
  // Salt/fertilizer burn: soil N far above the crop's total demand scorches
  // roots and cuts quality, down to the N floor. Thresholds are owned by
  // spatial-nutrients-spray-health.ts (spatial systems) and scoped per cell there;
  // this scalar wrapper keeps the identical magnitudes for `standard`.
  const totalNitrogen =
    cropPotentialNutrientUptakeKgHa(stand.cropId, 'nitrogen', yieldScale) ?? 0;
  const totalPhosphorus =
    cropPotentialNutrientUptakeKgHa(stand.cropId, 'phosphorus', yieldScale) ??
    0;
  const totalPotassium =
    cropPotentialNutrientUptakeKgHa(stand.cropId, 'potassium', yieldScale) ?? 0;
  const burns = burnFactorsForSoil({
    soilNitrogenKgHa: soil.nitrogenKgHa,
    soilPhosphorusKgHa: soil.phosphorusKgHa,
    soilPotassiumKgHa: soil.potassiumKgHa,
    totalNitrogen,
    totalPhosphorus,
    totalPotassium,
  });
  const burnFactor = burns.burnFactor;
  const phosphorusBurn = burns.phosphorusBurn;
  const potassiumBurn = burns.potassiumBurn;
  return {
    soil: updatedSoil,
    nutrientQuality:
      Math.min(
        sufficiency.nitrogen,
        sufficiency.phosphorus,
        sufficiency.potassium,
      ) *
      burnFactor *
      phosphorusBurn *
      potassiumBurn *
      nitrogenFruitSetFactor(
        stand.cropId,
        soil.nitrogenKgHa,
        totalNitrogen,
        stand.stage,
      ),
    soilUptakeKgHa: {
      nitrogenKgHa: soilUptake.nitrogen,
      phosphorusKgHa: soilUptake.phosphorus,
      potassiumKgHa: soilUptake.potassium,
    },
    fixedNitrogenKgHa,
    calibration: nutrientCalibrationHooks(),
  };
}

/**
 * Returns crop residues and removes only the net nutrients exported at harvest.
 * Purpose: repeat-cut flowers settle net bunch removals once per harvested
 * yield; an unknown profile refuses settlement rather than silently exporting
 * zero. Owner: crop nutrients; Sync: flower N/P/K per-bunch rows live in
 * nutrient-demand's `NUTRIENT_REMOVALS` and bunch units are converted there.
 */
/** Published organic N/P/K content (kg/ha per kg/ha) of chopped straw. */
export const STRAW_CHOP_NITROGEN_PER_KG_HA = 0.006;
export const STRAW_CHOP_PHOSPHORUS_PER_KG_HA = 0.001;
export const STRAW_CHOP_POTASSIUM_PER_KG_HA = 0.008;

/**
 * Organic N/P/K returned to the soil when the straw is chopped back in rather
 * than baled or grazed. Provisional magnitudes; zero for an empty residue.
 */
export function chopStrawNutrientReturnKgHa(
  residueKgHa: number,
): CropNutrientAmounts {
  const residue =
    Number.isFinite(residueKgHa) && residueKgHa > 0 ? residueKgHa : 0;
  return {
    nitrogenKgHa:
      Math.round(residue * STRAW_CHOP_NITROGEN_PER_KG_HA * 100) / 100,
    phosphorusKgHa:
      Math.round(residue * STRAW_CHOP_PHOSPHORUS_PER_KG_HA * 100) / 100,
    potassiumKgHa:
      Math.round(residue * STRAW_CHOP_POTASSIUM_PER_KG_HA * 100) / 100,
  };
}

export function settleCropNutrientsAtHarvest(input: {
  readonly soil: SoilState;
  readonly cropId: string;
  readonly soilUptakeKgHa: CropNutrientAmounts;
  readonly harvestedYieldPerAcre: number;
  readonly yieldUnit: string;
  /**
   * Nitrogen fixed by the standing crop during the season and not drawn from
   * the soil pool. When omitted, a crop whose published fixation fraction is
   * one (alfalfa) is treated as exporting no soil nitrogen.
   */
  readonly fixedNitrogenKgHa?: number;
}): CropNutrientSettlement {
  const removal = cropNutrientRemovalKgHa({
    cropId: input.cropId,
    harvestedYieldPerAcre: input.harvestedYieldPerAcre,
    yieldUnit: input.yieldUnit,
  });
  if (removal === null) {
    throw new TypeError(`crop ${input.cropId} has no nutrient removal profile`);
  }
  const baseline = cropUptakeBaseline(input.cropId);
  const fixedNitrogenKgHa =
    input.fixedNitrogenKgHa ??
    (baseline !== null &&
    cropNitrogenFixationFraction(input.cropId, input.soil.nitrogenKgHa) >= 1
      ? removal.nitrogenKgHa
      : 0);
  if (!Number.isFinite(fixedNitrogenKgHa) || fixedNitrogenKgHa < 0) {
    throw new RangeError('fixed nitrogen must be finite and non-negative');
  }
  // Fixed nitrogen covers harvest export first; only the part of the export
  // that exceeds fixation is paid from the soil-supplied uptake, and only the
  // unexported fixed surplus returns to the soil as the legume credit.
  const exportedNitrogenKgHa = Math.max(
    0,
    removal.nitrogenKgHa - fixedNitrogenKgHa,
  );
  const fixedNitrogenCreditKgHa = Math.max(
    0,
    fixedNitrogenKgHa - removal.nitrogenKgHa,
  );
  const exported: CropNutrientAmounts = {
    ...removal,
    nitrogenKgHa: exportedNitrogenKgHa,
  };
  for (const nutrient of NUTRIENTS) {
    const uptake = input.soilUptakeKgHa[`${nutrient}KgHa`];
    if (!Number.isFinite(uptake) || uptake < 0) {
      throw new RangeError(`crop ${nutrient} uptake must be non-negative`);
    }
  }
  const extraExport: CropNutrientAmounts = {
    nitrogenKgHa: Math.max(
      0,
      exported.nitrogenKgHa - input.soilUptakeKgHa.nitrogenKgHa,
    ),
    phosphorusKgHa: Math.max(
      0,
      exported.phosphorusKgHa - input.soilUptakeKgHa.phosphorusKgHa,
    ),
    potassiumKgHa: Math.max(
      0,
      exported.potassiumKgHa - input.soilUptakeKgHa.potassiumKgHa,
    ),
  };
  const boundedExport: CropNutrientAmounts = {
    nitrogenKgHa: Math.min(
      extraExport.nitrogenKgHa,
      Math.max(0, input.soil.nitrogenKgHa),
    ),
    phosphorusKgHa: Math.min(
      extraExport.phosphorusKgHa,
      Math.max(0, input.soil.phosphorusKgHa),
    ),
    potassiumKgHa: Math.min(
      extraExport.potassiumKgHa,
      Math.max(0, input.soil.potassiumKgHa),
    ),
  };
  const soilAfterExport = applyNutrientFlux(input.soil, {
    applied: {},
    cropUptake: {},
    losses: boundedExport,
  });
  const returnedSoilUptakeKgHa = Math.max(
    0,
    input.soilUptakeKgHa.nitrogenKgHa - exported.nitrogenKgHa,
  );
  const soilAfterReturn: SoilState = {
    ...soilAfterExport,
    activeOrganicNitrogenKgHa:
      soilAfterExport.activeOrganicNitrogenKgHa + returnedSoilUptakeKgHa,
    phosphorusKgHa:
      soilAfterExport.phosphorusKgHa +
      Math.max(
        0,
        input.soilUptakeKgHa.phosphorusKgHa - exported.phosphorusKgHa,
      ),
    potassiumKgHa:
      soilAfterExport.potassiumKgHa +
      Math.max(0, input.soilUptakeKgHa.potassiumKgHa - exported.potassiumKgHa),
  };
  // The unexported fixed surplus enters the mineral N pool split half nitrate
  // / half ammonium, matching the published hand-off to the next crop.
  const soil: SoilState =
    fixedNitrogenCreditKgHa > 0
      ? (() => {
          const applied = applyNutrientFlux(soilAfterReturn, {
            applied: { nitrogenKgHa: fixedNitrogenCreditKgHa },
            cropUptake: {},
            losses: {},
          });
          return {
            ...applied,
            nitrateNitrogenKgHa:
              soilAfterReturn.nitrateNitrogenKgHa +
              fixedNitrogenCreditKgHa * 0.5,
            ammoniumNitrogenKgHa:
              soilAfterReturn.ammoniumNitrogenKgHa +
              fixedNitrogenCreditKgHa * 0.5,
          };
        })()
      : soilAfterReturn;
  const returned: CropNutrientAmounts = {
    nitrogenKgHa: returnedSoilUptakeKgHa + fixedNitrogenCreditKgHa,
    phosphorusKgHa: Math.max(
      0,
      input.soilUptakeKgHa.phosphorusKgHa - exported.phosphorusKgHa,
    ),
    potassiumKgHa: Math.max(
      0,
      input.soilUptakeKgHa.potassiumKgHa - exported.potassiumKgHa,
    ),
  };
  return {
    soil,
    exportedKgHa: exported,
    returnedKgHa: returned,
    fixedNitrogenCreditKgHa,
  };
}
