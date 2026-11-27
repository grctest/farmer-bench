/** WF-04: winterisation posts one balanced fee and stands the Night burst down. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  WINTERISATION_COST_CENTS,
  winterisationStatus,
} from '../../src/farmbench/engine/water-rights.ts';
import { createWinteriseIrrigationWorkOrder } from '../../src/farmbench/tools/registry-work-orders.ts';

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
});
