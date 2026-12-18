/**
 * Fixed-seed audit probe for 58-forage-seed-byproduct-farmer.
 * Run from repo root: bun prompt_results/agent-sales-readiness-v2/58-forage-seed-byproduct-farmer/probes/probe-audit-58.ts
 * No test suite, no provider: createRun(seed '1') + the real dispatcher.
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../../src/farmbench/engine/observe.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { availableToolsForState } from '../../../../src/farmbench/tools/registry.ts';

const SEED = '1';
const t0 = Date.now();
const run = await createRun({ seed: SEED });
const session = createSession(run);
const state = () => session.run.state;

const toolNames = availableToolsForState(state(), 'morning').map((t) => t.name);
const interesting = [
  'sell_forage',
  'manage_forage',
  'sell_product',
  'sell_spot',
  'sell_bulk_lot',
  'sell_direct',
  'settle_elevator',
  'order_input',
  'get_inventory',
  'get_observation',
  'relicense_seed',
  'manage_manure',
];
const registry = {
  present: interesting.filter((n) => toolNames.includes(n)),
  absent: interesting.filter((n) => !toolNames.includes(n)),
  seedNamedTools: toolNames.filter((n) => /seed/i.test(n)),
  forageNamedTools: toolNames.filter((n) => /forage|hay|silage/i.test(n)),
};

// ---- observation surface -------------------------------------------------
const catalog = run.catalog;
const observation = buildObservation(state(), {
  seed: SEED,
  catalog,
  round: 0,
  maxRounds: 10,
  roundsLeft: 10,
  yesterdayResult: null,
});
const hayRows = (observation.sales?.saleableLots ?? []).filter(
  (lot) => lot.cropId === 'hay' || lot.cropId === 'silage',
);
const observationSurface = {
  hasForageBlock: observation.forage !== undefined,
  forageKeys:
    observation.forage === undefined ? null : Object.keys(observation.forage),
  forageEnablingTool: observation.forage?.enablingTool ?? null,
  hasStoredLotsInForageBlock: JSON.stringify(observation.forage ?? {}).includes(
    'testedRfv',
  ),
  haySaleableRows: hayRows.length,
  hayRowKeys: hayRows[0] === undefined ? null : Object.keys(hayRows[0]),
  hayRowHasRfv: hayRows.some((row) => JSON.stringify(row).includes('rfv')),
  opportunityLevers: (observation.opportunities ?? []).map((o) => o.id),
};

// ---- forge a hay lot + forage provenance pair ------------------------------
function hayLot(id: string, valueCents: number) {
  return {
    id,
    productId: 'hay',
    quantity: 1_000,
    unit: 'kg',
    valueCents,
    moisturePct: 16,
    storageQuality: {
      cropId: 'alfalfa',
      storageId: 'barn',
      storageLossPct: 0.005,
      handlingClass: 'forage' as const,
      moisturePct: 16,
      nightlySpoilageOwned: true,
    },
  };
}
function forageLot(inventoryLotId: string, qualityPct: number) {
  return {
    id: `FORAGE-LOT-${inventoryLotId}`,
    inventoryLotId,
    fieldId: 'F-001',
    cropId: 'alfalfa' as const,
    storageId: 'barn' as const,
    harvestedYearIndex: 0,
    harvestedDay: 1,
    moisturePct: 16,
    qualityPct,
    quantityKg: 1_000,
    valueCentsPerKg: 12,
    depleted: false,
  };
}
const seeded: FarmState = {
  ...state(),
  inventory: [
    ...state().inventory,
    hayLot('L-HAY-TEST', 12_000),
    hayLot('L-HAY-TWOTESTS', 12_000),
    hayLot('L-HAY-SPOT', 12_000),
    hayLot('L-HAY-BULK', 12_000),
    hayLot('L-HAY-FORGED', 12_000),
  ],
  extendedSystems: {
    ...state().extendedSystems,
    forage: {
      fields: [],
      lots: [
        forageLot('L-HAY-TEST', 92),
        forageLot('L-HAY-TWOTESTS', 120),
      ],
      tests: [],
    },
  },
};
session.run = { ...session.run, state: seeded };

const invValue = (id: string) =>
  state().inventory.find((lot) => lot.id === id)?.valueCents ?? null;
const invQty = (id: string) =>
  state().inventory.find((lot) => lot.id === id)?.quantity ?? null;
const invRfv = (id: string) =>
  (state().inventory.find((lot) => lot.id === id) as { testedRfv?: number })
    ?.testedRfv ?? null;
const provLot = (id: string) =>
  state().extendedSystems?.forage?.lots.find(
    (lot) => lot.inventoryLotId === id,
  ) ?? null;
const cash = () => state().finance.cashCents;

// ---- RFV test #1 (real tool) ----------------------------------------------
const test1 = await invokeTool(session, 'manage_forage', {
  action: 'test',
  lotId: 'FORAGE-LOT-L-HAY-TEST',
});
const cashAfterTest1 = cash();
await invokeTool(session, 'end_phase', { wake_in_days: 4, interrupt: 'none' });
const afterTest1 = {
  code: test1.code,
  cashDelta: cashAfterTest1,
  day: state().clock.day,
  testedRfv: invRfv('L-HAY-TEST'),
  inventoryValueCents: invValue('L-HAY-TEST'),
  provenanceValueKg: provLot('L-HAY-TEST')?.valueCentsPerKg ?? null,
};

// ---- RFV test #2 on a 120-quality lot: compounding check --------------------
const test2a = await invokeTool(session, 'manage_forage', {
  action: 'test',
  lotId: 'FORAGE-LOT-L-HAY-TWOTESTS',
});
await invokeTool(session, 'end_phase', { wake_in_days: 4, interrupt: 'none' });
const rfv1 = invRfv('L-HAY-TWOTESTS');
const value1 = invValue('L-HAY-TWOTESTS');
const test2b = await invokeTool(session, 'manage_forage', {
  action: 'test',
  lotId: 'FORAGE-LOT-L-HAY-TWOTESTS',
});
await invokeTool(session, 'end_phase', { wake_in_days: 4, interrupt: 'none' });
const rfv2 = invRfv('L-HAY-TWOTESTS');
const value2 = invValue('L-HAY-TWOTESTS');
const secondTest = {
  first: { code: test2a.code, testedRfv: rfv1, inventoryValueCents: value1 },
  second: { code: test2b.code, testedRfv: rfv2, inventoryValueCents: value2 },
  bookValueMultipliedBy: value1 === null || value2 === null ? null : value2 / value1,
};

// ---- sale outlets ----------------------------------------------------------
const cashBeforeSale = cash();
const forgedSale = await invokeTool(session, 'sell_forage', {
  product: 'hay',
  lotId: 'L-HAY-FORGED',
  quantityKg: 100,
  priceCentsPerKg: 999_999,
  priceCents: 999_999,
});
const forgedCash = cash() - cashBeforeSale;
const testedSale = await invokeTool(session, 'sell_forage', {
  product: 'hay',
  lotId: 'L-HAY-TEST',
  quantityKg: 100,
});
const testedCash = cash() - cashBeforeSale - forgedCash;
const spotSale = await invokeTool(session, 'sell_spot', {
  lotId: 'L-HAY-SPOT',
  quantity: 100,
});
const spotCash = cash() - cashBeforeSale - forgedCash - testedCash;
const bulkSale = await invokeTool(session, 'sell_bulk_lot', {
  inventoryLotId: 'L-HAY-BULK',
  qty: 100,
});
const bulkCash =
  cash() - cashBeforeSale - forgedCash - testedCash - spotCash;
const salesOutlets = {
  sell_forageForgedPrice: {
    code: forgedSale.code,
    ignoredArgs: forgedSale.data?.ignoredArgs ?? null,
    priceCentsPerKg: forgedSale.data?.priceCentsPerKg ?? null,
    revenueCents: forgedSale.data?.revenueCents ?? null,
    cashDelta: forgedCash,
  },
  sell_forageTested: {
    code: testedSale.code,
    priceCentsPerKg: testedSale.data?.priceCentsPerKg ?? null,
    revenueCents: testedSale.data?.revenueCents ?? null,
    cashDelta: testedCash,
  },
  sell_spot: {
    code: spotSale.code,
    priceCents: spotSale.data?.priceCentsPerUnit ?? null,
    revenueCents: spotSale.data?.revenueCents ?? null,
    cashDelta: spotCash,
  },
  sell_bulk_lot: {
    code: bulkSale.code,
    revenueCents: bulkSale.data?.revenueCents ?? null,
    cashDelta: bulkCash,
  },
  marketHayPriceCentsPerKg: state().market?.pricesCents['hay'] ?? null,
  provenanceAfterSale: {
    testLot: provLot('L-HAY-TEST'),
    spotLot: provLot('L-HAY-SPOT'),
    bulkLot: provLot('L-HAY-BULK'),
  },
};

// ---- seed path --------------------------------------------------------------
const seedSaleForage = await invokeTool(session, 'sell_forage', {
  product: 'seed-corn',
  quantityKg: 10,
});
const seedSaleProduct = await invokeTool(session, 'sell_product', {
  product: 'seed-corn',
  qty: 10,
});
const seedSaleDirect = await invokeTool(session, 'sell_direct', {
  crop: 'seed-corn',
  channel: 'direct_local',
  quantity: 10,
});
const seedPath = {
  seedInMarketPrices: state().market?.pricesCents['seed-corn'] ?? null,
  sellForage: { code: seedSaleForage.code, data: seedSaleForage.data },
  sellProduct: { code: seedSaleProduct.code, data: seedSaleProduct.data },
  sellDirect: { code: seedSaleDirect.code, data: seedSaleDirect.data },
  hasSellSeedTool: toolNames.some((n) => /^sell.*seed|seed.*sale/i.test(n)),
};

// ---- byproduct path ---------------------------------------------------------
const byproductProduct = await invokeTool(session, 'sell_product', {
  product: 'manure',
  qty: 10,
});
const byproductPaths = {
  manureViaSellProduct: {
    code: byproductProduct.code,
    data: byproductProduct.data,
  },
};

// ---- season clock: bounded advance (full-year sleep is too slow to probe) --
const sleepStart = Date.now();
let sleeps = 0;
const sleepCodes: string[] = [];
while (sleeps < 2) {
  const res = await invokeTool(session, 'end_phase', {
    wake_in_days: 10,
    interrupt: 'none',
  });
  sleepCodes.push(res.code);
  sleeps += 1;
  if (res.code !== 'OK') break;
}
const season = {
  sleeps,
  sleepCodes,
  elapsedMs: Date.now() - sleepStart,
  day: state().clock.day,
  yearIndex: state().clock.yearIndex,
  phase: state().clock.phase,
  cashCents: cash(),
  postings: state().ledger.postings.length,
  forageLots: state().extendedSystems?.forage?.lots.length ?? null,
  sellForageStillAvailableAtEnd: availableToolsForState(
    state(),
    'morning',
  ).some((t) => t.name === 'sell_forage'),
};

console.log(
  JSON.stringify(
    {
      seed: SEED,
      elapsedMsTotal: Date.now() - t0,
      registry,
      observationSurface,
      afterTest1,
      secondTest,
      salesOutlets,
      seedPath,
      byproductPaths,
      season,
    },
    null,
    2,
  ),
);
