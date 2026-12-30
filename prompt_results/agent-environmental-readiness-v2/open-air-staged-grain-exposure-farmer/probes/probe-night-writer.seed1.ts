/**
 * Fixed-seed probe for the open-air staged-grain exposure lens (prompt 72).
 * Stage 4 night writer: does the Night pass post the shrink loss once in the
 * ledger, reduce the lot quantity and value, regrade the lot and persist the
 * cumulative loss on the lot's storage record (not a notice-only result)?
 *
 * Run: bun prompt_results/agent-environmental-readiness-v2/open-air-staged-grain-exposure-farmer/probes/probe-night-writer.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../src/farmbench/catalog/loader.ts';
import { createMarketSystem } from '../../../../src/farmbench/engine/market-system.ts';
import { runTick } from '../../../../src/farmbench/engine/tick.ts';
import { computeNav } from '../../../../src/farmbench/engine/scoring.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed });
const market = [createMarketSystem(catalog.grainHandling)];

function lot(
  id: string,
  overrides: Record<string, unknown> = {},
): FarmState['inventory'][number] {
  return {
    id,
    productId: 'corn',
    quantity: 10_000,
    unit: 'bu',
    valueCents: 4_500_000,
    moisturePct: 14.5,
    grade: 'US No. 1',
    ...overrides,
  } as FarmState['inventory'][number];
}

const lots = [
  lot('LOT-STAGED-DRY'),
  lot('LOT-STAGED-QUALITY', {
    storageQuality: {
      cropId: 'corn',
      handlingClass: 'grain',
      moisturePct: 14.5,
      storedYearIndex: 0,
      storedDay: 209,
      storageLossPct: 0,
    },
  }),
];

function nightState(day: number): FarmState {
  return {
    ...run.state,
    clock: {
      ...run.state.clock,
      day,
      phase: 'night',
      ticks: (day - 1) * 4 + 3,
    },
    inventory: [...run.state.inventory, ...lots],
  };
}

function storagePostings(state: FarmState) {
  return state.ledger.postings
    .filter(
      (p: any) =>
        typeof p.memo === 'string' && p.memo.includes(':storage:'),
    )
    .map((p: any) => ({
      id: p.id,
      memo: p.memo,
      amountCents: p.entries.find((e: any) => e.accountId === 'losses')
        ?.amountCents,
    }));
}

function lotSnapshot(state: FarmState) {
  return Object.fromEntries(
    lots.map((l) => {
      const row = state.inventory.find((x) => x.id === l.id)!;
      return [
        l.id,
        {
          quantity: row.quantity,
          valueCents: row.valueCents,
          grade: row.grade ?? null,
          storageLossPct: row.storageQuality?.storageLossPct ?? null,
        },
      ];
    }),
  );
}

const before = nightState(210);
const navBefore = computeNav(before).total;
const after1 = runTick(before, market, { seed }, undefined, { validate: false });
const navAfter1 = computeNav(after1).total;

const after2 = runTick(
  { ...after1, clock: { ...after1.clock, day: 211, phase: 'night', ticks: (211 - 1) * 4 + 3 } },
  market,
  { seed },
  undefined,
  { validate: false },
);

// Replay the exact same Night tick from the same input state to check whether
// the writer is idempotent at the ledger level.
const replay = runTick(before, market, { seed }, undefined, { validate: false });

// Cross-check: the ship a second time on the *output* state with an unchanged
// Night clock (double-run without the clock moving).
const doubleRun = runTick(
  { ...after1, clock: { ...after1.clock, day: 210, phase: 'night', ticks: (210 - 1) * 4 + 3 } },
  market,
  { seed },
  undefined,
  { validate: false },
);

const out = {
  seed,
  before: lotSnapshot(before),
  afterNight1: lotSnapshot(after1),
  afterNight2: lotSnapshot(after2),
  storagePostingsNight1: storagePostings(after1),
  storagePostingsAllAfterTwoNights: storagePostings(after2),
  ledgerPostingCountNight1: storagePostings(after1).length,
  nav: {
    before: navBefore,
    afterNight1: navAfter1,
    navDrop: navBefore - navAfter1,
    sumOfLotValueDrop: lots.reduce(
      (sum, l) =>
        sum +
        (before.inventory.find((x) => x.id === l.id)!.valueCents -
          after1.inventory.find((x) => x.id === l.id)!.valueCents),
      0,
    ),
  },
  replayPostingsSamePostingCount:
    storagePostings(replay).length === storagePostings(after1).length,
  doubleRunPostings: storagePostings(doubleRun).length,
  doubleRunQuantity: Object.fromEntries(
    lots.map((l) => [
      l.id,
      doubleRun.inventory.find((x) => x.id === l.id)!.quantity,
    ]),
  ),
};

console.log(JSON.stringify(out, null, 2));
