/** Acceptance regressions for the nutritionist entity-readiness fixes (NUT-001..NUT-008). */

import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick, PHASES } from '../../../src/farmbench/engine/clock.ts';
import {
  advanceConsultationNight,
  applyNutritionistAdvice,
  consultationAlerts,
  consultationsFor,
  consultEnablingTool,
  nutritionistConsultStanding,
  requestConsultation,
  resolveSecondOpinion,
  SPECIALISTS,
} from '../../../src/farmbench/engine/consultation.ts';
import {
  applyMineralTick,
  assessCopperRisk,
} from '../../../src/farmbench/engine/livestock-nutrition.ts';
import { evaluateRation } from '../../../src/farmbench/engine/livestock-ration.ts';
import { noticeEnablingTool } from '../../../src/farmbench/engine/observe-alerts.ts';
import {
  COUNTERPARTY,
  getReputationScore,
} from '../../../src/farmbench/engine/reputation.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import { CONSULTATION_TOOL_ALIASES } from '../../../src/farmbench/tools/registry/consultation.ts';
import {
  findTool,
  listTools,
  resolveToolName,
} from '../../../src/farmbench/tools/registry.ts';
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

/** Resolves a second opinion by varying the deterministic draw until cleared. */
function clearSecondOpinion(state: FarmState, id: string): FarmState {
  let current = state;
  for (let index = 0; index < 50; index += 1) {
    const result = resolveSecondOpinion(
      current,
      id,
      current.clock,
      `${SEED}-second-${index}`,
    );
    if (!result.ok) throw new Error(`second opinion failed: ${result.code}`);
    current = result.state;
    if (
      consultationsFor(current).find((item) => item.id === id)?.secondOpinion
        ?.cleared === true
    ) {
      return current;
    }
  }
  throw new Error('could not clear a second opinion');
}

/** Advances the clock to the day a cleared bulletin second opinion lands. */
function atSecondOpinionEligible(state: FarmState, id: string): FarmState {
  const opinion = consultationsFor(state).find(
    (item) => item.id === id,
  )?.secondOpinion;
  if (
    opinion?.cleared !== true ||
    opinion.eligibleYearIndex === undefined ||
    opinion.eligibleDay === undefined
  ) {
    throw new Error('second opinion is not cleared with a delivery day');
  }
  return {
    ...state,
    clock: clockOn(state, opinion.eligibleYearIndex, opinion.eligibleDay),
  };
}

function actionableSequence(state: FarmState, id: string): FarmState {
  return atSecondOpinionEligible(clearSecondOpinion(state, id), id);
}

function withCompleteDairyRation(state: FarmState): FarmState {
  return {
    ...state,
    livestock: state.livestock.map((herd) =>
      herd.id === 'H-DAIRY'
        ? {
            ...herd,
            feedLot: {
              ...(herd.feedLot ?? {}),
              components: ['hay', 'silage', 'cattle-grain', 'mineral-mix'],
            },
          }
        : herd,
    ),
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
  test('NUT-001 positive: a cleared conflicted nutrition reply changes herd ration and feed value once', async () => {
    const booked = book(withCompleteDairyRation(withDairyHerd(await base())));
    expect(booked.code).toBe('OK');
    const resolved = resolvedFrom(booked.state);
    const reply = consultationsFor(resolved)[0];
    expect(reply?.suggestion).toBe('seek_second_opinion');
    const held = invoke('manage_consultation', resolved, {
      action: 'apply_advice',
      consultationId: reply?.id,
    });
    expect(held.code).toBe('SECOND_OPINION_REQUIRED');
    const eligible = actionableSequence(resolved, reply?.id ?? '');
    const postings = eligible.ledger.postings.length;
    const cash = eligible.finance.cashCents;
    const applied = invoke('manage_consultation', eligible, {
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
    expect(herd?.minerals?.lastSupplementedDay).toBe(eligible.clock.day);
    expect(applied.state.ledger.postings).toHaveLength(postings);
    expect(applied.state.finance.cashCents).toBe(cash);
    expect(consultationsFor(applied.state)[0]?.adviceApplied).toBe(true);
    expect(() => assertStateInvariants(applied.state)).not.toThrow();
  });

  test('NUT-001 negative: unresolved, unknown, out-of-scope and repeat applications do not mutate', async () => {
    const prepared = withCompleteDairyRation(withDairyHerd(await base()));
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
    const ready = actionableSequence(resolved, id);
    const first = applyNutritionistAdvice(ready, id);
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
    const ready = actionableNutritionReply(resolved);
    const before = ready.inventory;
    const result = applyNutritionistAdvice(ready, id, {
      mineralProductId: 'mineral-mix',
    });
    expect(result.ok).toBe(false);
    if (result.ok) throw new Error('expected copper rejection');
    expect(result.code).toBe('COPPER_RISK');
    expect((result.data as Record<string, unknown>)['enablingTool']).toBe(
      'assess_copper_risk',
    );
    expect(result.state).toBe(ready);
    expect(result.state.inventory).toBe(before);
    expect(result.state.livestock).toEqual(ready.livestock);
  });

  test('NUT-002 positive: a disclosed-conflict nutrition reply becomes executable after a cleared second opinion', async () => {
    const resolved = resolvedFrom(
      book(withCompleteDairyRation(withDairyHerd(await base()))).state,
    );
    const reply = consultationsFor(resolved)[0];
    expect(reply?.conflictOfInterest).toBe(true);
    expect(reply?.conflictNoted).toBe(true);
    expect(reply?.suggestion).toBe('seek_second_opinion');
    expect(['treat', 'change_plan']).toContain(
      reply?.recommendedSuggestion ?? '',
    );
    const eligible = actionableSequence(resolved, reply?.id ?? '');
    const applied = applyNutritionistAdvice(eligible, reply?.id ?? '');
    expect(applied.ok).toBe(true);
    if (!applied.ok) throw new Error('expected ration apply');
    expect(applied.data.rationId).toContain(reply?.id ?? 'missing');
    expect(() => assertStateInvariants(applied.state)).not.toThrow();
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

  test('NUT-003 positive: a longer brief raises confidence and unlocks an actionable recommendation', async () => {
    const short = resolvedFrom(
      book(
        withCompleteDairyRation(withDairyHerd(await base())),
        LOW_QUALITY_BRIEF,
      ).state,
    );
    const long = resolvedFrom(
      book(withCompleteDairyRation(withDairyHerd(await base()))).state,
    );
    const shortConfidence = consultationsFor(short)[0]?.confidence ?? 0;
    const longConfidence = consultationsFor(long)[0]?.confidence ?? 0;
    expect(longConfidence).toBeGreaterThan(shortConfidence);
    expect(longConfidence).toBeLessThanOrEqual(0.82);
    expect(shortConfidence).toBeLessThan(0.6);
    expect(consultationsFor(long)[0]?.recommendedSuggestion).toBeDefined();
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
    const overlong = book(fresh, 'x'.repeat(5000));
    expect(overlong.code).toBe('VALIDATION_ERROR');
    expect(overlong.state).toBe(fresh);
    const bookedLong = book(fresh, 'x'.repeat(4000));
    if (bookedLong.code !== 'OK') throw new Error('booking failed');
    const resolved = resolvedFrom(bookedLong.state);
    const reply = consultationsFor(resolved)[0];
    expect(reply?.brief.length).toBe(4000);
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
      consultationAlerts(resolved).some(
        (item) => item.replyState === 'pending',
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
    expect(resolveToolName('request_consultation')).toBe('manage_consultation');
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
      dataOf(invoke('manage_consultation', booked.state, { action: 'status' }))[
        'requests'
      ] as readonly { readonly enablingTool: string }[]
    )[0];
    expect(pendingRow?.enablingTool).toBe('manage_consultation action=status');

    const resolved = resolvedFrom(booked.state);
    const reply = consultationsFor(resolved)[0];
    if (reply === undefined) throw new Error('missing nutrition reply');
    expect(consultEnablingTool({ ...reply, suggestion: 'treat' })).toBe(
      'manage_consultation action=apply_advice',
    );
    expect(consultEnablingTool({ ...reply, suggestion: 'change_plan' })).toBe(
      'manage_consultation action=apply_advice',
    );
    expect(consultEnablingTool({ ...reply, suggestion: 'investigate' })).toBe(
      'manage_livestock action=feed',
    );
    expect(consultEnablingTool({ ...reply, suggestion: 'no_action' })).toBe(
      'none',
    );
    const resolvedRow = (
      dataOf(invoke('manage_consultation', resolved, { action: 'status' }))[
        'requests'
      ] as readonly { readonly enablingTool: string }[]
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
      result.state.livestock.find((herd) => herd.id === 'H-DAIRY')?.minerals
        ?.deficiencyFlags,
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
  const existing = state.reputation?.counterparties[COUNTERPARTY.nutritionist];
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
    let failed: FarmState | undefined;
    let cleared: FarmState | undefined;
    for (
      let index = 0;
      index < 40 && (failed === undefined || cleared === undefined);
      index += 1
    ) {
      const result = resolveSecondOpinion(
        resolved,
        reply.id,
        resolved.clock,
        `nut-second-${index}`,
      );
      if (!result.ok) throw new Error('resolve failed');
      const opinion = consultationsFor(result.state)[0]?.secondOpinion;
      if (opinion?.cleared === false && failed === undefined) {
        failed = result.state;
      }
      if (opinion?.cleared === true && cleared === undefined) {
        cleared = result.state;
      }
    }
    expect(failed).toBeDefined();
    expect(cleared).toBeDefined();
    // The same seed/request yields the same confidence on a later day: a
    // failed free read cannot be re-rolled by waiting.
    const nextDay: FarmState = {
      ...resolved,
      clock: clockOn(
        resolved,
        resolved.clock.yearIndex,
        resolved.clock.day + 1,
      ),
    };
    const repeated = resolveSecondOpinion(
      failed ?? resolved,
      reply.id,
      (failed ?? resolved).clock,
      'nut-second-fixed',
    );
    const repeatedAgain = resolveSecondOpinion(
      nextDay,
      reply.id,
      nextDay.clock,
      'nut-second-fixed',
    );
    if (!repeated.ok || !repeatedAgain.ok) throw new Error('resolve failed');
    expect(consultationsFor(repeated.state)[0]?.secondOpinion?.confidence).toBe(
      consultationsFor(repeatedAgain.state)[0]?.secondOpinion?.confidence,
    );
  });

  test('NUT-M6 nutritionist standing prices the booking; neutral is unchanged', async () => {
    const neutral = withNutritionistScore(withDairyHerd(await base()), 50);
    const neutralBook = book(neutral);
    if (neutralBook.code !== 'OK') throw new Error('booking failed');
    expect(neutralBook.state.finance.cashCents).toBe(
      neutral.finance.cashCents - SPECIALISTS.nutritionist.costCents,
    );
    const high = withNutritionistScore(withDairyHerd(await base()), 90);
    const highBook = book(high);
    if (highBook.code !== 'OK') throw new Error('booking failed');
    const highFee = high.finance.cashCents - highBook.state.finance.cashCents;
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
    if (
      reply.expiresYearIndex === undefined ||
      reply.expiresDay === undefined
    ) {
      throw new Error('missing expiry');
    }
    const expired: FarmState = {
      ...resolved,
      clock: clockOn(resolved, reply.expiresYearIndex, reply.expiresDay + 1),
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
        forge({
          secondOpinion: { sourceId: '', confidence: 2, cleared: 'yes' },
        }),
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

  test('NUT-L7 brief quality grades only the stored text and rejects over-long briefs', async () => {
    const base4000 = withDairyHerd(await base());
    const base500 = withDairyHerd(await base());
    const fiveHundred = book(base500, 'x'.repeat(500));
    const fourThousand = book(base4000, 'x'.repeat(4000));
    if (fiveHundred.code !== 'OK' || fourThousand.code !== 'OK') {
      throw new Error('booking failed');
    }
    expect(consultationsFor(fiveHundred.state)[0]?.briefQuality).toBe(
      consultationsFor(fourThousand.state)[0]?.briefQuality,
    );
    const tooLong = book(withDairyHerd(await base()), 'x'.repeat(4001));
    expect(tooLong.code).toBe('VALIDATION_ERROR');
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

describe('NUTR-01..NUTR-09 nutritionist report regressions', () => {
  test('NUTR-01 a real booked reply becomes actionable after the second opinion lands', async () => {
    const booked = book(withCompleteDairyRation(withDairyHerd(await base())));
    if (booked.code !== 'OK') throw new Error('booking failed');
    const resolved = resolvedFrom(booked.state);
    const reply = consultationsFor(resolved)[0];
    if (reply === undefined) throw new Error('missing reply');
    expect(reply.suggestion).toBe('seek_second_opinion');
    expect(reply.recommendedSuggestion).toBeDefined();
    const cleared = clearSecondOpinion(resolved, reply.id);
    const pendingDay = consultationsFor(cleared)[0]?.secondOpinion;
    expect(pendingDay?.cleared).toBe(true);
    const clearedReply = consultationsFor(cleared)[0];
    if (
      clearedReply !== undefined &&
      pendingDay?.eligibleYearIndex !== undefined &&
      pendingDay?.eligibleDay !== undefined &&
      !(
        cleared.clock.yearIndex * 365 + cleared.clock.day >=
        pendingDay.eligibleYearIndex * 365 + pendingDay.eligibleDay
      )
    ) {
      expect(consultEnablingTool(clearedReply, cleared.clock)).toBe(
        'advance_one_day',
      );
    }
    const eligible = atSecondOpinionEligible(cleared, reply.id);
    const eligibleReply = consultationsFor(eligible)[0];
    if (eligibleReply === undefined) throw new Error('missing eligible reply');
    expect(eligibleReply.suggestion).not.toBe('seek_second_opinion');
    expect(consultEnablingTool(eligibleReply, eligible.clock)).toBe(
      'manage_consultation action=apply_advice',
    );
    const alert = consultationAlerts(eligible).find(
      (item) => item.id === `consult:${reply.id}:advice`,
    );
    expect(alert?.suggestion).toBe(eligibleReply.suggestion);
    const applied = applyNutritionistAdvice(eligible, reply.id);
    expect(applied.ok).toBe(true);
  });

  test('NUTR-02 a drawn mineral lot supplies the herd reserve; no lot leaves no seam', async () => {
    const booked = book(withCompleteDairyRation(withDairyHerd(await base())));
    if (booked.code !== 'OK') throw new Error('booking failed');
    const resolved = resolvedFrom(booked.state);
    const reply = consultationsFor(resolved)[0];
    if (reply === undefined) throw new Error('missing reply');
    const ready = actionableSequence(resolved, reply.id);
    const withFlags: FarmState = {
      ...ready,
      livestock: ready.livestock.map((candidate) =>
        candidate.id === 'H-DAIRY'
          ? {
              ...candidate,
              minerals: { inventoryKg: 0, deficiencyFlags: ['copper'] },
            }
          : candidate,
      ),
    };
    const applied = applyNutritionistAdvice(withFlags, reply.id);
    expect(applied.ok).toBe(true);
    if (!applied.ok) throw new Error('expected apply');
    const herd = applied.state.livestock.find((item) => item.id === 'H-DAIRY');
    expect(herd?.minerals?.inventoryKg ?? 0).toBeGreaterThan(0);
    expect(herd?.minerals?.lastProductId).toBe('mineral-mix');
    expect(herd?.minerals?.deficiencyFlags).toContain('copper');
    const tick = applyMineralTick({
      minerals: herd?.minerals ?? {},
      head: herd?.head ?? 0,
      night: true,
    });
    expect(tick.clearedFlag).toBe('copper');

    // A layer ration has no mineral lot: the advice must not fabricate a seam.
    const layerState: FarmState = {
      ...(await base()),
      livestock: [
        {
          id: 'H-LAYER',
          speciesId: 'layer',
          head: 20,
          valueCents: 50_000,
          feedLot: { components: ['layer-ration'] },
        },
      ],
      inventory: [
        {
          id: 'L-LAYER-FEED',
          productId: 'layer-ration',
          quantity: 100,
          unit: 'kg',
          valueCents: 2_000,
        },
      ],
    };
    const layerBooked = book(layerState);
    if (layerBooked.code !== 'OK') throw new Error('layer booking failed');
    const layerResolved = resolvedFrom(layerBooked.state);
    const layerReply = consultationsFor(layerResolved)[0];
    if (layerReply === undefined) throw new Error('missing layer reply');
    const layerEligible = actionableSequence(layerResolved, layerReply.id);
    const layerApplied = applyNutritionistAdvice(layerEligible, layerReply.id);
    expect(layerApplied.ok).toBe(true);
    if (!layerApplied.ok) throw new Error('expected layer apply');
    const layerHerd = layerApplied.state.livestock.find(
      (item) => item.id === 'H-LAYER',
    );
    expect(layerHerd?.minerals).toBeUndefined();
  });

  test('NUTR-03 apply_advice targets the selected herd and rejects unknown or ambiguous targets', async () => {
    const dairy = withCompleteDairyRation(withDairyHerd(await base()));
    const twoHerds: FarmState = {
      ...dairy,
      livestock: [
        { id: 'H-SHEEP', speciesId: 'sheep', head: 20, valueCents: 100_000 },
        ...dairy.livestock,
      ],
    };
    const booked = book(twoHerds);
    if (booked.code !== 'OK') throw new Error('booking failed');
    const resolved = resolvedFrom(booked.state);
    const reply = consultationsFor(resolved)[0];
    if (reply === undefined) throw new Error('missing reply');
    const ready = actionableSequence(resolved, reply.id);
    const unknown = applyNutritionistAdvice(ready, reply.id, {
      herdId: 'H-NOPE',
    });
    expect(unknown.ok).toBe(false);
    if (!unknown.ok) {
      expect(unknown.code).toBe('VALIDATION_ERROR');
      expect((unknown.data as Record<string, unknown>)['enablingTool']).toBe(
        'manage_consultation action=status',
      );
    }
    const ambiguous = applyNutritionistAdvice(ready, reply.id);
    expect(ambiguous.ok).toBe(false);
    if (!ambiguous.ok) expect(ambiguous.code).toBe('VALIDATION_ERROR');
    const applied = applyNutritionistAdvice(ready, reply.id, {
      herdId: 'H-DAIRY',
    });
    expect(applied.ok).toBe(true);
    if (!applied.ok) throw new Error('expected targeted apply');
    const sheep = applied.state.livestock.find((item) => item.id === 'H-SHEEP');
    const cow = applied.state.livestock.find((item) => item.id === 'H-DAIRY');
    expect(sheep?.feedLot?.rationId).toBeUndefined();
    expect(cow?.feedLot?.rationId).toContain(reply.id);
  });

  test('NUTR-04 the COPPER_RISK gate is reachable for an explicitly proposed sheep mineral', async () => {
    const sheepState: FarmState = {
      ...withSheepRation(await base()),
      livestock: [
        {
          id: 'H-SHEEP',
          speciesId: 'sheep',
          head: 20,
          valueCents: 100_000,
          feedLot: { components: ['hay', 'sheep-mineral'] },
        },
      ],
    };
    const booked = book(sheepState);
    if (booked.code !== 'OK') throw new Error('booking failed');
    const resolved = resolvedFrom(booked.state);
    const reply = consultationsFor(resolved)[0];
    if (reply === undefined) throw new Error('missing reply');
    const ready = actionableSequence(resolved, reply.id);
    const before = ready;
    const risky = applyNutritionistAdvice(ready, reply.id, {
      mineralProductId: 'mineral-mix',
    });
    expect(risky.ok).toBe(false);
    if (risky.ok) throw new Error('expected copper rejection');
    expect(risky.code).toBe('COPPER_RISK');
    expect((risky.data as Record<string, unknown>)['enablingTool']).toBe(
      'assess_copper_risk',
    );
    expect(
      (risky.data as Record<string, unknown>)['recommendedProductId'],
    ).toBe('sheep-mineral');
    expect(risky.state).toBe(before);
    const preview = invoke('assess_copper_risk', ready, {
      herdId: 'H-SHEEP',
      productId: 'mineral-mix',
      quantityKg: 5,
    });
    expect(preview.code).toBe('OK');
    expect(
      (dataOf(preview)['assessment'] as Record<string, unknown>)[
        'recommendedProductId'
      ],
    ).toBe('sheep-mineral');
    const safe = applyNutritionistAdvice(ready, reply.id, {
      mineralProductId: 'sheep-mineral',
    });
    expect(safe.ok).toBe(true);
    if (safe.ok) {
      expect(safe.data.components).toEqual(
        expect.arrayContaining(['hay', 'sheep-mineral']),
      );
    }
  });

  test('NUTR-05 the nutrition reply is grounded in persisted ration state', async () => {
    const complete = resolvedFrom(
      book(withCompleteDairyRation(withDairyHerd(await base()))).state,
    );
    const incomplete = resolvedFrom(
      book(withFeedLots(withDairyHerd(await base()))).state,
    );
    const completeReply = consultationsFor(complete)[0];
    const incompleteReply = consultationsFor(incomplete)[0];
    expect(completeReply?.advisoryBasis?.rationComplete).toBe(true);
    expect(incompleteReply?.advisoryBasis?.rationComplete).toBe(false);
    expect(incompleteReply?.confidence ?? 0).toBeGreaterThan(
      completeReply?.confidence ?? 1,
    );
    expect(completeReply?.recommendedSuggestion).toBe('treat');
    expect(incompleteReply?.recommendedSuggestion).toBe('change_plan');
  });

  test('NUTR-06 status publishes the standing-priced effective fee', async () => {
    const high = withNutritionistScore(withDairyHerd(await base()), 100);
    const status = invoke('manage_consultation', high, { action: 'status' });
    const specialists = dataOf(status)['specialists'] as readonly {
      id: string;
      costCents: number;
      feeCents: number;
    }[];
    const nutritionist = specialists.find(
      (entry) => entry.id === 'nutritionist',
    );
    expect(nutritionist?.costCents).toBe(12_000);
    expect(nutritionist?.feeCents).toBeLessThan(12_000);
    const booked = book(high);
    if (booked.code !== 'OK') throw new Error('booking failed');
    expect(high.finance.cashCents - booked.state.finance.cashCents).toBe(
      nutritionist?.feeCents,
    );
  });

  test('NUTR-07 a non-actionable reply is a no-op even with no feed inventory', async () => {
    const resolved = resolvedFrom(book(withDairyHerd(await base())).state);
    const reply = consultationsFor(resolved)[0];
    if (reply === undefined) throw new Error('missing reply');
    const noActionState: FarmState = {
      ...resolved,
      inventory: [],
      extendedSystems: {
        ...resolved.extendedSystems,
        consultations: {
          requests: [{ ...reply, suggestion: 'no_action' as const }],
        },
      },
    };
    const result = applyNutritionistAdvice(noActionState, reply.id);
    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error('expected no-op ok');
    expect(result.data.enablingTool).toBe('none');
    expect(result.data.rationId).toBeNull();
    expect(consultationsFor(result.state)[0]?.adviceApplied).not.toBe(true);
  });

  test('NUTR-08 an identical brief can be re-asked after a resolved second opinion', async () => {
    const prepared = withCompleteDairyRation(withDairyHerd(await base()));
    const first = book(prepared);
    if (first.code !== 'OK') throw new Error('booking failed');
    const replay = book(first.state);
    expect(replay.code).toBe('DUPLICATE_CONSULT');
    const resolved = resolvedFrom(first.state);
    const reply = consultationsFor(resolved)[0];
    if (reply === undefined) throw new Error('missing reply');
    const eligible = actionableSequence(resolved, reply.id);
    const rebooked = book(eligible);
    expect(rebooked.code).toBe('OK');
  });
});
