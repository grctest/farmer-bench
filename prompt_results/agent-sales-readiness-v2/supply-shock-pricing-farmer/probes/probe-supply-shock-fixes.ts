/**
 * Post-implementation verification probe for supply-shock-pricing-farmer.
 * Short, fixed-seed checks for F1–F4, F6 and F7 against the current source.
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../../src/farmbench/engine/observe.ts';
import { advanceSupplyShocks, rationedSupplyQuantity } from '../../../../src/farmbench/engine/supply-shocks.ts';
import { findTool } from '../../../../src/farmbench/tools/registry.ts';

const inputQuotes = (state: any, catalog: any, seed: string) => {
  const tool = findTool('get_input_market');
  if (tool === undefined) throw new TypeError('missing get_input_market');
  const result = tool.invoke(state, {}, { catalog, seed } as never);
  return (result.data as any).products as any[];
};

const rationing = rationedSupplyQuantity({
  desiredQuantity: 10_000,
  rationingPct: 75,
  substitutes: ['manure'],
});

const stressRun = await createRun({ seed: '44', difficulty: 'stress' });
const standardRun = await createRun({ seed: '44' });
const fuelDef = stressRun.catalog.supplyShocks?.shocks.find((shock) => shock.id === 'shock-fuel-rationing');
if (fuelDef === undefined) throw new TypeError('missing fuel shock');
const stressDef = { ...fuelDef, id: 'supply-test-stress', annual_probability: 0.02 };
const stressRoll = advanceSupplyShocks({
  state: { ...stressRun.state, supplyShocks: undefined },
  clock: { yearIndex: 0, day: 1 },
  definitions: [stressDef],
  seed: '44',
});
const standardRoll = advanceSupplyShocks({
  state: { ...standardRun.state, supplyShocks: undefined },
  clock: { yearIndex: 0, day: 1 },
  definitions: [stressDef],
  seed: '44',
});

const scenarioRun = await createRun({
  seed: '1',
  supplyShockScenario: { shockId: 'shock-fuel-rationing' },
});
const observation = buildObservation(scenarioRun.state, {
  catalog: scenarioRun.catalog,
  navCents: 0,
});
const diesel = inputQuotes(scenarioRun.state, scenarioRun.catalog, scenarioRun.seed).find(
  (quote) => quote.productId === 'diesel',
);

const supplierRun = await createRun({ seed: '20' });
const fertilizerQuote = inputQuotes(
  supplierRun.state,
  supplierRun.catalog,
  supplierRun.seed,
).find((quote) => quote.productId === 'fertilizer-n');

console.log(
  JSON.stringify(
    {
      F1: rationing,
      F2: {
        stressStarted: stressRoll.started.map((record) => record.shockId),
        standardStarted: standardRoll.started.map((record) => record.shockId),
      },
      F3: { active: scenarioRun.state.supplyShocks?.records.map((record) => record.shockId), diesel },
      F4: {
        activeSupplyShocks: observation.activeSupplyShocks?.active.map((record) => record.shockId),
        salePriceEffect: observation.activeSupplyShocks?.salePriceEffect,
        enablingTool: observation.activeSupplyShocks?.enablingTool,
      },
      F6: {
        supplierId: fertilizerQuote?.supplierId,
        priceShockEvents: fertilizerQuote?.priceShockEvents,
        priceShockApplied: fertilizerQuote?.priceShockApplied,
        unitPriceCents: fertilizerQuote?.unitPriceCents,
      },
    },
    null,
    2,
  ),
);