/** Wave G livestock/apiary agent-readiness regression tests. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  apiaryAlerts,
  apiaryPlacementFactor,
} from '../../../src/farmbench/engine/bees.ts';
import { runHoofTrimSession } from '../../../src/farmbench/engine/herd-work.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import {
  advanceLayerProgramNight,
  layerProductionFactor,
} from '../../../src/farmbench/engine/poultry.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  HerdState,
} from '../../../src/farmbench/engine/state/types.ts';
import { harvestApiaryHoney } from '../../../src/farmbench/tools/livestock/registry-apiary-harvest.ts';
import { planHiveMove } from '../../../src/farmbench/tools/livestock/registry-apiary-upkeep.ts';
import { manageLivestock } from '../../../src/farmbench/tools/livestock/registry-livestock.ts';
import { manageBees } from '../../../src/farmbench/tools/livestock/registry-livestock-bees.ts';
import { manageBeesPlace } from '../../../src/farmbench/tools/livestock/registry-livestock-bees-actions.ts';
import {
  buyLivestock,
  canonicalSpeciesId,
  eggShellQualityMultiplier,
} from '../../../src/farmbench/tools/livestock/registry-livestock-sales.ts';

// @lat: [[unit-engine#Engine unit tests#agent-readiness-wave-g]]
const catalog = await loadCatalogBundle();
const context = { catalog };

function layerHerd(
  overrides: Partial<HerdState> = {},
  shellQualityPct = 96,
): HerdState {
  return {
    id: 'H-LAYER',
    speciesId: 'layer',
    head: 100,
    valueCents: 100_000,
    feedReserveKg: 100,
    feedReserveValueCents: 5_000,
    waterReserveL: 100,
    healthPct: 100,
    productUnits: 500,
    manureKg: 0,
    poultryCycle: {
      batches: [
        {
          id: 'BATCH-1',
          kind: 'layers',
          phase: 'laying',
          eggsSet: 120,
          hatched: 100,
          birdCount: 100,
          placementDay: 1,
          placementYearIndex: 0,
          photoperiodHours: 14,
          shellQualityPct,
        },
      ],
      incubatorCapacityEggs: 500,
      moltCount: 0,
    },
    ...overrides,
  };
}

describe('poultry production (CF-9, CF-10, CF-17)', () => {
  test('lay program does not decay the stored egg pool', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      livestock: [layerHerd()],
      clock: { ...base.clock, day: 200 },
    };
    const next = advanceLayerProgramNight(state, state.clock);
    expect(next.livestock[0]?.productUnits).toBe(500);
  });

  test('rearing flocks produce no eggs and laying flocks use the light factor', () => {
    const rearing = layerHerd({
      poultryCycle: {
        batches: [
          {
            id: 'BATCH-R',
            kind: 'layers',
            phase: 'rearing',
            eggsSet: 120,
            hatched: 100,
            birdCount: 100,
            placementDay: 1,
          },
        ],
        incubatorCapacityEggs: 500,
        moltCount: 0,
      },
    });
    expect(layerProductionFactor(rearing)).toEqual({
      layingHead: 0,
      multiplier: 0,
    });
    const laying = layerHerd();
    const factor = layerProductionFactor(laying);
    expect(factor.layingHead).toBe(100);
    expect(factor.multiplier).toBeGreaterThan(0.9);
    expect(factor.multiplier).toBeLessThanOrEqual(1);
  });

  test('egg shell quality reaches the settlement multiplier', () => {
    const base = buildStartingState(catalog);
    const good = { ...base, livestock: [layerHerd({}, 100)] };
    const poor = { ...base, livestock: [layerHerd({}, 60)] };
    expect(eggShellQualityMultiplier(good)).toBe(1);
    expect(eggShellQualityMultiplier(poor)).toBeCloseTo(0.6, 5);
  });
});

describe('cattle and species plumbing (F3, SP-2, SP-14, F6)', () => {
  test('buy accepts mature/bred stock and derives cash from the ledger', () => {
    const base = buildStartingState(catalog);
    const bought = buyLivestock(
      base,
      {
        species: 'cow',
        head: 6,
        ageDays: 600,
        bred: true,
        daysBred: 40,
      },
      context,
    );
    expect(bought.code).toBe('OK');
    const state = bought.state;
    const herd = state.livestock.find(
      (item) => item.speciesId === 'beef_cow_calf',
    );
    const purchaseData = bought.data as {
      ageDays: number | null;
      bred: boolean;
      parturitionId: string;
    };
    expect(purchaseData.ageDays).toBeNull();
    expect(purchaseData.bred).toBe(false);
    expect(purchaseData.parturitionId).toBeDefined();
    expect(herd?.daysSinceBirth).toBeUndefined();
    expect(herd?.breeding?.status ?? 'open').toBe('open');
    expect(
      state.scheduled.some((item) => item.id === purchaseData.parturitionId),
    ).toBe(true);
    expect(state.finance.cashCents).toBe(
      accountBalanceCents(state.ledger, 'cash'),
    );
  });

  test('species aliases canonicalize to the catalog id', () => {
    expect(canonicalSpeciesId('pig')).toBe('swine');
    expect(canonicalSpeciesId('HOG')).toBe('swine');
    expect(canonicalSpeciesId('ewe')).toBe('sheep');
    expect(canonicalSpeciesId('dog')).toBe('guardian_dog');
  });

  test('guardian dogs are buyable so the sheep chore is reachable', () => {
    const base = buildStartingState(catalog);
    const bought = buyLivestock(base, { species: 'dog', head: 2 }, context);
    expect(bought.code).toBe('OK');
    expect(
      bought.state.livestock.some((herd) => herd.speciesId === 'guardian_dog'),
    ).toBe(true);
  });

  test('hoof-trim session completes and stamps foot care', () => {
    const base = buildStartingState(catalog);
    const herd = base.livestock[0];
    expect(herd).toBeDefined();
    if (herd === undefined) return;
    const scheduled = manageLivestock(
      {
        ...base,
        extendedSystems: {
          ...base.extendedSystems,
          herdWork: {
            sessions: [
              {
                id: 'HW-TRIM-1',
                herdId: herd.id,
                kind: 'hoof_trim',
                scheduledYearIndex: 0,
                scheduledDay: 1,
                costCents: 3000,
                complete: false,
              },
            ],
            drenchResistance: {},
            fridgeTempC: 4,
            fridgeExcursions: 0,
          },
        },
      },
      { action: 'trim', herdId: herd.id },
      context,
    );
    expect(scheduled.code).toBe('OK');
    const work = scheduled.state.extendedSystems?.herdWork;
    expect(work?.sessions[0]?.complete).toBe(true);
    expect(
      scheduled.state.livestock[0]?.care?.recentTasks?.some(
        (task) => task.task === 'foot_trim',
      ),
    ).toBe(true);
    const again = runHoofTrimSession(scheduled.state, 'HW-TRIM-1');
    expect(again.ok).toBe(false);
  });
});

describe('swine plumbing (SP-1, IE-15, SP-12)', () => {
  test('feed returns OK with the hazard reported in data', () => {
    const base = buildStartingState(catalog);
    const swine = buyLivestock(
      base,
      { species: 'pig', head: 10 },
      context,
    ).state;
    const herd = swine.livestock.find((item) => item.speciesId === 'swine');
    expect(herd).toBeDefined();
    if (herd === undefined) return;
    const fed = manageLivestock(
      {
        ...swine,
        inventory: [
          ...swine.inventory,
          {
            id: 'L-FEED-1',
            productId: 'layer-ration',
            quantity: 100,
            unit: 'kg',
            valueCents: 3000,
          },
        ],
      },
      {
        action: 'feed',
        herdId: herd.id,
        inventoryLotId: 'L-FEED-1',
        quantityKg: 20,
      },
      context,
    );
    expect(fed.code).toBe('OK');
    expect(
      typeof (fed.data as { feedHazardCode: string | null }).feedHazardCode,
    ).toBe('string');
    expect(
      (fed.state.livestock.find((h) => h.id === herd.id)?.feedReserveKg ?? 0) >
        0,
    ).toBe(true);
  });

  test('unknown ration components are rejected', () => {
    const base = buildStartingState(catalog);
    const herd = base.livestock[0];
    if (herd === undefined) return;
    const fed = manageLivestock(
      {
        ...base,
        inventory: [
          ...base.inventory,
          {
            id: 'L-FEED-1',
            productId: 'layer-ration',
            quantity: 100,
            unit: 'kg',
            valueCents: 3000,
          },
        ],
      },
      {
        action: 'feed',
        herdId: herd.id,
        inventoryLotId: 'L-FEED-1',
        quantityKg: 20,
        components: ['definitely-unknown-feed'],
      },
      context,
    );
    expect(fed.code).toBe('UNKNOWN_PRODUCT');
  });

  test('species-specific routine procedures are gated', () => {
    const base = buildStartingState(catalog);
    const swine = buyLivestock(
      base,
      { species: 'swine', head: 10 },
      context,
    ).state;
    const herd = swine.livestock.find((item) => item.speciesId === 'swine');
    if (herd === undefined) return;
    const result = manageLivestock(
      swine,
      { action: 'dehorn', herdId: herd.id },
      context,
    );
    expect(result.code).toBe('WRONG_SPECIES');
  });
});

describe('processor slots (CF-16, SP-15)', () => {
  test('delivered head persists against the daily processing capacity', () => {
    const base = buildStartingState(catalog);
    const herd = base.livestock[0];
    if (herd === undefined) return;
    const stocked = {
      ...base,
      livestock: [herd, { ...herd, id: 'H-SECOND' }],
    };
    const first = manageLivestock(
      stocked,
      {
        action: 'processor_delivery',
        herdId: herd.id,
        headCount: 60,
        dailyCapacityHead: 12,
      },
      context,
    );
    expect(first.code).toBe('OK');
    expect(
      (first.data as { ignoredArgs: readonly string[] }).ignoredArgs,
    ).toContain('dailyCapacityHead');
    const second = manageLivestock(
      first.state,
      {
        action: 'processor_delivery',
        herdId: 'H-SECOND',
        headCount: 10,
      },
      context,
    );
    expect(second.code).toBe('NO_DELIVERY_SLOT');
    const queue = manageLivestock(
      second.state,
      { action: 'processor_queue' },
      context,
    );
    expect(
      (queue.data as { usedToday: number }).usedToday,
    ).toBeGreaterThanOrEqual(60);
  });
});

describe('apiary (HF-2, HF-5, HF-6, HF-9, HF-10, HF-13)', () => {
  function apiaryState(): FarmState {
    const base = buildStartingState(catalog);
    return {
      ...base,
      apiary: [
        {
          colony: {
            id: 'B-001',
            healthPct: 40,
            population: 10000,
            honeyKg: 20,
            miteLevel: 0.7,
          },
          valueCents: 10_000,
          placement: 'yard',
          placementFactor: 1,
          placementConfigured: true,
          beeFeedTicksRemaining: 10,
        },
      ],
    };
  }

  test('placement factor has one central default', () => {
    expect(apiaryPlacementFactor('near_bloom')).toBe(1.15);
    expect(apiaryPlacementFactor('near_bloom', 1.25)).toBe(1.25);
    expect(apiaryPlacementFactor('yard')).toBe(1);
  });

  test('apiary alerts surface colony risks', () => {
    const alerts = apiaryAlerts(apiaryState());
    const ids = alerts.map((alert) => alert.id);
    expect(ids).toContain('apiary:health:B-001');
    expect(ids).toContain('apiary:mite:B-001');
    expect(ids).toContain('apiary:feed:B-001');
  });

  test('plan_move satisfies the stand-plan gate for place', () => {
    const base = apiaryState();
    const withField: FarmState = {
      ...base,
      apiary: [
        {
          ...(base.apiary[0] as NonNullable<FarmState['apiary'][number]>),
          placementConfigured: false,
        },
      ],
      fields: base.fields.map((field, index) =>
        index === 0
          ? {
              ...field,
              cropStand: {
                ...(field.cropStand ?? {}),
                cropId: 'pumpkin',
              } as NonNullable<typeof field.cropStand>,
            }
          : field,
      ),
      apiaryContracts: [
        {
          id: 'POLL-1',
          yearIndex: 0,
          startDay: 1,
          endDay: 300,
          feeCentsPerHive: 5000,
          colonyIds: ['B-001'],
          acceptedYearIndex: 0,
          acceptedDay: 1,
          status: 'accepted',
        },
      ],
    };
    const planned = planHiveMove(withField, {
      action: 'plan_move',
      colonyId: 'B-001',
      contractId: 'POLL-1',
      forageTarget: withField.fields[0]?.id,
    });
    expect(planned?.code).toBe('OK');
    const placed = manageBeesPlace(
      planned?.state ?? withField,
      { colonyId: 'B-001', site: 'near_bloom' },
      context,
    );
    expect(placed.code).toBe('OK');
  });

  test('buyer standing is derived and read-only', () => {
    const state = apiaryState();
    const before = state.apiary;
    const standing = manageBees(state, { action: 'standing' }, context);
    expect(standing.code).toBe('OK');
    expect(standing.state.apiary).toEqual(before);
  });

  test('honey harvest persists grade onto the lot', () => {
    const state = apiaryState();
    const harvested = harvestApiaryHoney(state, context, {});
    if (harvested.code !== 'OK') return;
    const lot = harvested.state.inventory.find((item) =>
      item.id.startsWith('HNY-'),
    );
    expect(lot?.grade).toBeDefined();
    expect(harvested.data).toMatchObject({
      honeyGrade: expect.any(String),
      honeyGradeMultiplier: expect.any(Number),
    });
  });
});
