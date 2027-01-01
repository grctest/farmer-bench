/** Regressions for the genetics-projection-farmer testing-readiness audit (F1-F4). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { cohortSurvivorProjection } from '../../../src/farmbench/engine/calibrated-livestock.ts';
import { survivorsAfterDays as barrelSurvivorsAfterDays } from '../../../src/farmbench/engine/livestock.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import {
  exportToolSchemas,
  findTool,
} from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const SEED = 'genetics-projection-farmer';

function baseState(): FarmState {
  return buildStartingState(catalog);
}

function invoke(name: string, state: FarmState, args: unknown = {}) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`${name} is missing`);
  return tool.invoke(state, args, { catalog, seed: SEED });
}

function boughtDairy(state: FarmState): { state: FarmState; herdId: string } {
  const bought = invoke('buy_livestock', state, {
    species: 'dairy_cow',
    head: 6,
  });
  if (bought.code !== 'OK') {
    throw new Error(`buy_livestock failed: ${bought.code}`);
  }
  const herd = bought.state.livestock.at(-1);
  if (herd === undefined) throw new Error('bought herd is missing');
  return { state: bought.state, herdId: herd.id };
}

describe('F1 get_genetics exposes its documented projection inputs', () => {
  const tool = findTool('get_genetics');
  if (tool === undefined) throw new Error('get_genetics is missing');

  test('schema publishes rates and candidate arrays', () => {
    const schema = exportToolSchemas().find(
      (entry) => entry.name === 'get_genetics',
    );
    if (schema === undefined) throw new Error('get_genetics schema missing');
    const properties = (schema.inputSchema as Record<string, unknown>)[
      'properties'
    ] as Record<string, unknown>;
    for (const key of ['cullRate', 'mortalityRate', 'growthRate']) {
      expect(properties[key]).toMatchObject({
        type: 'number',
        minimum: 0,
        maximum: 1,
      });
    }
    expect(properties['sires']).toMatchObject({ type: 'array' });
    expect(properties['dams']).toMatchObject({ type: 'array' });
  });

  test('documented rate and candidate calls validate and out-of-range refuses', () => {
    expect(
      validateToolArgs(tool, {
        herdId: 'H-001',
        cullRate: 0.2,
        mortalityRate: 0.1,
        growthRate: 0.05,
      }).ok,
    ).toBe(true);
    expect(
      validateToolArgs(tool, {
        sires: [{ id: 'S1', speciesId: 'dairy_cow', ageDays: 730 }],
        dams: [{ id: 'D1', speciesId: 'dairy_cow', ageDays: 730 }],
      }).ok,
    ).toBe(true);
    expect(validateToolArgs(tool, { cullRate: 2 }).ok).toBe(false);
    expect(validateToolArgs(tool, { sires: 5 }).ok).toBe(false);
  });

  test('a breeding herd reports the caller-declared replacement rate', () => {
    const { state, herdId } = boughtDairy(baseState());
    const status = invoke('get_genetics', state, { herdId, cullRate: 0 });
    expect(status.code).toBe('OK');
    expect((status.data as { replacementRate: number }).replacementRate).toBe(
      0,
    );
    expect(status.state).toBe(state);
  });
});

describe('F2 projected head count cannot enter state', () => {
  test('the raw float projection is refused', () => {
    const state = baseState();
    const herd = state.livestock[0];
    if (herd === undefined) throw new Error('starter herd missing');
    const projected = {
      ...state,
      livestock: [{ ...herd, head: 59.988 }],
    };
    expect(() => assertStateInvariants(projected)).toThrow();
  });

  test('an inflated whole-number head above the species ceiling is refused', () => {
    const state = baseState();
    const herd = state.livestock[0];
    if (herd === undefined) throw new Error('starter herd missing');
    const inflated = {
      ...state,
      livestock: [{ ...herd, head: 1_000_000_000 }],
    };
    expect(() => assertStateInvariants(inflated)).toThrow(/ceiling/);
  });

  test('the opening herd stays inside the ceiling', () => {
    expect(() => assertStateInvariants(baseState())).not.toThrow();
  });
});

describe('F3 survivorsAfterDays is a barrel-exported pure advisory', () => {
  test('livestock.ts re-exports the calibrated projection', () => {
    expect(barrelSurvivorsAfterDays('layer', 60, 1)).toBeCloseTo(59.988, 6);
    expect(barrelSurvivorsAfterDays('layer', 60, 365)).toBeCloseTo(
      55.775642583573976,
      9,
    );
  });

  test('the projection is tagged advisory only', () => {
    const projection = cohortSurvivorProjection('broiler', 1000, 63);
    expect(projection.advisoryOnly).toBe(true);
    expect(projection.projectedSurvivors).toBeLessThan(1000);
  });
});

describe('F4 mating advice is gated on breedable species', () => {
  test('the opening layer herd refuses mating_plan with a buy_livestock hint', () => {
    const state = baseState();
    const result = invoke('manage_livestock', state, {
      action: 'mating_plan',
      herdId: 'H-001',
      sires: [{ id: 'sire-x', speciesId: 'layer', ageDays: 200 }],
      dams: [{ id: 'dam-x', speciesId: 'layer', ageDays: 200 }],
      maxPairs: 5,
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(JSON.stringify(result.data)).toContain('buy_livestock');
    expect(result.state).toBe(state);
  });

  test('a breeding herd still returns advisory mating recommendations', () => {
    const { state, herdId } = boughtDairy(baseState());
    const result = invoke('manage_livestock', state, {
      action: 'mating_plan',
      herdId,
      sires: [{ id: 'sire-x', speciesId: 'dairy_cow', ageDays: 900 }],
      dams: [{ id: 'dam-x', speciesId: 'dairy_cow', ageDays: 900 }],
      maxPairs: 5,
    });
    expect(result.code).toBe('OK');
    expect(result.state).toBe(state);
    expect(
      (result.data as { recommendations: unknown[] }).recommendations.length,
    ).toBeGreaterThan(0);
  });
});
