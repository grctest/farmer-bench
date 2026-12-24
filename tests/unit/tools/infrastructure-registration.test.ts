/**
 * Infrastructure tool surfaces: registration refuses a full inventory or an
 * unknown field before cash moves, the description matches what the handler
 * honours, and the generator deadline/watch rows name the power surfaces.
 */
import '../../../src/farmbench/runner/tool-validation.ts';
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  addInfrastructureAsset,
  MAX_INFRASTRUCTURE_ASSETS,
} from '../../../src/farmbench/engine/infrastructure-assets.ts';
import { infrastructureDueDay } from '../../../src/farmbench/engine/infrastructure-service.ts';
import { namedDeadlines } from '../../../src/farmbench/engine/observe-alerts.ts';
import {
  ASSET_WATCH_AFFECTS_BY_KIND,
  ASSET_WATCH_KIND_BY_INFRASTRUCTURE_KIND,
  projectAssetWatch,
} from '../../../src/farmbench/engine/observe-views.ts';
import type { PowerState } from '../../../src/farmbench/engine/power-system.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type {
  ToolInvocationContext,
  ToolInvocationResult,
} from '../../../src/farmbench/tools/registry-types.ts';

const catalog = await loadCatalogBundle();
const context: ToolInvocationContext = {
  catalog,
  seed: 'infrastructure-registration',
};

function base(): FarmState {
  return buildStartingState(catalog);
}

function firstFieldId(state: FarmState): string {
  const fieldId = state.fields[0]?.id;
  if (fieldId === undefined) throw new Error('missing field');
  return fieldId;
}

function invoke(
  name: string,
  state: FarmState,
  args: unknown,
): ToolInvocationResult {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`${name} tool missing`);
  return tool.invoke(state, args, context);
}

function dataOf(result: ToolInvocationResult): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}

function withAssetCount(state: FarmState, count: number): FarmState {
  const fieldId = firstFieldId(state);
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      infrastructure: {
        assets: Array.from({ length: count }, (_, index) => ({
          id: `IF-CAP-${String(index).padStart(3, '0')}`,
          kind: 'lane' as const,
          fieldId,
          conditionPct: 100,
          dueDay: 365,
          repairCostCents: 1_000,
        })),
      },
    },
  };
}

function withPower(state: FarmState, power: PowerState): FarmState {
  return {
    ...state,
    extendedSystems: { ...state.extendedSystems, power },
  };
}

function failAsset(state: FarmState, assetId: string): FarmState {
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      infrastructure: {
        ...state.extendedSystems?.infrastructure,
        assets: (state.extendedSystems?.infrastructure?.assets ?? []).map(
          (asset) =>
            asset.id === assetId ? { ...asset, failed: true } : asset,
        ),
      },
    },
  };
}

// @lat: [[tests/unit-tools#infrastructure registration surfaces]]
describe('infrastructure registration surfaces', () => {
  test('the 101st registration is refused with no cash or inventory movement', () => {
    const state = withAssetCount(base(), MAX_INFRASTRUCTURE_ASSETS);
    const cashBefore = state.finance.cashCents;
    const result = invoke('register_infrastructure_asset', state, {
      kind: 'lane',
      fieldId: firstFieldId(state),
    });
    expect(result.code).toBe('RECORD_CAP_EXCEEDED');
    expect(result.state).toBe(state);
    expect(result.state.finance.cashCents).toBe(cashBefore);
    expect(result.state.extendedSystems?.infrastructure?.assets).toHaveLength(
      MAX_INFRASTRUCTURE_ASSETS,
    );
    expect(dataOf(result)['maxAssets']).toBe(MAX_INFRASTRUCTURE_ASSETS);
    expect(dataOf(result)['enablingTool']).toBe('get_infrastructure_status');
  });

  test("a typo'd field id is refused before cash moves", () => {
    const state = base();
    const result = invoke('register_infrastructure_asset', state, {
      kind: 'lane',
      fieldId: 'FIELD-DOES-NOT-EXIST',
    });
    expect(result.code).toBe('UNKNOWN_FIELD');
    expect(result.state).toBe(state);
    expect(dataOf(result)['fieldId']).toBe('FIELD-DOES-NOT-EXIST');
    expect(dataOf(result)['enablingTool']).toBe('get_fields');
  });

  test('the description promises only what the handler honours', () => {
    const tool = findTool('register_infrastructure_asset');
    if (tool === undefined) throw new Error('missing registration tool');
    expect(tool.description).toContain('engine sets condition');
    expect(tool.description).toContain('ignoredArgs');
    expect(tool.description).not.toContain('with condition, annual due day');

    const state = base();
    const result = invoke('register_infrastructure_asset', state, {
      kind: 'gate',
      fieldId: firstFieldId(state),
      conditionPct: 1,
      dueDay: 2,
      repairCostCents: 3,
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['ignoredArgs']).toEqual([
      'conditionPct',
      'dueDay',
      'repairCostCents',
    ]);
    const asset = result.state.extendedSystems?.infrastructure?.assets.at(-1);
    expect(asset?.conditionPct).toBe(100);
    expect(asset?.dueDay).toBe(infrastructureDueDay('gate'));
    expect(result.state.finance.cashCents).toBeLessThan(
      state.finance.cashCents,
    );
  });

  test('the engine inventory seam enforces the same cap and field existence', () => {
    const full = withAssetCount(base(), MAX_INFRASTRUCTURE_ASSETS);
    expect(() =>
      addInfrastructureAsset(full, {
        id: 'IF-OVER-CAP',
        kind: 'lane',
        fieldId: firstFieldId(full),
        conditionPct: 100,
        repairCostCents: 1_000,
      }),
    ).toThrow(/limit/);
    expect(() =>
      addInfrastructureAsset(base(), {
        id: 'IF-BAD-FIELD',
        kind: 'lane',
        fieldId: 'FIELD-DOES-NOT-EXIST',
        conditionPct: 100,
        repairCostCents: 1_000,
      }),
    ).toThrow(/unknown field/);
  });

  test('a registered generator supplies power hardware but not the transfer switch', () => {
    const state = base();
    const before = state.extendedSystems?.power;
    const result = invoke('register_infrastructure_asset', state, {
      kind: 'generator',
      assetId: 'IF-GEN-TRANSFER',
    });
    expect(result.code).toBe('OK');
    const power = result.state.extendedSystems?.power;
    expect(power?.generatorKw ?? 0).toBeGreaterThan(before?.generatorKw ?? 0);
    expect(power?.generatorFuelL ?? 0).toBeGreaterThan(
      before?.generatorFuelL ?? 0,
    );
    // The automation transfer switch stays the only auto-transfer authority.
    expect(power?.autoTransfer ?? false).toBe(before?.autoTransfer ?? false);
  });

  test('the generator deadline names refuel_generator and clears once fuelled', () => {
    const dry = withPower(base(), {
      gridUp: false,
      generatorKw: 20,
      generatorFuelL: 0,
      autoTransfer: true,
      outageDaysRemaining: 3,
    });
    const refuelDeadline = namedDeadlines(dry, 0, 1).find(
      (deadline) => deadline.kind === 'generator_refuel',
    );
    expect(refuelDeadline).toBeDefined();
    expect(refuelDeadline?.enablingTool).toBe('refuel_generator');

    const fuelled = invoke('refuel_generator', dry, { litres: 10 });
    expect(fuelled.code).toBe('OK');
    expect(
      namedDeadlines(fuelled.state, 0, 1).some(
        (deadline) => deadline.kind === 'generator_refuel',
      ),
    ).toBe(false);
  });

  test('F-14-11: refuel draws yard diesel first and caps at the generator tank', () => {
    const state = withPower(base(), {
      gridUp: false,
      generatorKw: 20,
      generatorFuelL: 0,
      autoTransfer: true,
      outageDaysRemaining: 3,
    });
    const yardStock = (target: FarmState): number =>
      target.inventory
        .filter((lot) => lot.productId === 'diesel')
        .reduce((total, lot) => total + lot.quantity, 0);
    const before = yardStock(state);
    const fuelled = invoke('refuel_generator', state, { litres: 10 });
    expect(fuelled.code).toBe('OK');
    const fromYard = Math.min(10, before);
    expect(dataOf(fuelled)['fromYardL']).toBe(fromYard);
    expect(dataOf(fuelled)['deliveredL']).toBe(10 - fromYard);
    expect(yardStock(fuelled.state)).toBeCloseTo(before - fromYard, 5);
    expect(fuelled.state.extendedSystems?.power?.generatorFuelL).toBe(10);

    const capped = invoke('refuel_generator', fuelled.state, { litres: 1000 });
    expect(capped.code).toBe('OK');
    expect((capped.state.extendedSystems?.power?.generatorFuelL ?? 0)).toBe(
      200,
    );
    expect(dataOf(capped)['capacityL']).toBe(200);
  });

  test('a generator watch row reports the power affect and power status', () => {
    expect(ASSET_WATCH_KIND_BY_INFRASTRUCTURE_KIND.generator).toBe('power');
    expect(ASSET_WATCH_AFFECTS_BY_KIND.power).toEqual(['power']);

    const state = addInfrastructureAsset(base(), {
      id: 'IF-WATCH-GENERATOR',
      kind: 'generator',
      conditionPct: 100,
      repairCostCents: 1_000,
    });
    const healthy = projectAssetWatch(state).find(
      (row) => row.assetId === 'IF-WATCH-GENERATOR',
    );
    expect(healthy).toMatchObject({
      kind: 'power',
      serviceState: 'ok',
      affects: ['power'],
      enablingTool: 'get_power_status',
    });

    const failed = projectAssetWatch(
      failAsset(state, 'IF-WATCH-GENERATOR'),
    ).find((row) => row.assetId === 'IF-WATCH-GENERATOR');
    expect(failed).toMatchObject({
      serviceState: 'blocked',
      affects: ['power'],
      enablingTool: 'repair_infrastructure_asset',
    });
  });
});
