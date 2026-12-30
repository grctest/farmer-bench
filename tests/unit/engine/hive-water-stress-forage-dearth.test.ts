import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { droughtDesiccationFactor } from '../../../src/farmbench/engine/apiary-quality.ts';
import {
  type ColonyState,
  colonyWaterDrawLPerTick,
  colonyWaterStressed,
  consumeColonyWater,
  updateColony,
} from '../../../src/farmbench/engine/bees.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { manageBeesWater } from '../../../src/farmbench/tools/livestock/registry-livestock-bees-actions.ts';

const colony = (overrides: Partial<ColonyState> = {}): ColonyState => ({
  id: 'B-001',
  healthPct: 90,
  population: 20_000,
  honeyKg: 0,
  miteLevel: 0,
  waterL: 4,
  ...overrides,
});

describe('hive water draw responds to colony conditions', () => {
  test('population, heat and drought scale the per-tick draw within a band', () => {
    expect(
      colonyWaterDrawLPerTick({
        population: 20_000,
        tMaxC: 20,
        droughtSeverity: 0,
      }),
    ).toBe(1);
    expect(colonyWaterDrawLPerTick({ population: 5_000 })).toBe(0.5);
    expect(colonyWaterDrawLPerTick({ population: 200_000 })).toBe(2);
    const hot = colonyWaterDrawLPerTick({
      population: 20_000,
      tMaxC: 34,
      droughtSeverity: 0.8,
    });
    expect(hot).toBeGreaterThan(1);
    expect(hot).toBeLessThanOrEqual(2);
  });

  test('stress is derived from the post-draw reserve', () => {
    expect(consumeColonyWater(colony({ waterL: 1 })).stressed).toBe(true);
    expect(colonyWaterStressed(colony({ waterL: 1 }))).toBe(true);
    expect(colonyWaterStressed(colony({ waterL: 4 }))).toBe(false);
  });
});

describe('water stress health and drought channel', () => {
  test('a water-stressed colony cannot recover health on the same tick', () => {
    const after = updateColony(colony({ healthPct: 90 }), {
      nectarFlow: 0,
      miteGrowth: 0,
      mortalityRate: 0,
      waterStressed: true,
    });
    expect(after.healthPct).toBeLessThan(90);
  });

  test('a high-severity drought keeps a non-zero desiccation channel', () => {
    expect(droughtDesiccationFactor(1)).toBeGreaterThan(0);
  });
});

describe('apiary water tool surface', () => {
  test('establish persists the default reserve and a stressed colony names the water action', async () => {
    const catalog = await loadCatalogBundle();
    const run = await createRun({ seed: '1', catalog });
    const session = createSession(run);
    await invokeTool(session, 'manage_bees', { action: 'establish' });
    const state = session.run.state;
    expect(state.apiary[0]?.colony.waterL).toBe(4);

    const stressed = {
      ...state,
      apiary: state.apiary.map((entry) => ({
        ...entry,
        colony: { ...entry.colony, waterL: 0 },
      })),
    };
    const stressedSession = createSession({ ...run, state: stressed });
    const quality = await invokeTool(stressedSession, 'get_apiary_quality', {});
    const row = (
      quality.data as { colonies: readonly { enablingTool: string | null }[] }
    ).colonies[0];
    expect(row?.enablingTool).toBe('manage_bees action=water');
  });

  test('a near-full tank bills only the accepted litres', async () => {
    const run = await createRun({ seed: '1' });
    const state = {
      ...run.state,
      apiary: [
        {
          colony: colony({ waterL: 290 }),
          valueCents: 25_000,
          queenStatus: 'queenright' as const,
          placement: 'yard' as const,
          placementFactor: 1,
          placementConfigured: true,
        },
      ],
    };
    const result = manageBeesWater(state, {
      colonyId: 'B-001',
      quantityL: 50,
      actionId: 'near-full',
    });
    expect(result.code).toBe('OK');
    const data = result.data as Record<string, number>;
    expect(data['acceptedL']).toBe(10);
    expect(data['costCents']).toBe(10);
    expect(data['newWaterL']).toBe(300);
  });
});
