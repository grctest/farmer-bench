/** Acceptance regressions for the lawyer paid-specialist fixes (LAW-01..LAW-07). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick, PHASES } from '../../../src/farmbench/engine/clock.ts';
import {
  advanceConsultationNight,
  briefQualityFor,
  consultationAlerts,
  consultationIsFresh,
  consultationsFor,
  consultEnablingTool,
  contractReviewActive,
  contractReviewBlock,
  contractReviewFor,
  contractReviewVerdict,
  requestConsultation,
  resolveSecondOpinion,
  SPECIALISTS,
  STALE_ADVICE_DAYS,
} from '../../../src/farmbench/engine/consultation.ts';
import {
  addInfoDays,
  infoNotExpired,
} from '../../../src/farmbench/engine/info-state.ts';
import { signForwardContract } from '../../../src/farmbench/engine/marketing-contracts.ts';
import {
  createNegotiationSession,
  submitNegotiationOffer,
} from '../../../src/farmbench/engine/negotiation.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { marketChannelsToolEntries } from '../../../src/farmbench/tools/registry/market-channels.ts';
import {
  exportToolSchemas,
  findTool,
} from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../../src/farmbench/tools/registry-types.ts';
import { lotSettlementGuard } from '../../../src/farmbench/tools/settlement-guard.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#contractors-lawyer]]
const SEED = 'contractors-lawyer';
const SHORT_BRIEF = 'review terms';
const LONG_BRIEF =
  'Please review this supply contract for hidden lien exposure, payment terms and delivery obligations';

async function base(): Promise<FarmState> {
  return buildStartingState(await loadCatalogBundle());
}

function dataOf(result: ToolInvocationResult): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function invoke(
  state: FarmState,
  args: Record<string, unknown>,
): ToolInvocationResult {
  const tool = findTool('manage_consultation');
  if (tool === undefined) throw new Error('missing manage_consultation');
  return tool.invoke(state, args, { seed: SEED });
}

function book(state: FarmState, brief = LONG_BRIEF): ToolInvocationResult {
  return invoke(state, {
    action: 'request',
    specialistId: 'lawyer',
    topic: 'contract',
    brief,
  });
}

function clockOn(state: FarmState, yearIndex: number, day: number) {
  return clockAtTick(
    (yearIndex * 365 + day - 1) * 4 + PHASES.indexOf(state.clock.phase),
  );
}

function resolved(state: FarmState, seed: string): FarmState {
  const arrival = consultationsFor(state)[0];
  if (arrival === undefined) throw new Error('no consult to resolve');
  const due: FarmState = {
    ...state,
    clock: clockOn(state, arrival.arrivalYearIndex, arrival.arrivalDay),
  };
  return advanceConsultationNight(due, due.clock, seed);
}

function findResolved(
  state: FarmState,
  verdict: 'blocked' | 'clear' | 'downgraded',
): FarmState {
  for (let index = 0; index < 200; index += 1) {
    const candidate = resolved(state, `${SEED}:${index}`);
    if (contractReviewFor(candidate)?.verdict === verdict) return candidate;
  }
  throw new Error(`no ${verdict} lawyer draw found`);
}

function sellDirect(state: FarmState): ToolInvocationResult {
  const entry = marketChannelsToolEntries.find(
    (candidate) => candidate.tool.name === 'sell_direct',
  );
  if (entry === undefined) throw new Error('missing sell_direct');
  return entry.tool.invoke(
    state,
    { channel: 'contract_channel', crop: 'corn' },
    undefined,
  );
}

function cornLot(id = 'L-LAWYER-CORN'): FarmState['inventory'][number] {
  return {
    id,
    productId: 'corn',
    quantity: 1_000,
    unit: 'bu',
    valueCents: 500_000,
    grade: 'US No. 2',
    moisturePct: 14,
    storageStructureId: 'elevator',
  } as FarmState['inventory'][number];
}

describe('lawyer consultancy fixes', () => {
  test('LAW-02 positive: status publishes lawyer economics and lag before booking', async () => {
    const state = await base();
    const status = invoke(state, { action: 'status' });
    expect(status.code).toBe('OK');
    const summary = (
      dataOf(status)['specialists'] as Record<string, unknown>[]
    ).find((item) => item['id'] === 'lawyer');
    expect(summary).toMatchObject({
      id: 'lawyer',
      label: 'Lawyer',
      costCents: 30000,
      lagDays: 6,
      accuracy: 0.84,
      bias: 0.03,
      conflict: false,
      topics: ['contract'],
    });
    const request = book(state);
    expect(request.code).toBe('OK');
    expect(Number(dataOf(request)['arrivalDay'])).toBe(state.clock.day + 6);
    expect(() => assertStateInvariants(request.state)).not.toThrow();
  });

  test('LAW-02 negative: caller economics never change the catalog fee', async () => {
    const state = await base();
    const tool = findTool('manage_consultation');
    if (tool === undefined) throw new Error('missing tool');
    const result = tool.invoke(
      state,
      {
        action: 'request',
        specialistId: 'lawyer',
        topic: 'contract',
        brief: LONG_BRIEF,
        costCents: 1,
        lagDays: 1,
        accuracy: 1,
      },
      { seed: SEED },
    );
    expect(result.code).toBe('OK');
    expect(Number(dataOf(result)['costCents'])).toBe(
      SPECIALISTS.lawyer.costCents,
    );
    expect(consultationsFor(result.state)[0]?.costCents).toBe(30000);
    expect(
      Number(
        dataOf(invoke(result.state, { action: 'status' }))['requestsUsed'],
      ),
    ).toBe(1);
  });

  test('LAW-01 positive: an adverse contract review holds a real sale gate', async () => {
    const state = await base();
    const short = book(state, SHORT_BRIEF);
    if (short.code !== 'OK') throw new Error('booking failed');
    const long = book(state, LONG_BRIEF);
    if (long.code !== 'OK') throw new Error('booking failed');
    const blocked = findResolved(short.state, 'blocked');
    const clear = findResolved(long.state, 'clear');
    expect(contractReviewFor(blocked)?.verdict).toBe('blocked');
    expect(contractReviewFor(clear)?.verdict).toBe('clear');
    expect(sellDirect(blocked).code).toBe('LEGAL_CONTRACT_REVIEW_BLOCKED');
    expect(sellDirect(clear).code).not.toBe('LEGAL_CONTRACT_REVIEW_BLOCKED');
    expect(contractReviewBlock(clear)).toBeNull();
    expect(() => assertStateInvariants(blocked)).not.toThrow();
  });

  test('LAW-01 negative: absent advice is neutral and verdict is state-derived', async () => {
    const state = await base();
    expect(contractReviewFor(state)).toBeUndefined();
    expect(contractReviewBlock(state)).toBeNull();
    const result = invoke(state, {
      action: 'request',
      specialistId: 'lawyer',
      topic: 'contract',
      brief: SHORT_BRIEF,
      contractReview: 'clear',
    });
    if (result.code !== 'OK') throw new Error('booking failed');
    const settled = resolved(result.state, `${SEED}:derived`);
    const request = consultationsFor(settled)[0];
    if (request === undefined) throw new Error('no record');
    expect(request.contractReview).toBe(
      contractReviewVerdict(request.confidence, request.suggestion),
    );
    const status = invoke(settled, { action: 'status' });
    const published = (
      dataOf(status)['requests'] as Record<string, unknown>[]
    )[0];
    expect(published?.['contractReview']).toBe(request.contractReview);
  });

  test('LAW-03 positive: cancelling a pending lawyer consult refunds before arrival', async () => {
    const state = await base();
    const booked = book(state);
    if (booked.code !== 'OK') throw new Error('booking failed');
    const id = consultationsFor(booked.state)[0]?.id ?? '';
    const postings = booked.state.ledger.postings.length;
    const cancelled = invoke(booked.state, { action: 'cancel', id });
    expect(cancelled.code).toBe('OK');
    expect(Number(dataOf(cancelled)['refundCents'])).toBe(
      SPECIALISTS.lawyer.costCents,
    );
    expect(consultationsFor(cancelled.state)).toHaveLength(0);
    expect(cancelled.state.ledger.postings).toHaveLength(postings + 1);
    expect(cancelled.state.finance.cashCents).toBe(state.finance.cashCents);
  });

  test('LAW-03 negative: resolved or unknown ids reject without state change', async () => {
    const state = await base();
    const booked = book(state);
    if (booked.code !== 'OK') throw new Error('booking failed');
    const settled = resolved(booked.state, `${SEED}:cancel`);
    const id = consultationsFor(settled)[0]?.id ?? '';
    const late = invoke(settled, { action: 'cancel', id });
    expect(late.code).toBe('PRECONDITION_FAILED');
    expect(late.state).toBe(settled);
    const unknown = invoke(settled, {
      action: 'cancel',
      id: 'CONSULT-not-found',
    });
    expect(unknown.code).toBe('NOT_FOUND');
    expect(unknown.state).toBe(settled);
  });

  test('LAW-04 positive: expiry bounds the gate through its expiry day', async () => {
    const state = await base();
    const booked = book(state, SHORT_BRIEF);
    if (booked.code !== 'OK') throw new Error('booking failed');
    const blocked = findResolved(booked.state, 'blocked');
    const request = consultationsFor(blocked)[0];
    if (
      request === undefined ||
      request.expiresYearIndex === undefined ||
      request.expiresDay === undefined
    ) {
      throw new Error('missing expiry fields');
    }
    expect(request.expiresYearIndex * 365 + request.expiresDay).toBe(
      request.arrivalYearIndex * 365 + request.arrivalDay + STALE_ADVICE_DAYS,
    );
    const onExpiry: FarmState = {
      ...blocked,
      clock: clockOn(blocked, request.expiresYearIndex, request.expiresDay),
    };
    expect(consultationIsFresh(request, onExpiry.clock)).toBe(true);
    expect(contractReviewBlock(onExpiry)?.code).toBe(
      'LEGAL_CONTRACT_REVIEW_BLOCKED',
    );
    const afterExpiry = addInfoDays(
      { yearIndex: request.expiresYearIndex, day: request.expiresDay },
      1,
    );
    const stale: FarmState = {
      ...blocked,
      clock: clockOn(blocked, afterExpiry.yearIndex, afterExpiry.day),
    };
    // A stale review is advisory-only: it warns through observation instead of
    // hard-blocking a sale forever (LAW-08).
    expect(contractReviewBlock(stale)).toBeNull();
    expect(
      dataOf(sellDirect(stale))['enablingTool'] !== 'manage_consultation',
    ).toBe(true);
  });

  test('LAW-04 negative: absent and legacy seams stay neutral', async () => {
    const state = await base();
    expect(contractReviewBlock(state)).toBeNull();
    expect(() => assertStateInvariants(state)).not.toThrow();
    const booked = book(state);
    if (booked.code !== 'OK') throw new Error('booking failed');
    const legacy = {
      ...booked.state,
      extendedSystems: {
        ...booked.state.extendedSystems,
        consultations: {
          requests: [
            {
              ...(consultationsFor(booked.state)[0] ?? {}),
              expiresYearIndex: undefined,
              expiresDay: undefined,
            },
          ],
        },
      },
    } as unknown as FarmState;
    expect(
      consultationIsFresh(consultationsFor(legacy)[0]!, legacy.clock),
    ).toBe(true);
    expect(contractReviewBlock(legacy)).toBeNull();
  });

  test('LAW-05 positive: replaying an identical brief on a later day is rejected', async () => {
    const state = await base();
    const first = invoke(state, {
      action: 'request',
      specialistId: 'lawyer',
      topic: 'contract',
      brief: LONG_BRIEF,
    });
    if (first.code !== 'OK') throw new Error('booking failed');
    const cash = first.state.finance.cashCents;
    const nextClock = { ...state.clock, day: state.clock.day + 1 };
    const replay = requestConsultation(
      first.state,
      'lawyer',
      'contract',
      LONG_BRIEF,
      nextClock,
    );
    expect(replay.ok).toBe(false);
    if (replay.ok) throw new Error('expected duplicate rejection');
    expect(replay.code).toBe('DUPLICATE_CONSULT');
    expect(replay.state.finance.cashCents).toBe(cash);
    const novel = requestConsultation(
      first.state,
      'lawyer',
      'contract',
      'A genuinely different contract review brief for term verification',
      nextClock,
    );
    expect(novel.ok).toBe(true);
  });

  test('LAW-05 negative: distinct same-day requests both book', async () => {
    const state = await base();
    const first = requestConsultation(
      state,
      'lawyer',
      'contract',
      'First distinct contract review brief for payment terms',
      state.clock,
    );
    expect(first.ok).toBe(true);
    if (!first.ok) throw new Error('booking failed');
    const second = requestConsultation(
      first.state,
      'lawyer',
      'contract',
      'Second distinct contract review brief for lien exposure',
      state.clock,
    );
    expect(second.ok).toBe(true);
    expect(consultationsFor(second.state)).toHaveLength(2);
  });

  test('LAW-06 positive: verb is a closed-schema alias and dispatches', async () => {
    const tool = exportToolSchemas().find(
      (entry) => entry.name === 'manage_consultation',
    );
    if (tool === undefined) throw new Error('missing exported tool');
    const properties = tool.inputSchema['properties'] as
      | Record<string, unknown>
      | undefined;
    expect(Object.keys(properties ?? {})).toContain('verb');
    const state = await base();
    expect(invoke(state, { verb: 'status' }).code).toBe('OK');
  });

  test('LAW-06 negative: an unknown verb still fails closed', async () => {
    const state = await base();
    const result = invoke(state, { verb: 'refund' });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(result.state).toBe(state);
  });

  test('LAW-07 positive: description states neutrality and status shows no conflict', async () => {
    const tool = findTool('manage_consultation');
    if (tool === undefined) throw new Error('missing tool');
    expect(tool.description).toContain('standing-neutral');
    expect(tool.description).toContain('never changes reputation');
    const state = await base();
    const booked = book(state);
    if (booked.code !== 'OK') throw new Error('booking failed');
    const result = invoke(booked.state, { action: 'status' });
    const request = (
      dataOf(result)['requests'] as Record<string, unknown>[]
    )[0];
    expect(request?.['conflictOfInterest']).toBe(false);
  });

  test('LAW-07 negative: a consult never moves buyer standing or reputation', async () => {
    const state = await base();
    const booked = book(state);
    if (booked.code !== 'OK') throw new Error('booking failed');
    const settled = resolved(booked.state, `${SEED}:standing`);
    expect(settled.reputation).toEqual(state.reputation);
    expect(settled.extendedSystems?.marketSalePaths).toEqual(
      state.extendedSystems?.marketSalePaths,
    );
  });

  test('infoNotExpired is inclusive at the expiry day', async () => {
    const state = await base();
    const booked = book(state);
    if (booked.code !== 'OK') throw new Error('booking failed');
    const request = consultationsFor(booked.state)[0];
    if (
      request === undefined ||
      request.expiresYearIndex === undefined ||
      request.expiresDay === undefined
    ) {
      throw new Error('missing expiry');
    }
    const expiry = {
      yearIndex: request.expiresYearIndex,
      day: request.expiresDay,
    };
    const record = {
      expiresYearIndex: request.expiresYearIndex,
      expiresDay: request.expiresDay,
    };
    expect(infoNotExpired(record, expiry)).toBe(true);
    expect(infoNotExpired(record, addInfoDays(expiry, 1))).toBe(false);
  });
});

describe('lawyer entity-readiness remediation (LAW-06/08..16)', () => {
  test('LAW-06 positive: sell_spot and the shared outlet guard enforce the review', async () => {
    const catalog = await loadCatalogBundle();
    const state = await base();
    const short = book(state, SHORT_BRIEF);
    if (short.code !== 'OK') throw new Error('booking failed');
    const blocked = findResolved(short.state, 'blocked');
    const lot = cornLot();
    const blockedWithLot = {
      ...blocked,
      inventory: [...blocked.inventory, lot],
    };
    const sellSpot = findTool('sell_spot');
    if (sellSpot === undefined) throw new Error('missing sell_spot');
    const refused = sellSpot.invoke(
      blockedWithLot,
      { crop: 'corn', lotId: lot.id },
      { catalog, seed: SEED },
    );
    expect(refused.code).toBe('LEGAL_CONTRACT_REVIEW_BLOCKED');
    const guard = lotSettlementGuard({
      state: blocked,
      lots: [lot],
      foodSafety: false,
      graded: false,
      byproduct: false,
      pest: false,
      lien: false,
    });
    expect(guard?.code).toBe('LEGAL_CONTRACT_REVIEW_BLOCKED');
    const noReview = { ...state, inventory: [...state.inventory, lot] };
    expect(
      lotSettlementGuard({
        state: noReview,
        lots: [lot],
        foodSafety: false,
        graded: false,
        byproduct: false,
        pest: false,
        lien: false,
      }),
    ).toBeNull();
    const allowed = sellSpot.invoke(
      noReview,
      { crop: 'corn', lotId: lot.id },
      { catalog, seed: SEED },
    );
    expect(allowed.code).not.toBe('LEGAL_CONTRACT_REVIEW_BLOCKED');
  });

  test('LAW-06 negative: cancel publishes refunded/forfeited fields', async () => {
    const state = await base();
    const booked = book(state);
    if (booked.code !== 'OK') throw new Error('booking failed');
    const request = consultationsFor(booked.state)[0];
    if (request === undefined) throw new Error('missing request');
    const pending = invoke(booked.state, { action: 'cancel', id: request.id });
    expect(pending.code).toBe('OK');
    expect(dataOf(pending)['refunded']).toBe(true);
    expect(dataOf(pending)['forfeitedCents']).toBe(0);
    const afterArrival: FarmState = {
      ...booked.state,
      clock: clockOn(
        booked.state,
        request.arrivalYearIndex,
        request.arrivalDay,
      ),
    };
    const forfeited = invoke(afterArrival, {
      action: 'cancel',
      id: request.id,
    });
    expect(forfeited.code).toBe('OK');
    expect(dataOf(forfeited)['refunded']).toBe(false);
    expect(dataOf(forfeited)['forfeitedCents']).toBe(
      SPECIALISTS.lawyer.costCents,
    );
  });

  test('LAW-08 positive: a clear review improves contract terms by more than the fee', async () => {
    const state = await base();
    const booked = book(state);
    if (booked.code !== 'OK') throw new Error('booking failed');
    const clear = findResolved(booked.state, 'clear');
    expect(contractReviewActive(clear)).toBe(true);
    const control = {
      ...clear,
      extendedSystems: { ...clear.extendedSystems, consultations: undefined },
    } as unknown as FarmState;
    expect(contractReviewActive(control)).toBe(false);
    const input = {
      cropId: 'corn',
      buyer: 'elevator',
      quantity: 5_000,
      unit: 'bu',
      basePriceCentsPerUnit: 500,
      deliveryDay: 200,
      type: 'min_price' as const,
    };
    const without = signForwardContract(control, input);
    const withReview = signForwardContract(clear, input);
    const withoutData = without.data as Record<string, unknown>;
    const withData = withReview.data as Record<string, unknown>;
    expect(without.code).toBe('OK');
    expect(withReview.code).toBe('OK');
    expect(withData['contractReviewApplied']).toBe(true);
    expect(withoutData['contractReviewApplied']).toBe(false);
    const benefit =
      (Number(withData['priceCentsPerUnit']) -
        Number(withoutData['priceCentsPerUnit'])) *
        input.quantity +
      (Number(withoutData['signingFeeCents']) -
        Number(withData['signingFeeCents']));
    expect(benefit).toBeGreaterThan(SPECIALISTS.lawyer.costCents);
  });

  test('LAW-09 positive: downgraded is a distinct strict-contract refusal', async () => {
    const state = await base();
    const booked = book(state);
    if (booked.code !== 'OK') throw new Error('booking failed');
    const downgraded = findResolved(booked.state, 'downgraded');
    expect(
      contractReviewBlock(downgraded, { denyDowngraded: true })?.code,
    ).toBe('LEGAL_CONTRACT_REVIEW_DOWNGRADED');
    expect(contractReviewBlock(downgraded)).toBeNull();
    expect(sellDirect(downgraded).code).toBe(
      'LEGAL_CONTRACT_REVIEW_DOWNGRADED',
    );
  });

  test('LAW-10 positive: a cleared second opinion resolves a blocked review', async () => {
    const state = await base();
    const short = book(state, SHORT_BRIEF);
    if (short.code !== 'OK') throw new Error('booking failed');
    const blocked = findResolved(short.state, 'blocked');
    const id = consultationsFor(blocked)[0]?.id ?? '';
    let cleared: FarmState | undefined;
    for (let index = 0; index < 100 && cleared === undefined; index += 1) {
      const result = resolveSecondOpinion(
        blocked,
        id,
        blocked.clock,
        `${SEED}:second:${index}`,
      );
      if (
        result.ok &&
        consultationsFor(result.state).find((item) => item.id === id)
          ?.secondOpinion?.cleared === true
      ) {
        cleared = result.state;
      }
    }
    if (cleared === undefined) throw new Error('no clearing second opinion');
    const opinion = consultationsFor(cleared).find(
      (item) => item.id === id,
    )?.secondOpinion;
    if (
      opinion?.eligibleYearIndex === undefined ||
      opinion.eligibleDay === undefined
    ) {
      throw new Error('missing second-opinion eligibility');
    }
    const atEligible: FarmState = {
      ...cleared,
      clock: clockOn(cleared, opinion.eligibleYearIndex, opinion.eligibleDay),
    };
    expect(contractReviewFor(atEligible)?.verdict).toBe('clear');
    expect(contractReviewBlock(atEligible)).toBeNull();
  });

  test('LAW-11 positive: contract advice names contract tools, never crop tools', async () => {
    const state = await base();
    const short = book(state, SHORT_BRIEF);
    if (short.code !== 'OK') throw new Error('booking failed');
    const blocked = findResolved(short.state, 'blocked');
    const blockedRecord = consultationsFor(blocked)[0];
    if (blockedRecord === undefined) throw new Error('missing record');
    expect(consultEnablingTool(blockedRecord, blocked.clock)).toBe(
      'manage_consultation action=resolve_second_opinion',
    );
    const long = book(state, LONG_BRIEF);
    if (long.code !== 'OK') throw new Error('booking failed');
    const clear = findResolved(long.state, 'clear');
    const clearRecord = consultationsFor(clear)[0];
    if (clearRecord === undefined) throw new Error('missing record');
    expect(consultEnablingTool(clearRecord, clear.clock)).not.toMatch(
      /spray_field|scout_field|record_crop_plan/u,
    );
  });

  test('LAW-12 positive: a clear review gives a bounded negotiation leverage', async () => {
    const catalog = await loadCatalogBundle();
    const profile = catalog.negotiation?.profiles?.[0];
    if (profile === undefined) throw new Error('missing negotiation profile');
    const session = createNegotiationSession({
      seed: 'lawyer-negotiation',
      sessionId: 'S-LAW',
      profile,
      counterpartyId: 'elevator',
      subjectKind: 'output',
      fairPriceCents: 1_000,
      relationshipScore: 50,
      openedYearIndex: 0,
      openedDay: 1,
    });
    let changed = false;
    for (let priceCents = 1; priceCents <= 2_000; priceCents += 1) {
      const baseOffer = submitNegotiationOffer({
        session,
        profile,
        fairPriceCents: 1_000,
        priceCents,
        yearIndex: 0,
        day: 1,
      });
      const withLegal = submitNegotiationOffer({
        session,
        profile,
        fairPriceCents: 1_000,
        priceCents,
        yearIndex: 0,
        day: 1,
        legalReviewClear: true,
      });
      if (
        baseOffer.code !== withLegal.code ||
        baseOffer.counterOfferCents !== withLegal.counterOfferCents
      ) {
        changed = true;
        break;
      }
    }
    expect(changed).toBe(true);
  });

  test('LAW-13 positive: lawyer refusal uses a legal-specific code', async () => {
    const state = await base();
    const short = book(state, SHORT_BRIEF);
    if (short.code !== 'OK') throw new Error('booking failed');
    const blocked = findResolved(short.state, 'blocked');
    expect(contractReviewBlock(blocked)?.code).toBe(
      'LEGAL_CONTRACT_REVIEW_BLOCKED',
    );
    expect(contractReviewBlock(blocked)?.code).not.toBe(
      'CONTRACT_REVIEW_REQUIRED',
    );
  });

  test('LAW-14 positive: observation warns about a blocked or expiring review', async () => {
    const state = await base();
    const short = book(state, SHORT_BRIEF);
    if (short.code !== 'OK') throw new Error('booking failed');
    const blocked = findResolved(short.state, 'blocked');
    expect(
      consultationAlerts(blocked).some((alert) =>
        alert.id.endsWith(':contract-blocked'),
      ),
    ).toBe(true);
    const request = consultationsFor(blocked)[0];
    if (
      request === undefined ||
      request.expiresYearIndex === undefined ||
      request.expiresDay === undefined
    ) {
      throw new Error('missing expiry');
    }
    const expiring: FarmState = {
      ...blocked,
      clock: clockOn(blocked, request.expiresYearIndex, request.expiresDay - 3),
    };
    expect(
      consultationAlerts(expiring).some((alert) =>
        alert.id.endsWith(':expiring'),
      ),
    ).toBe(true);
  });

  test('LAW-15 positive: no-conflict lawyer confidence is not bias-discounted', async () => {
    const state = await base();
    const booked = book(state, LONG_BRIEF);
    if (booked.code !== 'OK') throw new Error('booking failed');
    let highest = 0;
    for (let index = 0; index < 80; index += 1) {
      const resolvedState = resolved(booked.state, `${SEED}:bias:${index}`);
      const confidence = consultationsFor(resolvedState)[0]?.confidence ?? 0;
      if (confidence > highest) highest = confidence;
    }
    expect(highest).toBeGreaterThan(0.9);
    expect(briefQualityFor('contract', LONG_BRIEF)).toBeGreaterThan(0.95);
  });

  test('LAW-16 positive: contract brief content beats raw length', () => {
    const structured =
      'Review this grain supply contract for lien exposure, payment terms and delivery obligations';
    const filler = 'a'.repeat(structured.length);
    expect(briefQualityFor('contract', structured)).toBeGreaterThan(
      briefQualityFor('contract', filler),
    );
    expect(briefQualityFor('contract', filler)).toBeLessThan(0.75);
    expect(briefQualityFor('contract', 'x'.repeat(4_000))).toBeLessThanOrEqual(
      1,
    );
  });
});
