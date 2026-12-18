/**
 * Fixed-seed probe: sell_bulk_lot is a second hay outlet that bypasses RFV,
 * book-value settlement and the forage provenance sync.
 * Run: bun prompt_results/agent-sales-readiness-v2/58-forage-seed-byproduct-farmer/probes/probe-hay-bulk-bypass.ts
 * No test suite, no provider: createRun(seed 1) + one hay lot at book 12 c/kg.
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
        id: 'L-HAY-BULK',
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
            id: 'FORAGE-LOT-BULK',
            inventoryLotId: 'L-HAY-BULK',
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
const cashBefore = session.run.state.finance.cashCents;
const sale = await invokeTool(session, 'sell_bulk_lot', {
  inventoryLotId: 'L-HAY-BULK',
  qty: 100,
});
const forageLot = session.run.state.extendedSystems?.forage?.lots[0];
console.log(
  JSON.stringify(
    {
      seed: SEED,
      sale: {
        code: sale.code,
        cashDeltaCents: session.run.state.finance.cashCents - cashBefore,
        revenueCents: sale.data?.revenueCents,
      },
      inventoryRemainingKg: session.run.state.inventory.find(
        (lot) => lot.id === 'L-HAY-BULK',
      )?.quantity,
      forageProvenanceAfter: {
        quantityKg: forageLot?.quantityKg,
        depleted: forageLot?.depleted,
      },
    },
    null,
    2,
  ),
);
