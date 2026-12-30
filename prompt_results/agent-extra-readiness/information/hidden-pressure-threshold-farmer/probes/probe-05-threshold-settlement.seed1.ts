/**
 * Probe 5 — economic thresholds decide damage and treatment, and the resulting
 * damage factor reaches the settlement quality path.
 * Run: bun prompt_results/agent-extra-readiness/information/hidden-pressure-threshold-farmer/probes/probe-05-threshold-settlement.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { fieldPestQuality } from '../../../../../src/farmbench/engine/agronomy.ts';
import { createCropStand } from '../../../../../src/farmbench/engine/phenology.ts';
import { PEST_PROFILES, economicThresholdPressure, pestTreatmentDecision } from '../../../../../src/farmbench/engine/pests.ts';
import {
  economicThresholdForSpecies,
  installWildlifeControl,
  wildlifeFieldFactor,
  wildlifePressure,
  wildlifeTreatmentDecision,
  WILDLIFE_CONTROLS,
  WILDLIFE_IDS,
} from '../../../../../src/farmbench/engine/wildlife.ts';

const catalog = await loadCatalogBundle();
const run = await createRun({ seed: '1', catalog });
const base: any = run.state;
const stand = createCropStand({
  cropId: 'corn',
  baseTempC: 10,
  upperTempC: 30,
  gddTarget: 1000,
  plantingDay: 1,
  plantingYear: 0,
  populationFactor: 1,
  seedQuality: 1,
  soilClassMultiplier: 1,
  plantingFitness: 1,
  yieldPotentialPerAcre: 200,
  yieldUnit: 'bu',
  valuation: {
    kind: 'annual',
    referencePriceCentsPerUnit: 500,
    harvestCostCentsPerUnit: 100,
    expectedCutsPerYear: 1,
    standLifeYears: 1,
    establishmentCostCentsPerAcre: 0,
  },
});
const fieldNoSeam: any = { ...base.fields[0], cropStand: stand };
const fieldSeam: any = { ...fieldNoSeam, wildlife: { controls: [], observations: [] } };
const clock = (day: number) => ({ yearIndex: 0, day, phase: 'morning' as const, ticks: (day - 1) * 4 });

const thresholds = Object.fromEntries(
  WILDLIFE_IDS.map((id) => [id, Math.round(economicThresholdForSpecies(id) * 1000) / 1000]),
);

const day300 = { truth: wildlifePressure('1', clock(300), fieldSeam), factorNoSeam: wildlifeFieldFactor(fieldNoSeam, clock(300), '1'), factorSeam: wildlifeFieldFactor(fieldSeam, clock(300), '1') };
const day110 = { truth: wildlifePressure('1', clock(110), fieldSeam), factorSeam: wildlifeFieldFactor(fieldSeam, clock(110), '1') };

// Install netting on the seam and re-measure the same day.
const stateWithField = {
  ...base,
  clock: clock(110),
  fields: base.fields.map((f: any) => (f.id === 'F-001' ? fieldSeam : f)),
};
const installed = installWildlifeControl(stateWithField, 'F-001', 'bird_netting', clock(110), {
  seed: '1',
});
const enforced = installWildlifeControl(stateWithField, 'F-001', 'bird_netting', clock(110), {
  requireEconomicPayback: true,
  seed: '1',
});
const fieldAfterControl: any = installed.ok ? installed.state.fields[0] : fieldSeam;
const factorAfterControl = wildlifeFieldFactor(fieldAfterControl, clock(110), '1');

// Settlement quality path: fieldPestQuality reads the wildlife factor as its
// trailing factor and scales quality multiplicatively.
const qNoWildlife = fieldPestQuality('1', 110, 'F-001', 'corn', 110, false, false, false, false, 0, 0, 1, 1);
const qWithWildlife = fieldPestQuality('1', 110, 'F-001', 'corn', 110, false, false, false, false, 0, 0, 1, day110.factorSeam);
const qAfterControl = fieldPestQuality('1', 110, 'F-001', 'corn', 110, false, false, false, false, 0, 0, 1, factorAfterControl);

// Crop pest (non-wildlife) threshold path: the same economicThresholdPressure
// helper drives spray booking via pestTreatmentDecision.
const rootworm = PEST_PROFILES['corn_rootworm'];
const cropValue = 100_000;
const pestBelow = pestTreatmentDecision({ profile: rootworm, pressure: 0.05, cropValueCentsPerAcre: cropValue });
const pestAbove = pestTreatmentDecision({ profile: rootworm, pressure: 0.6, cropValueCentsPerAcre: cropValue });
const directThreshold = economicThresholdPressure({
  cropValueCentsPerAcre: cropValue,
  maxYieldLossPct: rootworm.maxYieldLossPct,
  treatmentCostCentsPerAcre: rootworm.treatmentCostCentsPerAcre,
  treatmentEfficacy: rootworm.treatmentEfficacy,
});

const wtBelow = wildlifeTreatmentDecision(WILDLIFE_CONTROLS.bird_netting, 0.1, undefined, { goose: 0.1, crow: 0.05 }, 40);
const wtAbove = wildlifeTreatmentDecision(WILDLIFE_CONTROLS.bird_netting, 0.5, undefined, { goose: 0.5, crow: 0.05 }, 40);

const out = {
  seed: '1',
  thresholds,
  wildlifeThresholdGatesDamage: {
    day300: {
      truth: day300.truth,
      allSpeciesBelowThreshold: WILDLIFE_IDS.every((id) => (day300.truth[id] ?? 0) < economicThresholdForSpecies(id)),
      damageFactorWithSeam: day300.factorSeam,
      damageFactorWithoutSeam: day300.factorNoSeam,
    },
    day110: {
      truth: day110.truth,
      damageFactorWithSeam: day110.factorSeam,
      damageFactorWithoutSeam: wildlifeFieldFactor(fieldNoSeam, clock(110), '1'),
    },
    day110AfterNetting: {
      installOk: installed.ok,
      installCode: installed.ok ? 'OK' : installed.code,
      factor: factorAfterControl,
      factorImproved: factorAfterControl > day110.factorSeam,
      enforcedInstallCode: enforced.ok ? 'OK' : enforced.code,
    },
  },
  settlementQuality: {
    qualityNoWildlife: qNoWildlife,
    qualityWithWildlifeFactor: qWithWildlife,
    qualityAfterControl: qAfterControl,
    qualityRatioWithWildlife: Math.round((qWithWildlife / qNoWildlife) * 1000) / 1000,
    qualityRatioAfterControl: Math.round((qAfterControl / qNoWildlife) * 1000) / 1000,
  },
  cropPestThresholdPath: {
    profileId: rootworm.id,
    directThreshold: Math.round(directThreshold * 1000) / 1000,
    below: { pressure: 0.05, treat: pestBelow.treat, threshold: pestBelow.economicThreshold, netBenefitCentsPerAcre: pestBelow.netBenefitCentsPerAcre },
    above: { pressure: 0.6, treat: pestAbove.treat, threshold: pestAbove.economicThreshold, netBenefitCentsPerAcre: pestAbove.netBenefitCentsPerAcre },
  },
  wildlifeTreatmentDecision: {
    below: { treat: wtBelow.treat, threshold: wtBelow.economicThreshold, netBenefitCentsPerAcre: wtBelow.netBenefitCentsPerAcre },
    above: { treat: wtAbove.treat, threshold: wtAbove.economicThreshold, netBenefitCentsPerAcre: wtAbove.netBenefitCentsPerAcre },
  },
};
console.log(JSON.stringify(out, null, 2));
