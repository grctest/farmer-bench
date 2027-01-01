/** Regressions for the night-passes-farmer extra-readiness findings. */
// @lat: [[unit-engine#Engine unit tests#automation-rules]]
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { runNightAutomations } from '../../../src/farmbench/engine/automation.ts';
import { buyAutomationAsset } from '../../../src/farmbench/engine/automation-assets.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { capacityResourcesForState } from '../../../src/farmbench/engine/scheduler/capacity.ts';
import { createSchedulerSystem } from '../../../src/farmbench/engine/scheduler/index.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { exportToolSchemas } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const SEED = 'night-passes-regressions';

function nightClock(state: FarmState, day: number): FarmState['clock'] {
  return {
    ...state.clock,
    day,
    phase: 'night',
    ticks: (day - 1) * 4 + 3,
  };
}

function dryIrrigationState(): FarmState {
  const base = buildStartingState(catalog);
  const field = base.fields[0];
  if (field === undefined) throw new TypeError('opening has no field');
  return {
    ...base,
    clock: nightClock(base, 200),
    fields: base.fields.map((candidate) =>
      candidate.id === field.id
        ? {
            ...candidate,
            soil: { ...candidate.soil, waterMm: candidate.soil.wiltingPointMm },
          }
        : candidate,
    ),
    automation: {
      rules: [
        {
          id: 'R-IRR',
          kind: 'irrigation_timer',
          fieldId: field.id,
          enabled: true,
          triggerPct: 100,
          amount: 6,
          createdYearIndex: 0,
          createdDay: 1,
        },
      ],
    },
  };
}

function irrigationBlocker(state: FarmState): string | undefined {
  const result = runNightAutomations(state, state.clock, SEED);
  return result.executions.find((entry) => entry.ruleId === 'R-IRR')?.blocker;
}

describe('night-passes-farmer regressions', () => {
  test('runNightAutomations refuses to run outside the Night phase', () => {
    const state = buildStartingState(catalog);
    const result = runNightAutomations(state, {
      ...state.clock,
      phase: 'morning',
    });
    expect(result.executions).toEqual([]);
    expect(result.state).toBe(state);
  });

  test('set_automation publishes advisoryOnly, prerequisite, ruleAssets and catalog', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(run);
    const result = await invokeTool(session, 'set_automation', {
      ruleType: 'frost_heater',
      fieldId: 'F-001',
    });
    expect(result.code).toBe('OK');
    const data = result.data as Record<string, unknown>;
    expect(data['advisoryOnly']).toBe(true);
    expect(String(data['prerequisite'])).toContain('buy_automation');
    expect(Array.isArray(data['ruleAssets'])).toBe(true);
    expect(data['catalog']).toBeDefined();
  });

  test('set_automation refuses a second differently scoped default-id rule', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(run);
    const first = await invokeTool(session, 'set_automation', {
      ruleType: 'irrigation_timer',
      fieldId: 'F-001',
      triggerPct: 30,
      amount: 4,
    });
    expect(first.code).toBe('OK');
    const second = await invokeTool(session, 'set_automation', {
      ruleType: 'irrigation_timer',
      fieldId: 'F-001',
      triggerPct: 50,
      amount: 8,
    });
    expect(second.code).toBe('VALIDATION_ERROR');
    expect(session.run.state.automation?.rules).toHaveLength(1);
  });

  test('set_automation schema exposes the real camelCase contract', () => {
    const schema = exportToolSchemas().find(
      (entry) => entry.name === 'set_automation',
    );
    const properties = (schema?.inputSchema['properties'] ?? {}) as Record<
      string,
      unknown
    >;
    for (const key of [
      'ruleType',
      'ruleId',
      'fieldId',
      'herdId',
      'assetId',
      'triggerPct',
      'amount',
      'enabled',
      'cancel',
    ]) {
      expect(properties[key], `set_automation exposes ${key}`).toBeDefined();
    }
  });

  test('set_automation still accepts snake_case arguments through dispatch', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(run);
    const result = await invokeTool(session, 'set_automation', {
      rule_type: 'security',
      rule_id: 'SNAKE-1',
    });
    expect(result.code).toBe('OK');
    expect(session.run.state.automation?.rules[0]?.id).toBe('SNAKE-1');
  });

  test('each irrigation auto-activation blocker names itself', () => {
    const baseIrrigation = dryIrrigationState();
    expect(irrigationBlocker(baseIrrigation)).toBe('auto_activate_disabled');

    const configOn: FarmState = {
      ...baseIrrigation,
      runConfig: { autoActivateIrrigationEnabled: true },
    };
    expect(irrigationBlocker(configOn)).toBe('no_controller_asset');

    const withController: FarmState = {
      ...configOn,
      extendedSystems: {
        ...configOn.extendedSystems,
        automationAssets: {
          assets: [
            {
              id: 'IRR-CTRL',
              kind: 'irrigation_controller',
              installedYearIndex: 0,
              installedDay: 1,
              conditionPct: 100,
            },
          ],
        },
      },
    };
    expect(irrigationBlocker(withController)).toBe('no_pivot_machine');

    const withPivot: FarmState = {
      ...withController,
      machinery: {
        ...withController.machinery,
        machines: [
          ...withController.machinery.machines,
          {
            machineId: 'M-PIVOT',
            equipmentId: 'irrigation_pivot',
            condition: 100,
            engineHours: 0,
            resaleValueCents: 0,
          } as (typeof withController.machinery.machines)[number],
        ],
      },
    };
    const auto = runNightAutomations(withPivot, withPivot.clock, SEED);
    const execution = auto.executions.find((entry) => entry.ruleId === 'R-IRR');
    expect(execution?.blocker).toBeUndefined();
    expect(execution?.reason).toContain('auto_activated');
  });

  test('advisory notices dedupe per rule per year and skip duplicate executed notices', () => {
    const base = buildStartingState(catalog);
    const herd = base.livestock[0];
    if (herd === undefined) throw new TypeError('opening has no herd');
    const state: FarmState = {
      ...base,
      clock: nightClock(base, 1),
      automation: {
        rules: [
          {
            id: 'R-FEED',
            kind: 'auto_feeder',
            herdId: herd.id,
            enabled: true,
            createdYearIndex: 0,
            createdDay: 1,
          },
        ],
      },
    };
    const system = createSchedulerSystem({
      resources: capacityResourcesForState(state),
      crops: catalog.crops,
      grainHandling: catalog.grainHandling,
    });
    const first = system.run(state, {
      completedClock: state.clock,
      seed: SEED,
    });
    expect(
      first.notices.filter(
        (notice) => notice.code === 'AUTOMATION_RULE_ADVISORY',
      ),
    ).toHaveLength(1);
    expect(
      first.notices.some(
        (notice) =>
          notice.code === 'AUTOMATION_EXECUTED' &&
          notice.message.includes('no_execution_seam'),
      ),
    ).toBe(false);
    const second = system.run(
      { ...first, clock: nightClock(first, 2) },
      { completedClock: nightClock(first, 2), seed: SEED },
    );
    expect(
      second.notices.filter(
        (notice) => notice.code === 'AUTOMATION_RULE_ADVISORY',
      ),
    ).toHaveLength(1);
  });

  test('a bound standing rule runs across consecutive Nights', () => {
    const base = buildStartingState(catalog);
    const herd = base.livestock[0];
    if (herd === undefined) throw new TypeError('opening has no herd');
    const bought = buyAutomationAsset(base, 'auto_feeder', herd.id, base.clock);
    expect(bought.ok).toBe(true);
    const assetId =
      bought.state.extendedSystems?.automationAssets?.assets[0]?.id;
    expect(assetId).toBeDefined();
    let state: FarmState = {
      ...bought.state,
      clock: nightClock(bought.state, 1),
      automation: {
        rules: [
          {
            id: 'R-FEED',
            kind: 'auto_feeder',
            herdId: herd.id,
            assetId,
            enabled: true,
            createdYearIndex: 0,
            createdDay: 1,
          },
        ],
      },
    };
    for (const day of [1, 2, 3]) {
      const result = runNightAutomations(
        { ...state, clock: nightClock(state, day) },
        nightClock(state, day),
        SEED,
      );
      const execution = result.executions.find(
        (entry) => entry.ruleId === 'R-FEED',
      );
      expect(execution?.applied).toBe(true);
      state = result.state;
    }
    expect(
      state.extendedSystems?.automationAssets?.assets[0]?.conditionPct ?? 100,
    ).toBeLessThan(100);
  });
});
