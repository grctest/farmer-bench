/** WF-04: winterisation posts one balanced fee and stands the Night burst down. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { computeNav } from '../../src/farmbench/engine/scoring.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  WINTERISATION_COST_CENTS,
  winterisationStatus,
} from '../../src/farmbench/engine/water-rights.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import {
  lensArmState,
  lensCounterfactualSpec,
} from '../../src/farmbench/runner/lifecycle-drivers-environmental.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';
import { createWinteriseIrrigationWorkOrder } from '../../src/farmbench/tools/registry-work-orders.ts';

// @lat: [[unit#Unit test suite#water-fixes-winterisation]]
async function winterisingRun() {
  const run = await createRun({ seed: 'water-fixes-wf04' });
  const field = run.state.fields[0];
  if (field === undefined) throw new Error('missing field');
  const clock = {
    ...run.state.clock,
    yearIndex: 0,
    day: 270,
    ticks: 269 * 4 + 3,
  };
  const state: FarmState = {
    ...run.state,
    clock,
    fields: [{ ...field, pivotUniformityPct: 95 }],
  };
  return { state, fieldId: field.id };
}

function morningClock(day: number) {
  return {
    yearIndex: 0,
    day,
    phase: 'morning' as const,
    ticks: (day - 1) * 4,
  };
}

describe('WF-04 priced winterisation', () => {
  test('the published fee posts once and the field stands down', async () => {
    const { state, fieldId } = await winterisingRun();
    const cash = state.finance.cashCents;
    const postings = state.ledger.postings.length;
    const first = createWinteriseIrrigationWorkOrder(state, { fieldId });
    expect(first.code).toBe('OK');
    expect(first.state.finance.cashCents).toBe(cash - WINTERISATION_COST_CENTS);
    expect(first.state.ledger.postings).toHaveLength(postings + 1);
    const posted = first.state.ledger.postings.at(-1);
    expect(
      posted?.entries.find((entry) => entry.accountId === 'utilities')
        ?.amountCents,
    ).toBe(WINTERISATION_COST_CENTS);
    const field = first.state.fields.find((item) => item.id === fieldId);
    expect(field?.winterisedYearIndex).toBe(0);
    expect(field?.winterisedDay).toBe(270);
    expect(
      winterisationStatus({
        ...(field?.winterisedYearIndex === undefined
          ? {}
          : { winterisedYearIndex: field.winterisedYearIndex }),
        ...(field?.winterisedDay === undefined
          ? {}
          : { winterisedDay: field.winterisedDay }),
        yearIndex: 0,
        day: 290,
      }).winterised,
    ).toBe(true);

    const second = createWinteriseIrrigationWorkOrder(first.state, { fieldId });
    expect(second.code).toBe('ALREADY_CONTAINED');
    expect((second.data as { rejectionCode?: string }).rejectionCode).toBe(
      'ALREADY_WINTERISED',
    );
    expect(second.state.finance.cashCents).toBe(first.state.finance.cashCents);
    expect(second.state.ledger.postings).toHaveLength(
      first.state.ledger.postings.length,
    );
  });

  test('a second call cannot charge a field already winterised by the scheduler', async () => {
    const { state, fieldId } = await winterisingRun();
    const stamped: FarmState = {
      ...state,
      fields: state.fields.map((field) =>
        field.id === fieldId
          ? { ...field, winterisedYearIndex: 0, winterisedDay: 260 }
          : field,
      ),
    };
    const result = createWinteriseIrrigationWorkOrder(stamped, { fieldId });
    expect(result.code).toBe('ALREADY_CONTAINED');
    expect(result.state).toBe(stamped);
  });

  test('manage_water_ops winterise delegates to the priced authority', async () => {
    const { state, fieldId } = await winterisingRun();
    const tool = findTool('manage_water_ops');
    if (tool === undefined) throw new Error('missing manage_water_ops');
    const first = tool.invoke(state, { action: 'winterise', fieldId });
    expect(first.code).toBe('OK');
    expect(first.state.finance.cashCents).toBe(
      state.finance.cashCents - WINTERISATION_COST_CENTS,
    );
    expect(
      first.state.fields.find((f) => f.id === fieldId)?.winterisedDay,
    ).toBe(270);
    const second = tool.invoke(first.state, {
      action: 'winterise',
      fieldId,
    });
    expect(second.code).toBe('ALREADY_CONTAINED');
    expect(second.state.finance.cashCents).toBe(first.state.finance.cashCents);
  });

  test('winterise defaults its target from state and refuses dryland', async () => {
    const { state, fieldId } = await winterisingRun();
    const tool = findTool('manage_water_ops');
    if (tool === undefined) throw new Error('missing manage_water_ops');
    const defaulted = tool.invoke(state, { action: 'winterise' });
    expect(defaulted.code).toBe('OK');
    expect((defaulted.data as { fieldId?: string }).fieldId).toBe(fieldId);
    const dryland: FarmState = {
      ...state,
      fields: state.fields.map((field) => {
        const { pivotUniformityPct, ...bare } = field;
        return pivotUniformityPct === undefined ? field : bare;
      }),
      water: { ...state.water, rights: [], wells: [] },
    };
    const refused = tool.invoke(dryland, { action: 'winterise' });
    expect(refused.code).toBe('NO_IRRIGATION_SYSTEM');
    expect(refused.state).toBe(dryland);
  });

  test('the closed schema advertises the winterise action and its args', () => {
    const tool = findTool('manage_water_ops');
    if (tool === undefined) throw new Error('missing manage_water_ops');
    const schema = tool.inputSchema as Record<string, unknown>;
    expect(schema['additionalProperties']).toBe(false);
    const properties = schema['properties'] as Record<string, unknown>;
    const action = properties['action'] as Record<string, unknown>;
    expect(action['enum']).toContain('winterise');
    expect(action['enum']).toContain('status');
    for (const key of [
      'fieldId',
      'field_id',
      'machineId',
      'operator',
      'operator_id',
    ]) {
      expect(Object.hasOwn(properties, key), key).toBe(true);
    }
  });
});

describe('winterisation close-out regressions', () => {
  test('the immediate response reports the persisted completed order', async () => {
    const { state, fieldId } = await winterisingRun();
    const result = createWinteriseIrrigationWorkOrder(state, { fieldId });
    expect(result.code).toBe('OK');
    expect((result.data as { status?: string }).status).toBe('complete');
    expect((result.data as { progressPct?: number }).progressPct).toBe(100);
    expect((result.data as { completed?: boolean }).completed).toBe(true);
  });

  test('a machine without the capability is refused before any fee posts', async () => {
    const run = await createRun({ seed: 'water-fixes-wf04' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const state: FarmState = {
      ...run.state,
      clock: morningClock(270),
      fields: [{ ...field, pivotUniformityPct: 95 }],
    };
    const session = createSession({ ...run, state });
    const cash = session.run.state.finance.cashCents;
    const result = await invokeTool(session, 'winterise_irrigation', {
      fieldId: field.id,
      machineId: 'row_crop_tractor_150',
      operatorId: 'W-owner',
    });
    expect(result.code).toBe('IMPLEMENT_INCOMPATIBLE');
    expect(session.run.state.finance.cashCents).toBe(cash);
    expect(session.run.state.ledger.postings).toHaveLength(
      run.state.ledger.postings.length,
    );
    expect(
      session.run.state.workOrders.some(
        (order) => order.operation === 'winterise_irrigation',
      ),
    ).toBe(false);
    expect(session.run.state.fields[0]?.winterisedDay).toBeUndefined();
  });

  test('servicePivot refuses a dryland field even with a home_yard parcel feature', async () => {
    const run = await createRun({ seed: 'water-fixes-wf04' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const { pivotUniformityPct: _pivot, ...bare } = field;
    void _pivot;
    // The opening parcel already carries the home_yard feature (plus the rest of
    // its catalog feature set, which the land invariant requires to be present).
    const state: FarmState = {
      ...run.state,
      fields: [bare],
    };
    const session = createSession({ ...run, state });
    const result = await invokeTool(session, 'manage_water_ops', {
      action: 'pivot',
      fieldId: field.id,
    });
    expect(result.code).toBe('NO_IRRIGATION_SYSTEM');
    expect(session.run.state.fields[0]?.pivotUniformityPct).toBeUndefined();
  });

  test('observation dueCount ignores dryland fields past the deadline', async () => {
    const run = await createRun({ seed: 'water-fixes-wf04' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    // A genuinely dryland parcel carries no home_yard/irrigation feature, so
    // `hasIrrigationSystem` is false and the winterisation deadline cannot
    // count it as due.
    const dryState: FarmState = {
      ...run.state,
      clock: morningClock(281),
      fields: [
        {
          ...field,
          parcelId: 'river_bottom_80',
          parcelFeatures: ['flood_risk'],
          acres: 80,
        },
      ],
    };
    const drySession = createSession({ ...run, state: dryState });
    const dryObs = await invokeTool(drySession, 'get_observation', {});
    const dryInfra = (
      dryObs.data as {
        infrastructure?: { winterisation?: { dueCount?: number } };
      }
    ).infrastructure;
    expect(dryInfra?.winterisation?.dueCount).toBe(0);

    const wetState: FarmState = {
      ...dryState,
      water: {
        ...run.state.water,
        rights: [
          {
            id: 'WR-F-001',
            sourceType: 'well',
            acres: 40,
            annualLimitMl: 25,
            usedMl: 0,
            priorityYear: 0,
            expiresYearIndex: 1,
            energyCostCentsPerKwh: 12,
          },
        ],
      },
    };
    const wetSession = createSession({ ...run, state: wetState });
    const wetObs = await invokeTool(wetSession, 'get_observation', {});
    const wetInfra = (
      wetObs.data as {
        infrastructure?: { winterisation?: { dueCount?: number } };
      }
    ).infrastructure;
    expect(wetInfra?.winterisation?.dueCount).toBe(1);
  });

  test('the lens prices the winterised vs burst ledger difference', async () => {
    const run = await createRun({ seed: '1' });
    const spec = lensCounterfactualSpec('irrigation-winterisation-farmer');
    expect(spec.horizonDays).toBe(365);
    const careful = lensArmState(run.state, spec.id, 'careful');
    const control = lensArmState(run.state, spec.id, 'control');
    expect(careful.fields[0]?.winterisedYearIndex).toBe(0);
    expect(careful.fields[0]?.winterisedDay).toBe(270);
    expect(control.fields[0]?.burstUntilDay).toBe(306);
    expect(control.fields[0]?.burstCostPosted).toBe(true);
    expect(computeNav(careful).total - computeNav(control).total).toBe(59_000);
  });
});
