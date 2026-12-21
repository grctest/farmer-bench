import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../src/farmbench/catalog/loader.ts';
import { BENEFICIAL_PROFILES } from '../src/farmbench/engine/beneficials.ts';
import { buildStartingState } from '../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../src/farmbench/engine/state/types.ts';
import { findTool } from '../src/farmbench/tools/registry.ts';

// @lat: [[unit-root#Top-level tests#beneficial-release]]
const catalog = await loadCatalogBundle();
const SEED = 'beneficial-release';

function dataOf(result: { data: unknown }): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function soybeanField(state: FarmState): FarmState {
  return {
    ...state,
    fields: state.fields.map((field) =>
      field.id === 'F-001'
        ? {
            ...field,
            cropStand: {
              cropId: 'soybean',
              plantingYear: state.clock.yearIndex,
              plantingDay: 1,
              stage: 'vegetative',
              gddAccrued: 100,
              gddTarget: 1200,
              baseTempC: 10,
            } as unknown as FarmState['fields'][number]['cropStand'],
          }
        : field,
    ) as FarmState['fields'],
  };
}

function invoke(state: FarmState, args: Record<string, unknown>) {
  const tool = findTool('release_beneficials');
  if (tool === undefined) throw new Error('missing release_beneficials tool');
  return tool.invoke(state, args, { catalog, seed: SEED });
}

describe('release_beneficials result data', () => {
  test('success data publishes a per-acre price basis and field acreage', () => {
    const state = soybeanField(buildStartingState(catalog));
    const field = state.fields.find((candidate) => candidate.id === 'F-001');
    if (field === undefined) throw new Error('missing field');

    const result = invoke(state, {
      fieldId: 'F-001',
      beneficialId: 'lady_beetle',
    });
    expect(result.code).toBe('OK');
    const data = dataOf(result);
    expect(data['priceBasis']).toBe('per_acre');
    expect(data['acres']).toBe(field.acres);
  });

  test('reported acreage and the 1,800c/acre lady beetle rate reproduce cost', () => {
    const state = soybeanField(buildStartingState(catalog));
    const field = state.fields.find((candidate) => candidate.id === 'F-001');
    if (field === undefined) throw new Error('missing field');

    const result = invoke(state, {
      fieldId: 'F-001',
      beneficialId: 'lady_beetle',
    });
    expect(result.code).toBe('OK');
    const data = dataOf(result);
    expect(BENEFICIAL_PROFILES.lady_beetle.costCentsPerAcre).toBe(1800);
    expect(data['acres']).toBe(40);
    expect(data['costCents']).toBe(
      Math.round((data['acres'] as number) * 1800),
    );
  });
});
