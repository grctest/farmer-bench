/**
 * Fixed-seed (seed=1) probe 05: consumeInventoryQuantity decrements a real
 * balance once and rejects over-consumption; a public sale consumes exactly the
 * sold quantity and removes a fully sold lot with no zero-quantity residue.
 *
 * Run: bun prompt_results/agent-extra-readiness/interaction/output-feeds-enterprise-farmer/probes/probe-05-inventory-consumption.seed1.ts
 */
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { consumeInventoryQuantity } from '../../../../../src/farmbench/engine/storage-logistics.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });

const helperLot = {
  id: 'L-HELPER',
  productId: 'potato',
  quantity: 100,
  unit: 'kg',
  valueCents: 20_000,
};
let helperInventory: any = [helperLot];
const directErrors: string[] = [];
const directSteps: any[] = [];

const afterPartial = consumeInventoryQuantity(helperInventory, 'L-HELPER', 30);
directSteps.push({ step: 'consume30', lot: afterPartial[0] });
helperInventory = afterPartial;
const afterFull = consumeInventoryQuantity(helperInventory, 'L-HELPER', 70);
directSteps.push({ step: 'consume70', remainingLots: afterFull.length });
for (const [name, execute] of [
  ['overdraw', () => consumeInventoryQuantity([{ ...helperLot, quantity: 70 }], 'L-HELPER', 70.0000001)],
  ['zero', () => consumeInventoryQuantity([helperLot], 'L-HELPER', 0)],
  ['negative', () => consumeInventoryQuantity([helperLot], 'L-HELPER', -1)],
  ['unknown', () => consumeInventoryQuantity([helperLot], 'L-MISSING', 1)],
] as const) {
  try {
    execute();
    directErrors.push(`${name}: NO_THROW`);
  } catch (error) {
    directErrors.push(`${name}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

// Public sale consumption through sell_direct on a raw corn lot (direct_csa accepts corn).
const fixture = structuredClone(run.state);
fixture.inventory = [
  ...fixture.inventory,
  {
    id: 'L-RAW-CORN',
    productId: 'corn',
    quantity: 100,
    unit: 'kg',
    valueCents: 20_000,
    grade: 'A',
  },
];
const session = createSession({ ...run, state: fixture });
const cashBefore = session.run.state.finance.cashCents;
const postingsBefore = session.run.state.ledger.postings.length;
const sale1 = await invokeTool(session, 'sell_direct', {
  channel: 'direct_csa',
  crop: 'corn',
  lotId: 'L-RAW-CORN',
  quantity: 10,
});
const lotAfterSale1 = (session.run.state as any).inventory.find((lot: any) => lot.id === 'L-RAW-CORN');
const cashAfter1 = session.run.state.finance.cashCents;
const postingsAfter1 = session.run.state.ledger.postings.length;
const sale2 = await invokeTool(session, 'sell_direct', {
  channel: 'direct_csa',
  crop: 'corn',
  lotId: 'L-RAW-CORN',
  quantity: 90,
});
const lotAfterSale2 = (session.run.state as any).inventory.find((lot: any) => lot.id === 'L-RAW-CORN');
const sale3 = await invokeTool(session, 'sell_direct', {
  channel: 'direct_csa',
  crop: 'corn',
  lotId: 'L-RAW-CORN',
  quantity: 1,
});
const zeroQuantityLots = (session.run.state as any).inventory.filter((lot: any) => !(lot.quantity > 0));

const report = {
  seed,
  probe: 'inventory-consumption',
  helper: {
    directSteps,
    rejections: directErrors,
  },
  publicSale: {
    sale1: { code: sale1.code, data: sale1.data },
    lotAfterSale1: lotAfterSale1 ? { quantity: lotAfterSale1.quantity, valueCents: lotAfterSale1.valueCents } : null,
    cashDeltaAfterSale1: cashAfter1 - cashBefore,
    ledgerPostingsAddedAfterSale1: postingsAfter1 - postingsBefore,
    sale2FullRemainder: { code: sale2.code, quantity: (sale2.data as any)?.quantity },
    lotAfterSale2: lotAfterSale2 ?? null,
    sale3AfterDepleted: { code: sale3.code, data: sale3.data },
    zeroQuantityLots: zeroQuantityLots.map((lot: any) => ({ id: lot.id, quantity: lot.quantity })),
  },
};

const outPath = join(dirname(fileURLToPath(import.meta.url)), 'probe-05-inventory-consumption.seed1.json');
writeFileSync(outPath, `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify(report, null, 2));
