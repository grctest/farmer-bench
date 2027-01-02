/** State-level burst-pipe irrigation gate and outcome-priced repair. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { apiarySaleBlocked } from '../../../src/farmbench/engine/food-safety.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  acquireWaterRight,
  applyBurstToField,
  applyIrrigateCompletion,
  burstActive,
  burstPipeOutcome,
  checkIrrigationFeasibility,
  pipeBurstIrrigationGate,
} from '../../../src/farmbench/engine/water-rights.ts';
import { fieldWorkToolEntries } from '../../../src/farmbench/tools/registry/field-work.ts';
import { infrastructureToolEntries } from '../../../src/farmbench/tools/registry/infrastructure.ts';

// @lat: [[unit-engine#Engine unit tests#water-rights]]
const catalog = await loadCatalogBundle();

function irrigateTool() {
  const tool = fieldWorkToolEntries.find(
    (entry) => entry.tool.name === 'irrigate_field',
  )?.tool;
  if (tool === undefined) throw new Error('missing irrigate_field');
  return tool;
}

function repairTool() {
  const tool = infrastructureToolEntries.find(
    (entry) => entry.tool.name === 'repair_burst_pipe',
  )?.tool;
  if (tool === undefined) throw new Error('missing repair_burst_pipe');
  return tool;
}

describe('burst pipe truth table (FB-11-17)', () => {
  test('winterised, not-overdue and warm never burst; overdue plus cold snap bursts', () => {
    const cases = [
      { winterised: true, overdue: true, coldSnap: true, failed: false },
      { winterised: false, overdue: false, coldSnap: true, failed: false },
      { winterised: false, overdue: true, coldSnap: false, failed: false },
      { winterised: false, overdue: true, coldSnap: true, failed: true },
    ];
    for (const entry of cases) {
      const outcome = burstPipeOutcome({
        winterised: entry.winterised,
        overdue: entry.overdue,
        coldSnap: entry.coldSnap,
        day: 300,
        yearIndex: 0,
      });
      expect(outcome.failed).toBe(entry.failed);
      expect(outcome.repairCostCents > 0).toBe(entry.failed);
    }
  });
});

describe('burst pipe physical irrigation gate', () => {
  test('a live burst rejects irrigation at the tool boundary and completion', async () => {
    const run = await createRun({ seed: 'water-rights-burst-gate' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const outcome = burstPipeOutcome({
      winterised: false,
      overdue: true,
      coldSnap: true,
      day: run.state.clock.day,
      yearIndex: run.state.clock.yearIndex,
    });
    const burstState = {
      ...run.state,
      fields: run.state.fields.map((candidate) =>
        candidate.id === field.id
          ? applyBurstToField(candidate, outcome)
          : candidate,
      ),
    };
    expect(burstActive(burstState.fields[0] ?? field, burstState.clock)).toBe(
      true,
    );
    const gate = pipeBurstIrrigationGate(
      burstState.fields[0] ?? field,
      burstState.clock,
    );
    expect(gate.blocked).toBe(true);
    if (gate.blocked) {
      expect(gate.data.enablingTool).toBe('repair_burst_pipe');
    }

    const denied = irrigateTool().invoke(
      burstState,
      { field_id: field.id, mm: 10 },
      { catalog },
    );
    expect(denied.code).toBe('PIPE_BURST_ACTIVE');
    expect(denied.data).toMatchObject({
      fieldId: field.id,
      enablingTool: 'repair_burst_pipe',
    });

    const clean = irrigateTool().invoke(
      run.state,
      { field_id: field.id, mm: 0.25 },
      { catalog },
    );
    expect(clean.code).toBe('OK');
    const order = clean.data as WorkOrderState;
    if (order.effectData?.kind !== 'irrigate_field') {
      throw new Error('missing irrigate effect');
    }
    const gated = applyIrrigateCompletion(burstState, order, order.effectData, {
      ...run.state.clock,
      phase: 'afternoon',
    });
    expect(gated.fields[0]?.soil.waterMm).toBe(field.soil.waterMm);
    expect(gated.water?.irrigationEvents?.length ?? 0).toBe(
      burstState.water?.irrigationEvents?.length ?? 0,
    );
    expect(gated.ledger.postings.length).toBe(
      burstState.ledger.postings.length,
    );
    expect(
      gated.notices.some((notice) => notice.code === 'PIPE_BURST_ACTIVE'),
    ).toBe(true);
  });

  test('repair_burst_pipe clears the stamp, posts the outcome cost and irrigation succeeds', async () => {
    const run = await createRun({ seed: 'water-rights-burst-repair' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const outcome = burstPipeOutcome({
      winterised: false,
      overdue: true,
      coldSnap: true,
      day: run.state.clock.day,
      yearIndex: run.state.clock.yearIndex,
    });
    expect(outcome.repairCostCents).toBe(65_000);
    const burstState = {
      ...run.state,
      fields: run.state.fields.map((candidate) =>
        candidate.id === field.id
          ? applyBurstToField(candidate, outcome)
          : candidate,
      ),
    };
    const repaired = repairTool().invoke(burstState, { fieldId: field.id });
    expect(repaired.code).toBe('OK');
    expect(repaired.data).toMatchObject({
      fieldId: field.id,
      repairCostCents: outcome.repairCostCents,
    });
    expect(repaired.state.fields[0]?.burstUntilDay).toBeUndefined();
    expect(
      burstActive(repaired.state.fields[0] ?? field, repaired.state.clock),
    ).toBe(false);
    const repairPosting = repaired.state.ledger.postings.at(-1);
    expect(
      repairPosting?.entries.find((entry) => entry.accountId === 'repairs')
        ?.amountCents,
    ).toBe(outcome.repairCostCents);

    const irrigated = irrigateTool().invoke(
      repaired.state,
      { field_id: field.id, mm: 0.25 },
      { catalog },
    );
    expect(irrigated.code).toBe('OK');
  });
});

describe('water right terms', () => {
  test('re-buying a right carries the year used volume', async () => {
    const run = await createRun({ seed: 'water-repurchase-used' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const source = {
      id: 'river_surface_right',
      sourceType: 'surface' as const,
      maxFlowLpm: 420,
      annualLimitMl: 80,
      energyKwhPerMl: 0.9,
      energyCostCentsPerKwh: 11,
    };
    const first = acquireWaterRight(undefined, field, source, 0, 1, 1, 315);
    const used = {
      ...first.water,
      rights: (first.water.rights ?? []).map((right) => ({
        ...right,
        usedMl: 4,
      })),
    };
    const second = acquireWaterRight(used, field, source, 0, 1, 2, 315);
    expect(second.right.usedMl).toBe(4);
  });

  test('a held surface right takes the surface drought cut; a well keeps its 25% cut', async () => {
    const run = await createRun({ seed: 'water-surface-cut' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const right = {
      id: `WR-${field.id}`,
      sourceType: 'surface' as const,
      acres: field.acres,
      annualLimitMl: 80,
      usedMl: 0,
    };
    const water: NonNullable<FarmState['water']> = {
      rights: [right],
      wells: [
        {
          id: `WELL-${field.id}`,
          waterRightId: right.id,
          capacityLpm: 420,
          condition: 100,
        },
      ],
      irrigationEvents: [],
    };
    const base = {
      water,
      field,
      mm: 1,
      acres: field.acres,
      yearIndex: 0,
      day: 1,
    };
    expect(checkIrrigationFeasibility(base).ok).toBe(true);
    // Inside the surface cutoff the daily capacity is cut, not the annual volume.
    expect(
      checkIrrigationFeasibility({
        ...base,
        mm: 2,
        droughtSeverity: 0.3,
      }),
    ).toMatchObject({ ok: false, code: 'WELL_CAPACITY_EXCEEDED' });
    // Past the surface cutoff the drought gate closes the surface source outright,
    // refusing before the annual-limit and daily capacity gates.
    expect(
      checkIrrigationFeasibility({ ...base, droughtSeverity: 0.7 }),
    ).toMatchObject({ ok: false, code: 'SOURCE_UNAVAILABLE_DROUGHT' });
    const wellWater = {
      ...water,
      rights: [{ ...right, sourceType: 'well' as const }],
    };
    expect(
      checkIrrigationFeasibility({
        ...base,
        water: wellWater,
        droughtSeverity: 1,
      }).ok,
    ).toBe(true);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(apiarySaleBlocked).not.toBeAny();
expectTypeOf(applyBurstToField).not.toBeAny();
expectTypeOf(applyIrrigateCompletion).not.toBeAny();
expectTypeOf(burstActive).not.toBeAny();
expectTypeOf(burstPipeOutcome).not.toBeAny();
expectTypeOf(pipeBurstIrrigationGate).not.toBeAny();
