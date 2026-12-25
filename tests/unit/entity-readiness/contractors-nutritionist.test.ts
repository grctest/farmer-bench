/** Acceptance regressions for the nutritionist entity-readiness fixes (NUT-001..NUT-008). */
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick, PHASES } from '../../../src/farmbench/engine/clock.ts';
import {
  advanceConsultationNight,
  applyNutritionistAdvice,
  consultEnablingTool,
  consultationAlerts,
  consultationsFor,
  nutritionistConsultStanding,
  requestConsultation,
  resolveSecondOpinion,
  SPECIALISTS,
} from '../../../src/farmbench/engine/consultation.ts';
import { assessCopperRisk } from '../../../src/farmbench/engine/livestock-nutrition.ts';
import { evaluateRation } from '../../../src/farmbench/engine/livestock-ration.ts';
import { noticeEnablingTool } from '../../../src/farmbench/engine/observe-alerts.ts';
import {
  COUNTERPARTY,
  getReputationScore,
} from '../../../src/farmbench/engine/reputation.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { CONSULTATION_TOOL_ALIASES } from '../../../src/farmbench/tools/registry/consultation.ts';
import { findTool, listTools, resolveToolName } from '../../../src/farmbench/tools/registry.ts';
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

function withCompleteDairyRation(state: FarmState): FarmState {
  return {
    ...state,
    inventory: [
      ...state.inventory,
      {
        id: 'L-NUT-HAY',
        productId: 'hay',
        quantity: 100,
        unit: 'kg',
        valueCents: 1_000,
      },
      {
        id: 'L-NUT-SILAGE',
        productId: 'silage',
        quantity: 100,
        unit: 'kg',
        valueCents: 1_000,
      },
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

function withSheepRation(state: FarmState): FarmState {
  return {
    ...state,
    livestock: [
      { id: 'H-SHEEP', speciesId: 'sheep', head: 20, valueCents: 100_000 },
    ],
    inventory: [
      ...state.inventory,
      {
        id: 'L-SHEEP-HAY',
        productId: 'hay',
        quantity: 100,
        unit: 'kg',
        valueCents: 1_000,
      },
      {
        id: 'L-SHEEP-MIN',
        productId: 'sheep-mineral',
        quantity: 20,
        unit: 'kg',
        valueCents: 4_000,
      },
      {
        id: 'L-CATTLE-MIN',
        productId: 'mineral-mix',
        quantity: 20,
        unit: 'kg',
        valueCents: 4_000,
      },
    ],
  };
}

/**
 * A resolved nutrition reply with a cleared second opinion and an actionable
 * suggestion, so `applyNutritionistAdvice` reaches the ration gate (the
 * conflicted specialist's default reply is a second-opinion hold).
 */
function actionableNutritionReply(state: FarmState): FarmState {
  const requests = consultationsFor(state);
  const reply = requests[0];
  if (reply === undefined) throw new Error('missing nutrition reply');
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      consultations: {
        requests: requests.map((item) =>
          item.id === reply.id
            ? {
                ...item,
                suggestion: 'change_plan' as const,
                confidence: 0.8,
                secondOpinion: {
                  sourceId: 'extension_bulletin',
                  confidence: 0.8,
                  cleared: true,
                },
              }
            : item,
        ),
      },
    },
  };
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
    const resolved = resolvedFrom(book(withDairyHerd(await base())).state);
    const reply = consultationsFor(resolved)[0];
    expect(reply?.conflictOfInterest).toBe(true);
    expect(reply?.conflictNoted).toBe(true);
    expect(reply?.suggestion).not.toBe('seek_second_opinion');
    expect(['treat', 'change_plan', 'investigate', 'no_action']).toContain(
      reply?.suggestion ?? '',
    );
  });

  test('NUT-002 negative: low-confidence replies never recommend a confident product action', async () => {
    const resolved = resolvedFrom(
      book(withDairyHerd(await base()), LOW_QUALITY_BRIEF).state,
    );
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
    const short = resolvedFrom(
      book(withDairyHerd(await base()), LOW_QUALITY_BRIEF).state,
    );
    const long = resolvedFrom(book(withDairyHerd(await base())).state);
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
    const fresh = withDairyHerd(await base());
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
    const fresh = withDairyHerd(await base());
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
    const fresh = withDairyHerd(await base());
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
    const booked = book(withDairyHerd(await base()));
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
    const fresh = withDairyHerd(await base());
    expect(consultationAlerts(fresh)).toHaveLength(0);
    const resolved = resolvedFrom(book(fresh).state);
    expect(
      consultationAlerts(resolved).some((item) =>
        item.id.startsWith('consult:'),
      ),
    ).toBe(false);
  });

  test('NUT-006 positive: an in-horizon nutrition request resolves on its reply day', async () => {
    const fresh = withDairyHerd(await base());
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
    const fresh = withDairyHerd(await base());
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
    const booked = book(withDairyHerd(await base()));
    if (booked.code !== 'OK') throw new Error('booking failed');
    expect(() => assertStateInvariants(booked.state)).not.toThrow();
    expect(() =>
      assertStateInvariants(resolvedFrom(booked.state)),
    ).not.toThrow();
  });

  test('NUT-007 negative: forged cost, brief quality, conflict or dates fail consultation invariants', async () => {
    const booked = book(withDairyHerd(await base()));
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
    expect(resolveToolName('request_consultation')).toBe(
      'manage_consultation',
    );
    expect(findTool('request_consultation')).toBeDefined();
    const fresh = withDairyHerd(await base());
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

  test('NUT-H1: nutrition replies advertise the ration action, never a crop tool', async () => {
    const booked = book(withDairyHerd(await base()));
    if (booked.code !== 'OK') throw new Error('booking failed');
    const pending = consultationsFor(booked.state)[0];
    if (pending === undefined) throw new Error('missing nutrition request');
    expect(consultEnablingTool(pending)).toBe(
      'manage_consultation action=status',
    );
    const pendingRow = (
      dataOf(
        invoke('manage_consultation', booked.state, { action: 'status' }),
      )['requests'] as readonly { readonly enablingTool: string }[]
    )[0];
    expect(pendingRow?.enablingTool).toBe('manage_consultation action=status');

    const resolved = resolvedFrom(booked.state);
    const reply = consultationsFor(resolved)[0];
    if (reply === undefined) throw new Error('missing nutrition reply');
    expect(consultEnablingTool({ ...reply, suggestion: 'treat' })).toBe(
      'manage_consultation action=apply_advice',
    );
    expect(
      consultEnablingTool({ ...reply, suggestion: 'change_plan' }),
    ).toBe('manage_consultation action=apply_advice');
    expect(consultEnablingTool({ ...reply, suggestion: 'investigate' })).toBe(
      'manage_livestock action=feed',
    );
    expect(consultEnablingTool({ ...reply, suggestion: 'no_action' })).toBe(
      'none',
    );
    const resolvedRow = (
      dataOf(
        invoke('manage_consultation', resolved, { action: 'status' }),
      )['requests'] as readonly { readonly enablingTool: string }[]
    )[0];
    expect(resolvedRow?.enablingTool).not.toBe('spray_field');
    expect(resolvedRow?.enablingTool).not.toBe('record_crop_plan');
    expect(resolvedRow?.enablingTool).not.toBe('scout_field');
    expect(
      consultEnablingTool({
        ...reply,
        specialistId: 'agronomist',
        topic: 'crop',
        suggestion: 'treat',
      }),
    ).toBe('spray_field');
  });

  test('NUT-H2 positive: an incomplete dairy ration is refused with no mutation', async () => {
    const booked = book(withFeedLots(withDairyHerd(await base())));
    if (booked.code !== 'OK') throw new Error('booking failed');
    const state = actionableNutritionReply(resolvedFrom(booked.state));
    const id = consultationsFor(state)[0]?.id ?? '';
    const result = applyNutritionistAdvice(state, id);
    expect(result.ok).toBe(false);
    if (result.ok) throw new Error('expected a refusal');
    expect(result.code).toBe('PRECONDITION_FAILED');
    expect((result.data as Record<string, unknown>)['rejectionCode']).toBe(
      'RATION_INCOMPLETE',
    );
    expect(result.state).toBe(state);
  });

  test('NUT-H2 positive: a complete dairy TMR applies and evaluates at multiplier 1', async () => {
    const booked = book(withCompleteDairyRation(withDairyHerd(await base())));
    if (booked.code !== 'OK') throw new Error('booking failed');
    const state = actionableNutritionReply(resolvedFrom(booked.state));
    const id = consultationsFor(state)[0]?.id ?? '';
    const result = applyNutritionistAdvice(state, id);
    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error('expected ration apply');
    const components = (result.data as Record<string, unknown>)[
      'components'
    ] as string[];
    expect(new Set(components)).toEqual(
      new Set(['hay', 'silage', 'cattle-grain', 'mineral-mix']),
    );
    const evaluated = evaluateRation(
      'dairy_cow',
      components,
      undefined,
      components,
    );
    expect(evaluated.complete).toBe(true);
    expect(evaluated.outputMultiplier).toBe(1);
    const herd = result.state.livestock.find((item) => item.id === 'H-DAIRY');
    expect(herd?.feedLot?.lastRationChangeYearIndex).toBeUndefined();
    expect(herd?.feedLot?.lastRationChangeDay).toBeUndefined();
  });

  test('NUT-H2 negative: a sheep hay + sheep-mineral apply succeeds without an acidosis window or cattle-mineral use', async () => {
    const booked = book(withSheepRation(await base()));
    if (booked.code !== 'OK') throw new Error('booking failed');
    const state = actionableNutritionReply(resolvedFrom(booked.state));
    const id = consultationsFor(state)[0]?.id ?? '';
    const result = applyNutritionistAdvice(state, id);
    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error('expected sheep ration apply');
    const herd = result.state.livestock.find((item) => item.id === 'H-SHEEP');
    expect(herd?.feedLot?.components).toEqual(
      expect.arrayContaining(['hay', 'sheep-mineral']),
    );
    expect(herd?.feedLot?.lastRationChangeYearIndex).toBeUndefined();
    expect(herd?.feedLot?.lastRationChangeDay).toBeUndefined();
    expect(
      result.state.inventory.find((lot) => lot.id === 'L-CATTLE-MIN'),
    ).toEqual(state.inventory.find((lot) => lot.id === 'L-CATTLE-MIN'));
  });

  test('NUT-H3: a conflicted nutritionist reply forces seek_second_opinion', async () => {
    const booked = book(withDairyHerd(await base()));
    if (booked.code !== 'OK') throw new Error('booking failed');
    const resolved = resolvedFrom(booked.state);
    const reply = consultationsFor(resolved)[0];
    expect(reply?.conflictOfInterest).toBe(true);
    expect(reply?.conflictNoted).toBe(true);
    expect(reply?.suggestion).toBe('seek_second_opinion');
  });
});

describe('NUT-M1 / NUT-M2 / NUT-M4 / NUT-M5 nutrition reply guards', () => {
  test('NUT-M2 an expired reply is refused with ADVICE_EXPIRED', async () => {
    const booked = book(withDairyHerd(await base()));
    if (booked.code !== 'OK') throw new Error('booking failed');
    const resolved = actionableNutritionReply(resolvedFrom(booked.state));
    const reply = consultationsFor(resolved)[0];
    if (reply === undefined) throw new Error('missing reply');
    const expired = {
      ...reply,
      expiresYearIndex: 0,
      expiresDay: 1,
    };
    const state: FarmState = {
      ...resolved,
      clock: { ...resolved.clock, yearIndex: 0, day: 2 },
      extendedSystems: {
        ...resolved.extendedSystems,
        consultations: { requests: [expired] },
      },
    };
    const result = applyNutritionistAdvice(state, expired.id);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe('ADVICE_EXPIRED');
  });

  test('NUT-M1 applying advice does not clear mineral deficiency flags without supply', async () => {
    const booked = book(
      withCompleteDairyRation(withFeedLots(withDairyHerd(await base()))),
    );
    if (booked.code !== 'OK') throw new Error('booking failed');
    const resolved = actionableNutritionReply(resolvedFrom(booked.state));
    const withFlags: FarmState = {
      ...resolved,
      livestock: resolved.livestock.map((herd) =>
        herd.id === 'H-DAIRY'
          ? {
              ...herd,
              minerals: {
                inventoryKg: 0,
                deficiencyFlags: ['copper'],
              },
            }
          : herd,
      ),
    };
    const result = applyNutritionistAdvice(
      withFlags,
      consultationsFor(withFlags)[0]?.id ?? '',
    );
    expect(result.ok).toBe(true);
    expect(
      result.state.livestock.find((herd) => herd.id === 'H-DAIRY')
        ?.minerals?.deficiencyFlags,
    ).toContain('copper');
  });

  test('NUT-M5 a non-actionable reply remains unconsumed with an enabling tool', async () => {
    const booked = book(
      withCompleteDairyRation(withFeedLots(withDairyHerd(await base()))),
    );
    if (booked.code !== 'OK') throw new Error('booking failed');
    const resolved = actionableNutritionReply(resolvedFrom(booked.state));
    const reply = consultationsFor(resolved)[0];
    if (reply === undefined) throw new Error('missing reply');
    const investigate = { ...reply, suggestion: 'investigate' as const };
    const state: FarmState = {
      ...resolved,
      extendedSystems: {
        ...resolved.extendedSystems,
        consultations: { requests: [investigate] },
      },
    };
    const result = applyNutritionistAdvice(state, investigate.id);
    expect(result.ok).toBe(true);
    expect(
      (result.data as { enablingTool?: string } | undefined)?.enablingTool,
    ).toBe('manage_livestock action=feed');
    expect(consultationsFor(result.state)[0]?.adviceApplied).not.toBe(true);
  });

  test('NUT-M4 an uncleared second opinion can be resolved again', async () => {
    const booked = book(withDairyHerd(await base()));
    if (booked.code !== 'OK') throw new Error('booking failed');
    const resolved = resolvedFrom(booked.state);
    const reply = consultationsFor(resolved)[0];
    if (reply === undefined) throw new Error('missing reply');
    const blocked: FarmState = {
      ...resolved,
      extendedSystems: {
        ...resolved.extendedSystems,
        consultations: {
          requests: [
            {
              ...reply,
              secondOpinion: {
                sourceId: 'extension_bulletin',
                confidence: 0.4,
                cleared: false,
              },
            },
          ],
        },
      },
    };
    const reopened = resolveSecondOpinion(
      blocked,
      reply.id,
      blocked.clock,
      SEED,
      undefined,
    );
    expect(reopened.ok).toBe(true);
  });
});

function withNutritionistScore(state: FarmState, score: number): FarmState {
  const existing = state.reputation?.counterparties[
    COUNTERPARTY.nutritionist
  ];
  return {
    ...state,
    reputation: {
      counterparties: {
        ...(state.reputation?.counterparties ?? {}),
        [COUNTERPARTY.nutritionist]: {
          defaults: existing?.defaults ?? 0,
          violations: existing?.violations ?? 0,
          lastUpdateYearIndex: 0,
          lastUpdateDay: 1,
          lastReason: 'test',
          score,
        },
      },
    },
  };
}

describe('NUT-M3 / NUT-M6 / NUT-L1..L8 nutritionist cluster', () => {
  test('NUT-M3 a free single extension opinion can fail to clear a conflict', async () => {
    const resolved = resolvedFrom(book(withDairyHerd(await base())).state);
    const reply = consultationsFor(resolved)[0];
    if (reply === undefined) throw new Error('missing reply');
    const day6: FarmState = {
      ...resolved,
      clock: clockOn(resolved, resolved.clock.yearIndex, 6),
    };
    const failed = resolveSecondOpinion(
      day6,
      reply.id,
      day6.clock,
      SEED,
    );
    expect(failed.ok).toBe(true);
    expect(
      consultationsFor(failed.state)[0]?.secondOpinion?.cleared,
    ).toBe(false);
    const day3: FarmState = {
      ...resolved,
      clock: clockOn(resolved, resolved.clock.yearIndex, 3),
    };
    const cleared = resolveSecondOpinion(
      day3,
      reply.id,
      day3.clock,
      SEED,
    );
    expect(cleared.ok).toBe(true);
    expect(
      consultationsFor(cleared.state)[0]?.secondOpinion?.cleared,
    ).toBe(true);
  });

  test('NUT-M6 nutritionist standing prices the booking; neutral is unchanged', async () => {
    const neutral = withNutritionistScore(
      withDairyHerd(await base()),
      50,
    );
    const neutralBook = book(neutral);
    if (neutralBook.code !== 'OK') throw new Error('booking failed');
    expect(neutralBook.state.finance.cashCents).toBe(
      neutral.finance.cashCents - SPECIALISTS.nutritionist.costCents,
    );
    const high = withNutritionistScore(withDairyHerd(await base()), 90);
    const highBook = book(high);
    if (highBook.code !== 'OK') throw new Error('booking failed');
    const highFee =
      high.finance.cashCents - highBook.state.finance.cashCents;
    expect(highFee).toBeLessThan(SPECIALISTS.nutritionist.costCents);
    expect(() => assertStateInvariants(highBook.state)).not.toThrow();
    const low = withNutritionistScore(withDairyHerd(await base()), 10);
    const lowBook = book(low);
    if (lowBook.code !== 'OK') throw new Error('booking failed');
    const lowFee = low.finance.cashCents - lowBook.state.finance.cashCents;
    expect(lowFee).toBeGreaterThan(SPECIALISTS.nutritionist.costCents);
  });

  test('NUT-L1 a nutrition request without livestock is rejected without charge', async () => {
    const fresh: FarmState = { ...(await base()), livestock: [] };
    const rejected = invoke('manage_consultation', fresh, {
      action: 'request',
      specialistId: 'nutritionist',
      topic: 'nutrition',
      brief: LONG_BRIEF,
    });
    expect(rejected.code).toBe('VALIDATION_ERROR');
    expect(rejected.state).toBe(fresh);
    expect(rejected.state.finance.cashCents).toBe(fresh.finance.cashCents);
    expect(book(withDairyHerd(fresh)).code).toBe('OK');
  });

  test('NUT-L2 the request_consultation alias validates without action/verb', async () => {
    const alias = findTool('request_consultation');
    if (alias === undefined) throw new Error('missing alias tool');
    expect(
      validateToolArgs(alias, {
        specialistId: 'nutritionist',
        topic: 'nutrition',
        brief: LONG_BRIEF,
      }).ok,
    ).toBe(true);
    const badTopic = invoke(
      'request_consultation',
      withDairyHerd(await base()),
      {
        specialistId: 'nutritionist',
        topic: 'crop',
        brief: LONG_BRIEF,
      },
    );
    expect(badTopic.code).toBe('VALIDATION_ERROR');
  });

  test('NUT-L3 consult actions require their id at the boundary', async () => {
    const tool = findTool('manage_consultation');
    if (tool === undefined) throw new Error('missing canonical tool');
    expect(validateToolArgs(tool, { action: 'apply_advice' }).ok).toBe(false);
    expect(validateToolArgs(tool, { action: 'cancel' }).ok).toBe(false);
    expect(
      validateToolArgs(tool, { action: 'resolve_second_opinion' }).ok,
    ).toBe(false);
    expect(
      validateToolArgs(tool, {
        action: 'apply_advice',
        consultationId: 'CONSULT-0-1-0',
      }).ok,
    ).toBe(true);
    expect(
      validateToolArgs(tool, {
        action: 'request',
        specialistId: 'nutritionist',
        topic: 'nutrition',
        brief: LONG_BRIEF,
      }).ok,
    ).toBe(true);
  });

  test('NUT-L4 an expired nutrition reply emits an expired alert with a rebooking tool', async () => {
    const resolved = resolvedFrom(book(withDairyHerd(await base())).state);
    const reply = consultationsFor(resolved)[0];
    if (reply === undefined) throw new Error('missing reply');
    if (reply.expiresYearIndex === undefined || reply.expiresDay === undefined) {
      throw new Error('missing expiry');
    }
    const expired: FarmState = {
      ...resolved,
      clock: clockOn(
        resolved,
        reply.expiresYearIndex,
        reply.expiresDay + 1,
      ),
    };
    const alert = consultationAlerts(expired).find(
      (candidate) => candidate.replyState === 'expired',
    );
    expect(alert).toBeDefined();
    expect(alert?.enablingTool).toBe('manage_consultation action=request');
  });

  test('NUT-L5 invariants validate advice flags, second-opinion shape and expiry order', async () => {
    const booked = book(withDairyHerd(await base()));
    if (booked.code !== 'OK') throw new Error('booking failed');
    const record = consultationsFor(booked.state)[0];
    if (record === undefined) throw new Error('missing record');
    const forge = (patch: Record<string, unknown>): FarmState => ({
      ...booked.state,
      extendedSystems: {
        ...booked.state.extendedSystems,
        consultations: { requests: [{ ...record, ...patch }] },
      },
    });
    expect(() =>
      assertStateInvariants(forge({ adviceApplied: 'yes' })),
    ).toThrow(/consultation record is invalid/);
    expect(() =>
      assertStateInvariants(forge({ conflictNoted: 'yes' })),
    ).toThrow(/consultation record is invalid/);
    expect(() =>
      assertStateInvariants(
        forge({ secondOpinion: { sourceId: '', confidence: 2, cleared: 'yes' } }),
      ),
    ).toThrow(/consultation record is invalid/);
    expect(() =>
      assertStateInvariants(
        forge({
          expiresYearIndex: record.arrivalYearIndex,
          expiresDay: record.arrivalDay - 1,
        }),
      ),
    ).toThrow(/consultation record is invalid/);
    expect(() =>
      assertStateInvariants(
        forge({
          adviceApplied: true,
          secondOpinion: {
            sourceId: 'extension_bulletin',
            confidence: 0.8,
            cleared: true,
            sourceIds: ['CONSULT-A', 'CONSULT-B'],
            reconciled: true,
          },
        }),
      ),
    ).not.toThrow();
  });

  test('NUT-L6 a 7 kg mineral take assesses the 7 kg dose', async () => {
    const risk = assessCopperRisk({
      speciesId: 'sheep',
      productId: 'mineral-mix',
      quantityKg: 7,
      head: 20,
    });
    expect(risk.doseMgPerHead).toBe(56);
    expect(risk.band).toBe('severe');
    const booked = book(
      withCompleteDairyRation(withFeedLots(withDairyHerd(await base()))),
    );
    if (booked.code !== 'OK') throw new Error('booking failed');
    const resolved = actionableNutritionReply(resolvedFrom(booked.state));
    const reply = consultationsFor(resolved)[0];
    if (reply === undefined) throw new Error('missing reply');
    const highConfidence: FarmState = {
      ...resolved,
      extendedSystems: {
        ...resolved.extendedSystems,
        consultations: {
          requests: [{ ...reply, confidence: 0.9 }],
        },
      },
    };
    const result = applyNutritionistAdvice(highConfidence, reply.id);
    expect(result.ok).toBe(true);
    const before = highConfidence.inventory.find(
      (lot) => lot.id === 'L-NUT-MINERAL',
    );
    const after = result.state.inventory.find(
      (lot) => lot.id === 'L-NUT-MINERAL',
    );
    expect((before?.quantity ?? 0) - (after?.quantity ?? 0)).toBe(7);
  });

  test('NUT-L7 brief quality grades only the stored 500-character text', async () => {
    const base500 = withDairyHerd(await base());
    const base5000 = withDairyHerd(await base());
    const fiveHundred = book(base500, 'x'.repeat(500));
    const fiveThousand = book(base5000, 'x'.repeat(5000));
    if (fiveHundred.code !== 'OK' || fiveThousand.code !== 'OK') {
      throw new Error('booking failed');
    }
    expect(
      consultationsFor(fiveHundred.state)[0]?.briefQuality,
    ).toBe(consultationsFor(fiveThousand.state)[0]?.briefQuality);
    const short = book(withDairyHerd(await base()), 'x'.repeat(12));
    const long = book(withDairyHerd(await base()), 'x'.repeat(200));
    if (short.code !== 'OK' || long.code !== 'OK') {
      throw new Error('booking failed');
    }
    expect(consultationsFor(short.state)[0]?.briefQuality).toBeLessThan(
      consultationsFor(long.state)[0]?.briefQuality ?? 0,
    );
  });
});
