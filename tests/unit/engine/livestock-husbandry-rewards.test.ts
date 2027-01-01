/** Livestock husbandry rewards: cheap or neglectful care is priced, diligent feeding, water, housing and breeding are rewarded. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createLivestockSystem } from '../../../src/farmbench/engine/livestock.ts';
import {
  beddingDryFor,
  herdDiscipline,
} from '../../../src/farmbench/engine/livestock-husbandry.ts';
import {
  CERTIFIED_ERGONOMIC_MITIGATION,
  DEFAULT_HEAT_RECOVERY_SHARE,
  evaluateRation,
  HEAT_BANDS,
  HEAT_FERTILITY_FLOOR,
  HEAT_INTAKE_FLOOR,
  heatFactorForHerd,
  heatFertilityFactor,
  heatIntakeFactor,
  heatRecoveryShareFor,
  isRationProduct,
  SPECIES_HEAT_RECOVERY_SHARE,
  SPECIES_RATIONS,
  THERMAL_LOAD_MULTIPLIER_MAX,
  THERMAL_MITIGATION_FACTOR,
  thermalBandsForDay,
  thermalLoadMultiplier,
} from '../../../src/farmbench/engine/livestock-ration.ts';
import { thermalReserveForHerd } from '../../../src/farmbench/engine/livestock-tick.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  HerdState,
} from '../../../src/farmbench/engine/state/types.ts';
import {
  dailyWeather,
  weatherForRunDay,
} from '../../../src/farmbench/engine/weather.ts';
import { manageLivestock } from '../../../src/farmbench/tools/livestock/registry-livestock.ts';
import { buyLivestock } from '../../../src/farmbench/tools/livestock/registry-livestock-sales.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();

/** With inventory. */
function withInventory(
  state: FarmState,
  productId: string,
  quantity: number,
  unit: string,
  valueCents: number,
  lotId = `T-${productId}`,
): FarmState {
  return {
    ...state,
    inventory: [
      ...state.inventory,
      { id: lotId, productId, quantity, unit, valueCents },
    ],
  };
}

/** Stocked. */
function stocked(state: FarmState): FarmState {
  let next = state;
  next = withInventory(next, 'cattle-grain', 500, 'kg', 15_000);
  next = withInventory(next, 'soy-meal', 500, 'kg', 27_500);
  next = withInventory(next, 'fodder-roots', 500, 'kg', 10_000);
  next = withInventory(next, 'mineral-mix', 100, 'kg', 20_000);
  next = withInventory(next, 'hay', 1000, 'kg', 18_000);
  next = withInventory(next, 'silage', 1000, 'kg', 6_000);
  next = withInventory(next, 'tmr-ration', 500, 'kg', 22_500);
  next = withInventory(next, 'layer-ration', 500, 'kg', 19_000);
  return next;
}

/** Buy species. */
function buySpecies(speciesId: string, head: number): FarmState {
  const initial = stocked(buildStartingState(catalog));
  const bought = buyLivestock(initial, { speciesId, head }, { catalog });
  expect(bought.code).toBe('OK');
  const herdId = (bought.data as { herdId: string }).herdId;
  const herd = bought.state.livestock.find((herd) => herd.id === herdId);
  expect(herd).toBeDefined();
  return bought.state;
}

/** Herd by species. */
function herdBySpecies(state: FarmState, speciesId: string): HerdState {
  const herd = state.livestock.find((herd) => herd.speciesId === speciesId);
  if (herd === undefined) throw new Error(`missing ${speciesId} herd`);
  return herd;
}

/** Feed. */
function feed(
  state: FarmState,
  herdId: string,
  lotId: string,
  quantityKg: number,
  extra: Record<string, unknown> = {},
): ReturnType<typeof manageLivestock> {
  return manageLivestock(
    state,
    { action: 'feed', herdId, inventoryLotId: lotId, quantityKg, ...extra },
    { catalog },
  );
}

/** Tick once. */
function tickOnce(state: FarmState, seed = 'chunk-e'): FarmState {
  const system = createLivestockSystem(catalog.animals);
  const clock = { ...state.clock, phase: 'night' as const };
  const next = system.run(state, { completedClock: clock, seed });
  return next as FarmState;
}

// @lat: [[unit-engine#Engine unit tests#complete rations price the forgotten input]]
describe('complete rations price the forgotten input', () => {
  test('swine fed grain alone stall while the full ration grows', () => {
    const base = buySpecies('swine', 10);
    const herd = herdBySpecies(base, 'swine');
    const grain = base.inventory.find(
      (lot) => lot.productId === 'cattle-grain',
    );
    const soy = base.inventory.find((lot) => lot.productId === 'soy-meal');
    const roots = base.inventory.find(
      (lot) => lot.productId === 'fodder-roots',
    );
    const mineral = base.inventory.find(
      (lot) => lot.productId === 'mineral-mix',
    );
    if (!grain || !soy || !roots || !mineral)
      throw new Error('missing feed lots');

    const incomplete = feed(base, herd.id, grain.id, 50, {
      components: ['cattle-grain'],
    });
    expect(incomplete.code).toBe('OK');
    expect(
      (incomplete.data as { rationComplete: boolean }).rationComplete,
    ).toBe(false);
    expect(
      (incomplete.data as { missingComponents: string[] }).missingComponents,
    ).toEqual(['soy-meal', 'fodder-roots', 'mineral-mix']);

    let completeState = base;
    for (const [lot, list] of [
      [grain, ['cattle-grain']],
      [soy, ['cattle-grain', 'soy-meal']],
      [roots, ['cattle-grain', 'soy-meal', 'fodder-roots']],
      [mineral, ['cattle-grain', 'soy-meal', 'fodder-roots', 'mineral-mix']],
    ] as const) {
      const fed = feed(completeState, herd.id, lot.id, 20, {
        components: [...list],
        transitionDays: 7,
      });
      expect(fed.code).toBe('OK');
      completeState = fed.state;
    }
    expect(
      (
        completeState.livestock.find(
          (matchingHerd) => matchingHerd.id === herd.id,
        )?.feedLot?.components ?? []
      ).length,
    ).toBe(4);

    const rich: FarmState = {
      ...completeState,
      livestock: completeState.livestock.map((candidateHerd) =>
        candidateHerd.id === herd.id
          ? {
              ...candidateHerd,
              avgWeightKg: 60,
              feedReserveKg: 400,
              feedReserveValueCents: 12_000,
              waterReserveL: 2000,
            }
          : candidateHerd,
      ),
    };
    const poor: FarmState = {
      ...incomplete.state,
      livestock: incomplete.state.livestock.map((candidateHerd) =>
        candidateHerd.id === herd.id
          ? {
              ...candidateHerd,
              avgWeightKg: 60,
              feedReserveKg: 400,
              feedReserveValueCents: 12_000,
              waterReserveL: 2000,
            }
          : candidateHerd,
      ),
    };
    const richAfter = tickOnce(rich);
    const poorAfter = tickOnce(poor);
    const richGain =
      (richAfter.livestock.find((matchingHerd) => matchingHerd.id === herd.id)
        ?.avgWeightKg ?? 0) - 60;
    const poorGain =
      (poorAfter.livestock.find((matchingHerd) => matchingHerd.id === herd.id)
        ?.avgWeightKg ?? 0) - 60;
    expect(richGain).toBeGreaterThan(0);
    expect(poorGain).toBeGreaterThanOrEqual(0);
    expect(richGain).toBeGreaterThan(poorGain * 1.5);
  });

  test('broiler phase missed stalls growth while the right phase grows', () => {
    const stockedBroilers = withInventory(
      withInventory(
        buySpecies('broiler', 300),
        'broiler-grower',
        500,
        'kg',
        20_000,
      ),
      'broiler-starter',
      500,
      'kg',
      20_000,
    );
    const base = stockedBroilers;
    const herd = herdBySpecies(base, 'broiler');
    const feedPhase = (state: FarmState, sku: string): FarmState => {
      const lot = state.inventory.find((lot) => lot.productId === sku);
      if (lot === undefined) throw new Error(`missing ${sku} lot`);
      const next = feed(state, herd.id, lot.id, 10, {
        components: [sku],
        transitionDays: 7,
        phase: sku.replace('broiler-', ''),
      }).state;
      return {
        ...next,
        livestock: next.livestock.map((candidateHerd) =>
          candidateHerd.id === herd.id
            ? {
                ...candidateHerd,
                daysSinceBirth: 30,
                avgWeightKg: 1.2,
                feedReserveKg: 200,
                feedReserveValueCents: 6_000,
                waterReserveL: 2000,
              }
            : candidateHerd,
        ),
      };
    };
    const onPhase = tickOnce(feedPhase(base, 'broiler-grower'));
    const missed = tickOnce(feedPhase(base, 'broiler-starter'));
    const gain = (state: FarmState): number =>
      (state.livestock.find((matchingHerd) => matchingHerd.id === herd.id)
        ?.avgWeightKg ?? 0) - 1.2;
    expect(gain(onPhase)).toBeGreaterThan(gain(missed));
  });

  test('dairy TMR incomplete halves the milk while the mixed ration pays', () => {
    const base = buySpecies('dairy_cow', 6);
    const herd = herdBySpecies(base, 'dairy_cow');
    const tmr = base.inventory.find((lot) => lot.productId === 'tmr-ration');
    const hay = base.inventory.find((lot) => lot.productId === 'hay');
    const silage = base.inventory.find((lot) => lot.productId === 'silage');
    if (!tmr || !hay || !silage) throw new Error('missing feed lots');
    const ready = (state: FarmState): FarmState => ({
      ...state,
      livestock: state.livestock.map((candidateHerd) =>
        candidateHerd.id === herd.id
          ? {
              ...candidateHerd,
              lactationDay: 100,
              scc: 100,
              mastitis: 0,
              feedReserveKg: 500,
              feedReserveValueCents: 15_000,
              waterReserveL: 5000,
            }
          : candidateHerd,
      ),
    });
    const full = ready(
      feed(base, herd.id, tmr.id, 100, { components: ['tmr-ration'] }).state,
    );
    let partial = feed(base, herd.id, hay.id, 50, {
      components: ['hay'],
      transitionDays: 7,
    }).state;
    partial = feed(partial, herd.id, silage.id, 50, {
      components: ['hay', 'silage'],
      transitionDays: 7,
    }).state;
    const fullMilk = tickOnce(ready(full)).livestock.find(
      (candidateHerd) => candidateHerd.id === herd.id,
    )?.productUnits;
    const partialMilk = tickOnce(ready(partial)).livestock.find(
      (candidateHerd) => candidateHerd.id === herd.id,
    )?.productUnits;
    expect(fullMilk).toBeGreaterThan(partialMilk ?? 0);
  });
});

// @lat: [[unit-engine#Engine unit tests#ration cards stay sheep-safe by construction]]
describe('ration cards stay sheep-safe by construction', () => {
  test('sheep list the copper-free mineral and still exclude the cattle bag', () => {
    const sheep = catalog.animals.animals.find(
      (candidate) => candidate.id === 'sheep',
    );
    // T6 happy path: the copper-free sheep bag is allow-listed four ways
    // (feed.json SKU, animals.json feed[], RATION_PRODUCTS, ration card).
    expect(
      catalog.products.products.some(
        (product) => product.id === 'sheep-mineral',
      ),
    ).toBe(true);
    expect(sheep?.feed).toContain('sheep-mineral');
    expect(isRationProduct('sheep-mineral')).toBe(true);
    expect(SPECIES_RATIONS['sheep']?.required).toContain('sheep-mineral');
    // The cattle bag stays forbidden: it poisons sheep on the minerals path.
    expect(sheep?.feed).not.toContain('mineral-mix');
    expect(SPECIES_RATIONS['sheep']?.forbidden).toContain('mineral-mix');
    expect(evaluateRation('sheep', ['hay', 'sheep-mineral']).complete).toBe(
      true,
    );
  });

  test('swine ration card is base plus protein plus roots plus mineral', () => {
    expect(SPECIES_RATIONS['swine']?.required).toEqual([
      'cattle-grain',
      'soy-meal',
      'fodder-roots',
      'mineral-mix',
    ]);
  });
});

// @lat: [[unit-engine#Engine unit tests#feed hazards and switches have health consequences]]
describe('feed hazards and switches have health consequences', () => {
  test('moldy feed is priced: health down and dairy milk dumped', () => {
    const base = buySpecies('dairy_cow', 6);
    const herd = herdBySpecies(base, 'dairy_cow');
    const tmr = base.inventory.find((lot) => lot.productId === 'tmr-ration');
    if (!tmr) throw new Error('missing tmr lot');
    const withMilk: FarmState = {
      ...base,
      livestock: base.livestock.map((candidateHerd) =>
        candidateHerd.id === herd.id
          ? { ...candidateHerd, healthPct: 90, productUnits: 40 }
          : candidateHerd,
      ),
    };
    const fed = feed(withMilk, herd.id, tmr.id, 50, { moldRisk: 'moldy' });
    expect(fed.code).toBe('OK');
    expect((fed.data as { feedHazardCode: string }).feedHazardCode).toBe(
      'MYCOTOXIN_RISK',
    );
    const after = fed.state.livestock.find(
      (matchingHerd) => matchingHerd.id === herd.id,
    );
    expect(after?.healthPct).toBeLessThan(90);
    expect(after?.productUnits).toBe(0);
  });

  test('abrupt switches settle with time; a caller transitionDays claim is ignored', () => {
    const base = buySpecies('beef_cow_calf', 6);
    const herd = herdBySpecies(base, 'beef_cow_calf');
    const hay = base.inventory.find((lot) => lot.productId === 'hay');
    const grain = base.inventory.find(
      (lot) => lot.productId === 'cattle-grain',
    );
    if (!hay || !grain) throw new Error('missing feed lots');
    let next = feed(base, herd.id, hay.id, 50, {
      components: ['hay', 'mineral-mix'],
      rationId: 'winter',
    }).state;
    const abrupt = feed(next, herd.id, grain.id, 50, {
      components: ['cattle-grain', 'hay', 'mineral-mix'],
      rationId: 'summer',
    });
    expect(abrupt.code).toBe('OK');
    expect((abrupt.data as { feedHazardCode: string }).feedHazardCode).toBe(
      'ACIDOSIS_RISK',
    );
    const afterAbrupt = tickOnce(abrupt.state);
    expect(
      afterAbrupt.notices.some(
        (notice) => notice.code === 'HUSBANDRY_DISCIPLINE',
      ),
    ).toBe(true);

    next = feed(base, herd.id, hay.id, 50, {
      components: ['hay', 'mineral-mix'],
      rationId: 'winter',
    }).state;
    const gradual = feed(next, herd.id, grain.id, 50, {
      components: ['cattle-grain', 'hay', 'mineral-mix'],
      rationId: 'summer',
      transitionDays: 7,
    });
    expect(gradual.code).toBe('OK');
    expect(
      (gradual.data as { ignoredArgs?: string[] }).ignoredArgs ?? [],
    ).toContain('transitionDays');
    const afterGradual = tickOnce(gradual.state);
    expect(
      afterGradual.notices.some(
        (notice) => notice.code === 'HUSBANDRY_DISCIPLINE',
      ),
    ).toBe(true);
  });

  test('cattle mineral fed to sheep books the dose and poisons on a curve', () => {
    const base = buySpecies('sheep', 10);
    const herd = herdBySpecies(base, 'sheep');
    const beforeHealth = herd.healthPct ?? 100;
    const withLot: FarmState = {
      ...base,
      inventory: [
        ...base.inventory,
        {
          id: 'T-mineral',
          productId: 'mineral-mix',
          quantity: 10,
          unit: 'kg',
          valueCents: 2000,
        },
      ],
    };
    const supplemented = manageLivestock(
      withLot,
      {
        action: 'minerals',
        herdId: herd.id,
        inventoryLotId: 'T-mineral',
        quantityKg: 4,
      },
      { catalog },
    );
    // Committable, not refused: the dose books with an outcome tag.
    expect(supplemented.code).toBe('OK');
    const data = supplemented.data as {
      outcome: string;
      warning: string;
      deathsHead: number;
      vetCostCents: number;
      doseMgPerHead: number;
      severity: number;
    };
    expect(data.outcome).toBe('COPPER_TOXICITY');
    expect(data.warning).toContain('copper-free sheep mineral');
    expect(data.doseMgPerHead).toBeGreaterThan(0);
    expect(data.severity).toBeGreaterThan(0);
    // Lot consumed and deficiency cleared (he did feed them).
    expect(
      supplemented.state.inventory.find((lot) => lot.id === 'T-mineral'),
    ).toMatchObject({ quantity: 6 });
    const after = supplemented.state.livestock.find(
      (matchingHerd) => matchingHerd.id === herd.id,
    );
    expect(after?.minerals?.deficiencyFlags).toEqual([]);
    // Lethal beats the old flat dock: deaths plus a vet bill, and the
    // health crash exceeds the old −4 refusal penalty.
    expect(data.deathsHead).toBeGreaterThan(0);
    expect(after?.head).toBe(herd.head - data.deathsHead);
    expect(data.vetCostCents).toBeGreaterThan(0);
    expect(beforeHealth - (after?.healthPct ?? beforeHealth)).toBeGreaterThan(
      4,
    );
  });
});

// @lat: [[unit-engine#Engine unit tests#water sizing and freeze discipline]]
describe('water sizing and freeze discipline', () => {
  test('undersized troughs discount drinkability; sized troughs persist', () => {
    const base = buySpecies('sheep', 60);
    const herd = herdBySpecies(base, 'sheep');
    const small = manageLivestock(
      base,
      {
        action: 'water',
        herdId: herd.id,
        waterAction: 'fill',
        quantityL: 500,
        troughSpaces: 1,
        flowLpm: 0.5,
      },
      { catalog },
    );
    expect(small.code).toBe('WATER_UNDERSIZED');
    expect(
      small.state.livestock.find((matchingHerd) => matchingHerd.id === herd.id)
        ?.waterQuality?.qualityScore,
    ).toBeLessThan(1);

    const sized = manageLivestock(
      base,
      {
        action: 'water',
        herdId: herd.id,
        waterAction: 'fill',
        quantityL: 500,
        troughSpaces: 3,
        flowLpm: 3,
      },
      { catalog },
    );
    expect(sized.code).toBe('OK');
    expect(
      sized.state.livestock.find((matchingHerd) => matchingHerd.id === herd.id)
        ?.waterQuality,
    ).toMatchObject({ troughSpaces: 3, flowLpm: 3 });
  });

  test('unheated water freezes production in a cold snap; heated holds', () => {
    let coldDay = 1;
    for (let day = 1; day <= 365; day += 1) {
      if (dailyWeather('chunk-e-freeze', day).tMinC <= -5) {
        coldDay = day;
        break;
      }
    }
    const clock = {
      yearIndex: 0,
      day: coldDay,
      phase: 'night' as const,
      ticks: 1,
    };
    const mk = (heated: boolean): FarmState => {
      const base = buySpecies('layer', 60);
      const herd = herdBySpecies(base, 'layer');
      return {
        ...base,
        clock,
        livestock: base.livestock.map((candidateHerd) =>
          candidateHerd.id === herd.id
            ? {
                ...candidateHerd,
                feedReserveKg: 500,
                feedReserveValueCents: 19_000,
                waterReserveL: 8,
                waterQuality: {
                  qualityScore: 1,
                  frozenFraction: 0,
                  heated,
                  testedYearIndex: 0,
                  testedDay: coldDay,
                },
              }
            : candidateHerd,
        ),
      };
    };
    const system = createLivestockSystem(catalog.animals);
    const frozen = system.run(mk(false), {
      completedClock: clock,
      seed: 'chunk-e-freeze',
    }) as FarmState;
    const heated = system.run(mk(true), {
      completedClock: clock,
      seed: 'chunk-e-freeze',
    }) as FarmState;
    const frozenEggs = frozen.livestock.find(
      (herd) => herd.speciesId === 'layer',
    )?.productUnits;
    const heatedEggs = heated.livestock.find(
      (herd) => herd.speciesId === 'layer',
    )?.productUnits;
    expect(heatedEggs).toBeGreaterThan(frozenEggs ?? 0);
  });
});

// @lat: [[unit-engine#Engine unit tests#thermal micro-environments]]
describe('thermal micro-environments', () => {
  test('cold brooders smother chicks; correct brooders hold the batch', () => {
    const setup = (tempC: number): FarmState => {
      const base = buySpecies('broiler', 300);
      const herd = herdBySpecies(base, 'broiler');
      const micro = manageLivestock(
        base,
        { action: 'microclimate', herdId: herd.id, brooderTempC: tempC },
        { catalog },
      );
      expect(micro.code).toBe('OK');
      return {
        ...micro.state,
        livestock: micro.state.livestock.map((candidateHerd) =>
          candidateHerd.id === herd.id
            ? {
                ...candidateHerd,
                daysSinceBirth: 5,
                shelterKind: 'barn' as const,
                feedReserveKg: 200,
                feedReserveValueCents: 6_000,
                waterReserveL: 1000,
              }
            : candidateHerd,
        ),
      };
    };
    const cold = tickOnce(setup(24));
    const right = tickOnce(setup(33));
    const coldHead = cold.livestock.find(
      (herd) => herd.speciesId === 'broiler',
    )?.head;
    const rightHead = right.livestock.find(
      (herd) => herd.speciesId === 'broiler',
    )?.head;
    expect(coldHead).toBeLessThan(300);
    expect(rightHead ?? 0).toBeGreaterThan(coldHead ?? 0);
    expect(rightHead ?? 0).toBeGreaterThan(290);
    expect(
      cold.notices.some((notice) => notice.code === 'HUSBANDRY_DISCIPLINE'),
    ).toBe(true);
  });

  test('predator proofing holds off the fox raid', () => {
    const setup = (proofed: boolean): FarmState => {
      const initial = stocked(buildStartingState(catalog));
      const ranged: FarmState = {
        ...initial,
        livestock: initial.livestock.map((herd) =>
          herd.id === 'H-001'
            ? {
                ...herd,
                head: 100,
                housing: 'range' as const,
                feedReserveKg: 500,
                feedReserveValueCents: 19_000,
                waterReserveL: 1000,
              }
            : herd,
        ),
      };
      const micro = manageLivestock(
        ranged,
        { action: 'microclimate', herdId: 'H-001', predatorProofed: proofed },
        { catalog },
      );
      expect(micro.code).toBe('OK');
      const clock = micro.state.clock;
      return {
        ...micro.state,
        events: [
          {
            id: 'EV-FOX',
            eventId: 'fox_raid',
            name: 'fox_raid',
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            startTick: clock.ticks,
            expiresAtTick: clock.ticks + 100,
            severity: 'medium' as const,
            affectedSystems: [],
          },
        ],
      };
    };
    const proofed = tickOnce(setup(true), 'chunk-e-fox');
    const exposed = tickOnce(setup(false), 'chunk-e-fox');
    const proofedHead = proofed.livestock.find(
      (herd) => herd.speciesId === 'layer',
    )?.head;
    const exposedHead = exposed.livestock.find(
      (herd) => herd.speciesId === 'layer',
    )?.head;
    expect(exposedHead).toBeLessThan(100);
    expect(proofedHead).toBe(100);
  });

  test('bedding dry window agrees across discipline and status reads', () => {
    const seed = 'bedding-window';
    let day = 12;
    for (let candidate = 12; candidate <= 365; candidate += 1) {
      const wx = weatherForRunDay({ seed, yearIndex: 0, day: candidate });
      if (wx.tMinC <= -5 && wx.precipMm >= 2) {
        day = candidate;
        break;
      }
    }
    const base = buySpecies('sheep', 20);
    const herd = herdBySpecies(base, 'sheep');
    const setup = (age: number): FarmState => ({
      ...base,
      clock: { ...base.clock, yearIndex: 0, day, phase: 'night' },
      livestock: base.livestock.map((candidate) =>
        candidate.id === herd.id
          ? {
              ...candidate,
              head: 20,
              newbornHead: 20,
              daysSinceBirth: 2,
              shelterKind: 'open' as const,
              care: {
                recentTasks: [],
                lastBeddingYearIndex: 0,
                lastBeddingDay: day - age,
              },
            }
          : candidate,
      ),
    });
    const discipline = (age: number) =>
      herdDiscipline(herdBySpecies(setup(age), 'sheep'), {
        seed,
        day,
        yearIndex: 0,
        phase: 'night',
        night: true,
        clockOrdinal: day,
      });
    expect(beddingDryFor(herdBySpecies(setup(5), 'sheep'), day)).toBe(true);
    expect(beddingDryFor(herdBySpecies(setup(9), 'sheep'), day)).toBe(false);
    expect(discipline(5).gainMultiplier).toBe(discipline(1).gainMultiplier);
    expect(discipline(9).gainMultiplier).toBeLessThan(
      discipline(5).gainMultiplier,
    );
    const tool = findTool('get_herd_status');
    if (tool === undefined) throw new Error('missing get_herd_status');
    const statusDry = (age: number): boolean | null => {
      const result = tool.invoke(setup(age), {}, { catalog, seed });
      const rows = (result.data as { herds: Record<string, unknown>[] }).herds;
      const row = rows.find((candidate) => candidate['herdId'] === herd.id);
      if (row === undefined) throw new Error('no herd row');
      return (row['newborn'] as { beddingDry: boolean | null }).beddingDry;
    };
    expect(statusDry(5)).toBe(true);
    expect(statusDry(9)).toBe(false);
  });

  test('cold-wet losses stay inside the newborn cohort', () => {
    const seed = 'bedding-window';
    let day = 12;
    for (let candidate = 12; candidate <= 365; candidate += 1) {
      const wx = weatherForRunDay({ seed, yearIndex: 0, day: candidate });
      if (wx.tMinC <= -5 && wx.precipMm >= 2) {
        day = candidate;
        break;
      }
    }
    const base = buySpecies('sheep', 20);
    const herd = herdBySpecies(base, 'sheep');
    const input = {
      seed,
      day,
      yearIndex: 0,
      phase: 'night',
      night: true,
      clockOrdinal: day,
    };
    const common = {
      ...herd,
      head: 100,
      daysSinceBirth: 2,
      shelterKind: 'open' as const,
      care: {
        recentTasks: [],
        lastBeddingYearIndex: -1,
        lastBeddingDay: day,
      },
    };
    const tracked = herdDiscipline({ ...common, newbornHead: 10 }, input);
    const untracked = herdDiscipline(common, input);
    expect(tracked.headLost).toBeGreaterThan(0);
    expect(tracked.headLost).toBeLessThanOrEqual(10);
    expect(untracked.headLost).toBeGreaterThan(0);
    expect(untracked.headLost).toBeLessThanOrEqual(1);
  });
});

// @lat: [[unit-engine#Engine unit tests#thermal micro-environments]]
describe('canonical thermal bands and mitigation factors', () => {
  test('one heat table drives intake, fertility, recovery and load bands', () => {
    expect(HEAT_BANDS.intakeOnsetC).toBe(32);
    expect(HEAT_BANDS.healthOnsetC).toBe(HEAT_BANDS.intakeOnsetC);
    expect(HEAT_BANDS.mortalityOnsetC).toBe(35);
    expect(HEAT_INTAKE_FLOOR).toBe(0.7);
    expect(HEAT_FERTILITY_FLOOR).toBe(0.5);
    expect(heatIntakeFactor(HEAT_BANDS.intakeOnsetC - 1)).toBe(1);
    expect(heatIntakeFactor(HEAT_BANDS.intakeFloorC)).toBe(HEAT_INTAKE_FLOOR);
    expect(heatFertilityFactor(HEAT_BANDS.fertilityOnsetC)).toBe(1);
    expect(heatFertilityFactor(HEAT_BANDS.fertilityFloorC)).toBe(
      HEAT_FERTILITY_FLOOR,
    );
    expect(heatRecoveryShareFor('sheep')).toBe(
      SPECIES_HEAT_RECOVERY_SHARE['sheep'] ?? Number.NaN,
    );
    expect(heatRecoveryShareFor('unknown-species')).toBe(
      DEFAULT_HEAT_RECOVERY_SHARE,
    );
    expect(thermalLoadMultiplier(1)).toBe(1);
    expect(thermalLoadMultiplier(1 / THERMAL_MITIGATION_FACTOR)).toBe(
      THERMAL_MITIGATION_FACTOR,
    );
    expect(thermalLoadMultiplier(HEAT_INTAKE_FLOOR)).toBe(
      THERMAL_LOAD_MULTIPLIER_MAX,
    );
    expect(thermalLoadMultiplier(Number.NaN)).toBe(1);
  });

  test('one certified mitigation value is canonical at 0.75', () => {
    expect(CERTIFIED_ERGONOMIC_MITIGATION).toBe(0.75);
    expect(CERTIFIED_ERGONOMIC_MITIGATION).toBe(THERMAL_MITIGATION_FACTOR);
  });

  test('tick and husbandry agree on the heat factor for gain, yield and mortality', () => {
    const seed = 'chunk-e-canonical';
    const day = 95;
    const base = buySpecies('beef_cow_calf', 10);
    const herd = herdBySpecies(base, 'beef_cow_calf');
    const runWx = weatherForRunDay({ seed, yearIndex: 0, day });
    expect(runWx.tMaxC).toBeGreaterThanOrEqual(HEAT_BANDS.mortalityOnsetC);
    const expected = heatFactorForHerd({
      speciesId: herd.speciesId,
      tMaxC: runWx.tMaxC,
      relativeHumidityPct: runWx.relativeHumidityPct,
      densityRatio: herd.head / 100,
      waterAvailable: true,
    });
    expect(expected.factor).toBeLessThan(1);
    const discipline = herdDiscipline(herd, {
      seed,
      day,
      yearIndex: 0,
      phase: 'night',
      night: true,
      clockOrdinal: day,
    });
    expect(discipline.gainMultiplier).toBe(expected.factor);
    expect(discipline.yieldMultiplier).toBe(expected.factor);
    const bands = thermalBandsForDay(() => runWx);
    const reserve = thermalReserveForHerd(
      herd,
      runWx,
      herd.head,
      true,
      [],
      { ...base.clock, day, phase: 'night' },
      false,
    );
    const load = thermalLoadMultiplier(expected.factor);
    expect(reserve.thermalFactor).toBe(expected.factor);
    expect(reserve.thermalHealthPenalty).toBeCloseTo(
      bands.thermalHealthPenalty * load,
      3,
    );
    expect(reserve.thermalMortality).toBeCloseTo(
      bands.thermalMortality * load,
      5,
    );
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(SPECIES_RATIONS).not.toBeAny();
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(buyLivestock).not.toBeAny();
expectTypeOf(createLivestockSystem).not.toBeAny();
expectTypeOf(dailyWeather).not.toBeAny();
expectTypeOf(evaluateRation).not.toBeAny();
expectTypeOf(isRationProduct).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(manageLivestock).not.toBeAny();
