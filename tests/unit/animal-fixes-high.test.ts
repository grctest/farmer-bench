/** High animal-readiness regressions: graded fish sales, range eggs, forbidden feed, cap gates and apiary caller-label defenses. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  FISH_CENTS_PER_LB,
  FISH_GRADE_MULTIPLIER,
  sellFish,
} from '../../src/farmbench/engine/animal-enterprises.ts';
import {
  contractBloomSpray,
  splitGate,
} from '../../src/farmbench/engine/apiary-gates.ts';
import { beekeeperFallout } from '../../src/farmbench/engine/apiary-quality.ts';
import { PHASES } from '../../src/farmbench/engine/clock.ts';
import { evaluateRation } from '../../src/farmbench/engine/livestock-ration.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { manageBees } from '../../src/farmbench/tools/livestock/registry-livestock.ts';
import {
  buyLivestock,
  eggHousingPremiumMultiplier,
  HERD_CAPACITY_CAPS,
} from '../../src/farmbench/tools/livestock/registry-livestock-sales.ts';

// @lat: [[unit#Unit test suite#animal-fixes-high]]
const catalog = await loadCatalogBundle();
const SEED = 'animal-fixes-high';

function withLot(grade: string): FarmState {
  const base = buildStartingState(catalog);
  const price = Math.round(
    FISH_CENTS_PER_LB * (FISH_GRADE_MULTIPLIER[grade] ?? 1),
  );
  return {
    ...base,
    inventory: [
      {
        id: `FISH-FIX-${grade}`,
        productId: 'fish',
        quantity: 10,
        unit: 'lb',
        valueCents: 10 * price,
        grade,
      },
    ],
  };
}

function established(): FarmState {
  const founded = manageBees(
    buildStartingState(catalog),
    { action: 'establish' },
    { catalog, seed: SEED },
  );
  if (founded.code !== 'OK') throw new Error('establish failed');
  return founded.state;
}

function atDay(state: FarmState, day: number): FarmState {
  return {
    ...state,
    clock: {
      ...state.clock,
      day,
      ticks: (day - 1) * PHASES.length,
    },
  };
}

describe('FP-02 — persisted fish grade reaches cash', () => {
  test('grade A pays the premium and grade C pays the discount', () => {
    const a = withLot('A');
    const c = withLot('C');
    const soldA = sellFish(a, 10, a.clock);
    const soldC = sellFish(c, 10, c.clock);
    if (!soldA.ok || !soldC.ok) throw new Error('fish sale refused');
    const aPrice = Math.round(
      FISH_CENTS_PER_LB * (FISH_GRADE_MULTIPLIER['A'] ?? 1),
    );
    const cPrice = Math.round(
      FISH_CENTS_PER_LB * (FISH_GRADE_MULTIPLIER['C'] ?? 1),
    );
    expect(soldA.revenueCents).toBeGreaterThanOrEqual(10 * aPrice);
    expect(soldC.revenueCents).toBeLessThanOrEqual(10 * cPrice);
    expect(soldA.revenueCents).toBeGreaterThan(soldC.revenueCents);
  });
});

describe('LH-01 — range egg premium comes from persisted housing', () => {
  test('a sited range flock earns 1.12 and a confined flock stays at 1', () => {
    const base = buildStartingState(catalog);
    const flock = (housing: 'range' | 'confined'): FarmState => ({
      ...base,
      housings: [
        ...(base.housings ?? []),
        {
          id: 'HSG-RANGE',
          kind: 'freerange',
          capacityHead: 1500,
          condition: 100,
        },
      ],
      livestock: [
        ...base.livestock.filter((herd) => herd.id !== 'H-LAYER-FIX'),
        {
          id: 'H-LAYER-FIX',
          speciesId: 'layer',
          head: 60,
          housing,
          healthPct: 100,
          valueCents: 100_000,
          ...(housing === 'range' ? { housingId: 'HSG-RANGE' } : {}),
        },
      ],
    });
    const range = flock('range');
    const confined = flock('confined');
    expect(
      eggHousingPremiumMultiplier(
        range,
        range.livestock.find((herd) => herd.id === 'H-LAYER-FIX'),
      ),
    ).toBeCloseTo(1.12, 5);
    expect(
      eggHousingPremiumMultiplier(
        confined,
        confined.livestock.find((herd) => herd.id === 'H-LAYER-FIX'),
      ),
    ).toBe(1);
    // An unsited range flag stays at confinement so the premium cannot be minted.
    const unsited: FarmState = {
      ...base,
      livestock: [
        ...base.livestock.filter((herd) => herd.id !== 'H-LAYER-FIX'),
        {
          id: 'H-LAYER-FIX',
          speciesId: 'layer',
          head: 60,
          housing: 'range',
          healthPct: 100,
          valueCents: 100_000,
        },
      ],
    };
    expect(
      eggHousingPremiumMultiplier(
        unsited,
        unsited.livestock.find((herd) => herd.id === 'H-LAYER-FIX'),
      ),
    ).toBe(1);
  });
});

describe('SH-01 — sheep forbidden mineral is a ration failure', () => {
  test('cattle mineral fails the sheep card but not the cattle card', () => {
    const safe = evaluateRation('sheep', ['hay', 'sheep-mineral']);
    const unsafe = evaluateRation('sheep', ['hay', 'mineral-mix']);
    expect(safe.complete).toBe(true);
    expect(unsafe.complete).toBe(false);
    expect(unsafe.forbidden ?? []).toContain('mineral-mix');
    expect(unsafe.code).toBe('FORBIDDEN_COMPONENT');
    expect(
      evaluateRation('beef_cow_calf', ['hay', 'mineral-mix']).complete,
    ).toBe(true);
  });
});

describe('SW-01 / BR-01 — buy-side capacity gates are unconditional', () => {
  test('a named facility cannot lift the species cap', () => {
    const cap = HERD_CAPACITY_CAPS['swine'] ?? 100;
    const first = buyLivestock(
      buildStartingState(catalog),
      {
        speciesId: 'swine',
        head: cap,
        facilityId: 'facility_swine_finisher_commercial',
      },
      { catalog, seed: SEED },
    );
    expect(first.code).toBe('OK');
    const second = buyLivestock(
      first.state,
      {
        speciesId: 'swine',
        head: 1,
        facilityId: 'facility_swine_finisher_commercial',
      },
      { catalog, seed: SEED },
    );
    expect(second.code).toBe('HOUSING_CAP_EXCEEDED');
    expect(second.state).toBe(first.state);
  });

  test('a sub-minimum broiler batch is refused', () => {
    const result = buyLivestock(
      buildStartingState(catalog),
      { species: 'broiler', head: 299 },
      { catalog, seed: SEED },
    );
    expect(result.code).toBe('BATCH_BELOW_MINIMUM');
    expect((result.data as { min?: number }).min).toBe(300);
  });
});

describe('HB-01 / HB-02 / HB-13 — apiary truth is persisted', () => {
  test('harvest ignores caller honey grades', () => {
    const base = established();
    const evening: FarmState = {
      ...base,
      clock: { ...base.clock, phase: 'evening' as const },
      apiary: base.apiary.map((entry) => ({
        ...entry,
        colony: { ...entry.colony, honeyKg: 2 },
        smokeTaintPct: 60,
      })),
    };
    const honest = manageBees(
      evening,
      { action: 'harvest' },
      { catalog, seed: SEED },
    );
    const forged = manageBees(
      evening,
      {
        action: 'harvest',
        moisturePct: 17,
        floralPurityPct: 98,
        smokeTaintPct: 0,
        crystallized: false,
      },
      { catalog, seed: SEED },
    );
    expect(honest.data).toMatchObject({ honeyGrade: 'processing' });
    expect(forged.data).toMatchObject({
      honeyGrade: 'processing',
      ignoredArgs: expect.arrayContaining([
        'moisturePct',
        'floralPurityPct',
        'smokeTaintPct',
        'crystallized',
      ]),
    });
  });

  test('published split readiness matches the engine gate', () => {
    const base = established();
    const entry = base.apiary[0];
    if (entry === undefined) throw new Error('no colony');
    const ready = splitGate(
      {
        ...entry,
        colony: { ...entry.colony, population: 12_000, healthPct: 90 },
        syrupReserveKg: 6,
      },
      base.clock.ticks,
    );
    expect(ready.ready).toBe(true);
    const unfed = splitGate({ ...entry, syrupReserveKg: 0 }, base.clock.ticks);
    expect(unfed.ready).toBe(false);
    const late = splitGate(
      { ...entry, syrupReserveKg: 6 },
      atDay(base, 355).clock.ticks,
    );
    expect(late.ready).toBe(false);
  });

  test('contract fee dock needs a persisted bloom spray', () => {
    const base = established();
    const contract = { yearIndex: 0, startDay: 100, endDay: 101 };
    const fieldId = base.fields[0]?.id ?? '';
    const clean = contractBloomSpray(base, fieldId, contract);
    expect(clean.bloomSpray).toBe(false);
    expect(
      beekeeperFallout({
        hivesAdjacent: true,
        bloomSpray: clean.bloomSpray,
        coordinated: false,
      }).feeDockShare,
    ).toBe(0);
    const sprayed = contractBloomSpray(
      {
        ...base,
        workOrders: [
          {
            id: 'WO-FIX-SPRAY',
            operation: 'spray',
            fieldId,
            status: 'complete',
            createdTick: 0,
            lastProgressTick: (100 - 1) * PHASES.length + 2,
            effectData: {
              kind: 'spray_field',
              productId: 'insecticide-generic',
            },
          } as unknown as FarmState['workOrders'][number],
        ],
      },
      fieldId,
      contract,
    );
    // A spray that never applied (still queued) is not a bloom breach, even
    // inside the rental window.
    const queued = contractBloomSpray(
      {
        ...base,
        workOrders: [
          {
            id: 'WO-FIX-QUEUED',
            operation: 'spray',
            fieldId,
            status: 'queued',
            createdTick: 0,
            lastProgressTick: (100 - 1) * PHASES.length + 2,
            effectData: {
              kind: 'spray_field',
              productId: 'insecticide-generic',
            },
          } as unknown as FarmState['workOrders'][number],
        ],
      },
      fieldId,
      contract,
    );
    expect(queued.bloomSpray).toBe(false);
    expect(sprayed).toMatchObject({
      bloomSpray: true,
      sprayOrderId: 'WO-FIX-SPRAY',
    });
    expect(
      beekeeperFallout({
        hivesAdjacent: true,
        bloomSpray: sprayed.bloomSpray,
        coordinated: false,
      }).feeDockShare,
    ).toBe(0.25);
  });
});
