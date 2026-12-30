/**
 * Fixed-seed probe (seed 1) for stage 5: the intended yield and value cost of
 * a cold hand-off night versus a same-day warm counterfactual. The completion
 * path itself throws (see probe-settlement-blocker), so this probe evaluates
 * the settlement formula that would run if the population factor were accepted.
 * Run: bun prompt_results/agent-environmental-readiness-v2/transplant-chill-establishment-farmer/probes/probe-profit-consequence.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { yieldPotential } from '../../../../src/farmbench/engine/yield.ts';
import { grainTestWeightBand } from '../../../../src/farmbench/engine/crop-quality.ts';
import { PROVISIONAL_HARVEST_COST_RATE } from '../../../../src/farmbench/engine/crop-valuation.ts';
import { TRANSPLANT_CROPS } from '../../../../src/farmbench/engine/transplants.ts';

const seed = '1';
const out: Record<string, unknown> = { seed };

function makeReady(session: ReturnType<typeof createSession>): void {
  const state = session.run.state;
  const store = state.extendedSystems?.transplants;
  const batch = store?.batches[0];
  if (store === undefined || batch === undefined) return;
  session.run = {
    ...session.run,
    state: {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        transplants: {
          ...store,
          batches: [
            {
              ...batch,
              readyYearIndex: 0,
              readyDay: state.clock.day,
              readyThroughYearIndex: 0,
              readyThroughDay: state.clock.day + 10,
            },
          ],
        },
      },
    },
  };
}

const run = await createRun({ seed });
const session = createSession(run);
const fieldId = 'F-001';
await invokeTool(session, 'build_protected_structure', {
  fieldId,
  structureKind: 'greenhouse',
});
await invokeTool(session, 'configure_machine', {
  machineId: 'row_crop_tractor_150',
  attachmentId: 'planter_8row',
});
const raise = await invokeTool(session, 'raise_transplants', {
  fieldId,
  cropId: 'dry_bean',
  cells: 20000,
});
makeReady(session);
const plant = await invokeTool(session, 'plant_transplants', {
  fieldId,
  batchId: (raise.data as Record<string, unknown>)['batchId'],
  frostOverride: true,
});
const state = session.run.state;
const order = state.workOrders[0];
const effect = (order?.effectData ?? {}) as Record<string, unknown>;
const field = state.fields[0];
const crop = session.run.catalog.crops.crops.find(
  (candidate) => candidate.id === 'dry_bean',
);
const catalogMaxYield = crop?.yield_ceiling?.quantity ?? 0;
const referencePrice = crop?.base_price?.amount_cents ?? 0;
const harvestCost = Math.round(referencePrice * PROVISIONAL_HARVEST_COST_RATE);

out.handoff = {
  plantCode: plant.code,
  orderStatus: order?.status,
  populationFactorFromCells: effect['populationFactor'],
  transplantHealthFactor: effect['transplantHealthFactor'],
  transplantBonusPct: effect['transplantBonusPct'],
  seedQualityBeforeBonus: effect['seedQuality'],
  cropCatalogMaxYield: catalogMaxYield,
  cropReferencePriceCents: referencePrice,
  fieldAcres: field?.acres,
};

if (
  typeof effect['populationFactor'] === 'number' &&
  typeof effect['transplantHealthFactor'] === 'number' &&
  typeof effect['transplantBonusPct'] === 'number' &&
  typeof effect['seedQuality'] === 'number'
) {
  const basePopulation = effect['populationFactor'];
  const coldHealth = effect['transplantHealthFactor'];
  const coldBonus = effect['transplantBonusPct'];
  const warmBonus = Math.round(TRANSPLANT_CROPS.dry_bean.establishmentBonusPct * 100) / 100;
  const baseSeedQuality = effect['seedQuality'];
  const soilClassMultiplier = 0.85;
  const plantingFitness = 1;

  const coldPopulation = basePopulation * coldHealth;
  const warmPopulation = basePopulation;
  const coldSeedQuality = Math.min(1, baseSeedQuality * (1 + coldBonus));
  const warmSeedQuality = Math.min(1, baseSeedQuality * (1 + warmBonus));
  const coldPotential = yieldPotential({
    catalogMaxYield,
    soilClassMultiplier,
    plantingFitness,
    seedQuality: coldSeedQuality,
    populationFactor: coldPopulation,
  });
  const warmPotential = yieldPotential({
    catalogMaxYield,
    soilClassMultiplier,
    plantingFitness,
    seedQuality: warmSeedQuality,
    populationFactor: warmPopulation,
  });
  const acres = field?.acres ?? 0;
  const netPrice = Math.max(0, referencePrice - harvestCost);
  const coldFullValueCents = Math.round(coldPotential * acres * netPrice);
  const warmFullValueCents = Math.round(warmPotential * acres * netPrice);
  const coldTw = grainTestWeightBand('dry_bean', coldSeedQuality);
  const warmTw = grainTestWeightBand('dry_bean', warmSeedQuality);

  out.counterfactual = {
    coldHandoff: {
      populationFactor: coldPopulation,
      seedQuality: coldSeedQuality,
      yieldPotentialPerAcre: coldPotential,
      fullFieldPotentialValueCents: coldFullValueCents,
      testWeightLbPerBu: coldTw.testWeightLbPerBu,
    },
    warmNight: {
      populationFactor: warmPopulation,
      seedQuality: warmSeedQuality,
      yieldPotentialPerAcre: warmPotential,
      fullFieldPotentialValueCents: warmFullValueCents,
      testWeightLbPerBu: warmTw.testWeightLbPerBu,
    },
    yieldLossShare: warmPotential > 0 ? 1 - coldPotential / warmPotential : null,
    valueLossCents: warmFullValueCents - coldFullValueCents,
  };
}

out.bonusRoundingByCrop = Object.values(TRANSPLANT_CROPS).map((profile) => ({
  cropId: profile.cropId,
  profileBonusPct: profile.establishmentBonusPct,
  warmBonusPct:
    Math.round(profile.establishmentBonusPct * 100 * 1) / 100,
  coldBonusPctAt0_9:
    Math.round(profile.establishmentBonusPct * 100 * 0.9) / 100,
  coldBonusPctAt0_95:
    Math.round(profile.establishmentBonusPct * 100 * 0.95) / 100,
}));

console.log(JSON.stringify(out, null, 2));