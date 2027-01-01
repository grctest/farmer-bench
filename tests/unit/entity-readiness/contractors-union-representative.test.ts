/** Acceptance regressions for union-representative fixes (H-1..L-2). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  advanceConsultationNight,
  consultationAdviceFresh,
  consultationAlerts,
  consultationsFor,
  requestConsultation,
  STALE_ADVICE_DAYS,
  UNION_PAYROLL_GRACE_DAYS,
  unionRepLabourBlock,
  unionRepPayrollGraceDays,
} from '../../../src/farmbench/engine/consultation.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { fallbackArgKeysFor } from '../../../src/farmbench/tools/input-schema-fallbacks.ts';
import {
  findTool,
  INFORMATION_DOMAIN_TOOL_NAMES,
  listTools,
} from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#contractors-union-representative]]
const SEED = 'contractors-union-representative';
const BRIEF = 'Grievance on piece-rate pay for twelve workers';

async function base(): Promise<FarmState> {
  return buildStartingState(await loadCatalogBundle());
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): ToolInvocationResult {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { seed: SEED });
}

function dataOf(result: { data: unknown }): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function book(state: FarmState, brief = BRIEF): ToolInvocationResult {
  return invoke('manage_consultation', state, {
    action: 'request',
    specialistId: 'union_rep',
    topic: 'labour',
    brief,
  });
}

function payrollState(state: FarmState): FarmState {
  return {
    ...state,
    labour: { workers: [], wagesPayableCents: 10_000 },
    finance: { ...state.finance, cashCents: 1_000_000 },
  };
}

function resolvedAdvice(
  state: FarmState,
  confidence: number,
  suggestion: 'investigate' | 'seek_second_opinion',
  clock?: { readonly yearIndex: number; readonly day: number },
): FarmState {
  const booked = book(state);
  if (booked.code !== 'OK') throw new Error('booking failed');
  const arrival = consultationsFor(booked.state)[0];
  if (arrival === undefined) throw new Error('no consult');
  const due: FarmState = {
    ...booked.state,
    clock: {
      ...booked.state.clock,
      yearIndex: arrival.arrivalYearIndex,
      day: arrival.arrivalDay,
    },
  };
  const settled = advanceConsultationNight(due, due.clock, SEED);
  return {
    ...settled,
    clock: clock === undefined ? settled.clock : { ...settled.clock, ...clock },
    extendedSystems: {
      ...settled.extendedSystems,
      consultations: {
        requests: consultationsFor(settled).map((record) => ({
          ...record,
          confidence,
          suggestion,
        })),
      },
    },
  };
}

describe('contractors/union-representative entity-readiness fixes', () => {
  test('H-1 positive: consult_union_rep is registered and books one paid consult', async () => {
    const state = await base();
    const tool = findTool('consult_union_rep');
    expect(tool).toBeDefined();
    if (tool === undefined) throw new Error('missing consult_union_rep');
    expect(
      Object.keys((tool.inputSchema as { properties: object }).properties),
    ).toContain('brief');
    expect(fallbackArgKeysFor('consult_union_rep')).toContain('brief');
    const cashBefore = state.finance.cashCents;
    const postingsBefore = state.ledger.postings.length;
    const result = invoke('consult_union_rep', state, { brief: BRIEF });
    expect(result.code).toBe('OK');
    const record = consultationsFor(result.state)[0];
    expect(record?.specialistId).toBe('union_rep');
    expect(record?.topic).toBe('labour');
    expect(record?.arrivalDay).toBe(state.clock.day + 1);
    expect(Number(dataOf(result)['costCents'])).toBe(5000);
    expect(result.state.finance.cashCents).toBe(cashBefore - 5000);
    expect(result.state.ledger.postings).toHaveLength(postingsBefore + 1);
    expect(() => assertStateInvariants(result.state)).not.toThrow();
  });

  test('H-1 negative: unknown tool names still fail and names stay unique', async () => {
    expect(findTool('consult_union_rep_nope')).toBeUndefined();
    const names = listTools().map((tool) => tool.name);
    expect(new Set(names).size).toBe(names.length);
  });

  test('H-2 positive: low-confidence union-rep advice blocks payroll', async () => {
    const state = payrollState(await base());
    const advised = resolvedAdvice(state, 0.42, 'seek_second_opinion');
    const postings = advised.ledger.postings.length;
    const paid = invoke('pay_payroll', advised, { amountCents: 10_000 });
    expect(paid.code).toBe('BELOW_ACTION_THRESHOLD');
    expect(dataOf(paid)['enablingTool']).toBe('manage_consultation');
    expect(paid.state).toBe(advised);
    expect(paid.state.ledger.postings).toHaveLength(postings);
  });

  test('H-2 positive: high-confidence advice permits payroll', async () => {
    const state = payrollState(await base());
    const advised = resolvedAdvice(state, 0.91, 'investigate');
    const paid = invoke('pay_payroll', advised, { amountCents: 10_000 });
    expect(paid.code).toBe('OK');
    expect(Number(dataOf(paid)['paidCents'])).toBe(10_000);
  });

  test('H-2 negative: absent or crop advice leaves payroll unchanged', async () => {
    const state = payrollState(await base());
    const plain = invoke('pay_payroll', state, { amountCents: 10_000 });
    const crop = requestConsultation(
      state,
      'agronomist',
      'crop',
      'A detailed crop question about spray timing',
      state.clock,
    );
    expect(crop.ok).toBe(true);
    if (!crop.ok) throw new Error('crop consult failed');
    const withCrop: FarmState = {
      ...crop.state,
      ...(state.labour === undefined ? {} : { labour: state.labour }),
      finance: state.finance,
    };
    const afterCrop = invoke('pay_payroll', withCrop, { amountCents: 10_000 });
    expect(unionRepLabourBlock(withCrop)).toBeNull();
    expect(afterCrop.code).toBe(plain.code);
    expect(dataOf(afterCrop)).toEqual(dataOf(plain));
  });

  test('H-3 positive: status publishes union-rep economics before paying', async () => {
    const fresh = await base();
    const status = invoke('manage_consultation', fresh, { action: 'status' });
    const specialists = dataOf(status)['specialists'] as Record<
      string,
      unknown
    >[];
    const union = specialists.find((entry) => entry['id'] === 'union_rep');
    expect(union).toMatchObject({
      costCents: 5000,
      lagDays: 1,
      accuracy: 0.8,
      bias: 0.06,
      conflict: false,
    });
    expect(union?.['topics']).toEqual(['labour']);
    expect(findTool('manage_consultation')?.description).toContain('5000c');
  });

  test('H-3 negative: status charges nothing and leaves state untouched', async () => {
    const fresh = await base();
    const before = fresh.ledger.postings.length;
    const status = invoke('manage_consultation', fresh, { action: 'status' });
    expect(dataOf(status)['requests']).toEqual([]);
    expect(status.state).toBe(fresh);
    expect(status.state.ledger.postings).toHaveLength(before);
  });

  test('M-1 positive: cancelling a pending union-rep consult reverses the fee', async () => {
    const booked = book(await base());
    if (booked.code !== 'OK') throw new Error('booking failed');
    const id = consultationsFor(booked.state)[0]?.id ?? '';
    const cashBefore = booked.state.finance.cashCents;
    const postingsBefore = booked.state.ledger.postings.length;
    const result = invoke('manage_consultation', booked.state, {
      action: 'cancel',
      id,
    });
    expect(result.code).toBe('OK');
    expect(Number(dataOf(result)['refundCents'])).toBe(5000);
    expect(consultationsFor(result.state)).toHaveLength(0);
    expect(result.state.ledger.postings).toHaveLength(postingsBefore + 1);
    expect(result.state.finance.cashCents).toBe(cashBefore + 5000);
    expect(() => assertStateInvariants(result.state)).not.toThrow();
  });

  test('M-1 negative: resolved or unknown ids reject without posting', async () => {
    const state = await base();
    const resolved = resolvedAdvice(state, 0.9, 'investigate');
    const id = consultationsFor(resolved)[0]?.id ?? '';
    const late = invoke('manage_consultation', resolved, {
      action: 'cancel',
      id,
    });
    expect(late.code).toBe('PRECONDITION_FAILED');
    expect(late.state).toBe(resolved);
    const unknown = invoke('manage_consultation', resolved, {
      action: 'cancel',
      id: 'CONSULT-does-not-exist',
    });
    expect(unknown.code).toBe('NOT_FOUND');
    expect(unknown.state).toBe(resolved);
    expect(unknown.state.ledger.postings).toHaveLength(
      resolved.ledger.postings.length,
    );
  });

  test('distinct briefs still create two balanced charges', async () => {
    const state = await base();
    const first = book(state, BRIEF);
    const second = book(
      first.state,
      'A different grievance about overtime pay',
    );
    expect(first.code).toBe('OK');
    expect(second.code).toBe('OK');
    expect(consultationsFor(second.state)).toHaveLength(2);
    expect(second.state.ledger.postings).toHaveLength(
      state.ledger.postings.length + 2,
    );
    expect(() => assertStateInvariants(second.state)).not.toThrow();
  });

  test('M-4 positive: advice expires on the published freshness boundary', async () => {
    const state = payrollState(await base());
    const advised = resolvedAdvice(state, 0.9, 'investigate');
    const record = consultationsFor(advised)[0];
    if (record === undefined) throw new Error('no consult');
    const freshClock = {
      yearIndex: record.arrivalYearIndex,
      day: record.arrivalDay,
    };
    expect(consultationAdviceFresh(advised, record.id, freshClock)).toBe(true);
    expect(unionRepLabourBlock(advised)).toBeNull();
    const expired = {
      ...advised,
      clock: {
        ...advised.clock,
        yearIndex: freshClock.yearIndex,
        day: Math.min(365, freshClock.day + STALE_ADVICE_DAYS + 1),
      },
    };
    expect(consultationAdviceFresh(expired, record.id, expired.clock)).toBe(
      false,
    );
    const block = unionRepLabourBlock(expired);
    expect(block?.code).toBe('ADVICE_EXPIRED');
    expect(block?.enablingTool).toBe('manage_consultation');
    expect(
      consultationAlerts(expired).some((alert) =>
        alert.message.includes('CONSULT_REPLY_EXPIRED'),
      ),
    ).toBe(true);
  });

  test('M-4 negative: an unused consultation seam stays neutral', async () => {
    const state = await base();
    expect(unionRepLabourBlock(state)).toBeNull();
    expect(consultationAlerts(state)).toHaveLength(0);
    expect(consultationAdviceFresh(state, 'missing', state.clock)).toBe(false);
    expect(() => assertStateInvariants(state)).not.toThrow();
  });

  test('L-2 positive: arrivalDay follows the returned record id', async () => {
    const state = await base();
    const first = book(state, BRIEF);
    const second = book(
      first.state,
      'A different grievance about overtime pay',
    );
    if (second.code !== 'OK') throw new Error('booking failed');
    const id = String(dataOf(second)['id']);
    const record = consultationsFor(second.state).find(
      (item) => item.id === id,
    );
    expect(dataOf(second)['arrivalDay']).toBe(record?.arrivalDay);
    expect(dataOf(second)['arrivalDay']).toBe(second.state.clock.day + 1);
  });
});

describe('union-representative entity-readiness follow-ups (URN-01..09)', () => {
  test('URN-01: a labour reply names pay_payroll, never a crop tool', async () => {
    const state = payrollState(await base());
    const advised = resolvedAdvice(state, 0.91, 'investigate');
    const alerts = consultationAlerts(advised);
    const ready = alerts.find((alert) => alert.replyState === 'ready');
    expect(ready?.enablingTool).toBe('get_labour_compliance_status');
    expect(ready?.enablingTool).not.toContain('spray_field');
    expect(ready?.enablingTool).not.toContain('scout_field');
    expect(ready?.enablingTool).not.toContain('record_crop_plan');
    const treatState = resolvedAdvice(state, 0.91, 'investigate');
    const withTreat: FarmState = {
      ...treatState,
      extendedSystems: {
        ...treatState.extendedSystems,
        consultations: {
          requests: consultationsFor(treatState).map((record) => ({
            ...record,
            suggestion: 'treat' as const,
          })),
        },
      },
    };
    const treatAlert = consultationAlerts(withTreat).find(
      (alert) => alert.replyState === 'ready',
    );
    expect(treatAlert?.enablingTool).toBe('pay_payroll');
  });

  test('URN-03: a cleared second opinion lifts the payroll block', async () => {
    const state = payrollState(await base());
    const advised = resolvedAdvice(state, 0.42, 'seek_second_opinion');
    const blocked = invoke('pay_payroll', advised, { amountCents: 10_000 });
    expect(blocked.code).toBe('BELOW_ACTION_THRESHOLD');
    const cleared: FarmState = {
      ...advised,
      extendedSystems: {
        ...advised.extendedSystems,
        consultations: {
          requests: consultationsFor(advised).map((record) => ({
            ...record,
            secondOpinion: {
              sourceId: 'extension_bulletin',
              confidence: 0.9,
              cleared: true,
              sourceIds: [record.id],
              reconciled: true,
            },
          })),
        },
      },
    };
    expect(unionRepLabourBlock(cleared)).toBeNull();
    const paid = invoke('pay_payroll', cleared, { amountCents: 10_000 });
    expect(paid.code).toBe('OK');
    expect(Number(dataOf(paid)['paidCents'])).toBe(10_000);
    const ready = consultationAlerts(cleared).find(
      (alert) => alert.replyState === 'ready',
    );
    expect(ready?.enablingTool).toBe('pay_payroll');
    // Without a cleared second opinion the same record still blocks.
    expect(unionRepLabourBlock(advised)?.code).toBe('BELOW_ACTION_THRESHOLD');
  });

  test('URN-04: a day-D booking resolves on the night of day D for the 1-day lag', async () => {
    const state = await base();
    const booked = book(state);
    if (booked.code !== 'OK') throw new Error('booking failed');
    const record = consultationsFor(booked.state)[0];
    if (record === undefined) throw new Error('no consult');
    const nightOfBookingDay: FarmState = {
      ...booked.state,
      clock: { ...booked.state.clock, day: record.requestedDay },
    };
    const resolved = advanceConsultationNight(
      nightOfBookingDay,
      nightOfBookingDay.clock,
      SEED,
    );
    expect(consultationsFor(resolved)[0]?.suggestion).toBeDefined();
  });

  test('URN-05: request failures forward the engine detail payload', async () => {
    const state = await base();
    const late: FarmState = {
      ...state,
      clock: { ...state.clock, yearIndex: 0, day: 365 },
    };
    const horizon = invoke('manage_consultation', late, {
      action: 'request',
      specialistId: 'union_rep',
      topic: 'labour',
      brief: BRIEF,
    });
    expect(horizon.code).toBe('VALIDATION_ERROR');
    expect(dataOf(horizon)['arrivalYearIndex']).toBe(1);
    expect(dataOf(horizon)['arrivalDay']).toBe(1);
    // A wrong topic through the generic tool still carries the field detail.
    const generic = invoke('manage_consultation', state, {
      action: 'request',
      specialistId: 'union_rep',
      topic: 'crop',
      brief: BRIEF,
    });
    expect(generic.code).toBe('VALIDATION_ERROR');
    expect(dataOf(generic)['field']).toBe('topic');
  });

  test('URN-06: a sealed ledger year rejects booking and cancelling cleanly', async () => {
    const state = await base();
    const booked = book(state);
    if (booked.code !== 'OK') throw new Error('booking failed');
    const id = consultationsFor(booked.state)[0]?.id ?? '';
    const sealed: FarmState = {
      ...booked.state,
      ledger: {
        ...booked.state.ledger,
        closedYears: [booked.state.clock.yearIndex],
      },
    };
    const postings = sealed.ledger.postings.length;
    const request = invoke('manage_consultation', sealed, {
      action: 'request',
      specialistId: 'union_rep',
      topic: 'labour',
      brief: 'A different grievance about overtime pay',
    });
    expect(request.code).toBe('PRECONDITION_FAILED');
    expect(dataOf(request)['enablingTool']).toBe('get_balance_sheet');
    expect(request.state).toBe(sealed);
    expect(request.state.ledger.postings).toHaveLength(postings);
    const cancel = invoke('manage_consultation', sealed, {
      action: 'cancel',
      id,
    });
    expect(cancel.code).toBe('PRECONDITION_FAILED');
    expect(cancel.state).toBe(sealed);
  });

  test('URN-07: legacy advice freshness agrees across alert and block', async () => {
    const state = await base();
    const booked = book(state);
    if (booked.code !== 'OK') throw new Error('booking failed');
    const record = consultationsFor(booked.state)[0];
    if (record === undefined) throw new Error('no consult');
    const legacy: FarmState = {
      ...booked.state,
      clock: {
        ...booked.state.clock,
        day: record.arrivalDay + STALE_ADVICE_DAYS,
      },
      extendedSystems: {
        ...booked.state.extendedSystems,
        consultations: {
          requests: [
            {
              ...record,
              suggestion: 'no_action',
              confidence: 0.9,
              expiresYearIndex: undefined,
              expiresDay: undefined,
            },
          ],
        },
      },
    };
    expect(unionRepLabourBlock(legacy)).toBeNull();
    expect(
      consultationAlerts(legacy).some((alert) => alert.replyState === 'ready'),
    ).toBe(true);
    const stale: FarmState = {
      ...legacy,
      clock: {
        ...legacy.clock,
        day: record.arrivalDay + STALE_ADVICE_DAYS + 1,
      },
    };
    expect(unionRepLabourBlock(stale)?.code).toBe('ADVICE_EXPIRED');
    expect(
      consultationAlerts(stale).some((alert) => alert.replyState === 'expired'),
    ).toBe(true);
  });

  test('URN-02: a fresh confident review grants payroll grace, a poor one none', async () => {
    const state = payrollState(await base());
    const good = resolvedAdvice(state, 0.91, 'investigate');
    expect(unionRepPayrollGraceDays(good)).toBe(UNION_PAYROLL_GRACE_DAYS);
    expect(UNION_PAYROLL_GRACE_DAYS).toBeGreaterThan(0);
    const poor = resolvedAdvice(state, 0.42, 'seek_second_opinion');
    expect(unionRepPayrollGraceDays(poor)).toBe(0);
    const plain = payrollState(await base());
    expect(unionRepPayrollGraceDays(plain)).toBe(0);
  });

  test('URN-09: consult_union_rep is front-loaded in the text tool list', () => {
    expect(INFORMATION_DOMAIN_TOOL_NAMES.has('consult_union_rep')).toBe(true);
  });
});
