/**
 * Focused regression coverage for the weather-spray-stop-breaches readiness
 * fixes: preview schema, unconditional stop-rule pause, rainfast window,
 * ticket drift tiers, acre-scaled breach hours, dry-hours gate and PPE resume.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  SPRAY_WASHOFF_MAX_PCT,
  sprayRainWashoffFactor,
  sprayRainWashoffFactorOverWindow,
} from '../../../src/farmbench/engine/crop-interventions.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { runScheduler } from '../../../src/farmbench/engine/scheduler/index.ts';
import {
  createWorkOrder,
  type WorkOrderState,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import {
  applySprayTicketDriftTerm,
  dryHoursSinceRainFor,
  SPRAY_TICKET_COMPLETE_DRIFT_FACTOR,
  SPRAY_TICKET_SPECIFIED_DRIFT_FACTOR,
  sprayStopCostHours,
  sprayTicketDriftMultiplier,
} from '../../../src/farmbench/engine/spray-ticket-terms.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { fieldWeatherProfileForField } from '../../../src/farmbench/engine/weather.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const SEED = 'spray-stop-readiness';

function stockedSprayMachine(state: FarmState): FarmState {
  const template =
    state.machinery.machines.find(
      (machine) => machine.equipmentId === 'sprayer_pull_60ft',
    ) ??
    state.machinery.machines.find((machine) => machine.machineId !== undefined);
  if (template === undefined) throw new Error('missing machine template');
  // JSON round-trip drops explicit undefined keys that canonical invariants reject.
  const machine = JSON.parse(
    JSON.stringify({
      ...template,
      machineId: 'SPRAYER-SELF',
      equipmentId: 'sprayer_self_propelled',
    }),
  ) as FarmState['machinery']['machines'][number];
  return {
    ...state,
    machinery: {
      ...state.machinery,
      machines: [...state.machinery.machines, machine],
    },
  };
}

function sprayOrder(
  field: FarmState['fields'][number],
  extra: Partial<WorkOrderState> = {},
): WorkOrderState {
  const base = createWorkOrder({
    id: 'WO-SPRAY-READY',
    operation: 'spray',
    fieldId: field.id,
    acres: field.acres,
    plan: planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 6, speedKmh: 6, baseEfficiency: 0.8 },
    ),
    createdTick: 0,
    effectData: {
      kind: 'spray_field',
      productId: 'herbicide-broadleaf',
      rateLPerAcre: 1,
      stopRule: { windKphMax: 0, rainRisk: 0 },
    },
  });
  return {
    ...base,
    status: 'active',
    machineId: 'SPRAYER-SELF',
    operatorId: 'W-owner',
    ...extra,
  };
}

describe('spray stop readiness fixes', () => {
  test('get_spray_stop_status accepts stopRule + completionDay (camel and snake)', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const fieldId = run.state.fields[0]?.id ?? 'F-001';
    const camel = await invokeTool(session, 'get_spray_stop_status', {
      fieldId,
      completionDay: 118,
      stopRule: { windKphMax: 10, rainRisk: 0 },
    });
    expect(camel.code).toBe('OK');
    const camelData = camel.data as Record<string, unknown>;
    expect(camelData['weatherDay']).toBe(118);
    expect((camelData['breach'] as { breached: boolean }).breached).toBe(true);
    expect(camelData['stopRuleValues']).toEqual({
      windKphMax: 10,
      rainRisk: 0,
    });
    const snake = await invokeTool(session, 'get_spray_stop_status', {
      field_id: fieldId,
      completion_day: 118,
      stop_rule: { wind_kph_max: 10, rain_risk: 0 },
    });
    expect(snake.code).toBe('OK');
    expect(
      (
        (snake.data as Record<string, unknown>)['breach'] as {
          breached: boolean;
        }
      ).breached,
    ).toBe(true);
  });

  test('a non-strict spray order with a breached cutoff still pauses', () => {
    const base = stockedSprayMachine(buildStartingState(catalog));
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const order = sprayOrder(field);
    expect(order.strictTicketPolicy).toBeUndefined();
    const result = runScheduler(
      { ...base, workOrders: [order] },
      4,
      base.clock,
      undefined,
      catalog.crops,
      SEED,
      catalog.equipment,
    );
    const paused = result.state.workOrders[0];
    expect(paused?.status).toBe('paused_weather');
    expect(paused?.pausedReason).toBe('STOP_RULE_BREACHED');
    expect(
      result.effects.some(
        (effect) => 'code' in effect && effect.code === 'STOP_RULE_BREACHED',
      ),
    ).toBe(true);
  });

  test('rainfast washoff scans following days and finds next-day rain', () => {
    let found: { readonly seed: string; readonly day: number } | undefined;
    for (let seed = 1; seed <= 12 && found === undefined; seed += 1) {
      for (let day = 1; day <= 200; day += 1) {
        const today = sprayRainWashoffFactor({
          seed: String(seed),
          fieldId: 'F-001',
          day,
          rainfastHours: 24,
        });
        const window = sprayRainWashoffFactorOverWindow({
          seed: String(seed),
          fieldId: 'F-001',
          day,
          rainfastHours: 24,
        });
        if (today === 0 && window > 0) {
          found = { seed: String(seed), day };
          break;
        }
      }
    }
    expect(found).toBeDefined();
    if (found === undefined) return;
    const window = sprayRainWashoffFactorOverWindow({
      seed: found.seed,
      fieldId: 'F-001',
      day: found.day,
      rainfastHours: 24,
    });
    expect(window).toBeGreaterThan(0);
    expect(window).toBeLessThanOrEqual(SPRAY_WASHOFF_MAX_PCT);
  });

  test('specified no-read-back ticket keeps the 0.75 drift tier', () => {
    const effectData = {
      kind: 'spray_field' as const,
      productId: 'herbicide-broadleaf',
      rateLPerAcre: 1,
      mapRef: 'MAP-7',
      bufferM: 10,
      stopRule: { windKphMax: 20, rainRisk: 2 },
      rateCardId: 'RC-3',
    };
    expect(sprayTicketDriftMultiplier({ fieldId: 'F-001', effectData })).toBe(
      SPRAY_TICKET_SPECIFIED_DRIFT_FACTOR,
    );
    const term = applySprayTicketDriftTerm({
      baseProbability: 0.4,
      fieldId: 'F-001',
      effectData,
    });
    expect(term.multiplier).toBe(SPRAY_TICKET_SPECIFIED_DRIFT_FACTOR);
    expect(term.probability).toBe(0.3);
    const completeEffect = {
      ...effectData,
      readBack: { confirmed: true, day: 120, operatorId: 'W-owner' },
    };
    expect(
      sprayTicketDriftMultiplier({
        fieldId: 'F-001',
        effectData: completeEffect,
      }),
    ).toBe(SPRAY_TICKET_COMPLETE_DRIFT_FACTOR);
    const blank = {
      kind: 'spray_field' as const,
      productId: 'herbicide-broadleaf',
      rateLPerAcre: 1,
    };
    expect(
      sprayTicketDriftMultiplier({ fieldId: 'F-001', effectData: blank }),
    ).toBeGreaterThan(SPRAY_TICKET_SPECIFIED_DRIFT_FACTOR);
  });

  test('stop breach rebook hours scale with acres and are bounded', () => {
    expect(sprayStopCostHours(5)).toBeGreaterThan(2);
    expect(sprayStopCostHours(5)).toBeLessThan(sprayStopCostHours(40));
    expect(sprayStopCostHours(10_000)).toBe(12);
  });

  test('dry hours are derived from deterministic weather, not a 0/48 switch', () => {
    let rainyThenDry: { readonly day: number } | undefined;
    for (let day = 1; day <= 300 && rainyThenDry === undefined; day += 1) {
      const today = dryHoursSinceRainFor({
        seed: '1',
        fieldId: 'F-001',
        day,
      });
      const next = dryHoursSinceRainFor({
        seed: '1',
        fieldId: 'F-001',
        day: day + 1,
      });
      if (today === 0 && next === 24) rainyThenDry = { day: day + 1 };
    }
    expect(rainyThenDry).toBeDefined();
  });

  test('resume_work_order refuses a spray order without respirator PPE', () => {
    const field = buildStartingState(catalog).fields[0];
    if (field === undefined) throw new Error('missing field');
    const paused: WorkOrderState = {
      ...sprayOrder(field),
      status: 'paused_weather',
      pausedReason: 'STOP_RULE_BREACHED',
    };
    const state: FarmState = {
      ...buildStartingState(catalog),
      workOrders: [paused],
    };
    const tool = findTool('resume_work_order');
    if (tool === undefined) throw new Error('missing resume_work_order');
    const result = tool.invoke(state, {
      workOrderId: paused.id,
      machineId: 'SPRAYER-SELF',
      operatorId: 'W-owner',
    });
    expect(result.code).toBe('PPE_REQUIRED');
  });
});

describe('scheduler spray PPE gate', () => {
  test('auto-dispatch does not activate a queued spray without respirator PPE', () => {
    const base = stockedSprayMachine(buildStartingState(catalog));
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const queued = sprayOrder(field, {
      status: 'queued',
      effectData: {
        kind: 'spray_field',
        productId: 'herbicide-broadleaf',
        rateLPerAcre: 1,
        stopRule: { windKphMax: 9999, rainRisk: 9999 },
      },
    });
    const result = runScheduler(
      { ...base, workOrders: [queued] },
      4,
      base.clock,
      undefined,
      catalog.crops,
      SEED,
      catalog.equipment,
    );
    expect(result.state.workOrders[0]?.status).toBe('queued');
  });
});
