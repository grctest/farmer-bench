/**
 * Fixed-seed probe: a forage sale debits the provenance lot and the ordinary
 * inventory row together (storage occupancy is derived from the lot quantity).
 * Run: bun prompt_results/agent-sales-readiness-v2/58-forage-seed-byproduct-farmer/probes/probe-storage-debit.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';

const SEED = '1';
const run = await createRun({ seed: SEED });
const session = createSession({
  ...run,
  state: {
    ...run.state,
    inventory: [
      ...run.state.inventory,
      {
        id: 'L-HAY-S',
        productId: 'hay',
        quantity: 1_000,
        unit: 'kg',
        valueCents: 12_000,
        moisturePct: 16,
      },
    ],
    extendedSystems: {
      ...run.state.extendedSystems,
      forage: {
        fields: [],
        lots: [
          {
            id: 'FORAGE-LOT-S',
            inventoryLotId: 'L-HAY-S',
            fieldId: 'F-001',
            cropId: 'alfalfa',
            storageId: 'barn',
            harvestedYearIndex: 0,
            harvestedDay: 1,
            moisturePct: 16,
            qualityPct: 92,
            quantityKg: 1_000,
            valueCentsPerKg: 12,
            depleted: false,
          },
        ],
        tests: [],
      },
    },
  },
});
const forageLot = () =>
  session.run.state.extendedSystems?.forage?.lots.find(
    (lot) => lot.id === 'FORAGE-LOT-S',
  );
const first = await invokeTool(session, 'sell_forage', {
  product: 'hay',
  lotId: 'L-HAY-S',
  quantityKg: 100,
});
const afterFirst = forageLot()?.quantityKg;
const second = await invokeTool(session, 'sell_forage', {
  product: 'hay',
  lotId: 'L-HAY-S',
  quantityKg: 900,
});
console.log(
  JSON.stringify(
    {
      seed: SEED,
      first: { code: first.code, revenueCents: first.data?.revenueCents },
      forageQuantityAfterFirstKg: afterFirst,
      second: { code: second.code, revenueCents: second.data?.revenueCents },
      forageProvenanceAfterSecond: {
        quantityKg: forageLot()?.quantityKg,
        depleted: forageLot()?.depleted,
      },
      inventoryRowAfterSecond: session.run.state.inventory.find(
        (lot) => lot.id === 'L-HAY-S',
      ),
    },
    null,
    2,
  ),
);
