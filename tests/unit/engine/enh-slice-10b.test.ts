/** Water slice round 2: dryland pivot gate, trough disclosure and heater authority, trough alerts, capacity remedy, water readout, mixing-pad ids. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  MAX_MIXING_PAD_SPILL_RECORDS,
  type MixingPadSpillRecord,
  mixingPadSpillsFor,
  recordMixingPadSpill,
} from '../../../src/farmbench/engine/nutrient-timing.ts';
import type {
  FarmState,
  WellCapacityState,
} from '../../../src/farmbench/engine/state/types.ts';
import {
  checkStockWater,
  servicePivot,
  waterOpsAlerts,
  waterOpsFor,
  waterSystemStatus,
} from '../../../src/farmbench/engine/water-operations.ts';
import {
  checkIrrigationFeasibility,
  DEFAULT_ELECTRICITY_CENTS_PER_KWH,
  droughtSeverityForState,
  irrigationEnergyCostCents,
  LITRES_PER_ACRE_MM,
  LITRES_PER_ML,
  wellCapacityMm,
} from '../../../src/farmbench/engine/water-rights.ts';
import { dailyWeather } from '../../../src/farmbench/engine/weather.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-engine#Engine unit tests#enh-slice-10b]]
type Field = FarmState['fields'][number];

/** Field without a pivot reading, keeping every other persisted value. */
function withoutPivot(field: Field): Field {
  const { pivotUniformityPct, ...bare } = field;
  return pivotUniformityPct === undefined ? field : bare;
}

/** Finds a day whose seeded minimum temperature satisfies the predicate. */
function dayWithTemp(
  seed: string,
  predicate: (tMinC: number) => boolean,
): number {
  for (let day = 1; day <= 365; day += 1) {
    if (predicate(dailyWeather(seed, day).tMinC)) return day;
  }
  throw new Error('no matching weather day');
}

function waterOpsTool() {
  const tool = findTool('manage_water_ops');
  if (tool === undefined) throw new Error('missing manage_water_ops');
  return tool;
}

function waterStatusTool() {
  const tool = findTool('get_water_status');
  if (tool === undefined) throw new Error('missing get_water_status');
  return tool;
}

/** Opening farm with the field's water seam replaced by the supplied state. */
function withFieldWater(
  state: FarmState,
  field: Field,
  capacityLpm: number,
  eventVolumeMl = 0,
): NonNullable<FarmState['water']> {
  const rightId = `WR-${field.id}`;
  return {
    rights: [
      {
        id: rightId,
        sourceType: 'well',
        acres: field.acres,
        annualLimitMl: 25,
        usedMl: 0,
      },
    ],
    wells: [
      {
        id: `WELL-${field.id}`,
        waterRightId: rightId,
        capacityLpm,
        pumpEfficiency: 0.65,
        energyKwhPerMl: 1.8,
        condition: 100,
      },
    ],
    irrigationEvents:
      eventVolumeMl > 0
        ? [
            {
              id: 'IRR-SLICE-10B',
              fieldId: field.id,
              yearIndex: state.clock.yearIndex,
              day: state.clock.day,
              volumeMl: eventVolumeMl,
              energyKwh: 1,
              costCents: 1,
            },
          ]
        : [],
  };
}

describe('pivot service requires a real irrigation system', () => {
  test('a dryland field is refused without a charge or pivot marker', async () => {
    const run = await createRun({ seed: 'enh-slice-10b-pivot' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const { water: _water, ...runWithoutWater } = run.state;
    void _water;
    const dryland: FarmState = {
      ...runWithoutWater,
      fields: [{ ...withoutPivot(field), parcelFeatures: [] }],
    };
    const cash = dryland.finance.cashCents;
    const result = servicePivot(dryland, field.id, dryland.clock);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe('NO_IRRIGATION_SYSTEM');
    expect(result.state.finance.cashCents).toBe(cash);
    expect(result.state.fields[0]?.pivotUniformityPct).toBeUndefined();
  });

  test('a parcel feature alone does not manufacture an irrigation system', async () => {
    const run = await createRun({ seed: 'enh-slice-10b-pivot-ok' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const { water: _water, ...runWithoutWater } = run.state;
    void _water;
    const state: FarmState = {
      ...runWithoutWater,
      fields: [{ ...withoutPivot(field), parcelFeatures: ['home_yard'] }],
    };
    const cash = state.finance.cashCents;
    const result = servicePivot(state, field.id, state.clock);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe('NO_IRRIGATION_SYSTEM');
    expect(result.state.finance.cashCents).toBe(cash);
    expect(result.state.fields[0]?.pivotUniformityPct).toBeUndefined();
  });
});

describe('trough rounds disclose freeze and short cash', () => {
  test('a frozen round with no cash is disclosed and not charged', async () => {
    const seed = 'enh-slice-10b-trough';
    const run = await createRun({ seed });
    const herdId = run.state.livestock[0]?.id;
    if (herdId === undefined) throw new Error('missing herd');
    const coldDay = dayWithTemp(seed, (tMinC) => tMinC <= -5);
    const state: FarmState = {
      ...run.state,
      clock: { ...run.state.clock, day: coldDay },
      finance: { ...run.state.finance, cashCents: 0 },
    };
    const result = waterOpsTool().invoke(
      state,
      { action: 'trough', herdId },
      { seed },
    );
    expect(result.code).toBe('OK');
    const data = result.data as {
      id?: string;
      clear?: boolean;
      frozenFraction?: number;
      costCents?: number;
    };
    expect(data.clear).toBe(false);
    expect(data.frozenFraction).toBeGreaterThan(0.25);
    expect(data.costCents).toBe(0);
    expect(result.state.finance.cashCents).toBe(0);
    expect(waterOpsFor(result.state).troughChecks.at(-1)?.id).toBe(data.id);
    const notice = result.state.notices.find(
      (item) => item.code === 'STOCK_WATER_FROZEN',
    );
    expect(notice).toBeDefined();
    expect(notice?.message).toContain('manage_water_ops');
    expect(notice?.message).toContain('manage_livestock');
    expect(notice?.message).not.toContain('heat_trough');
  });

  test('a clear round stays silent and free', async () => {
    const seed = 'enh-slice-10b-trough-clear';
    const run = await createRun({ seed });
    const herdId = run.state.livestock[0]?.id;
    if (herdId === undefined) throw new Error('missing herd');
    const warmDay = dayWithTemp(seed, (tMinC) => tMinC > 10);
    const state: FarmState = {
      ...run.state,
      clock: { ...run.state.clock, day: warmDay },
    };
    const result = waterOpsTool().invoke(
      state,
      { action: 'trough', herdId },
      { seed },
    );
    expect(result.code).toBe('OK');
    const data = result.data as { clear?: boolean; costCents?: number };
    expect(data.clear).toBe(true);
    expect(data.costCents).toBe(0);
    expect(
      result.state.notices.some((item) => item.code === 'STOCK_WATER_FROZEN'),
    ).toBe(false);
  });
});

describe('one heater authority for stock water', () => {
  test('a herd-level heater clears both the round and the status read', async () => {
    const seed = 'enh-slice-10b-heater';
    const run = await createRun({ seed });
    const herd = run.state.livestock[0];
    if (herd === undefined) throw new Error('missing herd');
    const coldDay = dayWithTemp(seed, (tMinC) => tMinC <= -5);
    const state: FarmState = {
      ...run.state,
      clock: { ...run.state.clock, day: coldDay },
      livestock: run.state.livestock.map((item) =>
        item.id === herd.id
          ? {
              ...item,
              waterQuality: {
                ...(item.waterQuality ?? {
                  qualityScore: 1,
                  frozenFraction: 0,
                }),
                heated: true,
              },
            }
          : item,
      ),
    };
    const check = checkStockWater(state, herd.id, state.clock, seed);
    expect(check.ok).toBe(true);
    if (!check.ok) throw new TypeError('check failed');
    expect(check.data.clear).toBe(true);
    expect(check.data.costCents).toBe(0);
    const heatedHerd = state.livestock[0];
    if (heatedHerd === undefined) throw new Error('missing heated herd');
    expect(
      waterSystemStatus(state, heatedHerd, seed, coldDay).heaterEffective,
    ).toBe(true);
  });

  test('an unheated cold trough is frozen in both reads', async () => {
    const seed = 'enh-slice-10b-heater-cold';
    const run = await createRun({ seed });
    const herd = run.state.livestock[0];
    if (herd === undefined) throw new Error('missing herd');
    const coldDay = dayWithTemp(seed, (tMinC) => tMinC <= -5);
    const state: FarmState = {
      ...run.state,
      clock: { ...run.state.clock, day: coldDay },
    };
    const check = checkStockWater(state, herd.id, state.clock, seed);
    expect(check.ok).toBe(true);
    if (!check.ok) throw new TypeError('check failed');
    expect(check.data.clear).toBe(false);
    const status = waterSystemStatus(state, herd, seed, coldDay);
    expect(status.heaterEffective).toBe(false);
    expect(status.freezeFraction).toBeGreaterThan(0.25);
  });
});

describe('trough alerts survive unrelated later rounds', () => {
  test('a frozen herd keeps its alert outside the last three records', async () => {
    const run = await createRun({ seed: 'enh-slice-10b-alerts' });
    const state: FarmState = {
      ...run.state,
      extendedSystems: {
        ...run.state.extendedSystems,
        waterOps: {
          frostArms: [],
          heatedTroughs: [],
          troughChecks: [
            {
              id: 'TROUGH-0-1-A',
              herdId: 'HERD-A',
              day: 1,
              frozenFraction: 0.8,
              heated: false,
              clear: false,
            },
            {
              id: 'TROUGH-0-2-B',
              herdId: 'HERD-B',
              day: 2,
              frozenFraction: 0,
              heated: true,
              clear: true,
            },
            {
              id: 'TROUGH-0-3-C',
              herdId: 'HERD-C',
              day: 3,
              frozenFraction: 0,
              heated: true,
              clear: true,
            },
            {
              id: 'TROUGH-0-4-D',
              herdId: 'HERD-D',
              day: 4,
              frozenFraction: 0,
              heated: true,
              clear: true,
            },
          ],
        },
      },
    };
    expect(waterOpsAlerts(state).map((alert) => alert.id)).toContain(
      'waterops:trough:TROUGH-0-1-A',
    );
  });

  test('a later clear check for the same herd clears the alert', async () => {
    const run = await createRun({ seed: 'enh-slice-10b-alerts-clear' });
    const state: FarmState = {
      ...run.state,
      extendedSystems: {
        ...run.state.extendedSystems,
        waterOps: {
          frostArms: [],
          heatedTroughs: [],
          troughChecks: [
            {
              id: 'TROUGH-0-1-A-FROZEN',
              herdId: 'HERD-A',
              day: 1,
              frozenFraction: 0.8,
              heated: false,
              clear: false,
            },
            {
              id: 'TROUGH-0-2-A-CLEAR',
              herdId: 'HERD-A',
              day: 2,
              frozenFraction: 0,
              heated: true,
              clear: true,
            },
          ],
        },
      },
    };
    expect(waterOpsAlerts(state).map((alert) => alert.id)).not.toContain(
      'waterops:trough:TROUGH-0-1-A-FROZEN',
    );
  });
});

describe('well capacity refusal names a remedy', () => {
  test('an over-capacity pass carries the enabling tool and a suggested depth', async () => {
    const run = await createRun({ seed: 'enh-slice-10b-capacity' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const water = withFieldWater(run.state, field, 1);
    const result = checkIrrigationFeasibility({
      water,
      field,
      mm: 5,
      acres: field.acres,
      yearIndex: run.state.clock.yearIndex,
      day: run.state.clock.day,
    });
    expect(result.ok).toBe(false);
    if (result.ok) throw new Error('expected capacity refusal');
    expect(result.code).toBe('WELL_CAPACITY_EXCEEDED');
    expect(result.data['enablingTool']).toBe('irrigate_field');
    expect(result.data['remedies']).toContain('split_across_days');
    expect(result.data['suggestedMm']).toBeLessThanOrEqual(
      result.data['remainingCapacityMm'] as number,
    );
  });

  test('a feasible pass is unaffected', async () => {
    const run = await createRun({ seed: 'enh-slice-10b-capacity-ok' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const water = withFieldWater(run.state, field, 3_000);
    const result = checkIrrigationFeasibility({
      water,
      field,
      mm: 1,
      acres: field.acres,
      yearIndex: run.state.clock.yearIndex,
      day: run.state.clock.day,
    });
    expect(result.ok).toBe(true);
  });
});

describe('water status publishes per-field capacity and pumped depth', () => {
  test('well capacity and pumped-today depth match the feasibility authority', async () => {
    const run = await createRun({ seed: 'enh-slice-10b-readout' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const water = withFieldWater(run.state, field, 3_000, 1);
    const well = (water.wells ?? [])[0] as WellCapacityState;
    const state: FarmState = { ...run.state, water };
    const result = waterStatusTool().invoke(state, {});
    expect(result.code).toBe('OK');
    const rows =
      (result.data as { fields?: readonly Record<string, unknown>[] }).fields ??
      [];
    const row = rows[0];
    expect(row?.['wellCapacityMmAtAcres']).toBeCloseTo(
      Math.round(
        wellCapacityMm(well, field.acres, droughtSeverityForState(state)) *
          1000,
      ) / 1000,
      3,
    );
    expect(row?.['pumpedTodayMm']).toBeCloseTo(
      LITRES_PER_ML / (field.acres * LITRES_PER_ACRE_MM),
      3,
    );
    expect(row?.['projectedEnergyCostCents']).toBeUndefined();
  });

  test('a planned pass projects energy from the same authority', async () => {
    const run = await createRun({ seed: 'enh-slice-10b-readout-plan' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const water = withFieldWater(run.state, field, 3_000);
    const well = (water.wells ?? [])[0] as WellCapacityState;
    const state: FarmState = { ...run.state, water };
    const result = waterStatusTool().invoke(state, { plannedMm: 5 });
    expect(result.code).toBe('OK');
    const rows =
      (result.data as { fields?: readonly Record<string, unknown>[] }).fields ??
      [];
    const row = rows[0];
    expect(row?.['projectedEnergyCostCents']).toBe(
      irrigationEnergyCostCents({
        mm: 5,
        acres: field.acres,
        well,
        electricityCentsPerKwh: DEFAULT_ELECTRICITY_CENTS_PER_KWH,
      }),
    );
    expect(row?.['projectedEnergyAdvisory']).toBe(true);
  });
});

describe('mixing-pad spill ids never recycle under retention', () => {
  test('two same-day releases after the ring is full get distinct ids', async () => {
    const run = await createRun({ seed: 'enh-slice-10b-spill' });
    const existing: MixingPadSpillRecord[] = Array.from(
      { length: MAX_MIXING_PAD_SPILL_RECORDS },
      (_, index) => ({
        id: `MIXSPILL-0-1-pad-${index + 1}`,
        spillKg: 1,
        contained: true,
        cleanupCostCents: 0,
        reportable: false,
        nearWellhead: false,
        yearIndex: 0,
        day: 1,
      }),
    );
    const state: FarmState = {
      ...run.state,
      extendedSystems: {
        ...run.state.extendedSystems,
        mixingPadSpills: existing,
      },
    };
    const first = recordMixingPadSpill(
      state,
      { spillKg: 10, contained: false },
      state.clock,
    );
    const second = recordMixingPadSpill(
      first,
      { spillKg: 20, contained: false },
      state.clock,
    );
    const ids = mixingPadSpillsFor(second).map((spill) => spill.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toContain(
      `MIXSPILL-${state.clock.yearIndex}-${state.clock.day}-pad-25`,
    );
    expect(ids).toContain(
      `MIXSPILL-${state.clock.yearIndex}-${state.clock.day}-pad-26`,
    );
    expect(second.extendedSystems?.mixingPadSpillHighWater).toBe(26);
  });
});
