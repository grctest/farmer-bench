import {
  spatialNutrientSprayThresholdTable,
  burnFactorsForSoil,
  N_BURN_RATIO_TRIGGER,
  N_BURN_FLOOR,
  N_BURN_SLOPE,
  PK_BURN_RATIO_TRIGGER,
  PK_BURN_FLOOR,
  SPRAY_OVER_RATE_TRIGGER,
  SPRAY_BURN_SLOPE,
  SPRAY_DAMAGE_CAP,
  sprayDamageForDeposit,
  qDayRollup,
} from './src/farmbench/engine/spatial-nutrients-spray-health.ts';
import { nutrientCellTick, sprayDepositCell } from './src/farmbench/engine/spatial/kernels.ts';

const out: Record<string, unknown> = {};
out.constants = {
  N_BURN_RATIO_TRIGGER, N_BURN_FLOOR, N_BURN_SLOPE,
  PK_BURN_RATIO_TRIGGER, PK_BURN_FLOOR, SPRAY_OVER_RATE_TRIGGER,
  SPRAY_BURN_SLOPE, SPRAY_DAMAGE_CAP,
};
out.table = spatialNutrientSprayThresholdTable().map((r) => `${r.name} | ${r.value} | ${r.scope}`);

const totalN = 100;
function legacyBurn(ratio: number) {
  return burnFactorsForSoil({
    soilNitrogenKgHa: ratio * totalN,
    soilPhosphorusKgHa: 0, soilPotassiumKgHa: 0,
    totalNitrogen: totalN, totalPhosphorus: 0, totalPotassium: 0,
  }).burnFactor;
}
function gridBurn(ratio: number) {
  return nutrientCellTick({
    nitrogenKgHa: ratio * totalN, phosphorusKgHa: 0, potassiumKgHa: 0,
    demandN: 1, demandP: 0, demandK: 0, fixationN: 0, mineralizedN: 0,
  }, totalN, 0, 0).burnFactorN;
}
out.burnDivergence = [1.4, 1.6, 2.0, 2.5, 3.0, 5.0].map((ratio) => ({
  ratio,
  legacyScalar_burnFactorsForSoil: legacyBurn(ratio),
  liveGrid_nutrientCellTick: gridBurn(ratio),
}));

out.spray = [1.4, 1.5, 2.0].map((deposit) => ({
  deposit,
  legacy_sprayDamageForDeposit: sprayDamageForDeposit({ depositLPerAcre: deposit, labelMaxRateLPerAcre: 1 }),
  grid_sprayDepositCell: sprayDepositCell({ rateVsLabel: deposit, nozzleCoverage: 1, driftRetention: 1 }).damage,
}));

const burned = 0.3, clean = 1;
out.qDayRollupHalfField = {
  inputCells: [burned, clean],
  zoneMean: qDayRollup({ cellsByZone: { Z1: [burned, clean] }, zoneAcres: { Z1: 40 } }).byZone['Z1'],
  workedOnlyMean: burned,
  dilution: qDayRollup({ cellsByZone: { Z1: [burned, clean] }, zoneAcres: { Z1: 40 } }).byZone['Z1']! - burned,
};
console.log(JSON.stringify(out, null, 2));
