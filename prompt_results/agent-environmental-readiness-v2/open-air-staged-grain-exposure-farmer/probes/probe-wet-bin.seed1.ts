/**
 * Fixed-seed probe for the open-air staged-grain exposure lens (prompt 72).
 * Stage 3 wet bin: does the hourly wet-bin spoilage rate apply per hour across
 * the phase clock when a damp lot enters storage, and how does the Night pass
 * settle it (one day of accumulation, hourly cap, prep multiplier)?
 *
 * Run: bun prompt_results/agent-environmental-readiness-v2/open-air-staged-grain-exposure-farmer/probes/probe-wet-bin.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../src/farmbench/catalog/loader.ts';
import { createMarketSystem } from '../../../../src/farmbench/engine/market-system.ts';
import { runTick } from '../../../../src/farmbench/engine/tick.ts';
import {
  WET_BIN_SPOILAGE_RATE_PER_HOUR,
  wetBinSpoilageBu,
} from '../../../../src/farmbench/engine/drying.ts';
import { advanceWetHoldingClocks } from '../../../../src/farmbench/engine/storage-logistics.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed });
const market = [createMarketSystem(catalog.grainHandling)];

const lots = [
  {
    id: 'LOT-BINNED-WET',
    productId: 'corn',
    quantity: 10_000,
    unit: 'bu',
    valueCents: 4_500_000,
    moisturePct: 22,
    grade: 'US No. 1',
    grainTemperatureC: 10,
    storageStructureId: 'BIN-WET',
    wetHoldingHours: 0,
    wetHoldingLimitHours: 24,
  },
  {
    id: 'LOT-STAGED-WET',
    productId: 'corn',
    quantity: 10_000,
    unit: 'bu',
    valueCents: 4_500_000,
    moisturePct: 22,
    grade: 'US No. 1',
    grainTemperatureC: 10,
    wetHoldingHours: 0,
    wetHoldingLimitHours: 24,
  },
] as FarmState['inventory'][number][];

const structure = {
  id: 'BIN-WET',
  name: 'Wet bin',
  capacity: 20_000,
  capacityUnit: 'bu',
  condition: 95,
  resaleValueCents: 50_000,
};

// Advance one day from morning, one phase at a time.
let state: FarmState = {
  ...run.state,
  clock: { ...run.state.clock, day: 210, phase: 'morning', ticks: (210 - 1) * 4 },
  structures: [...run.state.structures, structure],
  inventory: [...run.state.inventory, ...lots],
};

const phaseTrace: {
  completedPhase: string;
  day: number;
  wetHours: Record<string, number | undefined>;
  quantities: Record<string, number>;
  notices: string[];
}[] = [];

let current = state;
for (let i = 0; i < 4; i++) {
  const completed = current.clock;
  const next = runTick(current, market, { seed }, undefined, { validate: false });
  phaseTrace.push({
    completedPhase: completed.phase,
    day: completed.day,
    wetHours: Object.fromEntries(
      lots.map((lot) => {
        const row = next.inventory.find((x) => x.id === lot.id)!;
        return [lot.id, row.wetHoldingHours];
      }),
    ),
    quantities: Object.fromEntries(
      lots.map((lot) => {
        const row = next.inventory.find((x) => x.id === lot.id)!;
        return [lot.id, row.quantity];
      }),
    ),
    notices: next.notices
      .filter((n: any) => n.code === 'WET_HOLDING_LIMIT')
      .map((n: any) => n.message),
  });
  current = next;
}

const perHour = [1, 6, 12, 24].map((hours) => ({
  hours,
  wetBinSpoilageBu_10kbu: wetBinSpoilageBu(
    10_000,
    hours,
    WET_BIN_SPOILAGE_RATE_PER_HOUR,
    1,
  ),
  wetBinSpoilageBu_10kbu_prepped: wetBinSpoilageBu(
    10_000,
    hours,
    WET_BIN_SPOILAGE_RATE_PER_HOUR,
    0.6,
  ),
}));

const out = {
  seed,
  ratePerHour: WET_BIN_SPOILAGE_RATE_PER_HOUR,
  directHelperPerHour: perHour,
  phaseTrace,
  finalWetHours: Object.fromEntries(
    lots.map((lot) => {
      const row = current.inventory.find((x) => x.id === lot.id)!;
      return [lot.id, { wetHoldingHours: row.wetHoldingHours, quantity: row.quantity }];
    }),
  ),
  // Independently advance the clock helper for the same elapsed windows.
  clockHelper: {
    morning6: advanceWetHoldingClocks(lots, 6).inventory.map((l) => l.wetHoldingHours),
    afternoon5: advanceWetHoldingClocks(lots, 5).inventory.map((l) => l.wetHoldingHours),
    evening4: advanceWetHoldingClocks(lots, 4).inventory.map((l) => l.wetHoldingHours),
    night9: advanceWetHoldingClocks(lots, 9).inventory.map((l) => l.wetHoldingHours),
  },
  overLimit: advanceWetHoldingClocks(
    lots.map((l) => ({ ...l, wetHoldingHours: 23 })),
    9,
  ).limitsReached,
};

console.log(JSON.stringify(out, null, 2));
