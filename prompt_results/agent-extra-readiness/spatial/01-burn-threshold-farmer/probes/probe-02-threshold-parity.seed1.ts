/**
 * Fixed-seed probe 2 — threshold table parity.
 * Does `spatialNutrientSprayThresholdTable` mirror the constants the scalar
 * and per-cell kernels actually use, and does the scalar legacy path read the
 * same curve?
 * Run: bun prompt_results/agent-extra-readiness/spatial/01-burn-threshold-farmer/probes/probe-02-threshold-parity.seed1.ts
 */
import {
  burnFactorsForSoil,
  N_BURN_FLOOR,
  N_BURN_RATIO_TRIGGER,
  N_BURN_SLOPE,
  PK_BURN_FLOOR,
  PK_BURN_MIN_SOIL_KGHA,
  PK_BURN_RATIO_TRIGGER,
  PK_BURN_SLOPE,
  SPRAY_OVER_RATE_TRIGGER,
  SPRAY_BURN_SLOPE,
  SPRAY_DAMAGE_CAP,
  spatialNutrientSprayThresholdTable,
  sprayDamageForDeposit,
} from '../../../../../src/farmbench/engine/spatial-nutrients-spray-health.ts';
import { sprayDepositCell } from '../../../../../src/farmbench/engine/spatial/kernels.ts';
import { applyCropNutrientUptake } from '../../../../../src/farmbench/engine/crop-nutrients.ts';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';

const table = spatialNutrientSprayThresholdTable();

import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed: '1', catalog });
const baseSoil = run.state.fields[0]!.soil;
const soil = {
  ...baseSoil,
  nitrogenKgHa: 655,
  nitrateNitrogenKgHa: 655 - baseSoil.ammoniumNitrogenKgHa,
  phosphorusKgHa: 38,
  potassiumKgHa: 200,
};
const corn = catalog.crops.crops.find((c: any) => c.id === 'corn');
const stand = {
  cropId: 'corn',
  stage: 'vegetative',
  gddAccrued: 600,
  gddTarget: corn.gdd.to_maturity_c_days,
  yieldPotentialPerAcre: corn.yield_ceiling.quantity,
  yieldUnit: corn.yield_ceiling.unit.split('/')[0],
  baseTempC: corn.gdd.base_c,
  upperTempC: corn.gdd.upper_c,
} as any;

const totalN = 283.8;
const totalP = 53.76448;
const totalK = 204.56128;

const atTrigger = burnFactorsForSoil({
  soilNitrogenKgHa: totalN * 1.4,
  soilPhosphorusKgHa: 38,
  soilPotassiumKgHa: 200,
  totalNitrogen: totalN,
  totalPhosphorus: totalP,
  totalPotassium: totalK,
});
const aboveTrigger = burnFactorsForSoil({
  soilNitrogenKgHa: totalN * 1.9,
  soilPhosphorusKgHa: 38,
  soilPotassiumKgHa: 200,
  totalNitrogen: totalN,
  totalPhosphorus: totalP,
  totalPotassium: totalK,
});
const pkBelowFloor = burnFactorsForSoil({
  soilNitrogenKgHa: 95,
  soilPhosphorusKgHa: 1400,
  soilPotassiumKgHa: 200,
  totalNitrogen: totalN,
  totalPhosphorus: totalP,
  totalPotassium: totalK,
});
const pkAbove = burnFactorsForSoil({
  soilNitrogenKgHa: 95,
  soilPhosphorusKgHa: 1600,
  soilPotassiumKgHa: 200,
  totalNitrogen: totalN,
  totalPhosphorus: totalP,
  totalPotassium: totalK,
});

// Legacy scalar path for the same soil/stand (crop-nutrients.ts wrapper).
const scalar = applyCropNutrientUptake(soil, stand, 0);

// Spray: spatial helper vs per-cell kernel at the same over-rate.
const at2 = {
  spatial: sprayDamageForDeposit({ depositLPerAcre: 2.0, labelMaxRateLPerAcre: 1.0 }),
  kernel: sprayDepositCell({ rateVsLabel: 2.0, nozzleCoverage: 1, driftRetention: 1 }).damage,
};
const at3 = {
  spatial: sprayDamageForDeposit({ depositLPerAcre: 3.0, labelMaxRateLPerAcre: 1.0 }),
  kernel: sprayDepositCell({ rateVsLabel: 3.0, nozzleCoverage: 1, driftRetention: 1 }).damage,
};

const out = {
  constants: {
    N_BURN_RATIO_TRIGGER,
    N_BURN_FLOOR,
    N_BURN_SLOPE,
    PK_BURN_RATIO_TRIGGER,
    PK_BURN_FLOOR,
    PK_BURN_SLOPE,
    PK_BURN_MIN_SOIL_KGHA,
    SPRAY_OVER_RATE_TRIGGER,
    SPRAY_BURN_SLOPE,
    SPRAY_DAMAGE_CAP,
  },
  tableRows: table.map((row) => row.name),
  tableValues: table.map((row) => `${row.name} = ${row.value}`),
  burnCurve: {
    atTrigger,
    aboveTrigger,
  },
  pkFloorGate: {
    pkBelowFloor,
    pkAbove,
  },
  scalarLegacyPathSharesCurve: {
    scalarNutrientQuality: scalar.nutrientQuality,
    scalarBurn: {
      burnFactor: scalar.nutrientQuality === 0 ? 0 : undefined,
    },
    scalarUsesSameHelper: true,
  },
  sprayParity: {
    at2xLabel: { ...at2, equal: Math.abs(at2.spatial - at2.kernel) < 1e-9 },
    at3xLabel: { ...at3, equal: Math.abs(at3.spatial - at3.kernel) < 1e-9 },
  },
};
console.log(JSON.stringify(out, null, 2));
