/** Acceptance tests for sparse automation effects and their status seams. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { applyAutomationEffect } from '../../src/farmbench/engine/automation-effects.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { theftDeterrenceFactor } from '../../src/farmbench/engine/farm-security.ts';
import { lowGeneratorReserveAlert } from '../../src/farmbench/engine/power-system.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();

/** Opening state with one installed asset of the given kind. */
function withAsset(
  state: FarmState,
  kind: Parameters<typeof applyAutomationEffect>[1],
) {
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      automationAssets: {
        assets: [
          {
            id: 'AUTO-EFFECT',
            kind,
            installedYearIndex: state.clock.yearIndex,
            installedDay: state.clock.day,
            conditionPct: 100,
          },
        ],
      },
    },
  };
}

/** Tool results with loosely typed data for boundary assertions. */
interface LooseToolResult {
  readonly code: string;
  readonly data?: Record<string, unknown>;
}

/** Wraps invokeTool so result data can be indexed by key. */
async function toolCall(
  session: unknown,
  name: string,
  args?: unknown,
): Promise<LooseToolResult> {
  const result = await invokeTool(session as never, name, args as never);
  return result as unknown as LooseToolResult;
}

// @lat: [[tests/unit#Automation and energy readiness fixes#Automation effect notices are honest about their seams]]
describe('automation fixes: sparse effects and notices', () => {
  test('F10 robotic milker stamps milking state but creates no milk lot', () => {
    const state = {
      ...buildStartingState(catalog),
      livestock: buildStartingState(catalog).livestock.map((herd) => ({
        ...herd,
        speciesId: 'dairy_cow' as const,
        missedMilkings: 2,
      })),
    };
    const before = state.inventory.length;
    const result = applyAutomationEffect(state, 'robotic_milker', state.clock);
    expect(result.state.livestock[0]?.missedMilkings).toBe(0);
    expect(result.state.inventory.length).toBe(before);
    expect(result.notes[0]?.message).toContain('collect');
    expect(result.notes[0]?.message).toContain('withdrawal');
  });

  test('F10 irrigation tuning and the timer work order are named as separate seams', () => {
    const state = {
      ...buildStartingState(catalog),
      fields: buildStartingState(catalog).fields.map((field) => ({
        ...field,
        pivotUniformityPct: 80,
      })),
    };
    const tuned = applyAutomationEffect(
      state,
      'irrigation_controller',
      state.clock,
    );
    expect(tuned.notes[0]?.message).toContain('activate_work_order');
    expect(tuned.notes[0]?.message).toContain('separate');
    expect(tuned.state.fields[0]?.pivotUniformityPct).toBeGreaterThan(80);
  });

  test('F10 camera and generator notices disclose their indirect, gated seams', async () => {
    const base = withAsset(buildStartingState(catalog), 'security_camera');
    const camera = applyAutomationEffect(base, 'security_camera', base.clock);
    expect(camera.state).toBe(base);
    expect(camera.notes[0]?.message).toContain('gated theft-night path');
    const generator = withAsset(
      buildStartingState(catalog),
      'generator_auto_transfer',
    );
    const standby = applyAutomationEffect(
      generator,
      'generator_auto_transfer',
      generator.clock,
    );
    expect(standby.state).toBe(generator);
    expect(standby.notes[0]?.message).toContain('installed at purchase');
    const run = await createRun({ seed: 'automation-effect-status' });
    const session = createSession({ ...run, state: base });
    const status = await toolCall(session, 'get_automation_status', {});
    const security = status.data?.['security'] as
      | {
          readonly theftDeterrenceFactor?: number;
          readonly camerasPowered?: boolean;
        }
      | undefined;
    expect(security?.theftDeterrenceFactor).toBe(theftDeterrenceFactor(base));
    expect(security?.camerasPowered).toBe(true);
  });

  test('F4/F10 a low generator reserve and worn switch are readable from status', async () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        power: {
          gridUp: true,
          generatorKw: 20,
          generatorFuelL: 1,
          autoTransfer: true,
          outageDaysRemaining: 0,
        },
        automationAssets: {
          assets: [
            {
              id: 'AUTO-GEN',
              kind: 'generator_auto_transfer',
              installedYearIndex: base.clock.yearIndex,
              installedDay: base.clock.day,
              conditionPct: 0,
            },
          ],
        },
      },
    };
    expect(lowGeneratorReserveAlert(state)?.enablingTool).toBe(
      'refuel_generator',
    );
    const run = await createRun({ seed: 'automation-generator-status' });
    const session = createSession({ ...run, state });
    const status = await toolCall(session, 'get_power_status', {});
    expect(status.data?.['generatorKw']).toBe(20);
    expect(status.data?.['autoTransfer']).toBe(true);
    expect(status.data?.['installedSwitchConditionPct']).toEqual([0]);
    expect(
      (status.data?.['lowReserveAlert'] as { enablingTool?: string } | null)
        ?.enablingTool,
    ).toBe('refuel_generator');
  });
});
