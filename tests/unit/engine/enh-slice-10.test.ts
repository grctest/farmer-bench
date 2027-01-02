/** Water slice regressions: winterisation year, pivot service band, frost crop id, arm capacity, stage weights, settled energy cost, drought-adjusted well view. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { waterSourceCostCents } from '../../../src/farmbench/catalog/water.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  armFrostProtection,
  MAX_FROST_ARMS_PER_NIGHT,
  PIVOT_SERVICE_COST_CENTS,
  servicePivot,
  waterOpsFor,
} from '../../../src/farmbench/engine/water-operations.ts';
import {
  DEFAULT_PUMP_EFFICIENCY,
  fieldWaterBudgetView,
  irrigationWindowAdvice,
  winterisationStatus,
} from '../../../src/farmbench/engine/water-rights.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-engine#Engine unit tests#enh-slice-10]]
type Field = FarmState['fields'][number];

/** Field without a pivot reading, keeping every other persisted value. */
function withoutPivot(field: Field): Field {
  const { pivotUniformityPct, ...bare } = field;
  return pivotUniformityPct === undefined ? field : bare;
}

/** Field without an annual stand, keeping every other persisted value. */
function withoutStand(field: Field): Field {
  const { cropStand, ...bare } = field;
  return cropStand === undefined ? field : bare;
}

function waterOpsTool() {
  const tool = findTool('manage_water_ops');
  if (tool === undefined) throw new Error('missing manage_water_ops');
  return tool;
}

describe('winterisation is per crop year', () => {
  test('a future-year stamp does not count as winterised', () => {
    const future = winterisationStatus({
      winterisedYearIndex: 2,
      winterisedDay: 100,
      yearIndex: 1,
      day: 290,
    });
    expect(future.winterised).toBe(false);
    expect(future.overdue).toBe(true);
  });

  test('a stamp from an earlier year is stale, the current year still stands down', () => {
    const stale = winterisationStatus({
      winterisedYearIndex: 0,
      winterisedDay: 270,
      yearIndex: 1,
      day: 290,
    });
    expect(stale.winterised).toBe(false);
    expect(stale.overdue).toBe(true);
    const current = winterisationStatus({
      winterisedYearIndex: 1,
      winterisedDay: 270,
      yearIndex: 1,
      day: 290,
    });
    expect(current.winterised).toBe(true);
    expect(current.overdue).toBe(false);
    const futureDay = winterisationStatus({
      winterisedYearIndex: 1,
      winterisedDay: 300,
      yearIndex: 1,
      day: 290,
    });
    expect(futureDay.winterised).toBe(false);
  });
});

describe('pivot service restores the maintained band', () => {
  test('an unmetered pivot is serviced into the >=85 band, not a fabricated 78', async () => {
    const run = await createRun({ seed: 'enh-slice-10' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const state: FarmState = {
      ...run.state,
      fields: [withoutPivot(field)],
    };
    const result = servicePivot(state, field.id, state.clock);
    expect(result.ok).toBe(true);
    if (!result.ok) throw new TypeError('service failed');
    const serviced = result.state.fields[0]?.pivotUniformityPct ?? 0;
    expect(serviced).toBe(95);
    expect(serviced).toBeGreaterThanOrEqual(85);
    expect(result.state.finance.cashCents).toBeLessThan(
      state.finance.cashCents,
    );
  });

  test('a metered pivot gains one bounded step; a full pivot is refused uncharged', async () => {
    const run = await createRun({ seed: 'enh-slice-10' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const metered: FarmState = {
      ...run.state,
      fields: [{ ...field, pivotUniformityPct: 90 }],
    };
    const served = servicePivot(metered, field.id, metered.clock);
    expect(served.ok).toBe(true);
    if (!served.ok) throw new TypeError('service failed');
    expect(served.state.fields[0]?.pivotUniformityPct).toBe(98);
    const full: FarmState = {
      ...run.state,
      fields: [{ ...field, pivotUniformityPct: 100 }],
    };
    const refused = servicePivot(full, field.id, full.clock);
    expect(refused.ok).toBe(false);
    if (!refused.ok) expect(refused.code).toBe('ALREADY_CONTAINED');
    expect(refused.state.finance.cashCents).toBe(full.finance.cashCents);
    expect(refused.state.fields[0]?.pivotUniformityPct).toBe(100);
  });

  test('service still costs the published fee', async () => {
    const run = await createRun({ seed: 'enh-slice-10' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const state: FarmState = {
      ...run.state,
      fields: [{ ...field, pivotUniformityPct: 80 }],
    };
    const result = servicePivot(state, field.id, state.clock);
    expect(result.ok).toBe(true);
    if (!result.ok) throw new TypeError('service failed');
    expect(result.data.costCents).toBe(PIVOT_SERVICE_COST_CENTS);
    expect(result.state.fields[0]?.pivotUniformityPct).toBe(88);
  });
});

describe('pivot action points at winterisation when overdue', () => {
  test('an overdue field gets a winterise pointer and is still serviced', async () => {
    const run = await createRun({ seed: 'enh-slice-10' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const state: FarmState = {
      ...run.state,
      clock: { ...run.state.clock, day: 290 },
      fields: [{ ...field, pivotUniformityPct: 90 }],
    };
    const result = waterOpsTool().invoke(state, {
      action: 'pivot',
      fieldId: field.id,
    });
    expect(result.code).toBe('OK');
    const data = result.data as {
      warnings?: readonly string[];
      enablingTool?: string;
      winterisation?: { overdue?: boolean };
    };
    expect(data.winterisation?.overdue).toBe(true);
    expect(data.enablingTool).toBe('winterise_irrigation');
    expect(data.warnings?.[0]).toContain('winterisation_overdue');
    expect(result.state.fields[0]?.pivotUniformityPct).toBe(98);
  });

  test('a field before the deadline is serviced without a warning', async () => {
    const run = await createRun({ seed: 'enh-slice-10' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const state: FarmState = {
      ...run.state,
      clock: { ...run.state.clock, day: 100 },
      fields: [{ ...field, pivotUniformityPct: 90 }],
    };
    const result = waterOpsTool().invoke(state, {
      action: 'pivot',
      fieldId: field.id,
    });
    expect(result.code).toBe('OK');
    const data = result.data as { warnings?: readonly string[] };
    expect(data.warnings).toBeUndefined();
  });
});

describe('frost arming resolves a perennial block crop', () => {
  test('an apple block with no annual stand can arm protection', async () => {
    const run = await createRun({ seed: 'enh-slice-10' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const state: FarmState = {
      ...run.state,
      fields: [
        {
          ...withoutStand(field),
          perennialBlock: {
            cropId: 'apple',
            trainingSystem: 'central_leader',
            establishedYearIndex: 0,
            establishedDay: 1,
            yieldHistory: [],
          },
        },
      ],
    };
    const result = waterOpsTool().invoke(state, {
      action: 'frost',
      fieldId: field.id,
      forecastMinC: -1,
    });
    expect(result.code).toBe('OK');
    expect(waterOpsFor(result.state).frostArms[0]?.cropId).toBe('apple');
  });

  test('a bare field is still refused without a debit', async () => {
    const run = await createRun({ seed: 'enh-slice-10' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const state: FarmState = {
      ...run.state,
      fields: [withoutStand(withoutPivot(field))],
    };
    const result = waterOpsTool().invoke(state, {
      action: 'frost',
      fieldId: field.id,
      forecastMinC: -1,
    });
    expect(result.code).toBe('CROP_NOT_FROST_TENDER');
    expect(result.state.finance.cashCents).toBe(state.finance.cashCents);
  });
});

describe('water-ops status publishes frost-arm capacity', () => {
  test('capacity reflects this night pending arms', async () => {
    const run = await createRun({ seed: 'enh-slice-10' });
    const fieldId = run.state.fields[0]?.id ?? '';
    const empty = waterOpsTool().invoke(run.state, { action: 'status' });
    expect(
      (
        empty.data as {
          frostArmCapacity?: {
            max: number;
            used: number;
            remaining: number;
          };
        }
      ).frostArmCapacity,
    ).toMatchObject({
      max: MAX_FROST_ARMS_PER_NIGHT,
      used: 0,
      remaining: MAX_FROST_ARMS_PER_NIGHT,
    });
    const armed = armFrostProtection(run.state, fieldId, run.state.clock);
    expect(armed.ok).toBe(true);
    if (!armed.ok) throw new TypeError('arm failed');
    const after = waterOpsTool().invoke(armed.state, { action: 'status' });
    expect(
      (
        after.data as {
          frostArmCapacity?: {
            max: number;
            used: number;
            remaining: number;
          };
        }
      ).frostArmCapacity,
    ).toMatchObject({
      max: MAX_FROST_ARMS_PER_NIGHT,
      used: 1,
      remaining: MAX_FROST_ARMS_PER_NIGHT - 1,
    });
  });
});

describe('irrigation window advice publishes numeric stage weights', () => {
  test('the crop-filtered weight table is exposed beside the current weight', () => {
    const advice = irrigationWindowAdvice('corn', 'flowering');
    expect(advice.weight).toBe(1.5);
    expect(advice.inPeakWindow).toBe(true);
    expect(advice.stageWeights).toEqual({
      planted: 0.7,
      emergence: 0.7,
      mature: 0.5,
      failed: 0.5,
      flowering: 1.5,
      grain_fill: 1.25,
    });
    expect(advice.peakStages).toEqual(['flowering', 'grain_fill']);
  });

  test('an unknown crop exposes only the fallback bands and keeps the neutral weight', () => {
    const advice = irrigationWindowAdvice(undefined, 'flowering');
    expect(advice.stageWeights).toEqual({
      planted: 0.7,
      emergence: 0.7,
      mature: 0.5,
      failed: 0.5,
    });
    expect(advice.peakStages).toEqual([]);
    expect(advice.weight).toBe(1);
  });
});

describe('water status publishes the settled energy cost', () => {
  test('settled cost per ML includes pump efficiency beside the catalog tariff', async () => {
    const run = await createRun({ seed: 'enh-slice-10' });
    const catalog = await loadCatalogBundle();
    const tool = findTool('get_water_status');
    if (tool === undefined) throw new Error('missing get_water_status');
    const result = tool.invoke(
      run.state,
      {},
      { seed: 'enh-slice-10', catalog },
    );
    expect(result.code).toBe('OK');
    const sources =
      (
        result.data as {
          sources?: readonly {
            id: string;
            costCentsPerMl: number;
            settledCostCentsPerMl: number;
            pumpEfficiency: number;
          }[];
        }
      ).sources ?? [];
    expect(sources.length).toBeGreaterThan(0);
    for (const row of sources) {
      const source = catalog.water.sources.find(
        (candidate) => candidate.id === row.id,
      );
      if (source === undefined) throw new Error(`missing source ${row.id}`);
      expect(row.pumpEfficiency).toBe(DEFAULT_PUMP_EFFICIENCY);
      expect(row.costCentsPerMl).toBe(waterSourceCostCents(source, 1));
      expect(row.settledCostCentsPerMl).toBeCloseTo(
        (source.energy_kwh_per_ml / DEFAULT_PUMP_EFFICIENCY) *
          source.energy_cost_cents_per_kwh,
        2,
      );
      expect(row.settledCostCentsPerMl).toBeGreaterThan(row.costCentsPerMl);
    }
  });
});

describe('field water budget discloses the drought cut', () => {
  test('raw capacity is kept and adjusted capacity applies condition and drought', async () => {
    const run = await createRun({ seed: 'enh-slice-10' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const water: NonNullable<FarmState['water']> = {
      rights: [
        {
          id: `WR-${field.id}`,
          sourceType: 'well',
          acres: field.acres,
          annualLimitMl: 25,
          usedMl: 5,
        },
      ],
      wells: [
        {
          id: `WELL-${field.id}`,
          waterRightId: `WR-${field.id}`,
          capacityLpm: 3_000,
          pumpEfficiency: DEFAULT_PUMP_EFFICIENCY,
          energyKwhPerMl: 1.8,
          condition: 100,
        },
      ],
      irrigationEvents: [],
    };
    const calm: FarmState = { ...run.state, water, events: [] };
    const calmView = fieldWaterBudgetView(calm, field);
    expect(calmView.wellCapacityLpm).toBe(3_000);
    expect(calmView.droughtSeverity).toBe(0);
    expect(calmView.droughtAdjustedWellCapacityLpm).toBe(3_000);
    const drought: FarmState = {
      ...calm,
      clock: { ...calm.clock, ticks: 0 },
      events: [
        {
          id: 'EV-DROUGHT-SLICE10',
          eventId: 'drought',
          name: 'Drought',
          day: calm.clock.day,
          yearIndex: calm.clock.yearIndex,
          phase: calm.clock.phase,
          startTick: 0,
          expiresAtTick: 10_000,
          severity: 'high',
          affectedSystems: ['agronomy'],
        },
      ],
    };
    const droughtView = fieldWaterBudgetView(drought, field);
    expect(droughtView.wellCapacityLpm).toBe(3_000);
    expect(droughtView.droughtSeverity).toBe(1);
    expect(droughtView.droughtAdjustedWellCapacityLpm).toBe(2_250);
  });
});
