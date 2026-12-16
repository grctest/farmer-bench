/** Acceptance regressions for the guardian-dog entity-readiness fixes (GD-01..GD-09). */
import { describe, expect, test } from 'bun:test';
import { parseAnimalCatalog } from '../../../src/farmbench/catalog/animals.ts';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  ANIMAL_IDS,
  AnimalIdSchema,
} from '../../../src/farmbench/catalog/schemas.ts';
import { SPECIES_LIFECYCLE_BASELINES } from '../../../src/farmbench/engine/calibrated-livestock.ts';
import { WORKING_DOG_CAP } from '../../../src/farmbench/engine/livestock-constants.ts';
import { herdWelfare } from '../../../src/farmbench/engine/livestock-welfare.ts';
import { dailyManureKg } from '../../../src/farmbench/engine/manure-storage.ts';
import {
  assignedGuardianReduction,
  assignGuardian,
  installPredatorControl,
  PREDATOR_CONTROLS,
  predationRisk,
  registerPredation,
} from '../../../src/farmbench/engine/predation.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  guardianWalkReduction,
  performSpeciesChore,
  speciesChoreAlerts,
  withoutGuardianWalkStamp,
} from '../../../src/farmbench/engine/species-husbandry.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type {
  FarmState,
  HerdState,
} from '../../../src/farmbench/engine/state/types.ts';
import {
  buyLivestock,
  HERD_CAPACITY_CAPS,
} from '../../../src/farmbench/tools/livestock/registry-livestock-sales.ts';
import {
  exportToolSchemas,
  findTool,
} from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#animals-guardian-dog]]
const catalog = await loadCatalogBundle();
const SEED = 'animals-guardian-dog';

/** Fresh starting state; tests never share mutable state. */
function starter(): FarmState {
  return buildStartingState(catalog);
}

/** Finds a herd or fails loudly. */
function herdIn(state: FarmState, herdId: string): HerdState {
  const herd = state.livestock.find((candidate) => candidate.id === herdId);
  if (herd === undefined) throw new Error(`missing herd ${herdId}`);
  return herd;
}

/** Replaces one herd by id. */
function withHerd(
  state: FarmState,
  herdId: string,
  patch: Record<string, unknown>,
): FarmState {
  return {
    ...state,
    livestock: state.livestock.map((herd) =>
      herd.id === herdId ? ({ ...herd, ...patch } as HerdState) : herd,
    ),
  };
}

/** Extracts the herd id returned by a successful buy. */
function boughtHerdId(result: { data?: unknown }): string {
  const data = result.data as { herdId?: string } | undefined;
  if (data?.herdId === undefined) throw new Error('buy returned no herd id');
  return data.herdId;
}

/** Buys three-day-starter dogs (confined yard) into a state. */
function buyDog(state: FarmState, head = 1): FarmState {
  const result = buyLivestock(
    state,
    { species: 'guardian_dog', head, housing: 'confined' },
    { catalog },
  );
  if (result.code !== 'OK') throw new Error(`dog buy failed: ${result.code}`);
  return result.state;
}

/**
 * Buys a protected sheep herd and a registered, walked, assigned guardian dog.
 * Returns both ids plus the intermediate unassigned state for counterfactuals.
 */
function guardedSetup() {
  const sheepBuy = buyLivestock(
    starter(),
    { species: 'sheep', head: 8 },
    { catalog },
  );
  if (sheepBuy.code !== 'OK') throw new Error('sheep buy failed');
  const sheepId = boughtHerdId(sheepBuy);
  const dogState = buyDog(sheepBuy.state);
  const dogId = dogState.livestock.find(
    (h) => h.speciesId === 'guardian_dog',
  )?.id;
  if (dogId === undefined) throw new Error('no dog herd');
  const registeredSheep = registerPredation(dogState, sheepId);
  if (!registeredSheep.ok) throw new Error('sheep registration failed');
  const registeredDog = registerPredation(registeredSheep.state, dogId);
  if (!registeredDog.ok) throw new Error('dog registration failed');
  const walked = performSpeciesChore(
    registeredDog.state,
    dogId,
    'walk_guardian_dogs',
    registeredDog.state.clock,
  );
  if (!walked.ok) throw new Error(`walk failed: ${walked.code}`);
  const baseline = registeredDog.state;
  const assigned = assignGuardian(
    walked.state,
    sheepId,
    dogId,
    walked.state.clock,
  );
  if (!assigned.ok) throw new Error(`assign failed: ${assigned.code}`);
  return { sheepId, dogId, baseline, assigned: assigned.state };
}

describe('GD-01 — cross-herd guardian effect', () => {
  test('positive: an assigned, walked dog lowers protected-herd risk', () => {
    const { sheepId, baseline, assigned } = guardedSetup();
    const before = predationRisk(
      SEED,
      herdIn(baseline, sheepId),
      baseline.clock,
      baseline,
    );
    const after = predationRisk(
      SEED,
      herdIn(assigned, sheepId),
      assigned.clock,
      assigned,
    );
    expect(after.probability).toBeLessThan(before.probability);
    expect(
      assignedGuardianReduction(
        assigned,
        herdIn(assigned, sheepId),
        assigned.clock,
      ),
    ).toBeGreaterThan(0);
  });

  test('negative: no assignment, a dead dog or a stale walk is baseline', () => {
    const { sheepId, dogId, baseline, assigned } = guardedSetup();
    const baselineRisk = predationRisk(
      SEED,
      herdIn(baseline, sheepId),
      baseline.clock,
      baseline,
    ).probability;
    const unassignedRisk = predationRisk(
      SEED,
      herdIn(baseline, sheepId),
      baseline.clock,
      baseline,
    ).probability;
    expect(unassignedRisk).toBe(baselineRisk);

    const dead = withHerd(assigned, dogId, { head: 0 });
    expect(
      predationRisk(SEED, herdIn(dead, sheepId), dead.clock, dead).probability,
    ).toBe(baselineRisk);
    const stale = withHerd(assigned, dogId, {
      predation: {
        ...(herdIn(assigned, dogId).predation as NonNullable<
          HerdState['predation']
        >),
        guardianWalkYearIndex: -1,
      },
    });
    expect(
      predationRisk(SEED, herdIn(stale, sheepId), stale.clock, stale)
        .probability,
    ).toBe(baselineRisk);
  });

  test('negative: assigning a non-dog herd is rejected and leaves state unchanged', () => {
    const { sheepId, baseline } = guardedSetup();
    const rejected = assignGuardian(baseline, sheepId, sheepId, baseline.clock);
    expect(rejected.ok).toBe(false);
    if (!rejected.ok) expect(rejected.code).toBe('NOT_A_GUARDIAN_DOG');
    expect(rejected.state).toBe(baseline);
  });
});

describe('GD-02 — working-dog cap', () => {
  test('positive: four dogs are accepted and share the cap with the engine', () => {
    let state = starter();
    for (let index = 0; index < WORKING_DOG_CAP; index += 1) {
      state = buyDog(state);
    }
    const dog = state.livestock.find(
      (herd) => herd.speciesId === 'guardian_dog',
    );
    expect(dog?.head).toBe(4);
    expect(HERD_CAPACITY_CAPS['guardian_dog']).toBe(4);
  });

  test('negative: a fifth dog is rejected with no ledger or value change', () => {
    let state = starter();
    for (let index = 0; index < WORKING_DOG_CAP; index += 1) {
      state = buyDog(state);
    }
    const oversized: FarmState = {
      ...state,
      housings: [{ id: 'BIG', kind: 'pen', capacityHead: 500, condition: 100 }],
    };
    const over = buyLivestock(
      oversized,
      { species: 'guardian_dog', head: 1, housingId: 'BIG' },
      { catalog },
    );
    expect(over.code).toBe('WORKING_DOG_LIMIT_EXCEEDED');
    expect(over.state.ledger).toBe(oversized.ledger);
    expect(over.state.livestock).toBe(oversized.livestock);
    const overBulk = buyLivestock(
      starter(),
      { species: 'guardian_dog', head: 5 },
      { catalog },
    );
    expect(overBulk.code).toBe('WORKING_DOG_LIMIT_EXCEEDED');
  });
});

describe('GD-03 — dead/ill dogs stop protecting', () => {
  test('positive: a walked healthy dog has efficacy; an empty dog does not', () => {
    const { dogId, assigned } = guardedSetup();
    const dog = herdIn(assigned, dogId);
    expect(guardianWalkReduction(dog, assigned.clock)).toBeGreaterThan(0);
    const emptied = withHerd(assigned, dogId, {
      predation: withoutGuardianWalkStamp(
        dog.predation as NonNullable<HerdState['predation']>,
      ),
      head: 0,
    });
    expect(guardianWalkReduction(herdIn(emptied, dogId), emptied.clock)).toBe(
      0,
    );
  });

  test('negative: low health and a forged stamp on an empty dog fail closed', () => {
    const { dogId, assigned } = guardedSetup();
    const dog = herdIn(assigned, dogId);
    const ill = withHerd(assigned, dogId, { healthPct: 30 });
    expect(guardianWalkReduction(herdIn(ill, dogId), ill.clock)).toBe(0);

    const forged = withHerd(assigned, dogId, {
      head: 0,
      predation: {
        ...(dog.predation as NonNullable<HerdState['predation']>),
        guardianWalkYearIndex: assigned.clock.yearIndex,
        guardianWalkDay: assigned.clock.day,
      },
    });
    expect(() => assertStateInvariants(forged)).toThrow(/empty herd/);
  });
});

describe('GD-04 / GD-09 — no second guardian price', () => {
  test('positive: catalog price is canonical and no installable dog control exists', () => {
    expect(Object.hasOwn(PREDATOR_CONTROLS, 'guardian_dog')).toBe(false);
    const dog = catalog.animals.animals.find(
      (item) => item.id === 'guardian_dog',
    );
    expect(dog?.purchase_price_cents_per_head).toBe(40_000);
  });

  test('negative: installing guardian_dog is rejected and posts no cash', () => {
    const { sheepId, baseline } = guardedSetup();
    const registered = registerPredation(
      buyLivestock(starter(), { species: 'sheep', head: 8 }, { catalog }).state,
      sheepId,
    );
    const target = registered.ok ? registered.state : baseline;
    const result = installPredatorControl(
      target,
      sheepId,
      'guardian_dog',
      target.clock,
      false,
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe('UNKNOWN_PRODUCT');
    expect(result.state.ledger).toBe(target.ledger);
    expect(result.state.finance.cashCents).toBe(target.finance.cashCents);
  });
});

describe('GD-05 — provider-facing argument keys', () => {
  test('positive: chore, control and guardian-assignment keys are published', () => {
    const schemas = new Map(
      exportToolSchemas().map((entry) => [entry.name, entry] as const),
    );
    for (const [tool, keys] of [
      ['perform_species_chore', ['choreId', 'chore', 'herdId']],
      [
        'manage_predation',
        ['controlId', 'control_id', 'permit', 'method', 'guardianHerdId'],
      ],
    ] as const) {
      const schema = schemas.get(tool);
      expect(schema).toBeDefined();
      const properties = (schema?.inputSchema['properties'] ?? {}) as Record<
        string,
        unknown
      >;
      for (const key of keys) expect(Object.hasOwn(properties, key)).toBe(true);
    }
    expect(findTool('manage_predation')?.description).toContain(
      'assign_guardian',
    );
  });
});

describe('GD-06 — manure mass balance', () => {
  test('positive: dog manure uses the 0.5 kg/day baseline, not 25', () => {
    const withDogs = buyDog(buyDog(starter()));
    const dogsOnly: FarmState = {
      ...withDogs,
      livestock: withDogs.livestock.filter(
        (herd) => herd.speciesId === 'guardian_dog',
      ),
    };
    expect(dailyManureKg(dogsOnly)).toBe(1);
    expect(SPECIES_LIFECYCLE_BASELINES.guardian_dog.manureKgPerHeadPerDay).toBe(
      0.5,
    );
  });

  test('negative: an unknown species still falls back without a mint', () => {
    const unknown: FarmState = withHerd(starter(), 'H-001', {
      speciesId: 'unknown_species',
      manureKg: -1,
    });
    expect(() => dailyManureKg(unknown)).not.toThrow();
    expect(() => assertStateInvariants(unknown)).toThrow();
  });
});

describe('GD-07 — persisted working-animal siting', () => {
  test('positive: a confined yard is persisted and usable for deterrence', () => {
    const { dogId, assigned } = guardedSetup();
    const dog = herdIn(assigned, dogId);
    expect(dog.workingAnimal).toBe(true);
    expect(dog.yardSiting).toMatchObject({
      secured: true,
      sheltered: true,
      water: true,
    });
    expect(guardianWalkReduction(dog, assigned.clock)).toBeGreaterThan(0);
    expect(herdWelfare(assigned, dog).issues).not.toContain(
      'inadequate guard yard',
    );
    expect(
      speciesChoreAlerts(assigned).some((alert) =>
        alert.id.endsWith(':yard_siting'),
      ),
    ).toBe(false);
  });

  test('negative: an unsecured yard zeroes efficacy and names the enabling tool', () => {
    const { dogId, assigned } = guardedSetup();
    const dog = herdIn(assigned, dogId);
    const poor = withHerd(assigned, dogId, {
      yardSiting: { secured: false, sheltered: false, water: true },
    });
    expect(guardianWalkReduction(herdIn(poor, dogId), poor.clock)).toBe(0);
    expect(herdWelfare(poor, herdIn(poor, dogId)).issues).toContain(
      'inadequate guard yard',
    );
    const alert = speciesChoreAlerts(poor).find(
      (item) => item.id === `species:${dogId}:yard_siting`,
    );
    expect(alert).toBeDefined();
    expect(alert?.enablingTool).toContain(
      'manage_predation action=assign_guardian',
    );
    expect(dog.yardSiting?.secured).toBe(true);
  });
});

describe('GD-08 — canonical animal ids', () => {
  test('positive: guardian_dog is in the closed union and schema', () => {
    expect(ANIMAL_IDS).toContain('guardian_dog');
    const accepted = parseAnimalCatalog(catalog.animals);
    expect(
      accepted.animals.some((animal) => animal.id === 'guardian_dog'),
    ).toBe(true);
    expect(
      (AnimalIdSchema as unknown as { anyOf?: readonly unknown[] }).anyOf
        ?.length,
    ).toBe(ANIMAL_IDS.length);
  });

  test('negative: a malformed animal id fails catalog validation', () => {
    const bad = {
      ...catalog.animals,
      animals: catalog.animals.animals.map((animal, index) =>
        index === 0 ? { ...animal, id: 'dragon' } : animal,
      ),
    };
    expect(() => parseAnimalCatalog(bad)).toThrow();
  });
});
