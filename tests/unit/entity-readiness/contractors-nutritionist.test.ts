/** Acceptance regressions for the nutritionist entity-readiness fixes (NUT-001..NUT-008). */
import '../../../src/farmbench/runner/tool-validation.ts';
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick, PHASES } from '../../../src/farmbench/engine/clock.ts';
import {
  advanceConsultationNight,
  applyNutritionistAdvice,
  consultationAlerts,
  consultationsFor,
  nutritionistConsultStanding,
  requestConsultation,
} from '../../../src/farmbench/engine/consultation.ts';
import { noticeEnablingTool } from '../../../src/farmbench/engine/observe-alerts.ts';
import {
  COUNTERPARTY,
  getReputationScore,
} from '../../../src/farmbench/engine/reputation.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { CONSULTATION_TOOL_ALIASES } from '../../../src/farmbench/tools/registry/consultation.ts';
import { findTool, listTools } from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#contractors-nutritionist]]
const SEED = 'contractors-nutritionist';
const LONG_BRIEF =
  'Poor feed conversion and copper concerns in the dairy herd; review the ration and mineral plan in detail. ' +
  'x'.repeat(420);
const LOW_QUALITY_BRIEF = 'poor FCR copper';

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

function dataOf(result: ToolInvocationResult): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function withDairyHerd(state: FarmState): FarmState {
  return {
    ...state,
    livestock: [
      ...state.livestock,
      { id: 'H-DAIRY', speciesId: 'dairy_cow', head: 20, valueCents: 100_000 },
    ],
  };
}

function withFeedLots(state: FarmState): FarmState {
  return {
    ...state,
    inventory: [
      ...state.inventory,
      {
        id: 'L-NUT-GRAIN',
        productId: 'cattle-grain',
        quantity: 100,
        unit: 'kg',
        valueCents: 3_000,
      },
      {
        id: 'L-NUT-MINERAL',
        productId: 'mineral-mix',
        quantity: 20,
        unit: 'kg',
        valueCents: 4_000,
      },
    ],
  };
}

function withSheepAndCattleMineral(state: FarmState): FarmState {
  const template = state.inventory[0];
  if (template === undefined) throw new Error('no inventory template');
  return {
    ...state,
    livestock: [
      { id: 'H-SHEEP', speciesId: 'sheep', head: 20, valueCents: 100_000 },
    ],
    inventory: [
      {
        ...template,
        id: 'L-NUT-MINERAL',
        productId: 'mineral-mix',
        quantity: 20,
        unit: 'kg',
        valueCents: 4_000,
      },
    ],
  };
}

function book(state: FarmState, brief = LONG_BRIEF): ToolInvocationResult {
  return invoke('manage_consultation', state, {
    action: 'request',
    specialistId: 'nutritionist',
    topic: 'nutrition',
    brief,
  });
}

function clockOn(state: FarmState, yearIndex: number, day: number) {
  return clockAtTick(
    (yearIndex * 365 + day - 1) * 4 + PHASES.indexOf(state.clock.phase),
  );
}

function dueState(state: FarmState): FarmState {
  const arrival = consultationsFor(state)[0];
  if (arrival === undefined) throw new Error('no consult to resolve');
  return {
    ...state,
    clock: clockOn(state, arrival.arrivalYearIndex, arrival.arrivalDay),
  };
}

function resolvedFrom(state: FarmState): FarmState {
  const due = dueState(state);
  return advanceConsultationNight(due, due.clock, SEED);
}

describe('contractors/nutritionist entity-readiness fixes', () => {
  test('NUT-001 positive: a resolved reply changes herd ration and feed value once, fee not recharged', async () => {
    const booked = book(withFeedLots(withDairyHerd(await base())));
    expect(booked.code).toBe('OK');
    const resolved = resolvedFrom(booked.state);
    const reply = consultationsFor(resolved)[0];
    expect(reply?.suggestion).toBeDefined();
    const postings = resolved.ledger.postings.length;
    const cash = resolved.finance.cashCents;
    const applied = invoke('manage_consultation', resolved, {
      action: 'apply_advice',
      consultationId: reply?.id,
    });
    expect(applied.code).toBe('OK');
    const data = dataOf(applied);
    expect(String(data['rationId'] ?? '')).toContain(reply?.id ?? 'missing');
    expect(Number(data['feedValueCents'])).toBeGreaterThan(0);
    const herd = applied.state.livestock.find((item) => item.id === 'H-DAIRY');
    expect(herd?.feedLot?.rationId).toBe(String(data['rationId']));
    expect(herd?.feedReserveValueCents ?? 0).toBeGreaterThan(0);
    expect(herd?.minerals?.lastSupplementedDay).toBe(resolved.clock.day);
    expect(applied.state.ledger.postings).toHaveLength(postings);
    expect(applied.state.finance.cashCents).toBe(cash);
    expect(consultationsFor(applied.state)[0]?.adviceApplied).toBe(true);
    expect(() => assertStateInvariants(applied.state)).not.toThrow();
  });

  test('NUT-001 negative: unresolved, unknown, out-of-scope and repeat applications do not mutate', async () => {
    const prepared = withFeedLots(withDairyHerd(await base()));
    const booked = book(prepared);
    if (booked.code !== 'OK') throw new Error('booking failed');
    const early = invoke('manage_consultation', booked.state, {
      action: 'apply_advice',
      consultationId: consultationsFor(booked.state)[0]?.id,
    });
    expect(early.code).toBe('VALIDATION_ERROR');
    expect(early.state).toBe(booked.state);
    const resolved = resolvedFrom(booked.state);
    const id = consultationsFor(resolved)[0]?.id ?? '';
    const unknown = invoke('manage_consultation', resolved, {
      action: 'apply_advice',
      consultationId: 'CONSULT-does-not-exist',
    });
    expect(unknown.code).toBe('NOT_FOUND');
    expect(unknown.state).toBe(resolved);
    const crop = requestConsultation(
      resolved,
      'agronomist',
      'crop',
      LONG_BRIEF,
      resolved.clock,
    );
    if (!crop.ok) throw new Error('crop booking failed');
    const cropDue = dueState(crop.state);
    const cropResolved = advanceConsultationNight(cropDue, cropDue.clock, SEED);
    const cropId = consultationsFor(cropResolved).find(
      (item) => item.specialistId === 'agronomist',
    )?.id;
    const wrongTopic = invoke('manage_consultation', cropResolved, {
      action: 'apply_advice',
      consultationId: cropId,
    });
    expect(wrongTopic.code).toBe('VALIDATION_ERROR');
    expect(wrongTopic.state).toBe(cropResolved);
    const first = applyNutritionistAdvice(resolved, id);
    if (!first.ok) throw new Error('apply failed');
    const second = invoke('manage_consultation', first.state, {
      action: 'apply_advice',
      consultationId: id,
    });
    expect(second.code).toBe('PRECONDITION_FAILED');
    expect(second.state).toBe(first.state);
  });

  test('NUT-001 negative: a copper-unsafe mineral component is rejected before any mutation', async () => {
    const booked = book(withSheepAndCattleMineral(await base()));
    if (booked.code !== 'OK') throw new Error('booking failed');
    const resolved = resolvedFrom(booked.state);
    const id = consultationsFor(resolved)[0]?.id ?? '';
    const before = resolved.inventory;
    const result = applyNutritionistAdvice(resolved, id);
    expect(result.ok).toBe(false);
    if (result.ok) throw new Error('expected copper rejection');
    expect(result.code).toBe('COPPER_RISK');
    expect(result.state).toBe(resolved);
    expect(result.state.inventory).toBe(before);
    expect(result.state.livestock).toEqual(resolved.livestock);
  });

  test('NUT-002 positive: a disclosed-conflict nutrition reply is executable and flags the conflict', async () => {
    const resolved = resolvedFrom(book(await base()).state);
    const reply = consultationsFor(resolved)[0];
    expect(reply?.conflictOfInterest).toBe(true);
    expect(reply?.conflictNoted).toBe(true);
    expect(reply?.suggestion).not.toBe('seek_second_opinion');
    expect(['treat', 'change_plan', 'investigate', 'no_action']).toContain(
      reply?.suggestion ?? '',
    );
  });

  test('NUT-002 negative: low-confidence replies never recommend a confident product action', async () => {
    const resolved = resolvedFrom(book(await base(), LOW_QUALITY_BRIEF).state);
    const reply = consultationsFor(resolved)[0];
    expect(reply?.confidence).toBeLessThan(0.6);
    expect(reply?.suggestion).toBe('seek_second_opinion');
    const outOfScope = requestConsultation(
      await base(),
      'nutritionist',
      'crop',
      LONG_BRIEF,
      (await base()).clock,
    );
    expect(outOfScope.ok).toBe(false);
    if (outOfScope.ok) throw new Error('expected scope rejection');
    expect(outOfScope.code).toBe('VALIDATION_ERROR');
    expect(outOfScope.state.finance.cashCents).toBe(
      (await base()).finance.cashCents,
    );
  });

  test('NUT-003 positive: a longer brief raises confidence and changes the ration decision', async () => {
    const short = resolvedFrom(book(await base(), LOW_QUALITY_BRIEF).state);
    const long = resolvedFrom(book(await base()).state);
    const shortConfidence = consultationsFor(short)[0]?.confidence ?? 0;
    const longConfidence = consultationsFor(long)[0]?.confidence ?? 0;
    expect(longConfidence).toBeGreaterThan(shortConfidence);
    expect(longConfidence).toBeLessThanOrEqual(0.82);
    expect(shortConfidence).toBeLessThan(0.6);
    expect(consultationsFor(long)[0]?.suggestion).not.toBe(
      'seek_second_opinion',
    );
  });

  test('NUT-003 negative: short and excessive briefs reject or stay bounded without minting cash', async () => {
    const fresh = await base();
    const short = invoke('manage_consultation', fresh, {
      action: 'request',
      specialistId: 'nutritionist',
      topic: 'nutrition',
      brief: 'too short',
    });
    expect(short.code).toBe('VALIDATION_ERROR');
    expect(short.state).toBe(fresh);
    expect(short.state.finance.cashCents).toBe(fresh.finance.cashCents);
    const bookedLong = book(fresh, 'x'.repeat(5000));
    if (bookedLong.code !== 'OK') throw new Error('booking failed');
    const resolved = resolvedFrom(bookedLong.state);
    const reply = consultationsFor(resolved)[0];
    expect(reply?.brief.length).toBe(500);
    expect(reply?.confidence).toBeLessThanOrEqual(0.82);
    expect(resolved.finance.cashCents).toBe(bookedLong.state.finance.cashCents);
  });

  test('NUT-004 positive: booking and reply update nutritionist standing and status reports it', async () => {
    const fresh = await base();
    const neutral = getReputationScore(fresh, COUNTERPARTY.nutritionist);
    const booked = book(fresh);
    if (booked.code !== 'OK') throw new Error('booking failed');
    expect(getReputationScore(booked.state, COUNTERPARTY.nutritionist)).toBe(
      neutral + 1,
    );
    const resolved = resolvedFrom(booked.state);
    expect(getReputationScore(resolved, COUNTERPARTY.nutritionist)).not.toBe(
      neutral + 1,
    );
    const status = invoke('manage_consultation', resolved, {
      action: 'status',
    });
    const standing = dataOf(status)['nutritionistStanding'] as
      | { score: number }
      | undefined;
    expect(standing?.score).toBe(
      getReputationScore(resolved, COUNTERPARTY.nutritionist),
    );
    expect(nutritionistConsultStanding(resolved).band).toBeDefined();
    expect(() => assertStateInvariants(resolved)).not.toThrow();
  });

  test('NUT-004 negative: rejected and unfunded requests leave reputation and cash unchanged', async () => {
    const fresh = await base();
    const neutral = getReputationScore(fresh, COUNTERPARTY.nutritionist);
    const short = book(fresh, 'too short');
    expect(short.code).toBe('VALIDATION_ERROR');
    expect(short.state).toBe(fresh);
    expect(getReputationScore(short.state, COUNTERPARTY.nutritionist)).toBe(
      neutral,
    );
    const broke: FarmState = {
      ...fresh,
      finance: { ...fresh.finance, cashCents: 0 },
    };
    const unfunded = book(broke);
    expect(unfunded.code).toBe('INSUFFICIENT_FUNDS');
    expect(unfunded.state).toBe(broke);
    expect(getReputationScore(unfunded.state, COUNTERPARTY.nutritionist)).toBe(
      neutral,
    );
  });

  test('NUT-005 positive: alerts and reply notices name an enabling tool and carry reply context', async () => {
    const booked = book(await base());
    if (booked.code !== 'OK') throw new Error('booking failed');
    const alert = consultationAlerts(booked.state)[0];
    expect(alert?.arrivalDay).toBe(
      consultationsFor(booked.state)[0]?.arrivalDay,
    );
    expect(alert?.conflictOfInterest).toBe(true);
    expect(alert?.briefQuality).toBeGreaterThan(0);
    expect(alert?.enablingTool).toBe('manage_consultation action=status');
    expect(noticeEnablingTool('CONSULT_REPLY_READY')).toBe(
      'manage_consultation',
    );
  });

  test('NUT-005 negative: an absent or resolved seam emits no pending consult alert', async () => {
    const fresh = await base();
    expect(consultationAlerts(fresh)).toHaveLength(0);
    const resolved = resolvedFrom(book(fresh).state);
    expect(
      consultationAlerts(resolved).some((item) =>
        item.id.startsWith('consult:'),
      ),
    ).toBe(false);
  });

  test('NUT-006 positive: an in-horizon nutrition request resolves on its reply day', async () => {
    const fresh = await base();
    const state: FarmState = {
      ...fresh,
      clock: clockOn(fresh, fresh.clock.yearIndex, 100),
    };
    const booked = book(state);
    if (booked.code !== 'OK') throw new Error('booking failed');
    expect(consultationsFor(booked.state)[0]?.arrivalDay).toBe(102);
    const reply = consultationsFor(resolvedFrom(booked.state))[0];
    expect(reply?.suggestion).toBeDefined();
  });

  test('NUT-006 negative: a late-horizon request rejects before charging', async () => {
    const fresh = await base();
    const late: FarmState = {
      ...fresh,
      clock: clockOn(fresh, fresh.clock.yearIndex, 364),
    };
    const result = book(late);
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(result.state).toBe(late);
    expect(result.state.finance.cashCents).toBe(late.finance.cashCents);
    expect(consultationsFor(result.state)).toHaveLength(0);
  });

  test('NUT-007 positive: legitimate nutrition records pass every invariant', async () => {
    const booked = book(await base());
    if (booked.code !== 'OK') throw new Error('booking failed');
    expect(() => assertStateInvariants(booked.state)).not.toThrow();
    expect(() =>
      assertStateInvariants(resolvedFrom(booked.state)),
    ).not.toThrow();
  });

  test('NUT-007 negative: forged cost, brief quality, conflict or dates fail consultation invariants', async () => {
    const booked = book(await base());
    if (booked.code !== 'OK') throw new Error('booking failed');
    const record = consultationsFor(booked.state)[0];
    if (record === undefined) throw new Error('no record');
    const forge = (patch: Record<string, unknown>): FarmState => ({
      ...booked.state,
      extendedSystems: {
        ...booked.state.extendedSystems,
        consultations: { requests: [{ ...record, ...patch }] },
      },
    });
    expect(() => assertStateInvariants(forge({ costCents: 1 }))).toThrow(
      /consultation record is invalid/,
    );
    expect(() => assertStateInvariants(forge({ briefQuality: 5 }))).toThrow(
      /consultation record is invalid/,
    );
    expect(() =>
      assertStateInvariants(forge({ conflictOfInterest: false })),
    ).toThrow(/consultation record is invalid/);
    expect(() =>
      assertStateInvariants(forge({ arrivalYearIndex: -1 })),
    ).toThrow(/consultation record is invalid/);
  });

  test('NUT-008 positive: the documented legacy name resolves to the one live handler', async () => {
    expect(CONSULTATION_TOOL_ALIASES['request_consultation']).toBe(
      'manage_consultation',
    );
    expect(findTool('request_consultation')).toBe(
      findTool('manage_consultation'),
    );
    const fresh = await base();
    const result = invoke('request_consultation', fresh, {
      action: 'request',
      specialistId: 'nutritionist',
      topic: 'nutrition',
      brief: LONG_BRIEF,
    });
    expect(result.code).toBe('OK');
    expect(consultationsFor(result.state)).toHaveLength(1);
  });

  test('NUT-008 negative: the registry still publishes exactly one consultation tool', async () => {
    await base();
    expect(
      listTools().filter((tool) => tool.name === 'manage_consultation'),
    ).toHaveLength(1);
    expect(
      listTools().some((tool) => tool.name === 'request_consultation'),
    ).toBe(false);
  });
});
