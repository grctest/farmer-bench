/**
 * Fixed-seed probe for stage 5 (mycotoxin and spoilage) and the seeded
 * dust-explosion path of the grain-bin dust-fire farmer lens (prompt 51).
 *
 * Runs the real storage Night pass (market-system) for 15 nights on a wet and
 * a dry lot, and scans a full 365-day year for a seeded dust explosion.
 * Run: bun prompt_results/agent-environmental-readiness-v2/grain-bin-dust-fire-farmer/probes/probe-spoilage-mycotoxin.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../src/farmbench/catalog/loader.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { createMarketSystem } from '../../../../src/farmbench/engine/market-system.ts';
import { runTick } from '../../../../src/farmbench/engine/tick.ts';
import { applyStorageExplosion } from '../../../../src/farmbench/engine/infrastructure-assets.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed });
const market = [createMarketSystem(catalog.grainHandling)];

function lot(
  id: string,
  moisturePct: number,
  wetHoldingHours?: number,
): FarmState['inventory'][number] {
  return {
    id,
    productId: 'corn',
    quantity: 1_000,
    unit: 'bu',
    valueCents: 500_000,
    moisturePct,
    grade: 'US No. 1',
    storageStructureId: 'BIN-WET',
    grainTemperatureC: 30,
    ...(wetHoldingHours === undefined
      ? {}
      : { wetHoldingHours, wetHoldingLimitHours: 72 }),
    storageQuality: {
      cropId: 'corn',
      handlingClass: 'grain',
      moisturePct,
      storedYearIndex: 0,
      storedDay: 250,
      storageLossPct: 0,
    },
  } as FarmState['inventory'][number];
}

function initial(day: number): FarmState {
  return {
    ...run.state,
    clock: { ...run.state.clock, day, phase: 'afternoon', ticks: (day - 1) * 4 + 1 },
    structures: [
      ...run.state.structures,
      {
        id: 'BIN-WET',
        name: 'Wet bin',
        capacity: 20_000,
        capacityUnit: 'bu',
        condition: 95,
        resaleValueCents: 50_000,
      },
    ],
    inventory: [
      lot('LOT-WET', 22, 0),
      {
        ...lot('LOT-DRY', 14),
        storageStructureId: 'BIN-DRY',
      },
    ] as FarmState['inventory'],
    extendedSystems: {
      ...run.state.extendedSystems,
    },
  };
}

const START_DAY = 250;
const NIGHTS = 15;
const state = initial(START_DAY);
// Add a dry bin for the dry control lot.
const withDryBin: FarmState = {
  ...state,
  structures: [
    ...state.structures,
    {
      id: 'BIN-DRY',
      name: 'Dry bin',
      capacity: 20_000,
      capacityUnit: 'bu',
      condition: 95,
      resaleValueCents: 50_000,
    },
  ],
};

const session = createSession({ ...run, state: withDryBin });
const beforeStorage = await invokeTool(session, 'get_storage_status', {});

const trace: Record<string, unknown>[] = [];
let cur = withDryBin;
for (let day = START_DAY; day < START_DAY + NIGHTS; day++) {
  cur = {
    ...cur,
    clock: { ...cur.clock, day, phase: 'night', ticks: (day - 1) * 4 + 3 },
  };
  cur = runTick(cur, market, { seed }, undefined, { validate: false });
  const wet = cur.inventory.find((l) => l.id === 'LOT-WET');
  const dry = cur.inventory.find((l) => l.id === 'LOT-DRY');
  trace.push({
    day,
    wet: {
      quantity: wet?.quantity,
      moisturePct: wet?.moisturePct,
      wetHoldingHours: wet?.wetHoldingHours,
      grade: wet?.grade,
    },
    dry: {
      quantity: dry?.quantity,
      moisturePct: dry?.moisturePct,
      grade: dry?.grade,
    },
  });
}

const afterSession = createSession({ ...run, state: cur });
const afterStorage = await invokeTool(afterSession, 'get_storage_status', {});
const safetyAfter = await invokeTool(afterSession, 'get_bin_safety_status', {});

// Drying clears the wet-holding clock (recovers the lot).
const dryLotState: FarmState = {
  ...withDryBin,
  inventory: withDryBin.inventory.map((l) =>
    l.id === 'LOT-WET' ? { ...l, wetHoldingHours: 30 } : l,
  ),
};
const drySession = createSession({ ...run, state: dryLotState });
const dryResult = await invokeTool(drySession, 'manage_storage', {
  action: 'dry',
  lotId: 'LOT-WET',
  targetMoisturePct: 15,
});
const afterDryLot = drySession.run.state.inventory.find(
  (l) => l.id === 'LOT-WET',
);

// Seeded dust explosion scan over a full 365-day year for a high-dust bin.
let explosions = 0;
const explosionDays: number[] = [];
for (let day = 1; day <= 365; day++) {
  const s: FarmState = {
    ...withDryBin,
    clock: { ...withDryBin.clock, day, phase: 'night', ticks: (day - 1) * 4 + 3 },
    inventory: withDryBin.inventory.map((l) =>
      l.id === 'LOT-WET' ? { ...l, wetHoldingHours: 48 } : l,
    ),
  };
  const result = applyStorageExplosion(s, {
    structureId: 'BIN-WET',
    clock: s.clock,
    seed,
  });
  if (result.exploded) {
    explosions += 1;
    explosionDays.push(day);
  }
}

const out = {
  seed,
  window: { startDay: START_DAY, nights: NIGHTS },
  beforeStorage: (beforeStorage.data as any)?.lots,
  trace,
  afterStorage: (afterStorage.data as any)?.lots,
  safetyAfter: (safetyAfter.data as any)?.lots,
  dryingClearsWetClock: {
    code: dryResult.code,
    data: dryResult.data,
    afterDry: afterDryLot
      ? {
          moisturePct: afterDryLot.moisturePct,
          wetHoldingHours: afterDryLot.wetHoldingHours,
          wetHoldingLimitHours: afterDryLot.wetHoldingLimitHours,
          grade: afterDryLot.grade,
          quantity: afterDryLot.quantity,
        }
      : null,
  },
  seededDustExplosionScan: {
    daysScanned: 365,
    highDustLot: { moisturePct: 22, wetHoldingHours: 48 },
    explosions,
    explosionDays,
  },
};

console.log(JSON.stringify(out, null, 2));
