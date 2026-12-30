/**
 * Fixed-seed probe for the open-air staged-grain exposure lens (prompt 72).
 * Stage 1 orientation: what does the public readout expose for a staged lot
 * (cover? moisture? wet-holding hours? hours to the Night pass? the staged
 * open-air loss?) and does it agree with the Night shrink that will hit it.
 *
 * Run: bun prompt_results/agent-environmental-readiness-v2/open-air-staged-grain-exposure-farmer/probes/probe-orientation.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';

const seed = '1';
const run = await createRun({ seed });

function lot(
  id: string,
  overrides: Record<string, unknown> = {},
): FarmState['inventory'][number] {
  return {
    id,
    productId: 'corn',
    quantity: 1_000,
    unit: 'bu',
    valueCents: 450_000,
    moisturePct: 14.5,
    grade: 'US No. 1',
    ...overrides,
  } as FarmState['inventory'][number];
}

const lots = [
  // Harvested, never binned: dry, no wet clock. Staged outdoors all night.
  lot('LOT-STAGED-DRY'),
  // Harvested, never binned: wet, carries the harvest wet-holding clock.
  lot('LOT-STAGED-WET', {
    moisturePct: 22,
    wetHoldingHours: 6,
    wetHoldingLimitHours: 24,
  }),
  // Staged but carrying a storage-quality record (the only way a wet barley
  // lot can reach the observation readout without a bin).
  lot('LOT-STAGED-WITH-QUALITY', {
    storageQuality: {
      cropId: 'corn',
      handlingClass: 'grain',
      moisturePct: 14.5,
      storedYearIndex: 0,
      storedDay: 210,
      storageLossPct: 0,
    },
  }),
  // Binned immediately: covered, dry.
  lot('LOT-BINNED-DRY', { storageStructureId: 'BIN-ORIENT' }),
  // Held 14 hours in the wet bin.
  lot('LOT-BINNED-WET', {
    moisturePct: 22,
    storageStructureId: 'BIN-ORIENT',
    wetHoldingHours: 14,
    wetHoldingLimitHours: 24,
  }),
];

const state: FarmState = {
  ...run.state,
  clock: { ...run.state.clock, day: 210, phase: "evening", ticks: (210 - 1) * 4 + 2 },
  structures: [
    ...run.state.structures,
    {
      id: 'BIN-ORIENT',
      name: 'Orientation bin',
      capacity: 20_000,
      capacityUnit: 'bu',
      condition: 95,
      resaleValueCents: 50_000,
    },
  ],
  inventory: [...run.state.inventory, ...lots],
};

const session = createSession({ ...run, state });
const storage = await invokeTool(session, 'get_storage_status', {});
const obs = await invokeTool(session, 'get_observation', {});
const harvest = await invokeTool(session, 'manage_harvest', { action: 'status' });

const storageData = storage.data as any;
const obsData = obs.data as any;
const harvestData = harvest.data as any;

const byLot = (rows: any[], id: string) => rows.find((row) => row.lotId === id);

// Does any public field describe covering / open-air staging itself?
const allStorageKeys = new Set<string>();
for (const row of storageData.lots ?? []) {
  for (const key of Object.keys(row)) allStorageKeys.add(key);
}
const allObsLotKeys = new Set<string>();
for (const row of obsData.storage?.lots ?? []) {
  for (const key of Object.keys(row)) allObsLotKeys.add(key);
}

const out = {
  seed,
  clock: { day: state.clock.day, phase: state.clock.phase },
  weather: storageData.airTemperatureC,
  storageStatusLots: (storageData.lots ?? []).map((row: any) => ({
    lotId: row.lotId,
    moisturePct: row.moisturePct,
    wetHoldingHours: row.wetHoldingHours,
    wetHoldingLimitHours: row.wetHoldingLimitHours,
    nextDaySpoilagePct: row.nextDaySpoilagePct,
    status: row.status,
    storageStructureId: byLot(state.inventory, row.lotId)?.storageStructureId ?? null,
  })),
  observationStorageLots: (obsData.storage?.lots ?? [])
    .filter((row: any) => row.lotId.startsWith('LOT-'))
    .map((row: any) => ({
      lotId: row.lotId,
      moisturePct: row.moisturePct,
      wetHoldingHours: row.wetHoldingHours,
      wetHoldingLimitHours: row.wetHoldingLimitHours,
      storageStructureId: row.storageStructureId ?? null,
      grade: row.grade ?? null,
    })),
  stagedLotsVisibleInObservation: (obsData.storage?.lots ?? [])
    .filter(
      (row: any) =>
        row.lotId.startsWith('LOT-STAGED') &&
        (row.storageStructureId === undefined ||
          row.storageStructureId === null),
    )
    .map((row: any) => row.lotId),
  readoutKeys: {
    storageStatusLotKeys: [...allStorageKeys].sort(),
    observationLotKeys: [...allObsLotKeys].sort(),
  },
  exposesStagedFlag:
    [...allStorageKeys, ...allObsLotKeys].some((key) =>
      /stage|outdoor|cover|vermin|exposure/i.test(key),
    ),
  harvestRaw: {
    code: (harvest as any).code ?? null,
    data: harvestData,
  },
  hairvestStatusKeys: Object.keys(harvestData ?? {}).sort(),
  harvestLots: (harvestData?.harvestSummaries ?? []).length,
  missingFromReadout: {
    stagedOutdoor: ![...allStorageKeys, ...allObsLotKeys].some((k) => /stage/i.test(k)),
    coverState: ![...allStorageKeys, ...allObsLotKeys].some((k) => /cover/i.test(k)),
    verminControl: ![...allStorageKeys, ...allObsLotKeys].some((k) => /vermin|bait/i.test(k)),
    openAirLossForecast: ![...allStorageKeys, ...allObsLotKeys].some((k) =>
      /open.?air|exposure/i.test(k),
    ),
    hoursUntilNightPass: ![...allStorageKeys, ...allObsLotKeys].some((k) =>
      /until|hoursTo|nightPass|nextNight/i.test(k),
    ),
  },
  stagedDryNextDaySpoilagePct:
    byLot(storageData.lots ?? [], 'LOT-STAGED-DRY')?.nextDaySpoilagePct ?? null,
  stagedWetNextDaySpoilagePct:
    byLot(storageData.lots ?? [], 'LOT-STAGED-WET')?.nextDaySpoilagePct ?? null,
  binnedDryNextDaySpoilagePct:
    byLot(storageData.lots ?? [], 'LOT-BINNED-DRY')?.nextDaySpoilagePct ?? null,
};

console.log(JSON.stringify(out, null, 2));
