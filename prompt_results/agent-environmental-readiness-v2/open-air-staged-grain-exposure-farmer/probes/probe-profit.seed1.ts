/**
 * Fixed-seed probe for the open-air staged-grain exposure lens (prompt 72).
 * Stage 5 profit: does a fixed-seed run of rain nights show a real bushel loss
 * for grain staged outdoors versus a promptly binned and prepped bin, and are
 * there cover / vermin tools to test the "covered" counterfactual?
 *
 * Run: bun prompt_results/agent-environmental-readiness-v2/open-air-staged-grain-exposure-farmer/probes/probe-profit.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../src/farmbench/catalog/loader.ts';
import { createMarketSystem } from '../../../../src/farmbench/engine/market-system.ts';
import { runTick } from '../../../../src/farmbench/engine/tick.ts';
import { computeNav } from '../../../../src/farmbench/engine/scoring.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { weatherForRunDay } from '../../../../src/farmbench/engine/weather.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed });
const market = [createMarketSystem(catalog.grainHandling)];
const START_DAY = 210;
const NIGHTS = 14;
const BIN_ID = 'grain_bin_hopper';
const LOT_QTY = 950;
const VALUE_CENTS = 427_500;

const rainyNights: number[] = [];
for (let day = START_DAY; day < START_DAY + NIGHTS; day++) {
  const weather = weatherForRunDay({ seed, yearIndex: 0, day });
  if (weather.precipMm > 0) rainyNights.push(day);
}

function baseState(): FarmState {
  const lot = {
    id: 'LOT-HARVEST',
    productId: 'corn',
    quantity: LOT_QTY,
    unit: 'bu',
    valueCents: VALUE_CENTS,
    moisturePct: 14.5,
    grade: 'US No. 1',
  } as FarmState['inventory'][number];
  return {
    ...run.state,
    clock: {
      ...run.state.clock,
      day: START_DAY,
      phase: 'morning',
      ticks: (START_DAY - 1) * 4,
    },
    inventory: [...run.state.inventory, lot],
  };
}

type Policy = 'staged' | 'binned' | 'prepped' | 'binned-after-1-night';

async function runPolicy(policy: Policy) {
  let state = baseState();
  const startNav = computeNav(state).total;
  let actionLog: any[] = [];

  if (policy === 'binned' || policy === 'prepped') {
    if (policy === 'prepped') {
      const session = createSession({ ...run, state });
      const prep = await invokeTool(session, 'manage_storage', {
        action: 'prep_bin',
        structureId: BIN_ID,
      });
      state = session.run.state;
      actionLog.push({ call: 'prep_bin', code: (prep as any).code });
    }
    const session = createSession({ ...run, state });
    const store = await invokeTool(session, 'store_grain', {
      lotId: 'LOT-HARVEST',
      structureId: BIN_ID,
    });
    state = session.run.state;
    actionLog.push({ call: 'store_grain', code: (store as any).code });
  }

  let storedAfterFirstNight = false;
  for (let night = 0; night < NIGHTS; night++) {
    for (let phase = 0; phase < 4; phase++) {
      state = runTick(state, market, { seed }, undefined, { validate: false });
    }
    if (policy === 'binned-after-1-night' && !storedAfterFirstNight) {
      const session = createSession({ ...run, state });
      const store = await invokeTool(session, 'store_grain', {
        lotId: 'LOT-HARVEST',
        structureId: BIN_ID,
      });
      state = session.run.state;
      actionLog.push({ call: 'store_grain_after_night_1', code: (store as any).code });
      storedAfterFirstNight = true;
    }
  }

  const lot = state.inventory.find((l) => l.id === 'LOT-HARVEST')!;
  const storageLossCents = state.ledger.postings
    .filter(
      (p: any) =>
        typeof p.memo === 'string' && p.memo.includes(':storage:'),
    )
    .reduce(
      (sum: number, p: any) =>
        sum +
        (p.entries.find((e: any) => e.accountId === 'losses')?.amountCents ?? 0),
      0,
    );

  // Sale realisation at the end of the window so the grade change is priced.
  let saleCashCents: number | null = null;
  let saleRevenueCents: number | null = null;
  {
    const saleState: FarmState = {
      ...state,
      clock: {
        ...state.clock,
        day: START_DAY + NIGHTS,
        phase: 'evening',
        ticks: (START_DAY + NIGHTS - 1) * 4 + 2,
      },
    };
    const session = createSession({ ...run, state: saleState });
    const cashBefore = session.run.state.finance.cashCents;
    const sale = await invokeTool(session, 'sell_spot', {
      crop: 'corn',
      lotId: 'LOT-HARVEST',
      quantity: Math.max(1, Math.floor(lot.quantity)),
    });
    saleCashCents = session.run.state.finance.cashCents - cashBefore;
    saleRevenueCents = (sale as any).data?.netCents ?? (sale as any).data?.revenueCents ?? null;
    (globalThis as any).__lastSale = { code: (sale as any).code, data: (sale as any).data };
  }

  return {
    policy,
    actions: actionLog,
    startQuantity: LOT_QTY,
    endQuantity: lot.quantity,
    saleCashCents,
    saleRevenueCents,
    saleCode: (globalThis as any).__lastSale?.code ?? null,
    saleData: (globalThis as any).__lastSale?.data ?? null,
    lossBu: LOT_QTY - lot.quantity,
    lossPct: Math.round(((LOT_QTY - lot.quantity) / LOT_QTY) * 10000) / 100,
    gradeStart: 'US No. 1',
    gradeEnd: lot.grade ?? null,
    valueEndCents: lot.valueCents,
    storageLossLedgerCents: storageLossCents,
    startNav: startNav,
    endNav: computeNav(state).total,
    navDrop: startNav - computeNav(state).total,
  };
}

const results = [];
for (const policy of [
  'staged',
  'binned',
  'prepped',
  'binned-after-1-night',
] as Policy[]) {
  results.push(await runPolicy(policy));
}

// Is there any cover / tarp tool on the public surface?
const toolNames = (run as any).tools?.map?.((t: any) => t.name) ?? [];
const session = createSession({ ...run, state: baseState() });
const storageToolListing = await invokeTool(session, 'manage_storage', {
  action: 'estimate',
  lotId: 'LOT-HARVEST',
});
const listingData = (storageToolListing as any).data ?? {};

const out = {
  seed,
  startDay: START_DAY,
  nights: NIGHTS,
  rainyNights,
  results,
  coverOrVerminTools: toolNames.filter((name: string) =>
    /cover|tarp|vermin|bait/i.test(name),
  ),
  storageEstimateActionsOnStage:
    Object.keys(listingData).sort(),
  notes: {
    bag: 'binned-after-1-night stores after the first Night has already priced one staged night',
  },
};

console.log(JSON.stringify(out, null, 2));
