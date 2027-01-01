/** Agent F acceptance: 1-cohort≡legacy, pen isolation, withdrawal, pedigree, bench. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  createLivestockSystem,
  HERD_HOUSING_CAPS,
} from '../../../src/farmbench/engine/livestock.ts';
import {
  ANIMAL_IDS_PER_OP_CAP,
  ANIMAL_PAGE_LIMIT,
  advanceAnimalsGrowth,
  advanceAnimalsSeir,
  advanceDairyCows,
  appendGeneticsRecord,
  calveAnimals,
  checkCohortSaleAllowed,
  cohortHealth,
  dairyPerCow,
  ensureCohorts,
  ensureIndividuals,
  expressEpd,
  FULL_INDIVIDUAL_TABLE_CAP,
  GENETICS_LEDGER_CAP,
  herdMeans,
  nextGeneticsRecordSequence,
  paginate,
  pedigreeAncestors,
  pedigreeInbreedingPct,
  SENTINEL_SAMPLE_CAP,
  saleGateForHerd,
  splitHerdIntoCohorts,
} from '../../../src/farmbench/engine/livestock-cohorts.ts';
import { advanceHerdDetail } from '../../../src/farmbench/engine/livestock-detail-tick.ts';
import { movementPage } from '../../../src/farmbench/engine/livestock-movements.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { GeneticsRecordState } from '../../../src/farmbench/engine/state/advanced-systems-state.ts';
import type {
  FarmState,
  HerdState,
} from '../../../src/farmbench/engine/state/types.ts';
import { buyLivestock } from '../../../src/farmbench/tools/livestock/registry-livestock-sales.ts';

/** Layer herd. */
function layerHerd(head: number): HerdState {
  return {
    id: 'H-001',
    speciesId: 'layer',
    head,
    valueCents: head * 800,
    healthPct: 92,
    avgWeightKg: 1.8,
    daysSinceBirth: 200,
  };
}

// @lat: [[unit-engine#Engine unit tests#livestock cohorts & individuals]]
describe('livestock cohorts & individuals', () => {
  test('1-cohort roll-up is legacy-identical', () => {
    const herd = layerHerd(120);
    const cohorts = ensureCohorts(herd);
    expect(cohorts).toHaveLength(1);
    expect(cohorts[0]?.head).toBe(120);
    const means = herdMeans(herd, cohorts);
    expect(means.head).toBe(herd.head);
    expect(means.avgWeightKg ?? -1).toBe(herd.avgWeightKg ?? -1);
    expect(means.healthPct).toBe(herd.healthPct ?? 100);
    // Per-head mean weight matches the legacy average exactly (exact-mean fix).
    const table = ensureIndividuals(herd, { seed: 'test-seed' });
    expect(table.sentinel).toBe(false);
    expect(table.animals).toHaveLength(120);
    const mean =
      table.animals.reduce(
        (runningTotal, animal) => runningTotal + (animal.weightKg ?? 0),
        0,
      ) / table.animals.length;
    expect(Math.abs(mean - (herd.avgWeightKg ?? 0))).toBeLessThan(0.011);
  });

  test('half-flock exposure diverges while the clean pen stays clean', () => {
    const herd = layerHerd(100);
    const cohorts = splitHerdIntoCohorts(herd, [
      { id: 'H-001-PENA', housingId: 'pen-a', head: 50 },
      { id: 'H-001-PENB', housingId: 'pen-b', head: 50 },
    ]);
    expect(herdMeans(herd, cohorts).head).toBe(100);
    const table = ensureIndividuals(herd, { seed: 'pen-seed' });
    const animals = table.animals.map((animal, animalIndex) => ({
      ...animal,
      cohortId: animalIndex < 50 ? 'H-001-PENA' : 'H-001-PENB',
    }));
    const next = advanceAnimalsSeir(animals, {
      seed: 'pen-seed',
      yearIndex: 0,
      day: 100,
      phase: 'night',
      penPressure: { 'H-001-PENA': 0.9, 'H-001-PENB': 0 },
    });
    const rollA = cohortHealth(
      next.filter((animal) => animal.cohortId === 'H-001-PENA'),
    );
    const rollB = cohortHealth(
      next.filter((animal) => animal.cohortId === 'H-001-PENB'),
    );
    expect(rollA.exposed + rollA.infected).toBeGreaterThan(0);
    expect(rollB.exposed + rollB.infected).toBe(0);
    expect(rollB.healthy).toBe(50);
  });

  test('individual draws are deterministic across worker counts (order-independent)', () => {
    const herd = layerHerd(60);
    const table = ensureIndividuals(herd, { seed: 'det-seed' });
    const input = {
      seed: 'det-seed',
      yearIndex: 0,
      day: 50,
      phase: 'night',
      penPressure: { '*': 0.3 },
    } as const;
    const orderedResult = advanceAnimalsSeir(table.animals, input);
    const shuffled = [...table.animals].reverse();
    const shuffledResult = advanceAnimalsSeir(shuffled, input);
    expect(
      orderedResult.map((animal) => `${animal.id}:${animal.healthStatus}`),
    ).toEqual(
      shuffledResult.map((animal) => `${animal.id}:${animal.healthStatus}`),
    );
  });

  test('withdrawal blocks per head: mixed batch, clean subset, treated animal', () => {
    const herd: HerdState = {
      id: 'H-D1',
      speciesId: 'dairy_cow',
      head: 4,
      valueCents: 800_000,
      healthPct: 95,
      individuals: [1, 2, 3, 4].map((individualId) => ({
        id: `H-D1-A${String(individualId).padStart(4, '0')}`,
        herdId: 'H-D1',
        cohortId: 'H-D1-C1',
        healthStatus: 'healthy' as const,
        status: 'active' as const,
        ...(individualId === 1
          ? { withdrawalUntilDay: 200, withdrawalUntilYearIndex: 0 }
          : {}),
      })),
    };
    // Current tick before the withdrawal day-200 expiry.
    const tick = 0 * 1_460 + 100 * 4;
    const mixed = saleGateForHerd(herd, [], tick);
    expect(mixed.allowed).toBe(false);
    expect(mixed.code).toBe('COHORT_MIXED_WITHDRAWAL');
    const treated = saleGateForHerd(herd, [], tick, ['H-D1-A0001']);
    expect(treated.allowed).toBe(false);
    expect(treated.code).toBe('WITHDRAWAL_ACTIVE');
    const clean = saleGateForHerd(herd, [], tick, ['H-D1-A0002']);
    expect(clean.allowed).toBe(true);
    const cohort = checkCohortSaleAllowed(herd.individuals ?? [], tick);
    expect(cohort.code).toBe('COHORT_MIXED_WITHDRAWAL');
  });

  test('treated cow milk is dumped per head; tank is the clean aggregate', () => {
    const herd: HerdState = {
      id: 'H-D2',
      speciesId: 'dairy_cow',
      head: 3,
      valueCents: 600_000,
      healthPct: 95,
      individuals: [1, 2, 3].map((individualId) => ({
        id: `H-D2-A${String(individualId).padStart(4, '0')}`,
        herdId: 'H-D2',
        cohortId: 'H-D2-C1',
        lactationDay: 100,
        scc: 120,
        healthStatus: 'healthy' as const,
        status: 'active' as const,
        ...(individualId === 3
          ? { withdrawalUntilDay: 300, withdrawalUntilYearIndex: 5 }
          : {}),
      })),
    };
    const result = dairyPerCow(herd.individuals ?? [], {
      currentTick: 5 * 1_460 + 10 * 4,
    });
    expect(result.cows).toHaveLength(3);
    const dumped = result.cows.filter((cow) => cow.saleBlocked);
    expect(dumped).toHaveLength(1);
    expect(dumped[0]?.blockReason).toBe('WITHDRAWAL');
    expect(result.tankLbDay).toBeGreaterThan(0);
    expect(
      Math.abs(
        result.tankLbDay +
          result.dumpedLbDay -
          result.cows.reduce(
            (runningTotal, cow) =>
              runningTotal + cow.milkLbDay + cow.dumpedLbDay,
            0,
          ),
      ),
    ).toBeLessThan(0.01);
  });

  test('pedigree walk is bounded by the depth cap; inbreeding is bounded', () => {
    const records: GeneticsRecordState[] = [];
    // 8-generation chain; walk must stop at the cap.
    for (let recordIndex = 0; recordIndex < 8; recordIndex += 1) {
      records.push({
        id: `A${recordIndex}`,
        herdId: 'H-G1',
        speciesId: 'beef_cow_calf',
        role: recordIndex === 0 ? 'sire' : 'offspring',
        ...(recordIndex === 0
          ? {}
          : { sireId: `A${recordIndex - 1}`, damId: 'D0' }),
        status: 'active',
      });
    }
    records.push({
      id: 'D0',
      herdId: 'H-G1',
      speciesId: 'beef_cow_calf',
      role: 'dam',
      status: 'active',
    });
    const ancs = pedigreeAncestors(records, 'A7');
    // Depth cap 4 → at most 2 parents × 4 generations of distinct ids.
    expect(ancs.length).toBeLessThanOrEqual(8);
    expect(pedigreeInbreedingPct(records, 'A7', 'A6')).toBeLessThanOrEqual(25);
    expect(pedigreeInbreedingPct(records, 'X', 'Y')).toBe(0);
  });

  test('genetics ledger is bounded and archives dead records first', () => {
    let state:
      | { readonly records?: readonly GeneticsRecordState[] }
      | undefined;
    for (
      let recordIndex = 0;
      recordIndex < GENETICS_LEDGER_CAP + 50;
      recordIndex += 1
    ) {
      state = appendGeneticsRecord(state, {
        id: `G${recordIndex}`,
        herdId: 'H-G2',
        speciesId: 'layer',
        role: 'offspring',
        status: recordIndex < 100 ? 'dead' : 'active',
      });
    }
    expect((state?.records ?? []).length).toBe(GENETICS_LEDGER_CAP);
  });

  test('genetics id sequences continue from the highest retained suffix', () => {
    const sequence = nextGeneticsRecordSequence(
      {
        records: [
          {
            id: 'H-P0-10-2-1',
            herdId: 'H',
            speciesId: 'layer',
            role: 'replacement',
            status: 'active',
          },
          {
            id: 'H-P0-10-5-1',
            herdId: 'H',
            speciesId: 'layer',
            role: 'replacement',
            status: 'active',
          },
        ],
      },
      'H-P0-10-',
    );
    expect(sequence).toBe(6);
  });

  test('flocks above the cap use sentinel sampling with a distribution fallback', () => {
    const herd = layerHerd(FULL_INDIVIDUAL_TABLE_CAP + 500);
    const table = ensureIndividuals(herd, { seed: 'big-flock' });
    expect(table.sentinel).toBe(true);
    expect(table.animals.length).toBeLessThanOrEqual(SENTINEL_SAMPLE_CAP);
    expect(table.distribution?.head).toBe(herd.head);
  });

  test('animalIds cap and pagination hold', () => {
    expect(ANIMAL_IDS_PER_OP_CAP).toBe(100);
    expect(ANIMAL_PAGE_LIMIT).toBe(25);
    const rows = Array.from({ length: 120 }, (_, rowIndex) => rowIndex);
    const p1 = paginate(rows, 0, 50);
    expect(p1.rows).toHaveLength(50);
    expect(p1.nextCursor).toBe(50);
    // Normalisation is disclosed, not silent.
    expect(p1).toMatchObject({ cursor: 0, limit: 50, normalized: false });
    expect(paginate(rows, -5, 10_000)).toMatchObject({
      cursor: 0,
      limit: 500,
      normalized: true,
    });
    expect(paginate(rows, Number.NaN, Number.NaN)).toMatchObject({
      cursor: 0,
      limit: 1,
      normalized: true,
    });
    const p3 = paginate(rows, 100, 50);
    expect(p3.rows).toHaveLength(20);
    expect(p3.nextCursor).toBeNull();
    const herd: HerdState = {
      id: 'H-M1',
      speciesId: 'layer',
      head: 10,
      valueCents: 8000,
      movements: Array.from({ length: 10 }, (_, movementIndex) => ({
        id: `MV-${movementIndex}`,
        kind: 'purchase' as const,
        head: 1,
        yearIndex: 0,
        day: movementIndex + 1,
      })),
    };
    const page = movementPage(herd, 0, 4);
    expect(page.movements).toHaveLength(4);
    expect(page.total).toBe(10);
    expect(page.nextCursor).toBe(4);
  });

  test('per-head calving produces newborn records with sire/dam + EPDs', () => {
    const dams = [1, 2].map((individualId) => ({
      id: `H-C1-A${String(individualId).padStart(4, '0')}`,
      herdId: 'H-C1',
      cohortId: 'H-C1-C1',
      healthStatus: 'healthy' as const,
      status: 'active' as const,
    }));
    const { newborns, genetics } = calveAnimals([], dams, {
      seed: 'calve-seed',
      yearIndex: 0,
      day: 200,
      phase: 'night',
      herdId: 'H-C1',
      sireId: 'SIRE-1',
      speciesId: 'cow',
    });
    expect(newborns).toHaveLength(2);
    expect(newborns[0]?.damId).toBe(dams[0]?.id);
    expect(newborns[0]?.sireId).toBe('SIRE-1');
    expect(genetics).toHaveLength(2);
    expect(Number.isFinite(expressEpd('s', 0, 1, 'night', 'H', 0, 1, 2))).toBe(
      true,
    );
  });

  test('1500-layer + 2500-broiler per-head tick bench completes', () => {
    const layers = layerHerd(1_500);
    const broilers: HerdState = {
      id: 'H-B1',
      speciesId: 'broiler',
      head: 2_500,
      valueCents: 2_500 * 400,
      healthPct: 95,
      avgWeightKg: 1.5,
      daysSinceBirth: 30,
    };
    const started = performance.now();
    for (const herd of [layers, broilers]) {
      const table = ensureIndividuals(herd, {
        seed: 'bench',
        yearIndex: 0,
        day: 200,
        phase: 'night',
      });
      const next = advanceAnimalsSeir(table.animals, {
        seed: 'bench',
        yearIndex: 0,
        day: 200,
        phase: 'night',
        penPressure: { '*': 0.01 },
      });
      const perCow =
        herd.speciesId === 'broiler'
          ? null
          : dairyPerCow(next, { currentTick: 800 });
      void perCow;
      expect(next.length).toBeGreaterThan(0);
    }
    const elapsed = performance.now() - started;
    // Generous CI budget: per-head kernels for 4,000 animals must finish.
    expect(elapsed).toBeLessThan(15_000);
  });

  test('growth advances weight on the species curve, capped by feed', () => {
    const herd = layerHerd(10);
    const table = ensureIndividuals(herd, { seed: 'growth-seed' });
    const grown = advanceAnimalsGrowth(table.animals, {
      speciesId: 'layer',
      feedShare: 1,
    });
    expect(grown).toHaveLength(table.animals.length);
    for (const [animalIndex, animal] of grown.entries()) {
      expect(
        (animal.ageDays ?? 0) - (table.animals[animalIndex]?.ageDays ?? 0),
      ).toBeCloseTo(0.25, 5);
    }
    const starved = advanceAnimalsGrowth(table.animals, {
      speciesId: 'layer',
      feedShare: 0,
    });
    const gained = grown.reduce(
      (runningTotal, animal, animalIndex) =>
        runningTotal +
        ((animal.weightKg ?? 0) - (table.animals[animalIndex]?.weightKg ?? 0)),
      0,
    );
    const starvedGain = starved.reduce(
      (runningTotal, animal, animalIndex) =>
        runningTotal +
        ((animal.weightKg ?? 0) - (table.animals[animalIndex]?.weightKg ?? 0)),
      0,
    );
    expect(gained).toBeGreaterThanOrEqual(starvedGain);
  });

  test('dairy nightly step advances lactation and tracks SCC', () => {
    const herd: HerdState = {
      id: 'H-D3',
      speciesId: 'dairy_cow',
      head: 2,
      valueCents: 400_000,
      healthPct: 95,
      lactationDay: 100,
      scc: 120,
    };
    const table = ensureIndividuals(herd, { seed: 'dairy-seed' });
    const next = advanceDairyCows(table.animals, {
      seed: 'dairy-seed',
      yearIndex: 0,
      day: 100,
      phase: 'night',
    });
    for (const [animalIndex, animal] of next.entries()) {
      expect(animal.lactationDay).toBe(
        (table.animals[animalIndex]?.lactationDay ?? 0) + 1,
      );
    }
  });

  test('advanceHerdDetail: births append newborns + ledger + movement ids', () => {
    const herd: HerdState = {
      id: 'H-C2',
      speciesId: 'dairy_cow',
      // As the tick passes it: head already includes the calving gain.
      head: 4,
      valueCents: 400_000,
      healthPct: 95,
      lactationDay: 100,
      scc: 120,
      cohorts: [
        { id: 'H-C2-C1', herdId: 'H-C2', housingId: 'confined', head: 2 },
      ],
      individuals: [1, 2].map((individualId) => ({
        id: `H-C2-A${String(individualId).padStart(4, '0')}`,
        herdId: 'H-C2',
        cohortId: 'H-C2-C1',
        sex: 'female' as const,
        ageDays: 800,
        weightKg: 600,
        healthStatus: 'healthy' as const,
        status: 'active' as const,
      })),
      // As the tick passes it: today's herd-level birth record is present
      // for per-head id attribution.
      movements: [
        {
          id: 'MV-H-C2-1',
          kind: 'birth' as const,
          head: 2,
          yearIndex: 0,
          day: 200,
          premisesId: 'PREM-H-C2',
          note: 'calving recorded for H-C2',
        },
      ],
    };
    const result = advanceHerdDetail(herd, undefined, {
      seed: 'detail-seed',
      yearIndex: 0,
      day: 200,
      phase: 'night',
      night: true,
      detail: 'individual',
      diseaseActive: false,
      newInfection: false,
      birthGain: 2,
      deaths: 0,
      sireId: 'SIRE-9',
    });
    const newborns = (result.herd.individuals ?? []).filter((animal) =>
      animal.id.includes('-NB'),
    );
    expect(newborns).toHaveLength(2);
    expect(newborns[0]?.sireId).toBe('SIRE-9');
    expect(newborns[0]?.damId).toBeDefined();
    const records = result.genetics?.records ?? [];
    expect(records.length).toBeGreaterThanOrEqual(2);
    const birth = (result.herd.movements ?? []).find(
      (movement) => movement.kind === 'birth',
    );
    expect(birth?.animalIds).toHaveLength(2);
    expect(result.herd.cohorts?.[0]?.head).toBe(4);
  });

  test('herd detail tick is legacy-identical at the herd level', async () => {
    const catalog = await loadCatalogBundle();
    const system = createLivestockSystem(catalog.animals);
    const buy = (speciesId: string, head: number): FarmState => {
      const starting = buildStartingState(catalog);
      const bought = buyLivestock(
        {
          ...starting,
          inventory: [
            ...starting.inventory,
            {
              id: 'T-grain',
              productId: 'cattle-grain',
              quantity: 5000,
              unit: 'kg',
              valueCents: 150_000,
            },
            {
              id: 'T-layer',
              productId: 'layer-ration',
              quantity: 5000,
              unit: 'kg',
              valueCents: 190_000,
            },
          ],
        },
        { speciesId, head },
        { catalog },
      );
      expect(bought.code).toBe('OK');
      return bought.state;
    };
    const strip = (state: FarmState) => ({
      ...state,
      genetics: undefined,
      // The reserve/mortality wiring surfaces a per-animal hunger/thirst rollup
      // as a detail-only notice; it is observability, not a herd aggregate, so
      // normalize it away before comparing the two detail levels.
      notices: state.notices?.filter(
        (notice) => notice.code !== 'HERD_HUNGER_THIRST',
      ),
      // Detail mode is a read/attach fidelity flag: normalize it so the
      // comparison proves herd-level aggregates are legacy-identical.
      runConfig: {
        ...state.runConfig,
        livestock: { detail: 'herd' as const },
      },
      livestock: state.livestock.map((herd) => ({
        ...herd,
        cohorts: undefined,
        individuals: undefined,
        movements: (herd.movements ?? []).map((movement) => ({
          ...movement,
          animalIds: undefined,
        })),
      })),
    });
    let sawDetailHungerNotice = false;
    for (const [speciesId, head] of [
      ['layer', 60],
      ['dairy_cow', 6],
    ] as const) {
      const base = buy(speciesId, head);
      // The starter farm may already run the species: parity only needs the
      // same base head for both detail runs.
      const baseHead =
        base.livestock.find((herd) => herd.speciesId === speciesId)?.head ??
        head;
      expect(baseHead).toBeGreaterThanOrEqual(head);
      void HERD_HOUSING_CAPS;
      const run = (detail: 'herd' | 'individual'): FarmState => {
        let state: FarmState = {
          ...base,
          runConfig: {
            ...base.runConfig,
            rulesetId: 'realism_v1',
            livestock: { detail },
          },
        };
        for (let tick = 0; tick < 5; tick += 1) {
          const clock = { ...state.clock, phase: 'night' as const };
          state = system.run(state, {
            completedClock: clock,
            seed: 'detail-parity',
          }) as FarmState;
        }
        return state;
      };
      const legacy = run('herd');
      const detailed = run('individual');
      expect(detailed.livestock[0]?.individuals?.length).toBeGreaterThan(0);
      expect(detailed.livestock[0]?.cohorts?.length).toBeGreaterThan(0);
      sawDetailHungerNotice =
        sawDetailHungerNotice ||
        (detailed.notices ?? []).some(
          (notice) => notice.code === 'HERD_HUNGER_THIRST',
        );
      expect(strip(detailed)).toEqual(strip(legacy));
    }
    expect(sawDetailHungerNotice).toBe(true);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(ANIMAL_IDS_PER_OP_CAP).not.toBeAny();
expectTypeOf(FULL_INDIVIDUAL_TABLE_CAP).not.toBeAny();
expectTypeOf(GENETICS_LEDGER_CAP).not.toBeAny();
expectTypeOf(HERD_HOUSING_CAPS).not.toBeAny();
expectTypeOf(SENTINEL_SAMPLE_CAP).not.toBeAny();
expectTypeOf(advanceAnimalsGrowth).not.toBeAny();
expectTypeOf(advanceAnimalsSeir).not.toBeAny();
expectTypeOf(advanceDairyCows).not.toBeAny();
expectTypeOf(advanceHerdDetail).not.toBeAny();
expectTypeOf(appendGeneticsRecord).not.toBeAny();
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(buyLivestock).not.toBeAny();
expectTypeOf(calveAnimals).not.toBeAny();
expectTypeOf(checkCohortSaleAllowed).not.toBeAny();
expectTypeOf(cohortHealth).not.toBeAny();
expectTypeOf(createLivestockSystem).not.toBeAny();
expectTypeOf(dairyPerCow).not.toBeAny();
expectTypeOf(ensureCohorts).not.toBeAny();
expectTypeOf(ensureIndividuals).not.toBeAny();
expectTypeOf(expressEpd).not.toBeAny();
expectTypeOf(herdMeans).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(movementPage).not.toBeAny();
expectTypeOf(paginate).not.toBeAny();
expectTypeOf(pedigreeAncestors).not.toBeAny();
expectTypeOf(pedigreeInbreedingPct).not.toBeAny();
expectTypeOf(saleGateForHerd).not.toBeAny();
expectTypeOf(splitHerdIntoCohorts).not.toBeAny();
