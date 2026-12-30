/**
 * Fixed-seed stage-5 probe: over a fixed-seed season window, does maintained
 * (14 h) lighting earn materially more egg revenue than short-day (8 h)
 * lighting, and does a forced molt clearly suppress the maintained flock?
 *
 * The loop uses the real dispatcher tools (manage_poultry, manage_livestock,
 * sell_product) and the real livestock/markets/finance tick systems on seed 1.
 * Run: bun prompt_results/agent-environmental-readiness-v2/layer-photoperiod-egg-output-farmer/probes/probe-profit.seed1.ts
 */
import { loadCatalogBundle } from '../../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createFinanceSystem } from '../../../../src/farmbench/engine/finance-system.ts';
import { accountBalanceCents } from '../../../../src/farmbench/engine/ledger.ts';
import { createLivestockSystem } from '../../../../src/farmbench/engine/livestock.ts';
import { createMarketSystem } from '../../../../src/farmbench/engine/market-system.ts';
import { computeNav } from '../../../../src/farmbench/engine/scoring.ts';
import { runTick } from '../../../../src/farmbench/engine/tick.ts';
import type { FarmRun } from '../../../../src/farmbench/engine/facade.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const herdId = 'H-001';
const WINDOW_DAYS = Number(process.env['PROBE_DAYS'] ?? 45);
// Seed 1 freezes troughs through day 31 and again from day 246. Start inside
// the long frost-free stretch (days 32-245) so the light effect is isolated
// from the frozen-water confounder rather than measured through it.
const START_DAY = Number(process.env['PROBE_START_DAY'] ?? 32);

const catalog = await loadCatalogBundle();
const systems = [
  createLivestockSystem(catalog.animals),
  createMarketSystem(catalog.grainHandling),
  createFinanceSystem(),
];

function herdOf(state: FarmState) {
  const herd = state.livestock.find((candidate) => candidate.id === herdId);
  if (herd === undefined) throw new Error('layer herd missing');
  return herd;
}

function advanceOneDay(state: FarmState): FarmState {
  let next = state;
  for (let index = 0; index < 4; index++) {
    next = runTick(next, systems, { seed }, undefined, { validate: false });
  }
  return next;
}

interface PolicyResult {
  readonly policy: string;
  readonly lightHours: number;
  readonly moltDay: number | null;
  readonly days: number;
  readonly eggsCollectedUnits: number;
  readonly eggsSoldUnits: number;
  readonly eggLotsPosted: number;
  readonly collectCodes: Readonly<Record<string, number>>;
  readonly eggRevenueCents: number;
  readonly feedCostCents: number;
  readonly cashAfterCents: number;
  readonly eggInventoryLeftUnits: number;
  readonly navTotalCents: number;
  readonly finalLayMultiplier: number;
}

async function runPolicy(
  policy: string,
  lightHours: number,
  moltDay: number | null,
): Promise<PolicyResult> {
  const baseRun: FarmRun = await createRun({ seed });
  const run: FarmRun = {
    ...baseRun,
    state: {
      ...baseRun.state,
      clock: clockAtTick((START_DAY - 1) * 4),
    },
  };
  const session = createSession(run);
  await invokeTool(session, 'manage_poultry', { action: 'register', herdId });
  const light = await invokeTool(session, 'manage_poultry', {
    action: 'light',
    herdId,
    hours: lightHours,
  });
  if (light.code !== 'OK') throw new Error(`light failed: ${light.code}`);

  let state = session.run.state;
  const startCash = state.finance.cashCents;
  const startFeedExpense = accountBalanceCents(state.ledger, 'feed');
  let eggRevenueCents = 0;
  let eggsCollectedUnits = 0;
  let eggsSoldUnits = 0;
  let eggLotsPosted = 0;
  const collectCodes: Record<string, number> = {};
  let lastLayMultiplier = 0;
  let nextFeedTopUp = 0;

  for (let day = 0; day < WINDOW_DAYS; day++) {
    session.run = { ...session.run, state };
    // Fill stock water before feeding: `feed` refuses a herd with an empty
    // water reserve (`WATER_EMPTY`).
    const waterHeld = herdOf(session.run.state).waterReserveL ?? 0;
    const waterNeed = Math.max(0, Math.floor(herdOf(session.run.state).head * 0.25 - waterHeld));
    if (waterNeed > 0) {
      const water = await invokeTool(session, 'manage_livestock', {
        action: 'water',
        herdId,
        quantityL: waterNeed,
      });
      if (water.code !== 'OK') {
        throw new Error(
          `water failed day ${day}: ${water.code} ${JSON.stringify(water.data)}`,
        );
      }
    }
    // Top up feed every fourth day; one top-up covers ~5 days of 6.6 kg/head.
    if (day >= nextFeedTopUp) {
      const feed = await invokeTool(session, 'manage_livestock', {
        action: 'feed',
        herdId,
        inventoryLotId: 'L-002',
        quantityKg: 35,
      });
      if (feed.code !== 'OK') {
        throw new Error(
          `feed failed day ${day}: ${feed.code} ${JSON.stringify(feed.data)}`,
        );
      }
      nextFeedTopUp = day + 4;
    }
    state = session.run.state;

    if (moltDay !== null && day === moltDay) {
      session.run = { ...session.run, state };
      const molted = await invokeTool(session, 'manage_poultry', {
        action: 'molt',
        herdId,
      });
      if (molted.code !== 'OK') throw new Error(`molt failed: ${molted.code}`);
      state = session.run.state;
    }

    state = advanceOneDay(state);
    // The engine tick advanced the clock outside the dispatcher, so reset the
    // per-phase round budget and the 3-strike failure locks the dispatcher
    // would normally reset on end_phase.
    session.roundsUsed = 0;
    session.failureCounts.clear();
    session.lockedCalls.clear();

    session.run = { ...session.run, state };
    const collect = await invokeTool(session, 'manage_livestock', {
      action: 'collect',
      product: 'eggs',
      herdId,
    });
    if (collect.code === 'OK') {
      const data = collect.data as { quantity?: number; valueCents?: number };
      eggLotsPosted += 1;
      eggsCollectedUnits += data.quantity ?? 0;
    } else if (collect.code !== 'INSUFFICIENT_INVENTORY') {
      throw new Error(`collect failed day ${day}: ${collect.code}`);
    }
    collectCodes[collect.code] = (collectCodes[collect.code] ?? 0) + 1;
    state = session.run.state;

    const inventoryEggs = state.inventory
      .filter((lot) => lot.productId === 'eggs')
      .reduce((total, lot) => total + lot.quantity, 0);
    if (inventoryEggs > 0) {
      session.run = { ...session.run, state };
      const sold = await invokeTool(session, 'sell_product', {
        product: 'eggs',
        quantity: Math.floor(inventoryEggs),
      });
      if (sold.code === 'OK') {
        const data = sold.data as { revenueCents?: number };
        eggRevenueCents += data.revenueCents ?? 0;
        eggsSoldUnits += Math.floor(inventoryEggs);
      } else {
        throw new Error(
          `sell failed day ${day}: ${sold.code} clock=${JSON.stringify(state.clock)}`,
        );
      }
      state = session.run.state;
    }
    void lastLayMultiplier;
    lastLayMultiplier = 0;
  }

  // One observation read at the end of the window.
  session.run = { ...session.run, state };
  const status = await invokeTool(session, 'manage_poultry', {
    action: 'status',
  });
  const statusHerd = (status.data as {
    herds?: { batches?: { layMultiplier?: number }[] }[];
  }).herds?.[0];
  lastLayMultiplier = statusHerd?.batches?.[0]?.layMultiplier ?? 0;

  const endState = session.run.state;
  const nav = computeNav(endState);
  const eggInventoryLeft = endState.inventory
    .filter((lot) => lot.productId === 'eggs')
    .reduce((total, lot) => total + lot.quantity, 0);
  return {
    policy,
    lightHours,
    moltDay,
    days: WINDOW_DAYS,
    eggsCollectedUnits,
    eggsSoldUnits,
    eggLotsPosted,
    collectCodes,
    eggRevenueCents,
    feedCostCents:
      accountBalanceCents(endState.ledger, 'feed') - startFeedExpense,
    cashAfterCents: endState.finance.cashCents - startCash,
    eggInventoryLeftUnits: eggInventoryLeft,
    navTotalCents: nav.total,
    finalLayMultiplier: lastLayMultiplier,
  };
}

const maintained = await runPolicy('maintained-14h', 14, null);
const shortDay = await runPolicy('short-day-8h', 8, null);
const molted = await runPolicy('maintained-14h-molt', 14, 10);

const out = {
  seed,
  startDay: START_DAY,
  windowDays: WINDOW_DAYS,
  policies: { maintained, shortDay, molted },
  delta: {
    revenueMaintainedVsShortCents:
      maintained.eggRevenueCents - shortDay.eggRevenueCents,
    revenueMoltedVsMaintainedCents:
      molted.eggRevenueCents - maintained.eggRevenueCents,
    unitsMaintainedVsShort:
      maintained.eggsSoldUnits - shortDay.eggsSoldUnits,
    eggLotsMaintainedVsShort: maintained.eggLotsPosted - shortDay.eggLotsPosted,
  },
};

console.log(JSON.stringify(out, null, 2));