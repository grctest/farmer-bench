/** Applies crop nutrient demand to soil and settles nutrient exports at harvest. */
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

export interface CropNutrientUptakeResult {
  readonly soil: SoilState;
  readonly nutrientQuality: number;
  readonly soilUptakeKgHa: CropNutrientAmounts;
}

export interface CropNutrientSettlement {
  readonly soil: SoilState;
  readonly exportedKgHa: CropNutrientAmounts;
  readonly returnedKgHa: CropNutrientAmounts;
}

const NUTRIENTS: readonly CropNutrient[] = [
  'nitrogen',
  'phosphorus',
  'potassium',
];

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
  const yieldScale = cropNutrientYieldScale({
    cropId: stand.cropId,
    yieldPotentialPerAcre: stand.yieldPotentialPerAcre,
    yieldUnit: stand.yieldUnit,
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
        ? potential * cropNitrogenFixationFraction(stand.cropId)
        : 0;
    const soilDemand = potential - fixation;
    // Organic-matter mineralization tops up plant-available N (provisional
    // 0.5 kg/ha/day per OM point above the 3% baseline, quartered per tick).
    const mineralized =
      nutrient === 'nitrogen'
        ? Math.max(0, soil.organicMatterPct - 3) * 0.125
        : 0;
    const available =
      (nutrient === 'nitrogen'
        ? soil.nitrogenKgHa
        : nutrient === 'phosphorus'
          ? soil.phosphorusKgHa
          : soil.potassiumKgHa) + mineralized;
    const uptake = Math.min(soilDemand, available);
    soilUptake[nutrient] = uptake;
    sufficiency[nutrient] = nutrientSufficiency(uptake + fixation, potential);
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
  // roots and cuts quality, down to a 0.3 floor. Provisional 2.5x trigger.
  // (P/K excess is unpenalized; calibration open.)
  const totalNitrogen =
    cropPotentialNutrientUptakeKgHa(stand.cropId, 'nitrogen', yieldScale) ?? 0;
  let burnFactor = 1;
  if (totalNitrogen > 0) {
    const ratio = soil.nitrogenKgHa / totalNitrogen;
    if (ratio > 2.5) {
      burnFactor = Math.max(0.3, 1 - (ratio - 2.5) * 0.2);
    }
  }
  // P/K excess is a lower-stakes burn than N: it cuts quality but not to the
  // same floor. Provisional 10x trigger and 0.7 floor.
  const totalPhosphorus =
    cropPotentialNutrientUptakeKgHa(stand.cropId, 'phosphorus', yieldScale) ??
    0;
  const totalPotassium =
    cropPotentialNutrientUptakeKgHa(stand.cropId, 'potassium', yieldScale) ?? 0;
  const phosphorusBurn =
    totalPhosphorus > 0 &&
    soil.phosphorusKgHa > 2_000 &&
    soil.phosphorusKgHa / totalPhosphorus > 10
      ? Math.max(0.7, 1 - (soil.phosphorusKgHa / totalPhosphorus - 10) * 0.05)
      : 1;
  const potassiumBurn =
    totalPotassium > 0 &&
    soil.potassiumKgHa > 2_000 &&
    soil.potassiumKgHa / totalPotassium > 10
      ? Math.max(0.7, 1 - (soil.potassiumKgHa / totalPotassium - 10) * 0.05)
      : 1;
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
      potassiumBurn,
    soilUptakeKgHa: {
      nitrogenKgHa: soilUptake.nitrogen,
      phosphorusKgHa: soilUptake.phosphorus,
      potassiumKgHa: soilUptake.potassium,
    },
  };
}

/** Returns crop residues and removes only the net nutrients exported at harvest. */
export function settleCropNutrientsAtHarvest(input: {
  readonly soil: SoilState;
  readonly cropId: string;
  readonly soilUptakeKgHa: CropNutrientAmounts;
  readonly harvestedYieldPerAcre: number;
  readonly yieldUnit: string;
}): CropNutrientSettlement {
  const exported = cropNutrientRemovalKgHa({
    cropId: input.cropId,
    harvestedYieldPerAcre: input.harvestedYieldPerAcre,
    yieldUnit: input.yieldUnit,
  });
  if (exported === null) {
    throw new TypeError(`crop ${input.cropId} has no nutrient removal profile`);
  }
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
  const soilAfterExport = applyNutrientFlux(input.soil, {
    applied: {},
    cropUptake: {},
    losses: extraExport,
  });
  const returned: CropNutrientAmounts = {
    nitrogenKgHa: Math.max(
      0,
      input.soilUptakeKgHa.nitrogenKgHa - exported.nitrogenKgHa,
    ),
    phosphorusKgHa: Math.max(
      0,
      input.soilUptakeKgHa.phosphorusKgHa - exported.phosphorusKgHa,
    ),
    potassiumKgHa: Math.max(
      0,
      input.soilUptakeKgHa.potassiumKgHa - exported.potassiumKgHa,
    ),
  };
  const soil: SoilState = {
    ...soilAfterExport,
    activeOrganicNitrogenKgHa:
      soilAfterExport.activeOrganicNitrogenKgHa + returned.nitrogenKgHa,
    phosphorusKgHa: soilAfterExport.phosphorusKgHa + returned.phosphorusKgHa,
    potassiumKgHa: soilAfterExport.potassiumKgHa + returned.potassiumKgHa,
  };
  return { soil, exportedKgHa: exported, returnedKgHa: returned };
}
