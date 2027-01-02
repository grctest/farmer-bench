/**
 * Regression tests for the `generator` infrastructure asset entity-readiness
 * findings (F-GEN-01..F-GEN-13). Each test exercises the corrected contract
 * directly at the engine or tool surface.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { buyAutomationAsset } from '../../src/farmbench/engine/automation-assets.ts';
import { validatePastureAssignment } from '../../src/farmbench/engine/housing.ts';
import type { InfrastructureAssetState } from '../../src/farmbench/engine/infrastructure-assets.ts';
import {
  addInfrastructureAsset,
  advanceInfrastructureNight,
  applyFloodAssetExposure,
  applyStructureWeatherDamage,
  assertInfrastructureState,
  protectAssetsFromFlood,
  repairInfrastructureAsset,
} from '../../src/farmbench/engine/infrastructure-assets.ts';
import {
  infrastructureDaysUntilDue,
  infrastructureOverdueDays,
} from '../../src/farmbench/engine/infrastructure-service.ts';
import {
  applyPowerAvailabilityBucket,
  derivePowerAvailabilityFactor,
  generatorInfrastructureFactor,
  generatorUsable,
  powerAvailable,
  powerUnavailableReason,
} from '../../src/farmbench/engine/power-system.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';
import type { ToolInvocationContext } from '../../src/farmbench/tools/registry-types.ts';

const catalog = await loadCatalogBundle();
const context: ToolInvocationContext = {
  catalog,
  seed: 'generator-entity-readiness',
};

function baseState(): FarmState {
  return buildStartingState(catalog);
}

function withGenerator(
  state: FarmState,
  overrides: Partial<InfrastructureAssetState> = {},
  fieldId?: string,
): FarmState {
  const added = addInfrastructureAsset(state, {
    id: overrides.id ?? 'GEN-1',
    kind: 'generator',
    ...(fieldId === undefined ? {} : { fieldId }),
    conditionPct: 100,
    repairCostCents: 15_000,
  });
  const assets = (added.extendedSystems?.infrastructure?.assets ?? []).map(
    (asset) =>
      asset.id === (overrides.id ?? 'GEN-1')
        ? { ...asset, ...overrides }
        : asset,
  );
  return {
    ...added,
    extendedSystems: {
      ...added.extendedSystems,
      infrastructure: {
        ...added.extendedSystems?.infrastructure,
        assets,
      },
    },
  };
}

function withPowerSeam(
  state: FarmState,
  power: {
    gridUp: boolean;
    generatorKw: number;
    generatorFuelL: number;
    autoTransfer: boolean;
    outageDaysRemaining?: number;
    autoTransferSource?: 'installed_generator';
  },
): FarmState {
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      power: {
        outageDaysRemaining: 0,
        ...power,
      },
    },
  };
}

function withBucket(state: FarmState): FarmState {
  return {
    ...state,
    runConfig: { ...state.runConfig, enablePowerAvailabilityBucket: true },
  };
}

function invokeTool(
  name: string,
  state: FarmState,
  args: unknown = {},
): { code: string; state: FarmState; data: unknown } {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, context) as {
    code: string;
    state: FarmState;
    data: unknown;
  };
}

function assetsOf(state: FarmState): readonly InfrastructureAssetState[] {
  return state.extendedSystems?.infrastructure?.assets ?? [];
}

function assetById(state: FarmState, id: string): InfrastructureAssetState {
  const asset = assetsOf(state).find((entry) => entry.id === id);
  if (asset === undefined) throw new Error(`missing asset ${id}`);
  return asset;
}

describe('F-GEN-01 generator overdue clock is year-aware', () => {
  test('a timely inspection satisfies the year and the next deadline is next year', () => {
    const state = withGenerator(baseState(), {
      lastInspectedYearIndex: 0,
      lastInspectedDay: 100,
    });
    const inspectedYearOneDay100: FarmState = {
      ...state,
      clock: { ...state.clock, yearIndex: 1, day: 100 },
    };
    expect(
      infrastructureOverdueDays(
        inspectedYearOneDay100,
        assetById(inspectedYearOneDay100, 'GEN-1'),
      ),
    ).toBe(0);
    const day101: FarmState = {
      ...state,
      clock: { ...state.clock, yearIndex: 1, day: 101 },
    };
    expect(infrastructureOverdueDays(day101, assetById(day101, 'GEN-1'))).toBe(
      1,
    );
  });
});

describe('F-GEN-02 generator mutations refresh the power bucket', () => {
  test('repairing a failed generator during an outage refreshes availabilityFactor and passes parity', () => {
    const failed = withGenerator(baseState(), {
      failed: true,
      failedYearIndex: 0,
      failedDay: 1,
      conditionPct: 5,
    });
    const withSeam = withBucket(
      withPowerSeam(failed, {
        gridUp: false,
        generatorKw: 20,
        generatorFuelL: 100,
        autoTransfer: true,
        outageDaysRemaining: 1,
        autoTransferSource: 'installed_generator',
      }),
    );
    const seeded: FarmState = {
      ...withSeam,
      extendedSystems: {
        ...withSeam.extendedSystems,
        power: {
          ...withSeam.extendedSystems?.power,
          availabilityFactor: 0,
        },
      },
    };
    const repaired = repairInfrastructureAsset(seeded, 'GEN-1', seeded.clock);
    expect(repaired.extendedSystems?.power?.availabilityFactor).toBe(
      derivePowerAvailabilityFactor(repaired),
    );
    expect(generatorUsable(repaired)).toBe(true);
    expect(() => assertInfrastructureState(repaired)).not.toThrow();
  });

  test('with the bucket disabled the state shape is unchanged', () => {
    const state = withGenerator(baseState(), { conditionPct: 90 });
    expect(applyPowerAvailabilityBucket(state)).toBe(state);
  });
});

describe('F-GEN-03 generator condition wears on the 30-day cadence', () => {
  test('a generator left alone loses condition rather than staying at 100', () => {
    const state = withGenerator(baseState(), { conditionPct: 100 });
    // Drive the Night pass through a day that lands on the 30-day cadence.
    const dayState: FarmState = {
      ...state,
      clock: { ...state.clock, yearIndex: 0, day: 30 },
    };
    const after = advanceInfrastructureNight(dayState, dayState.clock);
    expect(assetsOf(after)[0]?.conditionPct).toBeLessThan(100);
  });
});

describe('F-GEN-04 disposing a generator clears its power contribution', () => {
  test('a generator-only farm returns to zero capacity and no auto-transfer', () => {
    const registered = invokeTool(
      'register_infrastructure_asset',
      baseState(),
      {
        kind: 'generator',
        assetId: 'GEN-DISPOSE',
      },
    );
    expect(registered.code).toBe('OK');
    expect(registered.state.extendedSystems?.power?.generatorKw).toBe(20);
    expect(registered.state.extendedSystems?.power?.generatorFuelL).toBe(100);
    const disposed = invokeTool(
      'dispose_infrastructure_asset',
      registered.state,
      { assetId: 'GEN-DISPOSE' },
    );
    expect(disposed.code).toBe('OK');
    expect(disposed.state.extendedSystems?.power?.generatorKw).toBe(0);
    expect(disposed.state.extendedSystems?.power?.generatorFuelL).toBe(0);
    expect(disposed.state.extendedSystems?.power?.autoTransfer).toBe(false);
  });
});

describe('F-GEN-05 failed generator recovery names repair_infrastructure_asset', () => {
  test('power recovery hint names the failed generator and its repair tool', () => {
    const state = withPowerSeam(
      withGenerator(baseState(), {
        failed: true,
        failedYearIndex: 0,
        failedDay: 1,
        conditionPct: 5,
      }),
      {
        gridUp: false,
        generatorKw: 20,
        generatorFuelL: 100,
        autoTransfer: true,
        outageDaysRemaining: 1,
        autoTransferSource: 'installed_generator',
      },
    );
    expect(powerAvailable(state)).toBe(false);
    const blocker = powerUnavailableReason(state);
    expect(blocker.reason).toBe('generator_failed');
    expect(blocker.enablingTool).toBe('repair_infrastructure_asset');
    expect(blocker.failedGeneratorAssetIds).toEqual(['GEN-1']);
    const status = invokeTool('get_power_status', state) as {
      code: string;
      data: Record<string, unknown>;
    };
    expect(status.code).toBe('OK');
    expect(status.data['enablingTool']).toBe('repair_infrastructure_asset');
  });
});

describe('F-GEN-06 generator capacity scales with condition', () => {
  test('condition 60 yields a 0.5 factor and reduced capacity', () => {
    const state = withPowerSeam(
      withGenerator(baseState(), { conditionPct: 60 }),
      {
        gridUp: false,
        generatorKw: 20,
        generatorFuelL: 100,
        autoTransfer: true,
        outageDaysRemaining: 1,
        autoTransferSource: 'installed_generator',
      },
    );
    const loaded: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        automationAssets: {
          assets: [
            {
              id: 'AUTO-DRYER',
              kind: 'grain_dryer_controller',
              installedYearIndex: 0,
              installedDay: 1,
              conditionPct: 100,
            },
            {
              id: 'AUTO-FEEDER',
              kind: 'auto_feeder',
              installedYearIndex: 0,
              installedDay: 1,
              conditionPct: 100,
            },
          ],
        },
      },
    };
    expect(generatorInfrastructureFactor(loaded)).toBe(0.5);
    // 20 kW × 0.5 = 10 kW < 11 kW installed load.
    expect(powerAvailable(loaded)).toBe(false);
    const healthy: FarmState = {
      ...loaded,
      extendedSystems: {
        ...loaded.extendedSystems,
        infrastructure: {
          ...loaded.extendedSystems?.infrastructure,
          assets: assetsOf(loaded).map((asset) => ({
            ...asset,
            conditionPct: 100,
          })),
        },
      },
    };
    expect(generatorInfrastructureFactor(healthy)).toBe(1);
    expect(powerAvailable(healthy)).toBe(true);
  });
});

describe('F-GEN-07 status countdown agrees with the shared helper', () => {
  test('an overdue cross-year generator reports a negative daysUntilDue', () => {
    const state: FarmState = {
      ...withGenerator(baseState(), {
        dueDay: 100,
        lastInspectedYearIndex: 0,
        lastInspectedDay: 100,
      }),
      clock: { ...baseState().clock, yearIndex: 1, day: 105 },
    };
    const result = invokeTool('get_infrastructure_status', state) as {
      data: readonly Record<string, unknown>[];
    };
    const row = result.data.find((entry) => entry['id'] === 'GEN-1');
    expect(row?.['daysUntilDue']).toBe(-5);
    expect(row?.['daysUntilDue']).toBe(
      infrastructureDaysUntilDue(state, assetById(state, 'GEN-1')),
    );
  });
});

describe('F-GEN-08 assertInfrastructureState bounds asset dates', () => {
  test('an out-of-range inspection or failure day throws', () => {
    const badInspection = withGenerator(baseState(), {
      lastInspectedYearIndex: 0,
      lastInspectedDay: 0,
    });
    expect(() => assertInfrastructureState(badInspection)).toThrow(TypeError);
    const badFailure = withGenerator(baseState(), {
      failed: true,
      failedYearIndex: 0,
      failedDay: 999,
    });
    expect(() => assertInfrastructureState(badFailure)).toThrow(TypeError);
  });

  test('a valid registered asset with absent optional dates still passes', () => {
    expect(() =>
      assertInfrastructureState(withGenerator(baseState())),
    ).not.toThrow();
  });
});

describe('F-GEN-09 generator status discloses the transfer-switch prerequisite', () => {
  test('without a switch the generator is unavailable with buy_automation', () => {
    const registered = invokeTool(
      'register_infrastructure_asset',
      baseState(),
      {
        kind: 'generator',
        assetId: 'GEN-PREREQ',
      },
    );
    expect(registered.code).toBe('OK');
    const registrationData = registered.data as Record<string, unknown>;
    expect(
      (registrationData['powerPrerequisite'] as Record<string, unknown>)[
        'requiresTool'
      ],
    ).toBe('buy_automation');
    const status = invokeTool(
      'get_infrastructure_status',
      registered.state,
    ) as {
      data: readonly Record<string, unknown>[];
    };
    const row = status.data.find((entry) => entry['id'] === 'GEN-PREREQ');
    expect(row?.['requiresTool']).toBe('buy_automation');
    expect(row?.['transferSwitchReady']).toBe(false);
    expect(row?.['serviceAvailable']).toBe(false);
    expect(row?.['enablingTool']).toBe('buy_automation');

    const bought = buyAutomationAsset(
      registered.state,
      'generator_auto_transfer',
      undefined,
      registered.state.clock,
    );
    if (!bought.ok) throw new TypeError(bought.code);
    const statusAfter = invokeTool(
      'get_infrastructure_status',
      bought.state,
    ) as { data: readonly Record<string, unknown>[] };
    const rowAfter = statusAfter.data.find(
      (entry) => entry['id'] === 'GEN-PREREQ',
    );
    expect(rowAfter?.['transferSwitchReady']).toBe(true);
    expect(rowAfter?.['serviceAvailable']).toBe(true);
    expect(rowAfter?.['enablingTool']).toBeNull();
  });
});

describe('F-GEN-10 refuel capacity uses the registered generator basis', () => {
  test('a generator-only farm caps at 100 L; adding a switch lifts it to 300 L', () => {
    const registered = invokeTool(
      'register_infrastructure_asset',
      baseState(),
      {
        kind: 'generator',
        assetId: 'GEN-FUEL',
      },
    );
    const full = invokeTool('refuel_generator', registered.state, {
      litres: 10,
    });
    expect(full.code).toBe('TANK_FULL');

    const withSwitch = buyAutomationAsset(
      registered.state,
      'generator_auto_transfer',
      undefined,
      registered.state.clock,
    );
    if (!withSwitch.ok) throw new TypeError(withSwitch.code);
    // The transfer switch brings its own 200 L reserve on top of the
    // generator's 100 L: the combined capacity is 300 L. Empty the tank first
    // so the fill is measurable.
    const emptySwitchTank: FarmState = {
      ...withSwitch.state,
      extendedSystems: {
        ...withSwitch.state.extendedSystems,
        power: {
          ...withSwitch.state.extendedSystems?.power,
          generatorFuelL: 0,
        },
      },
    };
    const filled = invokeTool('refuel_generator', emptySwitchTank, {
      litres: 500,
    });
    expect(filled.code).toBe('OK');
    expect(filled.state.extendedSystems?.power?.generatorFuelL).toBe(300);
  });
});

describe('F-GEN-11 infrastructure flood protection honours its expiry window', () => {
  test('expired protection is damaged; live protection is spared', () => {
    const base = withGenerator(baseState(), { conditionPct: 100 });
    const protectedState = protectAssetsFromFlood(
      base,
      ['GEN-1'],
      105,
      0,
    ).state;
    const day110: FarmState = {
      ...protectedState,
      clock: { ...protectedState.clock, yearIndex: 0, day: 110 },
    };
    const expired = applyFloodAssetExposure(day110, day110.clock, 1, 'flood-a');
    expect(assetById(expired.state, 'GEN-1').conditionPct).toBeLessThan(100);

    const liveState = protectAssetsFromFlood(base, ['GEN-1'], 120, 0).state;
    const day110Live: FarmState = {
      ...liveState,
      clock: { ...liveState.clock, yearIndex: 0, day: 110 },
    };
    const spared = applyFloodAssetExposure(
      day110Live,
      day110Live.clock,
      1,
      'flood-b',
    );
    expect(assetById(spared.state, 'GEN-1').conditionPct).toBe(100);
  });
});

describe('F-GEN-12 failed generator does not block pasture assignment', () => {
  test('a failed generator is allowed; a failed gate still blocks', () => {
    const base = baseState();
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const { cropStand: _crop, energyUse: _energy, ...cleanField } = field;
    const cleanState: FarmState = { ...base, fields: [cleanField] };
    const failedGenerator = withGenerator(cleanState, {
      failed: true,
      failedYearIndex: 0,
      failedDay: 1,
    });
    expect(
      validatePastureAssignment(failedGenerator, cleanField.id, 1).ok,
    ).toBe(true);
    const failedGate = addInfrastructureAsset(cleanState, {
      id: 'GATE-FAIL',
      kind: 'gate',
      conditionPct: 10,
      repairCostCents: 1_000,
    });
    const withFailedGate: FarmState = {
      ...failedGate,
      extendedSystems: {
        ...failedGate.extendedSystems,
        infrastructure: {
          ...failedGate.extendedSystems?.infrastructure,
          assets: assetsOf(failedGate).map((asset) =>
            asset.id === 'GATE-FAIL'
              ? { ...asset, failed: true, failedYearIndex: 0, failedDay: 1 }
              : asset,
          ),
        },
      },
    };
    const result = validatePastureAssignment(withFailedGate, cleanField.id, 1);
    expect(result.ok).toBe(false);
    expect(result.code).toBe('PASTURE_ASSET_FAILED');
    expect(result.enablingTool).toBe('repair_infrastructure_asset');
  });
});

describe('F-GEN-13 storm damage notice discloses damaged asset ids', () => {
  test('a storm that damages the generator names its id in the notice', () => {
    const state = withGenerator(baseState(), { conditionPct: 100 });
    const result = applyStructureWeatherDamage(state, {
      eventId: 'hail',
      severity: 1,
      assetIds: ['GEN-1'],
      clock: state.clock,
    });
    expect(result.damagedAssetIds).toContain('GEN-1');
    const notice = result.state.notices.find(
      (entry) =>
        entry.code.startsWith('STRUCTURE_STORM_DAMAGE') ||
        entry.code === 'INFRASTRUCTURE_STORM_DAMAGE',
    );
    expect(notice).toBeDefined();
    expect(notice?.damagedAssetIds).toContain('GEN-1');
    expect(notice?.message).toContain('GEN-1');
    expect(['repair_infrastructure_asset', 'repair_structure']).toContain(
      notice?.enablingTool,
    );
  });
});
