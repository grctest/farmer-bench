/**
 * Fixed-seed probe for the open-air staged-grain exposure lens (prompt 72).
 * Stage 2 exposure: does the Night shrink apply the uncovered and vermin
 * multipliers to staged lots, from persisted state or from constants? Does a
 * rain night differ from a dry night? Does a wet staged lot pay the same?
 *
 * Run: bun prompt_results/agent-environmental-readiness-v2/open-air-staged-grain-exposure-farmer/probes/probe-exposure.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../src/farmbench/catalog/loader.ts';
import { createMarketSystem } from '../../../../src/farmbench/engine/market-system.ts';
import { runTick } from '../../../../src/farmbench/engine/tick.ts';
import {
  OPEN_AIR_UNCOVERED_MULTIPLIER,
  OPEN_AIR_VERMIN_MULTIPLIER,
  openAirExposureLossBu,
} from '../../../../src/farmbench/engine/drying.ts';
import { weatherForRunDay } from '../../../../src/farmbench/engine/weather.ts';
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

const structures: FarmState['structures'][number][] = [
  ...run.state.structures,
  {
    id: 'BIN-UNPREPPED',
    name: 'Unprepped bin',
    capacity: 20_000,
    capacityUnit: 'bu',
    condition: 95,
    resaleValueCents: 50_000,
  },
  {
    id: 'BIN-PREPPED',
    name: 'Prepped bin',
    capacity: 20_000,
    capacityUnit: 'bu',
    condition: 95,
    resaleValueCents: 50_000,
    lastBinPrepYearIndex: 0,
    lastBinPrepDay: 209,
    binBaited: false,
  },
  {
    id: 'BIN-WET',
    name: 'Wet lot bin',
    capacity: 20_000,
    capacityUnit: 'bu',
    condition: 95,
    resaleValueCents: 50_000,
  },
];

const lots = [
  // Staged outdoors, dry.
  lot('LOT-STAGED-DRY'),
  // Staged outdoors, dry, but the caller tries to assert cover on the lot.
  lot('LOT-STAGED-CLAIMED-COVERED', { covered: true, binBaited: true }),
  // Staged outdoors, wet (cold grain so the heating path does not confound).
  lot('LOT-STAGED-WET', {
    moisturePct: 22,
    grainTemperatureC: 10,
    wetHoldingHours: 24,
    wetHoldingLimitHours: 24,
  }),
  // Binned dry, no prep stamp.
  lot('LOT-BINNED-DRY-UNPREPPED', { storageStructureId: 'BIN-UNPREPPED' }),
  // Binned dry, prepped bin.
  lot('LOT-BINNED-DRY-PREPPED', { storageStructureId: 'BIN-PREPPED' }),
  // Binned wet, cold, in its own bin.
  lot('LOT-BINNED-WET', {
    moisturePct: 22,
    grainTemperatureC: 10,
    storageStructureId: 'BIN-WET',
    wetHoldingHours: 24,
    wetHoldingLimitHours: 24,
  }),
  // Binned dry with the persisted storage record a real store_grain writes.
  lot('LOT-BINNED-DRY-QUALITY', {
    storageStructureId: 'BIN-UNPREPPED',
    storageQuality: {
      cropId: 'corn',
      handlingClass: 'grain',
      moisturePct: 14.5,
      storedYearIndex: 0,
      storedDay: 210,
      storageLossPct: 0,
    },
  }),
];

function stateAt(day: number): FarmState {
  return {
    ...run.state,
    clock: { ...run.state.clock, day, phase: 'night', ticks: (day - 1) * 4 + 3 },
    structures,
    inventory: [...run.state.inventory, ...lots],
  };
}

function deltas(before: FarmState, after: FarmState) {
  return lots.map((l) => {
    const b = before.inventory.find((x) => x.id === l.id)!;
    const a = after.inventory.find((x) => x.id === l.id)!;
    return {
      lotId: l.id,
      quantityBefore: b.quantity,
      quantityAfter: a.quantity,
      lossBu: b.quantity - a.quantity,
      lossPct: Math.round(((b.quantity - a.quantity) / b.quantity) * 10000) / 100,
      gradeBefore: b.grade ?? null,
      gradeAfter: a.grade ?? null,
      storageLossPctAfter: a.storageQuality?.storageLossPct ?? null,
    };
  });
}

function storageLedger(state: FarmState) {
  return state.ledger.postings
    .filter(
      (p: any) =>
        typeof p.memo === 'string' &&
        p.memo.includes(':storage:') &&
        p.memo.includes('0-210'),
    )
    .map((p: any) => ({ id: p.id, memo: p.memo, entries: p.entries }));
}

const rainy = stateAt(210);
const weather210 = weatherForRunDay({ seed, yearIndex: 0, day: 210 });
const afterRain = runTick(rainy, market, { seed }, undefined, { validate: false });

const dry = stateAt(211);
const weather211 = weatherForRunDay({ seed, yearIndex: 0, day: 211 });
const afterDry = runTick(dry, market, { seed }, undefined, { validate: false });

const stagedDry = lots[0];

const out = {
  seed,
  multipliers: {
    uncovered: OPEN_AIR_UNCOVERED_MULTIPLIER,
    vermin: OPEN_AIR_VERMIN_MULTIPLIER,
  },
  helper: {
    openAirExposureLossBu_10kbu_1day_0p001_rate: openAirExposureLossBu(
      stagedDry.quantity,
      1,
      0.001,
      1,
      OPEN_AIR_UNCOVERED_MULTIPLIER,
      OPEN_AIR_VERMIN_MULTIPLIER,
    ),
    openAirExposureLossBu_noMultipliers: openAirExposureLossBu(
      stagedDry.quantity,
      1,
      0.001,
      1,
      1,
      1,
    ),
  },
  weather: {
    day210: {
      precipMm: weather210.precipMm,
      tMinC: weather210.tMinC,
      tMaxC: weather210.tMaxC,
    },
    day211: {
      precipMm: weather211.precipMm,
      tMinC: weather211.tMinC,
      tMaxC: weather211.tMaxC,
    },
  },
  rainyNight: deltas(rainy, afterRain),
  dryNight: deltas(dry, afterDry),
  rainEqualsDry: JSON.stringify(
    deltas(rainy, afterRain).map((d) => d.lossBu),
  ) === JSON.stringify(deltas(dry, afterDry).map((d) => d.lossBu)),
  rainyNightStorageLedger: storageLedger(afterRain),
  stagedLossCents: Math.round(
    (deltas(rainy, afterRain)[0].lossBu *
      (rainy.inventory.find((l) => l.id === 'LOT-STAGED-DRY')!.valueCents ?? 0)) /
      10_000,
  ),
};

console.log(JSON.stringify(out, null, 2));
