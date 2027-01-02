/** Infrastructure observation assets and field-derived drainage probability (EC2-031, EC2-042). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../src/farmbench/catalog/loader.ts';
import { nightlyBlowoutRisk } from '../src/farmbench/engine/agronomy-field-weather.ts';
import type { InfrastructureAssetState } from '../src/farmbench/engine/infrastructure-assets.ts';
import { buildObservationContext } from '../src/farmbench/engine/observe-views.ts';
import { buildStartingState } from '../src/farmbench/engine/scenario.ts';
import { slopePctForField } from '../src/farmbench/engine/soil.ts';
import type { FarmState } from '../src/farmbench/engine/state/types.ts';
import {
  DEFAULT_TILE_SYSTEM,
  type FieldDrainage,
  STORM_RAIN_MM,
  STORM_WIND_MS,
} from '../src/farmbench/engine/tile-drainage.ts';
import { weatherForRunDay } from '../src/farmbench/engine/weather.ts';
import { findTool } from '../src/farmbench/tools/registry.ts';

// @lat: [[unit-root#Top-level tests#infrastructure-observation]]
const catalog = await loadCatalogBundle();
const SEED = 'infrastructure-observation';
const toolContext = { catalog, seed: SEED };

function invoke(name: string, state: FarmState, args: Record<string, unknown>) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, toolContext);
}

function dataOf(result: { data: unknown }): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function asset(
  overrides: Partial<InfrastructureAssetState> &
    Pick<InfrastructureAssetState, 'id' | 'kind'>,
): InfrastructureAssetState {
  return {
    conditionPct: 100,
    dueDay: 150,
    repairCostCents: 10_000,
    ...overrides,
  };
}

function stateWithAssets(
  assets: readonly InfrastructureAssetState[],
): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    extendedSystems: { ...base.extendedSystems, infrastructure: { assets } },
  };
}

function drainedState(
  soilClass: string,
  overrides: Partial<FieldDrainage> = {},
): { state: FarmState; field: FarmState['fields'][number] } {
  const base = buildStartingState(catalog);
  const original = base.fields[0];
  if (original === undefined) throw new Error('starting state has no field');
  const field = {
    ...original,
    soilClass,
    drainage: {
      acres: original.acres,
      tileInstalled: true,
      tile: DEFAULT_TILE_SYSTEM,
      wetSpotFraction: 0,
      waterwayFraction: 0,
      ...overrides,
    } satisfies FieldDrainage,
  };
  return {
    state: {
      ...base,
      fields: base.fields.map((candidate) =>
        candidate.id === original.id ? field : candidate,
      ),
    },
    field,
  };
}

function publishedProbability(state: FarmState, fieldId: string): number {
  const result = invoke('get_drainage_status', state, { fieldId });
  expect(result.code).toBe('OK');
  const rows = dataOf(result)['fields'] as Record<string, unknown>[];
  const row = rows.find((candidate) => candidate['fieldId'] === fieldId);
  if (row === undefined) throw new Error(`missing drainage row ${fieldId}`);
  return row['blowoutProbability'] as number;
}

/** First storm-qualifying day of the seed, so the published probability is live. */
function stormDay(state: FarmState): number {
  for (let day = 1; day <= 365; day += 1) {
    const weather = weatherForRunDay({
      seed: SEED,
      climate: state.climate,
      yearIndex: state.clock.yearIndex,
      day,
    });
    if (weather.precipMm >= STORM_RAIN_MM || weather.windMs >= STORM_WIND_MS)
      return day;
  }
  throw new Error('seed has no storm-qualifying day');
}

function onDay(state: FarmState, day: number): FarmState {
  return { ...state, clock: { ...state.clock, day } };
}

describe('infrastructure observation projection', () => {
  test('publishes each asset with id, kind, conditionPct, dueDay and failed', () => {
    const state = stateWithAssets([
      asset({
        id: 'INF-DITCH-1',
        kind: 'ditch',
        conditionPct: 80,
        dueDay: 120,
      }),
      asset({
        id: 'INF-CULVERT-1',
        kind: 'culvert',
        conditionPct: 10,
        dueDay: 200,
        failed: true,
      }),
    ]);
    const view = buildObservationContext(state, {}).infrastructureView;
    expect(view.assets).toEqual([
      {
        id: 'INF-DITCH-1',
        kind: 'ditch',
        conditionPct: 80,
        dueDay: 120,
        daysUntilDue: -246,
        overdueDays: 246,
        repairCostCents: 10_000,
        enablingTool: 'inspect_infrastructure_asset',
        failed: false,
        floodProtected: false,
      },
      {
        id: 'INF-CULVERT-1',
        kind: 'culvert',
        conditionPct: 10,
        dueDay: 200,
        daysUntilDue: -166,
        overdueDays: 166,
        repairCostCents: 10_000,
        enablingTool: 'repair_infrastructure_asset',
        failed: true,
        floodProtected: false,
      },
    ]);
  });

  test('projects an empty assets array when no assets are registered', () => {
    const state = stateWithAssets([]);
    expect(
      buildObservationContext(state, {}).infrastructureView.assets,
    ).toEqual([]);
  });
});

describe('get_drainage_status blowout probability', () => {
  test('matches the Night roll with the field slope and blocked outlet', () => {
    const { state, field } = drainedState('C', {
      tileCondition: 0.6,
      outletBlocked: true,
    });
    const stormState = onDay(state, stormDay(state));
    const expected = nightlyBlowoutRisk({
      state: stormState,
      field,
      seed: SEED,
      yearIndex: stormState.clock.yearIndex,
      day: stormState.clock.day,
    });
    expect(publishedProbability(stormState, field.id)).toBeCloseTo(
      expected,
      12,
    );
  });

  test('tracks the field slope rather than a hardcoded 2 percent', () => {
    const steep = drainedState('C', { tileCondition: 0.6 });
    const flat = drainedState('A', { tileCondition: 0.6 });
    expect(slopePctForField(steep.field)).toBe(6);
    expect(slopePctForField(flat.field)).toBe(1);
    const day = stormDay(steep.state);
    expect(
      publishedProbability(onDay(steep.state, day), steep.field.id),
    ).toBeGreaterThan(
      publishedProbability(onDay(flat.state, day), flat.field.id),
    );
  });

  test('a blocked outlet raises the published probability', () => {
    const blocked = drainedState('B', {
      tileCondition: 0.5,
      outletBlocked: true,
    });
    const clear = drainedState('B', {
      tileCondition: 0.5,
      outletBlocked: false,
    });
    const day = stormDay(blocked.state);
    expect(
      publishedProbability(onDay(blocked.state, day), blocked.field.id),
    ).toBeGreaterThan(
      publishedProbability(onDay(clear.state, day), clear.field.id),
    );
  });
});
