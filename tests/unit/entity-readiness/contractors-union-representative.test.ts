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
  unionRepLabourBlock,
} from '../../../src/farmbench/engine/consultation.ts';
import {
  LETTER_REQUIRED_ACTION_ARGS,
  LETTER_TEMPLATES,
  type LetterRecord,
} from '../../../src/farmbench/engine/letters.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { fallbackArgKeysFor } from '../../../src/farmbench/tools/input-schema-fallbacks.ts';
import { findTool, listTools } from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../../src/farmbench/tools/registry-types.ts';

const SEED = 'contractors-union-representative';
const BRIEF = 'Grievance on piece-rate pay for twelve workers';
const LETTER_BRIEF =
  'Union notice requires representation at the grievance meeting';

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

function noticeLetter(opened: boolean, state: FarmState): LetterRecord {
  const template = LETTER_TEMPLATES.union_notice;
  return {
    id: 'LETTER-UNION-TEST',
    templateId: 'union_notice',
    arrivalYearIndex: state.clock.yearIndex,
    arrivalDay: state.clock.day,
    dueDay: state.clock.day + template.dueDays,
    expiresYearIndex: state.clock.yearIndex,
    expiresDay: state.clock.day + template.dueDays,
    subject: template.subject,
    body: template.body,
    requiredAction: template.requiredAction,
    reliability: template.reliability,
    opened,
    flagged: false,
  };
}

function withLetter(state: FarmState, letter: LetterRecord): FarmState {
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      letters: { letters: [letter] },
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

  test('M-2 positive: a funded union_notice route dispatches once', async () => {
    const state = await base();
    const letter = noticeLetter(true, state);
    const routed = invoke('manage_mail', withLetter(state, letter), {
      action: 'route',
      letterId: letter.id,
      toolName: letter.requiredAction,
    });
    expect(routed.code).toBe('OK');
    expect(dataOf(routed)['dispatched']).toBe(true);
    expect(dataOf(routed)['matchesRequired']).toBe(true);
    expect(consultationsFor(routed.state)).toHaveLength(1);
    expect(routed.state.ledger.postings).toHaveLength(
      state.ledger.postings.length + 1,
    );
  });

  test('M-2 negative: a failed debit is not reported as dispatched', async () => {
    const funded = await base();
    const letter = noticeLetter(true, funded);
    const broke: FarmState = {
      ...withLetter(funded, letter),
      finance: { ...funded.finance, cashCents: 0 },
    };
    const postings = broke.ledger.postings.length;
    const routed = invoke('manage_mail', broke, {
      action: 'route',
      letterId: letter.id,
      toolName: letter.requiredAction,
    });
    expect(routed.code).toBe('DISPATCH_FAILED');
    expect(dataOf(routed)['dispatchCode']).toBe('INSUFFICIENT_FUNDS');
    expect(dataOf(routed)['dispatched']).toBeUndefined();
    expect(consultationsFor(routed.state)).toHaveLength(0);
    expect(routed.state.ledger.postings).toHaveLength(postings);
    expect(
      routed.state.extendedSystems?.letters?.letters[0]?.dispatched,
    ).toBeUndefined();
    expect(
      routed.state.extendedSystems?.letters?.letters[0]?.routedTo,
    ).toBeUndefined();
  });

  test('M-3 positive: routing then direct request with the same key bills once', async () => {
    const state = await base();
    const letter = noticeLetter(true, state);
    const routed = invoke('manage_mail', withLetter(state, letter), {
      action: 'route',
      letterId: letter.id,
      toolName: letter.requiredAction,
    });
    expect(routed.code).toBe('OK');
    const postings = routed.state.ledger.postings.length;
    const direct = invoke('manage_consultation', routed.state, {
      action: 'request',
      specialistId: 'union_rep',
      topic: 'labour',
      brief: LETTER_BRIEF,
      requestKey: letter.id,
    });
    expect(direct.code).toBe('DUPLICATE_CONSULT');
    expect(consultationsFor(direct.state)).toHaveLength(1);
    expect(direct.state.ledger.postings).toHaveLength(postings);
  });

  test('M-3 negative: distinct briefs still create two balanced charges', async () => {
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

  test('M-5 positive: open exposes a registered required action and its args', async () => {
    const state = await base();
    const letter = noticeLetter(true, state);
    const opened = invoke('manage_mail', withLetter(state, letter), {
      action: 'open',
      letterId: letter.id,
    });
    expect(opened.code).toBe('OK');
    const action = String(dataOf(opened)['requiredAction']);
    expect(findTool(action)).toBeDefined();
    expect(dataOf(opened)['prerequisiteChain']).toBe(
      'receive -> open -> route',
    );
    expect(
      (
        dataOf(opened)['requiredActionArgs'] as
          | Record<string, unknown>
          | undefined
      )?.['specialistId'],
    ).toBe('union_rep');
    expect(LETTER_REQUIRED_ACTION_ARGS['union_notice']).toMatchObject({
      specialistId: 'union_rep',
      topic: 'labour',
    });
  });

  test('M-5 negative: unopened or misrouted letters are not dispatched', async () => {
    const state = await base();
    const unopened = invoke(
      'manage_mail',
      withLetter(state, noticeLetter(false, state)),
      {
        action: 'route',
        letterId: 'LETTER-UNION-TEST',
        toolName: LETTER_TEMPLATES.union_notice.requiredAction,
      },
    );
    expect(unopened.code).toBe('PREREQUISITE');
    const opened = invoke(
      'manage_mail',
      withLetter(state, noticeLetter(true, state)),
      {
        action: 'route',
        letterId: 'LETTER-UNION-TEST',
        toolName: 'not_a_registered_tool',
      },
    );
    expect(opened.code).toBe('OK');
    expect(dataOf(opened)['dispatched']).toBe(false);
    expect(consultationsFor(opened.state)).toHaveLength(0);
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
