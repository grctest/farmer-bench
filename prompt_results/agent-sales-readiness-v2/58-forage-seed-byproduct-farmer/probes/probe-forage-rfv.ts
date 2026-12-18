/**
 * Fixed-seed probe for the forage RFV -> sale loop on seed 1.
 * Run: bun prompt_results/agent-sales-readiness-v2/58-forage-seed-byproduct-farmer/probes/probe-forage-rfv.ts
 * No test suite, no provider: createRun(seed 1) + real dispatcher + one forged hay lot pair.
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../../src/farmbench/engine/observe.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';

const SEED = '1';

function hayLot(id: string) {
  return {
    id,
    productId: 'hay',
    quantity: 1_000,
    unit: 'kg',
    valueCents: 12_000,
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

const run = await createRun({ seed: SEED });
const seeded: FarmState = {
  ...run.state,
  inventory: [
    ...run.state.inventory,
    hayLot('L-HAY-TEST'),
    hayLot('L-HAY-CTRL'),
  ],
  extendedSystems: {
    ...run.state.extendedSystems,
    forage: {
      fields: [],
      lots: [
        // qualityPct 120 is a legal ForageLotRecord (the invariant bounds only
        // valueCentsPerKg/moisture, not qualityPct), chosen so the seeded RFV
        // draw lands in the clamped 1.2x band twice and compounding is visible.
        forageLot('L-HAY-TEST', 120),
        forageLot('L-HAY-CTRL', 120),
      ],
      tests: [],
    },
  },
};
const session = createSession({ ...run, state: seeded });

const forageState = () => session.run.state.extendedSystems?.forage;
const heldValue = (lotId: string) =>
  session.run.state.inventory.find((lot) => lot.id === lotId)?.valueCents ??
  null;
const forageValue = (inventoryLotId: string) =>
  forageState()?.lots.find((lot) => lot.inventoryLotId === inventoryLotId)
    ?.valueCentsPerKg ?? null;
const testedRfv = (inventoryLotId: string) =>
  forageState()?.lots.find((lot) => lot.inventoryLotId === inventoryLotId)
    ?.testedRfv ?? null;

const observation = buildObservation(session.run.state, {
  seed: SEED,
  catalog: run.catalog,
  round: 0,
  maxRounds: 10,
  roundsLeft: 10,
  yesterdayResult: null,
});
const hayRows = (observation.sales?.saleableLots ?? []).filter(
  (lot) => lot.cropId === 'hay',
);

const opening = {
  observationForage: {
    enablingTool: observation.forage?.enablingTool,
    activeFields: observation.forage?.activeFields,
    storageBands: observation.forage?.storageBands?.length ?? 0,
    windrows: observation.forage?.windrows?.length ?? 0,
    hasStoredLots: JSON.stringify(observation.forage ?? {}).includes('testedRfv'),
  },
  haySaleableRows: hayRows.map((row) => ({
    lotId: row.lotId,
    basePriceCentsPerUnit: row.basePriceCentsPerUnit,
    netQuoteCentsPerUnit: row.netQuoteCentsPerUnit,
    spotQuoteCentsPerUnit: row.spotQuoteCentsPerUnit,
    hasTestedRfvField: JSON.stringify(row).includes('rfv'),
  })),
  testBookBefore: {
    inventoryValueCents: heldValue('L-HAY-TEST'),
    valueCentsPerKg: forageValue('L-HAY-TEST'),
  },
};

const firstTest = await invokeTool(session, 'manage_forage', {
  action: 'test',
  lotId: 'FORAGE-LOT-L-HAY-TEST',
});
await invokeTool(session, 'end_phase', {
  wake_in_days: 4,
  interrupt: 'none',
});
const afterFirst = {
  testCode: firstTest.code,
  day: session.run.state.clock.day,
  testedRfv: testedRfv('L-HAY-TEST'),
  inventoryValueCents: heldValue('L-HAY-TEST'),
  valueCentsPerKg: forageValue('L-HAY-TEST'),
};

const secondTest = await invokeTool(session, 'manage_forage', {
  action: 'test',
  lotId: 'FORAGE-LOT-L-HAY-TEST',
});
await invokeTool(session, 'end_phase', {
  wake_in_days: 4,
  interrupt: 'none',
});
const afterSecond = {
  testCode: secondTest.code,
  day: session.run.state.clock.day,
  testedRfv: testedRfv('L-HAY-TEST'),
  inventoryValueCents: heldValue('L-HAY-TEST'),
  valueCentsPerKg: forageValue('L-HAY-TEST'),
  controlValueCentsPerKg: forageValue('L-HAY-CTRL'),
};

const cashBefore = session.run.state.finance.cashCents;
const forged = await invokeTool(session, 'sell_forage', {
  product: 'hay',
  lotId: 'L-HAY-CTRL',
  quantityKg: 100,
  priceCentsPerKg: 999_999,
});
const cashAfterForged = session.run.state.finance.cashCents;
const testedSale = await invokeTool(session, 'sell_forage', {
  product: 'hay',
  lotId: 'L-HAY-TEST',
  quantityKg: 100,
});
const cashAfterTested = session.run.state.finance.cashCents;
const latestPostings = session.run.state.ledger.postings.slice(-3).map((p) => ({
  memo: p.memo,
  entries: p.entries,
}));

console.log(
  JSON.stringify(
    {
      seed: SEED,
      opening,
      afterFirstTest: afterFirst,
      afterSecondTest: afterSecond,
      sales: {
        controlForgedPrice: {
          code: forged.code,
          ignoredArgs: forged.data?.ignoredArgs ?? null,
          revenueCents: forged.data?.revenueCents ?? null,
          priceCentsPerKg: forged.data?.priceCentsPerKg ?? null,
          cashDeltaCents: cashAfterForged - cashBefore,
        },
        testedLot: {
          code: testedSale.code,
          revenueCents: testedSale.data?.revenueCents ?? null,
          priceCentsPerKg: testedSale.data?.priceCentsPerKg ?? null,
          cashDeltaCents: cashAfterTested - cashAfterForged,
        },
        bookValueInflationFromTwoTestsCents:
          (heldValue('L-HAY-TEST') ?? 0) -
          ((heldValue('L-HAY-CTRL') ?? 0) * 900) / 1000,
      },
      latestPostings,
    },
    null,
    2,
  ),
);
