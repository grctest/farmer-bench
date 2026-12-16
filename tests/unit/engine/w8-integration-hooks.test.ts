/** Isolated coverage for W8 market/drying/water/traffic integration hooks. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  AERATION_MAX_AIRFLOW_HOURS_PER_CALL,
  aerateGrainLot,
} from '../../../src/farmbench/engine/drying.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  applyBurstToField,
  burstActive,
  burstPipeOutcome,
  clearBurstFromField,
  totalBurstRepairCostCents,
} from '../../../src/farmbench/engine/water-rights.ts';
import { infrastructureToolEntries } from '../../../src/farmbench/tools/registry/infrastructure.ts';
import { createPlantingWorkOrder } from '../../../src/farmbench/tools/registry-work-order-planting.ts';

// @lat: [[unit-engine#Engine unit tests#w8-integration-hooks]]
const catalog = await loadCatalogBundle();

function baseState(): FarmState {
  return buildStartingState(catalog);
}

describe('W8 aeration repricing and bounded airflow', () => {
  test('aerate bounds airflow, conserves dry matter and reprices the lot', () => {
    const base = baseState();
    const lotId = 'W8-AERATE-LOT';
    const state: FarmState = {
      ...base,
      inventory: [
        ...base.inventory,
        {
          id: lotId,
          productId: 'corn',
          unit: 'bu',
          quantity: 1_000,
          valueCents: 500_000,
          moisturePct: 22,
          grade: 'high moisture',
        },
      ],
    };
    const result = aerateGrainLot(
      state,
      {
        lotId,
        airTemperatureC: 20,
        airflowHours: 240,
        exchangeRatePerHour: 0.1,
        fanCostCentsPerHour: 10,
        relativeHumidityPct: 40,
      },
      { ...state.clock, yearIndex: 0, day: 100, phase: 'night' },
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data['airflowHours']).toBe(
      AERATION_MAX_AIRFLOW_HOURS_PER_CALL,
    );
    expect(result.data['spoilageAvoidedBu']).toBeGreaterThan(0);
    const lot = result.state.inventory.find(
      (candidate) => candidate.id === lotId,
    );
    expect(lot?.moisturePct).toBeLessThan(22);
    expect(lot?.quantity).toBeLessThan(1_000);
    expect(lot?.valueCents).not.toBe(500_000);
  });
});

describe('W8 burst persistence and outcome-priced repair', () => {
  test('a failed outcome persists burstUntilDay and repair clears it', () => {
    const outcome = burstPipeOutcome({
      winterised: false,
      overdue: true,
      coldSnap: true,
      day: 290,
      yearIndex: 0,
    });
    expect(outcome.failed).toBe(true);
    expect(outcome.burstUntilDay).toBeGreaterThan(290);
    expect(totalBurstRepairCostCents([outcome])).toBe(outcome.repairCostCents);
    const base = baseState();
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const burst = applyBurstToField(field, outcome);
    expect(burstActive(burst, { ...base.clock, day: 291 })).toBe(true);
    expect(burstActive(burst, { ...base.clock, day: 400 })).toBe(false);
    const cleared = clearBurstFromField(burst) as typeof field & {
      burstUntilDay?: number;
    };
    expect(cleared.burstUntilDay).toBeUndefined();
  });

  test('repair_burst_pipe settles from the outcome and clears the stamp', () => {
    const entry = infrastructureToolEntries.find(
      (candidate) => candidate.tool.name === 'repair_burst_pipe',
    );
    if (entry === undefined) throw new Error('missing repair_burst_pipe');
    const base = baseState();
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const outcome = burstPipeOutcome({
      winterised: false,
      overdue: true,
      coldSnap: true,
      day: 290,
      yearIndex: 0,
    });
    const state: FarmState = {
      ...base,
      fields: base.fields.map((candidate) =>
        candidate.id === field.id
          ? applyBurstToField(candidate, outcome)
          : candidate,
      ),
    };
    const result = entry.tool.invoke(state, { fieldId: field.id });
    expect(result.code).toBe('OK');
    expect(result.state.ledger.postings.length).toBe(
      state.ledger.postings.length + 1,
    );
    expect(
      burstActive(
        result.state.fields.find((candidate) => candidate.id === field.id) ??
          field,
        state.clock,
      ),
    ).toBe(false);
  });
});

describe('W8 tolerated forced field work', () => {
  test('trafficOverride accepts work on an untrafficable field', () => {
    const base = baseState();
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const seedUnits = Math.ceil(33_500 * field.acres);
    const state: FarmState = {
      ...base,
      inventory: [
        ...base.inventory,
        {
          id: 'L-SEED-CORN',
          productId: 'seed-corn',
          quantity: seedUnits * 2,
          unit: 'seeds',
          valueCents: 100_000,
        },
      ],
      fields: base.fields.map((candidate) =>
        candidate.id === field.id
          ? { ...candidate, trafficable: false }
          : candidate,
      ),
    };
    const args = {
      fieldId: field.id,
      cropId: 'corn',
      seedUnits,
    };
    const context = { catalog, seed: 'w8-traffic-override' };
    const denied = createPlantingWorkOrder(state, args, context);
    expect(denied.code).toBe('FIELD_NOT_TRAFFICABLE');
    const forced = createPlantingWorkOrder(
      state,
      { ...args, trafficOverride: true },
      context,
    );
    expect(['OK', 'QUEUED']).toContain(forced.code);
    const order = forced.state.workOrders.find(
      (candidate) => candidate.fieldId === field.id,
    );
    expect(
      (order?.effectData as { trafficOverride?: boolean } | undefined)
        ?.trafficOverride,
    ).toBe(true);
  });
});
