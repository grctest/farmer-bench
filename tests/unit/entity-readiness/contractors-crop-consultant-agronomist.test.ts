/** Acceptance regressions for crop consultant / agronomist fixes (AGRO-001..AGRO-010). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { advisorStandingReport } from '../../../src/farmbench/engine/advisories.ts';
import { clockAtTick, PHASES } from '../../../src/farmbench/engine/clock.ts';
import {
  advanceConsultationNight,
  CONFIDENT_CONSULT_SUGGESTIONS,
  type ConsultationRecord,
  consultationAlerts,
  consultationIsFresh,
  consultationsFor,
  consultEnablingTool,
  DUPLICATE_BRIEF_WINDOW_DAYS,
  MAX_CONSULTATIONS,
  MAX_CONSULTS_PER_SPECIALIST,
  requestConsultation,
  SPECIALISTS,
  STALE_ADVICE_DAYS,
} from '../../../src/farmbench/engine/consultation.ts';
import { adviceSource } from '../../../src/farmbench/engine/info-network.ts';
import { adviceOwnerHoursToday } from '../../../src/farmbench/engine/market-advice.ts';
import type { CropStand } from '../../../src/farmbench/engine/phenology.ts';
import {
  COUNTERPARTY,
  getReputationScore,
} from '../../../src/farmbench/engine/reputation.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import { sprayThresholdBlock } from '../../../src/farmbench/tools/registry/field-work-resistance.ts';
import { findTool, listTools } from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#contractors-crop-consultant-agronomist]]
const SEED = 'contractors-crop-consultant-agronomist';
const SHORT_BRIEF = 'Crop spots on leaves';
const LONG_BRIEF =
  'A detailed crop disease pressure assessment for the north field with a recommended treatment window'.repeat(
    2,
  );

async function base(): Promise<FarmState> {
  return buildStartingState(await loadCatalogBundle());
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
  seed = SEED,
): ToolInvocationResult {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { seed });
}

function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function book(
  state: FarmState,
  brief = LONG_BRIEF,
  seed = SEED,
): ToolInvocationResult {
  return invoke(
    'manage_consultation',
    state,
    { action: 'request', specialistId: 'agronomist', topic: 'crop', brief },
    seed,
  );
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

function settle(state: FarmState, seed = SEED): FarmState {
  const due = dueState(state);
  return advanceConsultationNight(due, due.clock, seed);
}

function sownField(state: FarmState): FarmState {
  return {
    ...state,
    fields: state.fields.map((field) =>
      field.id === state.fields[0]?.id
        ? {
            ...field,
            cropStand: {
              cropId: 'corn',
              plantingYear: state.clock.yearIndex,
              plantingDay: 1,
              stage: 'V4',
            } as unknown as CropStand,
          }
        : field,
    ),
  };
}

function syntheticRecord(
  state: FarmState,
  overrides: Partial<ConsultationRecord> = {},
): ConsultationRecord {
  return {
    id: 'CONSULT-0-1-0',
    specialistId: 'agronomist',
    topic: 'crop',
    brief: LONG_BRIEF.slice(0, 100),
    costCents: SPECIALISTS.agronomist.costCents,
    requestedYearIndex: 0,
    requestedDay: 1,
    arrivalYearIndex: state.clock.yearIndex,
    arrivalDay: state.clock.day + 3,
    briefQuality: 1,
    conflictOfInterest: SPECIALISTS.agronomist.conflict,
    suggestion: 'treat',
    confidence: 0.9,
    ...overrides,
  };
}

function withRecord(state: FarmState, record: ConsultationRecord): FarmState {
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      consultations: { requests: [record] },
    },
  };
}

function withFreshScouting(state: FarmState, day = state.clock.day): FarmState {
  return {
    ...state,
    fields: state.fields.map((field) =>
      field.id === state.fields[0]?.id
        ? {
            ...field,
            scoutingHistory: [
              {
                id: 'SCOUT-AGRO',
                yearIndex: state.clock.yearIndex,
                day,
                pressure: 0.8,
                uncertainty: 0.1,
                source: 'walk' as const,
                treatment: {
                  treat: true,
                  economicThreshold: 0.5,
                  currentPressure: 0.8,
                  profileId: 'pest',
                },
              },
            ],
          }
        : field,
    ),
  };
}

describe('contractors/crop-consultant-agronomist entity-readiness fixes', () => {
  test('AGRO-001 positive: a second opinion clears the conflict-verification spray hold', async () => {
    const booked = book(await base(), SHORT_BRIEF);
    if (booked.code !== 'OK') throw new Error('booking failed');
    const resolved = settle(booked.state);
    const reply = consultationsFor(resolved)[0];
    expect(reply?.suggestion).toBe('seek_second_opinion');
    const gated = sownField(resolved);
    const fieldId = gated.fields[0]?.id ?? '';
    expect(sprayThresholdBlock(gated, fieldId)?.code).toBe(
      'ENABLING_TOOL_REQUIRED',
    );
    const scouted = withFreshScouting(gated);
    const hold = sprayThresholdBlock(scouted, fieldId);
    expect(hold?.code).toBe('BELOW_ACTION_THRESHOLD');
    expect(String(hold?.data['enablingTool'])).toContain(
      'resolve_second_opinion',
    );
    const second = invoke('manage_consultation', scouted, {
      action: 'resolve_second_opinion',
      id: reply?.id,
    });
    expect(second.code).toBe('OK');
    expect(dataOf(second)['cleared']).toBe(true);
    const opinion = consultationsFor(second.state)[0]?.secondOpinion;
    expect(opinion?.cleared).toBe(true);
    expect(opinion?.sourceId).toBe('extension_bulletin');
    // The free extension-bulletin opinion carries its published 3-day lag.
    expect(opinion?.eligibleDay).toBe(resolved.clock.day + 3);
    expect(sprayThresholdBlock(second.state, fieldId)?.code).toBe(
      'BELOW_ACTION_THRESHOLD',
    );
    const eligible: FarmState = {
      ...second.state,
      clock: clockOn(
        second.state,
        opinion?.eligibleYearIndex ?? 0,
        opinion?.eligibleDay ?? 1,
      ),
    };
    expect(sprayThresholdBlock(eligible, fieldId)).toBeNull();
    const clearedAlert = consultationAlerts(eligible).find(
      (item) => item.id === `consult:${reply?.id}:advice`,
    );
    expect(clearedAlert?.enablingTool).toBe('spray_field');
    expect(clearedAlert?.message).toContain('verification cleared');
    const again = invoke('manage_consultation', eligible, {
      action: 'resolve_second_opinion',
      id: reply?.id,
    });
    expect(again.code).toBe('PRECONDITION_FAILED');
  });

  test('AGRO-001 negative: forged advice args and stale replies cannot clear a real hold', async () => {
    const fresh = await base();
    const forged = invoke('manage_consultation', fresh, {
      action: 'request',
      specialistId: 'agronomist',
      topic: 'crop',
      brief: SHORT_BRIEF,
      suggestion: 'treat',
      confidence: 1,
      secondOpinion: { cleared: true },
    });
    if (forged.code !== 'OK') throw new Error('booking failed');
    expect(consultationsFor(forged.state)[0]?.suggestion).toBeUndefined();
    const resolved = settle(forged.state);
    const gated = sownField(resolved);
    const fieldId = gated.fields[0]?.id ?? '';
    expect(sprayThresholdBlock(gated, fieldId)?.code).toBe(
      'ENABLING_TOOL_REQUIRED',
    );
    expect(sprayThresholdBlock(withFreshScouting(gated), fieldId)?.code).toBe(
      'BELOW_ACTION_THRESHOLD',
    );
    const staleDay = gated.clock.day + STALE_ADVICE_DAYS + 1;
    const stale = withFreshScouting(
      {
        ...gated,
        clock: clockOn(gated, gated.clock.yearIndex, staleDay),
      },
      staleDay,
    );
    expect(
      consultationIsFresh(
        consultationsFor(stale)[0] ?? syntheticRecord(stale),
        stale.clock,
      ),
    ).toBe(false);
    expect(sprayThresholdBlock(stale, fieldId)).toBeNull();
  });

  test('AGRO-002 positive: booking and settlement move published agronomist standing', async () => {
    const fresh = await base();
    const before = getReputationScore(fresh, COUNTERPARTY.agronomist);
    const booked = book(fresh);
    if (booked.code !== 'OK') throw new Error('booking failed');
    expect(getReputationScore(booked.state, COUNTERPARTY.agronomist)).toBe(
      before + 1,
    );
    expect(getReputationScore(booked.state, COUNTERPARTY.cropConsultant)).toBe(
      before + 1,
    );
    const status = invoke('manage_consultation', booked.state, {
      action: 'status',
    });
    expect(dataOf(status)['cropConsultantStanding']).toMatchObject({
      score: before + 1,
      band: 'neutral',
    });
    const settled = settle(booked.state);
    expect(getReputationScore(settled, COUNTERPARTY.agronomist)).toBe(
      before + 2,
    );
    expect(() => assertStateInvariants(settled)).not.toThrow();
    const shortBooked = book(await base(), SHORT_BRIEF);
    if (shortBooked.code !== 'OK') throw new Error('booking failed');
    const shortSettled = settle(shortBooked.state);
    expect(getReputationScore(shortSettled, COUNTERPARTY.agronomist)).toBe(
      before,
    );
  });

  test('AGRO-002 negative: callers cannot set standing and rejections leave it unchanged', async () => {
    const fresh = await base();
    const plain = book(fresh);
    const forged = invoke('manage_consultation', fresh, {
      action: 'request',
      specialistId: 'agronomist',
      topic: 'crop',
      brief: LONG_BRIEF,
      reputationScore: 100,
      standing: 'trusted',
    });
    expect(plain.code).toBe('OK');
    expect(forged.code).toBe('OK');
    expect(getReputationScore(forged.state, COUNTERPARTY.agronomist)).toBe(
      getReputationScore(plain.state, COUNTERPARTY.agronomist),
    );
    const again = book(await base());
    expect(getReputationScore(again.state, COUNTERPARTY.agronomist)).toBe(
      getReputationScore(plain.state, COUNTERPARTY.agronomist),
    );
    const rejected = requestConsultation(
      fresh,
      'agronomist',
      'finance',
      LONG_BRIEF,
      fresh.clock,
    );
    if (rejected.ok) throw new Error('expected scope rejection');
    expect(getReputationScore(rejected.state, COUNTERPARTY.agronomist)).toBe(
      getReputationScore(fresh, COUNTERPARTY.agronomist),
    );
  });

  test('AGRO-003 positive: brief quality changes the emitted suggestion for a conflicted source', async () => {
    const detailed = settle(book(await base()).state);
    const short = settle(book(await base(), SHORT_BRIEF).state);
    const detailedReply = consultationsFor(detailed)[0];
    const shortReply = consultationsFor(short)[0];
    expect(detailedReply?.conflictOfInterest).toBe(true);
    expect(detailedReply?.confidence).toBeGreaterThanOrEqual(0.6);
    expect(CONFIDENT_CONSULT_SUGGESTIONS as readonly string[]).toContain(
      detailedReply?.suggestion ?? '',
    );
    expect(detailedReply?.suggestion).not.toBe('seek_second_opinion');
    expect(shortReply?.suggestion).toBe('seek_second_opinion');
  });

  test('AGRO-003 negative: confidence and suggestions stay bounded, accuracy is state-owned', async () => {
    const fresh = await base();
    const forged = invoke('manage_consultation', fresh, {
      action: 'request',
      specialistId: 'agronomist',
      topic: 'crop',
      brief: LONG_BRIEF,
      accuracy: 1,
      bias: 0,
      confidence: 1,
    });
    if (forged.code !== 'OK') throw new Error('booking failed');
    const reply = consultationsFor(settle(forged.state))[0];
    expect(reply?.confidence).toBeGreaterThanOrEqual(0.3);
    expect(reply?.confidence).toBeLessThanOrEqual(1);
    expect([...CONFIDENT_CONSULT_SUGGESTIONS, 'seek_second_opinion']).toContain(
      reply?.suggestion ?? '',
    );
    expect(SPECIALISTS.agronomist.accuracy).toBe(0.86);
    expect(SPECIALISTS.agronomist.bias).toBe(0.12);
    expect(() => assertStateInvariants(forged.state)).not.toThrow();
  });

  test('AGRO-004 positive: resolved crop advice names the real gated tool', async () => {
    const fresh = await base();
    const record = syntheticRecord(fresh);
    expect(consultEnablingTool(record)).toBe('spray_field');
    const alert = consultationAlerts(withRecord(fresh, record)).find(
      (item) => item.id === `consult:${record.id}:advice`,
    );
    expect(alert?.enablingTool).toBe('spray_field');
    expect(alert?.message).toContain('spray_field');
    const map: Record<string, string> = {
      treat: 'spray_field',
      change_plan: 'record_crop_plan',
      investigate: 'scout_field',
      seek_second_opinion: 'manage_consultation action=resolve_second_opinion',
      no_action: 'none',
    };
    for (const [suggestion, tool] of Object.entries(map)) {
      expect(
        consultEnablingTool(
          syntheticRecord(fresh, {
            suggestion: suggestion as ConsultationRecord['suggestion'],
          }),
        ),
      ).toBe(tool);
    }
  });

  test('AGRO-004 negative: a caller-supplied suggestion cannot bypass the spray gate', async () => {
    const booked = book(await base(), SHORT_BRIEF);
    if (booked.code !== 'OK') throw new Error('booking failed');
    // Remove neighbour drift so the weather gate cannot pre-empt the spray
    // threshold gate this test is isolating.
    const gated = {
      ...sownField(settle(booked.state)),
      neighbours: [],
    };
    const fieldId = gated.fields[0]?.id ?? '';
    const result = invoke('spray_field', gated, {
      fieldId,
      productId: 'fungicide-generic',
      ratePerAcre: 1,
      suggestion: 'treat',
      confidence: 1,
    });
    expect(result.code).toBe('ENABLING_TOOL_REQUIRED');
    const scouted = withFreshScouting(gated);
    const scoutedResult = invoke('spray_field', scouted, {
      fieldId,
      productId: 'fungicide-generic',
      ratePerAcre: 1,
      suggestion: 'treat',
      confidence: 1,
    });
    expect(scoutedResult.code).toBe('BELOW_ACTION_THRESHOLD');
    expect(scoutedResult.state.workOrders).toEqual(scouted.workOrders);
  });

  test('AGRO-005 positive: pending alerts disclose reply day, budget, quality and conflict', async () => {
    const booked = book(await base());
    if (booked.code !== 'OK') throw new Error('booking failed');
    const alert = consultationAlerts(booked.state)[0];
    expect(alert?.arrivalDay).toBe(
      consultationsFor(booked.state)[0]?.arrivalDay,
    );
    expect(alert?.arrivalYearIndex).toBe(0);
    expect(alert?.briefQuality).toBeGreaterThan(0);
    expect(alert?.conflictOfInterest).toBe(true);
    expect(alert?.costCents).toBe(15_000);
    expect(alert?.used).toBe(1);
    expect(alert?.max).toBe(MAX_CONSULTATIONS);
    expect(alert?.perSpecialist).toBe(1);
    expect(alert?.maxPerSpecialist).toBe(MAX_CONSULTS_PER_SPECIALIST);
    expect(String(alert?.enablingTool)).toBe(
      'manage_consultation action=status',
    );
    const status = dataOf(
      invoke('manage_consultation', booked.state, { action: 'status' }),
    );
    expect(
      (status['requests'] as Record<string, unknown>[])[0]?.['costCents'],
    ).toBe(15_000);
  });

  test('AGRO-005 negative: alerts leak no hidden truth and stay actionable', async () => {
    const booked = book(await base());
    if (booked.code !== 'OK') throw new Error('booking failed');
    const keys = Object.keys(consultationAlerts(booked.state)[0] ?? {});
    expect(keys.some((key) => /truth|disease|pathogen|profit/i.test(key))).toBe(
      false,
    );
    const status = dataOf(
      invoke('manage_consultation', booked.state, { action: 'status' }),
    );
    expect(status['requestsUsed']).toBe(1);
    expect(consultationAlerts(booked.state)[0]?.enablingTool).toBeDefined();
  });

  test('AGRO-006 positive: request_consultation redirects to the single tool', async () => {
    const alias = findTool('request_consultation');
    expect(alias).toBeDefined();
    expect(alias?.name).toBe('request_consultation');
    expect(alias?.action).toBe('request');
    expect(alias?.invoke).toBeDefined();
    const booked = invoke('request_consultation', await base(), {
      action: 'request',
      specialistId: 'agronomist',
      topic: 'crop',
      brief: LONG_BRIEF,
    });
    expect(booked.code).toBe('OK');
    expect(consultationsFor(booked.state)).toHaveLength(1);
  });

  test('AGRO-006 negative: the alias adds no duplicate registry entry', () => {
    const names = listTools().map((tool) => tool.name);
    expect(new Set(names).size).toBe(names.length);
    expect(names.filter((name) => name === 'manage_consultation')).toHaveLength(
      1,
    );
    expect(names).not.toContain('request_consultation');
  });

  test('AGRO-007 positive: provider schema publishes request alternatives', async () => {
    const tool = findTool('manage_consultation');
    if (tool === undefined) throw new Error('missing consultation tool');
    const schemaText = JSON.stringify(tool.inputSchema);
    for (const key of ['action', 'verb', 'specialistId', 'topic', 'brief']) {
      expect(schemaText).toContain(key);
    }
    expect(schemaText).toContain('anyOf');
    expect(validateToolArgs(tool, { action: 'status' }).ok).toBe(true);
    const missingBrief = validateToolArgs(tool, {
      action: 'request',
      specialistId: 'agronomist',
      topic: 'crop',
    });
    expect(missingBrief.ok).toBe(false);
  });

  test('AGRO-007 negative: status stays valid and unknown properties are closed', () => {
    const tool = findTool('manage_consultation');
    if (tool === undefined) throw new Error('missing consultation tool');
    expect(
      validateToolArgs(tool, { verb: 'status', requestId: 'CONSULT-0-1-0' }).ok,
    ).toBe(true);
    expect(validateToolArgs(tool, { action: 'status', bogus: 1 }).ok).toBe(
      false,
    );
  });

  test('AGRO-008 positive: source staleness lag is published separately from reply latency', async () => {
    expect(adviceSource('crop_consultant').lagDays).toBe(1);
    expect(SPECIALISTS.agronomist.lagDays).toBe(3);
    const result = invoke('get_advice', await base(), {
      sourceId: 'crop_consultant',
      topic: 'price',
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['publishedLagDays']).toBe(1);
    expect(typeof dataOf(result)['observedAt']).toBe('object');
  });

  test('AGRO-008 negative: caller lag values never change the published figure', async () => {
    const result = invoke('get_advice', await base(), {
      sourceId: 'crop_consultant',
      topic: 'price',
      lagDays: 99,
      bias: 0,
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['publishedLagDays']).toBe(
      adviceSource('crop_consultant').lagDays,
    );
  });

  test('AGRO-009 positive: invariant caps track the published constants', async () => {
    const fresh = await base();
    const records: ConsultationRecord[] = Array.from(
      { length: MAX_CONSULTATIONS },
      (_, index) => {
        const year = Math.floor(index / MAX_CONSULTS_PER_SPECIALIST);
        return syntheticRecord(fresh, {
          id: `CONSULT-${year}-1-${index}`,
          requestedYearIndex: year,
          arrivalYearIndex: year,
        });
      },
    );
    const atCap: FarmState = {
      ...fresh,
      extendedSystems: {
        ...fresh.extendedSystems,
        consultations: { requests: records },
      },
    };
    expect(() => assertStateInvariants(atCap)).not.toThrow();
    const overCap: FarmState = {
      ...atCap,
      extendedSystems: {
        ...atCap.extendedSystems,
        consultations: { requests: [...records, syntheticRecord(fresh)] },
      },
    };
    expect(() => assertStateInvariants(overCap)).toThrow();
    expect(MAX_CONSULTS_PER_SPECIALIST).toBe(6);
  });

  test('AGRO-009 negative: a seventh per-specialist consult fails booking and validation', async () => {
    const fresh = await base();
    const records: ConsultationRecord[] = Array.from(
      { length: MAX_CONSULTS_PER_SPECIALIST },
      (_, index) => syntheticRecord(fresh, { id: `CONSULT-0-1-${index}` }),
    );
    const atCap: FarmState = {
      ...fresh,
      extendedSystems: {
        ...fresh.extendedSystems,
        consultations: { requests: records },
      },
    };
    const rejected = requestConsultation(
      atCap,
      'agronomist',
      'crop',
      LONG_BRIEF,
      atCap.clock,
    );
    if (rejected.ok) throw new Error('expected cap rejection');
    expect(rejected.code).toBe('RECORD_CAP_EXCEEDED');
    const overCap: FarmState = {
      ...atCap,
      extendedSystems: {
        ...atCap.extendedSystems,
        consultations: {
          requests: [
            ...records,
            syntheticRecord(fresh, { id: 'CONSULT-0-1-6' }),
          ],
        },
      },
    };
    expect(() => assertStateInvariants(overCap)).toThrow();
  });

  test('AGRO-010 positive: an in-horizon booking resolves on Night', async () => {
    const booked = book(await base());
    if (booked.code !== 'OK') throw new Error('booking failed');
    const reply = consultationsFor(booked.state)[0];
    expect(reply?.arrivalYearIndex).toBe(0);
    const resolved = settle(booked.state);
    expect(consultationsFor(resolved)[0]?.suggestion).toBeDefined();
  });

  test('AGRO-010 negative: a past-horizon booking is rejected before charge', async () => {
    const fresh = await base();
    const late: FarmState = {
      ...fresh,
      clock: clockOn(fresh, fresh.clock.yearIndex, 364),
    };
    const rejected = requestConsultation(
      late,
      'agronomist',
      'crop',
      LONG_BRIEF,
      late.clock,
    );
    if (rejected.ok) throw new Error('expected horizon rejection');
    expect(rejected.code).toBe('VALIDATION_ERROR');
    expect(rejected.state).toBe(late);
    expect(rejected.state.ledger.postings).toHaveLength(
      late.ledger.postings.length,
    );
  });

  test('AGRO-01 negative: an uncleared reply still points at resolve_second_opinion', async () => {
    const booked = book(await base(), SHORT_BRIEF);
    if (booked.code !== 'OK') throw new Error('booking failed');
    const resolved = settle(booked.state);
    const id = consultationsFor(resolved)[0]?.id ?? '';
    const alert = consultationAlerts(resolved).find(
      (item) => item.id === `consult:${id}:advice`,
    );
    expect(alert?.enablingTool).toBe(
      'manage_consultation action=resolve_second_opinion',
    );
    expect(alert?.message).toContain('seek_second_opinion');
  });

  test('AGRO-02 positive: free second opinion charges owner hours and cannot re-roll by day', async () => {
    const baseline = await base();
    const hoursBefore = adviceOwnerHoursToday(baseline);
    let failed: FarmState | undefined;
    let failedId = '';
    let failedSeed = '';
    for (let index = 0; index < 60 && failed === undefined; index += 1) {
      const seed = `agro-second-${index}`;
      const booked = book(await base(), SHORT_BRIEF, seed);
      if (booked.code !== 'OK') throw new Error('booking failed');
      const resolved = settle(booked.state, seed);
      const id = consultationsFor(resolved)[0]?.id ?? '';
      const result = invoke(
        'manage_consultation',
        resolved,
        { action: 'resolve_second_opinion', id },
        seed,
      );
      if (result.code !== 'OK') continue;
      const opinion = consultationsFor(result.state)[0]?.secondOpinion;
      expect(adviceOwnerHoursToday(result.state)).toBeCloseTo(
        hoursBefore + 0.25,
        5,
      );
      expect(opinion?.eligibleDay).toBe(resolved.clock.day + 3);
      if (opinion?.cleared === false) {
        failed = result.state;
        failedId = id;
        failedSeed = seed;
      }
    }
    expect(failed).toBeDefined();
    if (failed === undefined) return;
    const firstConfidence =
      consultationsFor(failed)[0]?.secondOpinion?.confidence;
    const nextDay: FarmState = {
      ...failed,
      clock: clockOn(failed, failed.clock.yearIndex, failed.clock.day + 1),
    };
    const retry = invoke(
      'manage_consultation',
      nextDay,
      { action: 'resolve_second_opinion', id: failedId },
      failedSeed,
    );
    expect(retry.code).toBe('OK');
    expect(consultationsFor(retry.state)[0]?.secondOpinion?.confidence).toBe(
      firstConfidence,
    );
  });

  test('AGRO-02 negative: an out-of-hours second opinion refuses without writing state', async () => {
    const booked = book(await base(), SHORT_BRIEF);
    if (booked.code !== 'OK') throw new Error('booking failed');
    const resolved = settle(booked.state);
    const id = consultationsFor(resolved)[0]?.id ?? '';
    const exhausted: FarmState = {
      ...resolved,
      extendedSystems: {
        ...resolved.extendedSystems,
        infoNetwork: {
          ...(resolved.extendedSystems?.infoNetwork ?? { rumours: 0 }),
          adviceOwnerHoursToday: 16,
        },
      },
    };
    const result = invoke('manage_consultation', exhausted, {
      action: 'resolve_second_opinion',
      id,
    });
    expect(result.code).toBe('NO_OPERATOR');
    expect(consultationsFor(result.state)[0]?.secondOpinion).toBeUndefined();
    expect(result.state).toEqual(exhausted);
  });

  test('AGRO-03 positive: standing publishes no inert price/terms and the info-source standing is read', async () => {
    const fresh = await base();
    const before = advisorStandingReport(fresh, 'crop_consultant');
    const booked = book(fresh);
    if (booked.code !== 'OK') throw new Error('booking failed');
    const status = dataOf(
      invoke('manage_consultation', booked.state, { action: 'status' }),
    );
    const standing = status['cropConsultantStanding'] as Record<
      string,
      unknown
    >;
    expect(standing).toMatchObject({ score: before.score + 1 });
    expect(standing).not.toHaveProperty('price');
    expect(standing).not.toHaveProperty('terms');
    expect(consultationsFor(booked.state)[0]?.costCents).toBe(15_000);
    // The crop_consultant reputation key written on booking is read by the
    // info network's advisor standing report.
    const after = advisorStandingReport(booked.state, 'crop_consultant');
    expect(after.score).toBe(before.score + 1);
    expect(after.counterpartyId).toBe(COUNTERPARTY.cropConsultant);
  });

  test('AGRO-04 positive: a conflicted confident reply keeps its pre-rewrite intent and surfaces it after clearance', async () => {
    let resolved: FarmState | undefined;
    let seedUsed = '';
    for (let index = 0; index < 60 && resolved === undefined; index += 1) {
      const seed = `agro-conflict-${index}`;
      const booked = book(await base(), LONG_BRIEF, seed);
      if (booked.code !== 'OK') throw new Error('booking failed');
      const candidate = settle(booked.state, seed);
      const record = consultationsFor(candidate)[0];
      if (
        record?.suggestion === 'seek_second_opinion' &&
        record.recommendedSuggestion !== undefined
      ) {
        resolved = candidate;
        seedUsed = seed;
      }
    }
    expect(resolved).toBeDefined();
    if (resolved === undefined) return;
    const record = consultationsFor(resolved)[0];
    expect(['treat', 'change_plan']).toContain(record?.recommendedSuggestion);
    const id = record?.id ?? '';
    // Find a seed that clears the second opinion.
    let cleared: FarmState | undefined;
    for (let index = 0; index < 60 && cleared === undefined; index += 1) {
      const result = invoke(
        'manage_consultation',
        resolved,
        { action: 'resolve_second_opinion', id },
        `${seedUsed}-clear-${index}`,
      );
      if (result.code !== 'OK') continue;
      const opinion = consultationsFor(result.state)[0]?.secondOpinion;
      if (opinion?.cleared === true) {
        const eligible: FarmState = {
          ...result.state,
          clock: clockOn(
            result.state,
            opinion.eligibleYearIndex ?? 0,
            opinion.eligibleDay ?? 1,
          ),
        };
        const alert = consultationAlerts(eligible).find(
          (item) => item.id === `consult:${id}:advice`,
        );
        expect(alert?.enablingTool).toBe(
          record?.recommendedSuggestion === 'change_plan'
            ? 'record_crop_plan'
            : 'spray_field',
        );
        cleared = result.state;
      }
    }
    expect(cleared).toBeDefined();
  });

  test('AGRO-04 negative: a fresh conflicted reply never presents a confident treat', async () => {
    const booked = book(await base());
    if (booked.code !== 'OK') throw new Error('booking failed');
    const resolved = settle(booked.state);
    const record = consultationsFor(resolved)[0];
    expect(record?.conflictOfInterest).toBe(true);
    expect(record?.suggestion).not.toBe('treat');
    expect(record?.suggestion).not.toBe('change_plan');
  });

  test('AGRO-05 positive: a field-scoped consult only holds the scoped field', async () => {
    const fresh = await base();
    const first = fresh.fields[0];
    if (first === undefined) throw new Error('no starting field');
    const fieldA = first.id;
    const fieldB = 'F-B-SCOPE';
    const withScope: FarmState = {
      ...fresh,
      fields: [
        {
          ...first,
          cropStand: {
            cropId: 'corn',
            plantingYear: fresh.clock.yearIndex,
            plantingDay: 1,
            stage: 'V4',
          } as unknown as CropStand,
          scoutingHistory: [
            {
              id: 'SCOUT-A',
              yearIndex: fresh.clock.yearIndex,
              day: fresh.clock.day,
              pressure: 0.8,
              uncertainty: 0.1,
              source: 'walk' as const,
              treatment: {
                treat: true,
                economicThreshold: 0.5,
                currentPressure: 0.8,
                profileId: 'pest',
              },
            },
          ],
        },
        {
          ...first,
          id: fieldB,
          cropStand: {
            cropId: 'corn',
            plantingYear: fresh.clock.yearIndex,
            plantingDay: 1,
            stage: 'V4',
          } as unknown as CropStand,
          scoutingHistory: [
            {
              id: 'SCOUT-B',
              yearIndex: fresh.clock.yearIndex,
              day: fresh.clock.day,
              pressure: 0.8,
              uncertainty: 0.1,
              source: 'walk' as const,
              treatment: {
                treat: true,
                economicThreshold: 0.5,
                currentPressure: 0.8,
                profileId: 'pest',
              },
            },
          ],
        },
      ],
      neighbours: [],
    };
    const scoped = withRecord(
      withScope,
      syntheticRecord(withScope, {
        id: 'CONSULT-SCOPE-A',
        fieldId: fieldA,
        suggestion: 'seek_second_opinion',
        confidence: 0.5,
      }),
    );
    const blockA = sprayThresholdBlock(scoped, fieldA);
    expect(blockA?.code).toBe('BELOW_ACTION_THRESHOLD');
    expect(blockA?.data['consultId']).toBe('CONSULT-SCOPE-A');
    expect(sprayThresholdBlock(scoped, fieldB)).toBeNull();
    const unscoped = withRecord(
      withScope,
      syntheticRecord(withScope, {
        id: 'CONSULT-UNSCOPED',
        suggestion: 'seek_second_opinion',
        confidence: 0.5,
      }),
    );
    expect(sprayThresholdBlock(unscoped, fieldA)?.code).toBe(
      'BELOW_ACTION_THRESHOLD',
    );
    expect(sprayThresholdBlock(unscoped, fieldB)?.code).toBe(
      'BELOW_ACTION_THRESHOLD',
    );
  });

  test('AGRO-05 negative: the request schema accepts fieldId and stores it', async () => {
    const fresh = await base();
    const fieldId = fresh.fields[0]?.id ?? '';
    const booked = invoke('manage_consultation', fresh, {
      action: 'request',
      specialistId: 'agronomist',
      topic: 'crop',
      brief: LONG_BRIEF,
      fieldId,
    });
    expect(booked.code).toBe('OK');
    expect(consultationsFor(booked.state)[0]?.fieldId).toBe(fieldId);
    const tool = findTool('manage_consultation');
    if (tool === undefined) throw new Error('missing tool');
    expect(JSON.stringify(tool.inputSchema)).toContain('fieldId');
  });

  test('AGRO-06 positive: duplicate-brief rejection names the retry day and a stale reply can be re-asked', async () => {
    const booked = book(await base());
    if (booked.code !== 'OK') throw new Error('booking failed');
    const duplicate = invoke('manage_consultation', booked.state, {
      action: 'request',
      specialistId: 'agronomist',
      topic: 'crop',
      brief: LONG_BRIEF,
    });
    expect(duplicate.code).toBe('DUPLICATE_CONSULT');
    const payload = dataOf(duplicate);
    expect(payload['existingId']).toBe(consultationsFor(booked.state)[0]?.id);
    expect(payload['windowDays']).toBe(DUPLICATE_BRIEF_WINDOW_DAYS);
    expect(typeof payload['retryDay']).toBe('number');
    const staleDay = booked.state.clock.day + DUPLICATE_BRIEF_WINDOW_DAYS + 1;
    const later: FarmState = {
      ...booked.state,
      clock: clockOn(booked.state, booked.state.clock.yearIndex, staleDay),
    };
    const reask = invoke('manage_consultation', later, {
      action: 'request',
      specialistId: 'agronomist',
      topic: 'crop',
      brief: LONG_BRIEF,
    });
    expect(reask.code).toBe('OK');
  });
});
