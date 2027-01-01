/** Agent-readiness v6 regressions for small-ruminant-sheep-lamb-farmer (F12-03..09). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  KG_PER_LB,
  WOOL_KG_PER_HEAD,
} from '../../src/farmbench/engine/animal-enterprises.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import {
  herdWorkFor,
  runDrenchDecision,
  scheduleHerdWorkDay,
} from '../../src/farmbench/engine/herd-work.ts';
import { WOOL_LB_PER_SHEEP_SHEARING } from '../../src/farmbench/engine/livestock-husbandry.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import {
  performSpeciesChore,
  registerSpeciesDetail,
  SPECIES_CHORES,
} from '../../src/farmbench/engine/species-husbandry.ts';
import type {
  FarmState,
  HerdState,
} from '../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import { validateToolArgs } from '../../src/farmbench/runner/tool-validation.ts';
import { fallbackArgKeysFor } from '../../src/farmbench/tools/input-schema-fallbacks.ts';
import { manageLivestock } from '../../src/farmbench/tools/livestock/registry-livestock.ts';
import {
  availableToolsForState,
  findTool,
} from '../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const SEED = 'v6-small-ruminant';

function baseState(): FarmState {
  return buildStartingState(catalog);
}

function sheepHerd(overrides: Partial<HerdState> = {}): HerdState {
  return {
    id: 'H-SHEEP',
    speciesId: 'sheep',
    head: 20,
    valueCents: 50_000,
    healthPct: 95,
    conditionScore: 3,
    ...overrides,
  };
}

function sheepState(overrides: Partial<HerdState> = {}): FarmState {
  const base = baseState();
  return {
    ...base,
    livestock: [sheepHerd(overrides)],
  };
}

function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

describe('F12-03 direct drench shares the mustered compliance authority', () => {
  test('restricted product without a vet script is refused before cash', () => {
    const state = sheepState();
    const result = manageLivestock(
      state,
      { action: 'drench', herdId: 'H-SHEEP', product: 'controlled-sedative' },
      { catalog, seed: SEED },
    );
    expect(result.code).toBe('VET_SCRIPT_REQUIRED');
    expect(result.state.finance.cashCents).toBe(state.finance.cashCents);
  });

  test('unknown product and wrong-species product are refused', () => {
    const state = sheepState();
    const unknown = manageLivestock(
      state,
      { action: 'drench', herdId: 'H-SHEEP', product: 'not-a-product' },
      { catalog, seed: SEED },
    );
    expect(unknown.code).toBe('VALIDATION_ERROR');
    expect(unknown.state.finance.cashCents).toBe(state.finance.cashCents);
    const mismatch = manageLivestock(
      state,
      { action: 'drench', herdId: 'H-SHEEP', product: 'mastitis-antibiotic' },
      { catalog, seed: SEED },
    );
    expect(mismatch.code).toBe('PRODUCT_SPECIES_MISMATCH');
    expect(mismatch.state.finance.cashCents).toBe(state.finance.cashCents);
  });

  test('targeted drench clears the FEC burden, uses published withdrawal and accrues resistance', () => {
    const state = sheepState({
      parasiteProgramme: {
        lastFecYearIndex: 0,
        lastFecDay: 1,
        fecEpg: 800,
      },
    });
    const first = manageLivestock(
      state,
      { action: 'drench', herdId: 'H-SHEEP', product: 'wormer' },
      { catalog, seed: SEED },
    );
    expect(first.code).toBe('OK');
    expect(dataOf(first)['withdrawalTicks']).toBe(48);
    expect(dataOf(first)['efficacy']).toBe(0.95);
    const firstHerd = first.state.livestock.find(
      (herd) => herd.id === 'H-SHEEP',
    );
    expect(firstHerd?.parasiteProgramme?.fecEpg).toBe(0);
    const work = herdWorkFor(first.state);
    expect(work.lastDrenchProduct?.['H-SHEEP']).toBe('wormer');
    expect(work.drenchResistance['H-SHEEP']).toBeDefined();
    expect(first.state.finance.cashCents).toBe(state.finance.cashCents - 1500);

    const second = manageLivestock(
      first.state,
      { action: 'drench', herdId: 'H-SHEEP', product: 'wormer' },
      { catalog, seed: SEED },
    );
    expect(second.code).toBe('RESISTANCE_RISK');
    expect(dataOf(second)['resistance']).toBeGreaterThan(
      work.drenchResistance['H-SHEEP'] ?? 0,
    );
  });

  test('the same product rules apply to the mustered drench', () => {
    const state = sheepState({
      parasiteProgramme: {
        lastFecYearIndex: 0,
        lastFecDay: 1,
        fecEpg: 800,
      },
    });
    const booked = scheduleHerdWorkDay(
      state,
      'H-SHEEP',
      'drench',
      state.clock.day,
      state.clock,
    );
    if (!booked.ok) throw new Error(`booking failed: ${booked.code}`);
    const result = runDrenchDecision(
      booked.state,
      booked.data.id,
      'wormer',
      800,
      1,
      state.clock,
      SEED,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data['withdrawalTicks']).toBe(48);
    expect(herdWorkFor(result.state).lastDrenchProduct?.['H-SHEEP']).toBe(
      'wormer',
    );
  });
});

describe('F12-04 husbandry_task shear respects the annual gate', () => {
  test('a second shear is refused without charging or minting a lot', () => {
    const tool = findTool('husbandry_task');
    if (tool === undefined) throw new Error('missing husbandry_task');
    const first = tool.invoke(
      sheepState(),
      { herdId: 'H-SHEEP', task: 'shear' },
      { catalog, seed: SEED },
    );
    expect(first.code).toBe('OK');
    expect(dataOf(first)['woolLb']).toBeGreaterThan(0);
    const second = tool.invoke(
      first.state,
      { herdId: 'H-SHEEP', task: 'shear' },
      { catalog, seed: SEED },
    );
    expect(second.code).toBe('ALREADY_SHEARED');
    expect(second.state.finance.cashCents).toBe(first.state.finance.cashCents);
    expect(
      second.state.inventory.filter((lot) => lot.id.startsWith('WOOL-')),
    ).toHaveLength(1);
  });
});

describe('F12-05 hoof care has one shared once-per-day guard', () => {
  test('a species hoof_check blocks a same-day routine hoof_trim', () => {
    const registered = registerSpeciesDetail(sheepState(), 'H-SHEEP');
    if (!registered.ok) throw new Error(`register failed: ${registered.code}`);
    const chore = performSpeciesChore(
      registered.state,
      'H-SHEEP',
      'hoof_check',
      registered.state.clock,
    );
    if (!chore.ok) throw new Error(`hoof_check failed: ${chore.code}`);
    const cashBefore = chore.state.finance.cashCents;
    const result = manageLivestock(
      chore.state,
      { action: 'hoof_trim', herdId: 'H-SHEEP' },
      { catalog, seed: SEED },
    );
    expect(result.code).toBe('PRECONDITION_FAILED');
    expect(result.state.finance.cashCents).toBe(cashBefore);
  });

  test('a routine hoof_trim blocks a same-day husbandry_task foot_trim', () => {
    const routine = manageLivestock(
      sheepState(),
      { action: 'hoof_trim', herdId: 'H-SHEEP' },
      { catalog, seed: SEED },
    );
    expect(routine.code).toBe('OK');
    const tool = findTool('husbandry_task');
    if (tool === undefined) throw new Error('missing husbandry_task');
    const cashBefore = routine.state.finance.cashCents;
    const follow = tool.invoke(
      routine.state,
      { herdId: 'H-SHEEP', task: 'foot_trim' },
      { catalog, seed: SEED },
    );
    expect(follow.code).toBe('PRECONDITION_FAILED');
    expect(follow.state.finance.cashCents).toBe(cashBefore);
  });
});

describe('F12-06 caller skill is rejected at the manage_livestock boundary', () => {
  test('the closed schema excludes skill and validation refuses it', () => {
    expect(fallbackArgKeysFor('manage_livestock')).not.toContain('skill');
    const tool = findTool('manage_livestock');
    if (tool === undefined) throw new Error('missing manage_livestock');
    const validation = validateToolArgs(tool, {
      action: 'dental',
      herdId: 'H-SHEEP',
      skill: 1,
    });
    expect(validation.ok).toBe(false);
  });

  test('the dispatcher surfaces VALIDATION_ERROR instead of honouring skill', async () => {
    const run = await createRun({ seed: 'v6-small-ruminant-skill' });
    const session = createSession(run);
    const bought = await invokeTool(session, 'buy_livestock', {
      speciesId: 'sheep',
      head: 10,
    });
    if (bought.code !== 'OK') throw new Error(`buy failed: ${bought.code}`);
    const herdId = (bought.data as { herdId: string }).herdId;
    const result = await invokeTool(session, 'manage_livestock', {
      action: 'dental',
      herdId,
      skill: 1,
    });
    expect(result.code).toBe('VALIDATION_ERROR');
  });
});

describe('F12-07 sheep tools only surface when livestock exists', () => {
  test('no-livestock opening hides the sheep/livestock-only tools', () => {
    const empty: FarmState = { ...baseState(), livestock: [] };
    const names = availableToolsForState(empty, 'morning').map(
      (tool) => tool.name,
    );
    for (const name of [
      'shear_wool',
      'perform_species_chore',
      'register_species_detail',
      'get_species_status',
      'manage_herd_work',
    ]) {
      expect(names).not.toContain(name);
    }
  });

  test('a sheep herd surfaces shear_wool; sell_product still reaches a stranded wool lot', () => {
    const state = sheepState();
    const names = availableToolsForState(state, 'morning').map(
      (tool) => tool.name,
    );
    expect(names).toContain('shear_wool');
    const stranded: FarmState = {
      ...baseState(),
      livestock: [],
      inventory: [
        {
          id: 'WOOL-0-H-OLD',
          productId: 'wool',
          quantity: 160,
          unit: 'lb',
          valueCents: 18_080,
        },
      ],
    };
    const strandedNames = availableToolsForState(stranded, 'morning').map(
      (tool) => tool.name,
    );
    expect(strandedNames).toContain('sell_product');
  });
});

describe('F12-08 fec_test and drench reject non-programme species', () => {
  test('a guardian dog is refused with WRONG_SPECIES and no charge', () => {
    const state = sheepState({ id: 'H-DOG', speciesId: 'guardian_dog' });
    for (const action of ['fec_test', 'drench']) {
      const result = manageLivestock(
        state,
        { action, herdId: 'H-DOG' },
        { catalog, seed: SEED },
      );
      expect(result.code).toBe('WRONG_SPECIES');
      expect(result.state.finance.cashCents).toBe(state.finance.cashCents);
    }
  });

  test('a sheep still records a FEC and reports drenchAdvised', () => {
    const result = manageLivestock(
      sheepState(),
      { action: 'fec_test', herdId: 'H-SHEEP' },
      { catalog, seed: SEED },
    );
    expect(result.code).toBe('OK');
    expect(dataOf(result)['drenchAdvised']).toBeTypeOf('boolean');
  });
});

describe('F12-09 one wool unit authority', () => {
  test('the kg constant derives from the live clip and the species chore table stays intact', () => {
    expect(WOOL_KG_PER_HEAD).toBeCloseTo(
      WOOL_LB_PER_SHEEP_SHEARING * KG_PER_LB,
      10,
    );
    expect(SPECIES_CHORES.hoof_check.species).toBe('small_ruminant');
  });
});
