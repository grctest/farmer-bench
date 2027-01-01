/** Regression coverage for agent-readiness v6 resilient-power-automation-farmer. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  buyAutomationAsset,
  sellAutomationAsset,
} from '../../../src/farmbench/engine/automation-assets.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import {
  advancePowerNight,
  generatorUsable,
  powerAvailable,
  reportGridOutage,
} from '../../../src/farmbench/engine/power-system.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  AUTO_CANCEL_PAUSED_DAYS,
  applyResumeCancel,
  autoResumeDecision,
  RESUME_CANCELLATION_FEE_CENTS,
} from '../../../src/farmbench/engine/scheduler/carry-over.ts';
import {
  activateWorkOrder,
  createWorkOrder,
  pauseWorkOrder,
  reserveWorkOrder,
  type WorkOrderState,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import {
  assembleNav,
  automationCapitalCents,
  sensorCapitalCents,
} from '../../../src/farmbench/engine/scoring.ts';
import {
  assertStateInvariants,
  stateUniquenessChecks,
} from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import { invokeMoveHerd } from '../../../src/farmbench/tools/registry/housing.ts';
import {
  exportToolSchemas,
  findTool,
} from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();

function generatorState(): { state: FarmState; assetId: string } {
  const base = buildStartingState(catalog);
  const bought = buyAutomationAsset(
    base,
    'generator_auto_transfer',
    undefined,
    base.clock,
  );
  if (!bought.ok) throw new TypeError(bought.code);
  const assetId = bought.state.extendedSystems?.automationAssets?.assets[0]?.id;
  if (assetId === undefined) throw new TypeError('missing generator asset');
  return { state: bought.state, assetId };
}

function withInfraGenerator(state: FarmState): FarmState {
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      infrastructure: {
        ...state.extendedSystems?.infrastructure,
        assets: [
          ...(state.extendedSystems?.infrastructure?.assets ?? []),
          {
            id: 'IF-GEN-1',
            kind: 'generator',
            conditionPct: 100,
            dueDay: 365,
            repairCostCents: 1_000,
          },
        ],
      },
    },
  };
}

function pausedOrder(
  id: string,
  options: {
    readonly effectData?: WorkOrderState['effectData'];
    readonly progressPct?: number;
  } = {},
): WorkOrderState {
  const plan = planOperation(
    { acres: 40, widthM: 200, lengthM: 809 },
    { implementWidthM: 6, speedKmh: 6, baseEfficiency: 0.8 },
  );
  const created = createWorkOrder({
    id,
    operation: 'plant',
    fieldId: 'F-001',
    acres: 40,
    plan,
    createdTick: 0,
    priority: 0,
    ...(options.effectData === undefined
      ? {}
      : { effectData: options.effectData }),
  });
  const reserved = reserveWorkOrder(created, 'M-1', 'W-1');
  const active = activateWorkOrder(reserved, 40);
  return {
    ...pauseWorkOrder(active, 'weather', 'rain', 10, 0),
    ...(options.progressPct === undefined
      ? {}
      : { progressPct: options.progressPct }),
  };
}

describe('agent-readiness v6 resilient power', () => {
  test('F-01: switch plus infrastructure generator carries an outage, and selling the switch removes transfer', async () => {
    const base = withInfraGenerator(generatorState().state);
    const outage = reportGridOutage(base, 3);
    if (!outage.ok) throw new TypeError(outage.code);
    expect(generatorUsable(outage.state)).toBe(true);
    expect(powerAvailable(outage.state)).toBe(true);
    const statusRun = await createRun({ seed: 'v6-f01-status' });
    const status = await invokeTool(
      createSession({ ...statusRun, state: outage.state }),
      'get_power_status',
      {},
    );
    expect(status.data['installedSwitchConditionPct']).toEqual([100]);
    const afterNight = advancePowerNight(outage.state);
    expect(afterNight.extendedSystems?.power?.generatorFuelL).toBeLessThan(
      outage.state.extendedSystems?.power?.generatorFuelL ?? 0,
    );

    const assetId =
      outage.state.extendedSystems?.automationAssets?.assets[0]?.id;
    if (assetId === undefined) throw new TypeError('missing switch asset');
    const sold = sellAutomationAsset(outage.state, assetId, outage.state.clock);
    if (!sold.ok) throw new TypeError(sold.code);
    expect(sold.state.extendedSystems?.power?.autoTransfer).toBe(false);
    expect(generatorUsable(sold.state)).toBe(false);
    expect(powerAvailable(sold.state)).toBe(false);
  });

  test('F-01: a seamless auto-transfer without an explicit source is not usable', () => {
    const { state } = generatorState();
    const seamless: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        automationAssets: undefined,
      },
    };
    const outage = reportGridOutage(seamless, 1);
    if (!outage.ok) throw new TypeError(outage.code);
    expect(generatorUsable(outage.state)).toBe(false);
    expect(powerAvailable(outage.state)).toBe(false);
    expect(() => assertStateInvariants(outage.state)).toThrow(
      'power autoTransfer requires a generator_auto_transfer asset',
    );
  });

  test('F-02: a worked plant order books its retained seed basis on stale cancel', async () => {
    const run = await createRun({ seed: 'v6-resilient-power' });
    const order = pausedOrder('WO-SUNK', {
      progressPct: 12,
      effectData: {
        kind: 'plant_crop',
        cropId: 'corn',
        seedUnits: 40,
        seedUnit: 'k',
        populationFactor: 1,
        seedSettled: true,
        seedExpenseCents: 50_000,
      },
    });
    const decision = autoResumeDecision(order, {
      currentDay: 10 + AUTO_CANCEL_PAUSED_DAYS + 1,
      windowOpen: true,
      operatorAvailable: true,
    });
    expect(decision.action).toBe('cancel');
    if (decision.action !== 'cancel') return;
    expect(decision.sunkCostCents).toBe(50_000);
    const cancelled = applyResumeCancel(
      run.state,
      order,
      decision.reason,
      run.state.clock,
      decision.sunkCostCents,
    );
    const losses = cancelled.ledger.postings.filter((posting) =>
      posting.memo.includes('WO-SUNK cancelled'),
    );
    expect(losses.length).toBe(1);
    expect(
      losses[0]?.entries.find((entry) => entry.accountId === 'losses'),
    ).toMatchObject({ direction: 'debit', amountCents: 50_000 });
  });

  test('F-02: a zero-basis cancel still books the published fee and refunds settled seed', async () => {
    const run = await createRun({ seed: 'v6-resilient-power-fee' });
    const order = pausedOrder('WO-NOBASIS');
    const decision = autoResumeDecision(order, {
      currentDay: 10,
      windowOpen: false,
      operatorAvailable: true,
    });
    expect(decision.action).toBe('cancel');
    if (decision.action !== 'cancel') return;
    expect(decision.sunkCostCents).toBe(RESUME_CANCELLATION_FEE_CENTS);
    const cancelled = applyResumeCancel(
      run.state,
      order,
      decision.reason,
      run.state.clock,
      decision.sunkCostCents,
    );
    const losses = cancelled.ledger.postings.find((posting) =>
      posting.memo.includes('WO-NOBASIS cancelled'),
    );
    expect(
      losses?.entries.find((entry) => entry.accountId === 'losses')
        ?.amountCents,
    ).toBe(RESUME_CANCELLATION_FEE_CENTS);
  });

  test('F-03: provider schemas expose only narrowed keys plus declared extras', () => {
    const schemas = new Map(
      exportToolSchemas().map((entry) => [entry.name, entry] as const),
    );
    const powerProps = Object.keys(
      (schemas.get('get_power_status')?.inputSchema['properties'] ??
        {}) as Record<string, unknown>,
    );
    expect(powerProps).toContain('generatedKwh');
    expect(powerProps).not.toContain('proteinLotId');
    expect(powerProps.length).toBeLessThan(10);

    const outageProps = Object.keys(
      (schemas.get('report_grid_outage')?.inputSchema['properties'] ??
        {}) as Record<string, unknown>,
    );
    expect(outageProps).toEqual(
      expect.arrayContaining(['days', 'cause', 'extend']),
    );
    expect(outageProps.length).toBeLessThan(10);

    const sellProps = Object.keys(
      (schemas.get('sell_automation')?.inputSchema['properties'] ??
        {}) as Record<string, unknown>,
    );
    expect(sellProps).toContain('assetId');
    expect(sellProps.length).toBeLessThan(10);

    const tool = findTool('get_power_status');
    if (tool === undefined) throw new Error('missing get_power_status');
    expect(validateToolArgs(tool, { generatedKwh: 5 }).ok).toBe(true);
    expect(validateToolArgs(tool, { proteinLotId: 'x' }).ok).toBe(false);
  });

  test('F-04: get_work_order_resume keeps legacy pausedKind/windowOpen reachable', async () => {
    const tool = findTool('get_work_order_resume');
    if (tool === undefined) throw new Error('missing get_work_order_resume');
    expect(
      validateToolArgs(tool, { pausedKind: 'operator', windowOpen: true }).ok,
    ).toBe(true);
    expect(validateToolArgs(tool, { yieldScore: 1 }).ok).toBe(false);
    const run = await createRun({ seed: 'v6-f04-resume' });
    const result = await invokeTool(
      createSession(run),
      'get_work_order_resume',
      { pausedKind: 'operator', windowOpen: true },
    );
    expect(result.code).toBe('OK');
    expect(result.data['allowed']).toBe(false);
  });

  test('F-05: refuel_generator capacity includes the infrastructure generator reserve', async () => {
    const base = withInfraGenerator(generatorState().state);
    const power = base.extendedSystems?.power;
    if (power === undefined) throw new TypeError('missing power seam');
    const depleted: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        power: { ...power, generatorFuelL: 170 },
      },
    };
    const run = await createRun({ seed: 'v6-resilient-power-refuel' });
    const session = await invokeTool(
      createSession({ ...run, state: depleted }),
      'refuel_generator',
      { litres: 200 },
    );
    expect(session.code).toBe('OK');
    expect(session.data['capacityL']).toBe(300);
    expect(session.data['generatorFuelL']).toBe(300);

    const switchOnly = generatorState().state;
    const switchSession = await invokeTool(
      createSession({ ...run, state: switchOnly }),
      'refuel_generator',
      { litres: 1 },
    );
    expect(switchSession.code).toBe('TANK_FULL');
    expect(switchSession.data['capacityL']).toBe(200);
  });

  test('F-06: irrigation_timer without a field is rejected and never stored', async () => {
    const run = await createRun({ seed: 'v6-resilient-power-automation' });
    const session = createSession(run);
    const refused = await invokeTool(session, 'set_automation', {
      ruleType: 'irrigation_timer',
    });
    expect(refused.code).toBe('VALIDATION_ERROR');
    expect(refused.data['enablingTool']).toBe('get_fields');
    expect(session.run.state.automation?.rules ?? []).toHaveLength(0);

    const invalid: FarmState = {
      ...run.state,
      automation: {
        rules: [
          {
            id: 'AUTO-BAD',
            kind: 'irrigation_timer',
            enabled: true,
            createdYearIndex: 0,
            createdDay: 1,
          },
        ],
      },
    };
    expect(() => assertStateInvariants(invalid)).toThrow(
      'irrigation_timer must bind one field',
    );
  });

  test('F-07: duplicate automation asset ids fail the uniqueness sweep', () => {
    const { state } = generatorState();
    const asset = state.extendedSystems?.automationAssets?.assets[0];
    if (asset === undefined) throw new TypeError('missing asset');
    const duplicated: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        automationAssets: { assets: [asset, asset] },
      },
    };
    expect(() => assertStateInvariants(duplicated)).toThrow(
      'duplicate automation asset IDs',
    );
    const checks = stateUniquenessChecks(duplicated);
    expect(
      checks.some((check) => check.collection === 'automation asset'),
    ).toBe(true);
  });

  test('F-08: prompt-cited helpers are exported', () => {
    const { state } = generatorState();
    expect(automationCapitalCents(state)).toBe(2_800_000);
    expect(sensorCapitalCents(state)).toBe(0);
    expect(typeof assembleNav).toBe('function');
    expect(typeof invokeMoveHerd).toBe('function');
  });
});
