/** WF-04: winterisation posts one balanced fee and stands the Night burst down. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  WINTERISATION_COST_CENTS,
  winterisationStatus,
} from '../../src/farmbench/engine/water-rights.ts';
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
