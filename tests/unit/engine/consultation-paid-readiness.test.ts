/** Regressions for the paid-consultation readiness findings F1-F6. */
import '../../../src/farmbench/runner/tool-validation.ts';
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick, PHASES } from '../../../src/farmbench/engine/clock.ts';
import {
  advanceConsultationNight,
  CONSULT_SUGGESTIONS,
  CONSULT_TOPICS,
  type ConsultationRecord,
  consultationCapRejections,
  consultationEvidenceSummary,
  consultationObservation,
  consultationsFor,
  consultEnablingTool,
  MAX_CONSULTATIONS,
  MAX_CONSULTS_PER_SPECIALIST,
  requestConsultation,
  SPECIALIST_TOPICS,
  SPECIALISTS,
  verifiedProjectionDocumentKeys,
} from '../../../src/farmbench/engine/consultation.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../../src/farmbench/tools/registry-types.ts';

const SEED = 'consultation-paid-readiness';
const BRIEF =
  'Several cows are lame and the herd needs a diagnosis and a vaccination plan.';
const CROP_TOOLS = new Set(['spray_field', 'record_crop_plan', 'scout_field']);

async function base(): Promise<FarmState> {
  return buildStartingState(await loadCatalogBundle());
}

function atDay(state: FarmState, yearIndex: number, day: number): FarmState {
  return {
    ...state,
    clock: clockAtTick(
      (yearIndex * 365 + day - 1) * 4 + PHASES.indexOf(state.clock.phase),
    ),
  };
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

function synthetic(
  state: FarmState,
  overrides: Partial<ConsultationRecord>,
): ConsultationRecord {
  return {
    id: 'CONSULT-SYNTH',
    specialistId: 'vet',
    topic: 'health',
    brief: BRIEF,
    costCents: SPECIALISTS.vet.costCents,
    requestedYearIndex: state.clock.yearIndex,
    requestedDay: state.clock.day,
    arrivalYearIndex: state.clock.yearIndex,
    arrivalDay: state.clock.day + 2,
    briefQuality: 1,
    conflictOfInterest: false,
    ...overrides,
  };
}

// @lat: [[information-programs#Information, programs, and insurance#Professional consultations]]
describe('paid-consultation readiness fixes', () => {
  test('F1: a lag-2 vet reply booked on day 1 is readable on day 3 morning', async () => {
    const state = await base();
    const booked = requestConsultation(
      state,
      'vet',
      'health',
      BRIEF,
      state.clock,
    );
    if (!booked.ok) throw new Error('booking failed');
    const request = consultationsFor(booked.state)[0];
    expect(request?.arrivalDay).toBe(3);
    // The night of day 1 delivers for day 2 morning: still pending.
    const nightOne = atDay(booked.state, 0, 1);
    expect(
      consultationsFor(
        advanceConsultationNight(nightOne, nightOne.clock, SEED),
      )[0]?.suggestion,
    ).toBeUndefined();
    // The night of day 2 delivers for day 3 morning: resolved.
    const nightTwo = atDay(booked.state, 0, 2);
    expect(
      consultationsFor(
        advanceConsultationNight(nightTwo, nightTwo.clock, SEED),
      )[0]?.suggestion,
    ).toBeDefined();
  });

  test('F2: every topic/suggestion enabling tool is registered and in its own domain', async () => {
    const state = await base();
    for (const topic of CONSULT_TOPICS) {
      const specialistId = (
        Object.keys(SPECIALIST_TOPICS) as Array<keyof typeof SPECIALIST_TOPICS>
      ).find((id) => SPECIALIST_TOPICS[id].includes(topic));
      if (specialistId === undefined) throw new Error(`no specialist ${topic}`);
      for (const suggestion of CONSULT_SUGGESTIONS) {
        const record = synthetic(state, { specialistId, topic, suggestion });
        const tool = consultEnablingTool(record);
        if (tool === 'none') continue;
        const name = tool.split(' ')[0] ?? '';
        expect(findTool(name)).toBeDefined();
        if (topic !== 'crop') {
          expect(CROP_TOOLS.has(name)).toBe(false);
        }
      }
    }
  });

  test('F3: observation publishes the roster, fees, scopes and budget before booking', async () => {
    const state = await base();
    const observation = buildObservation(state);
    const consultations = observation.consultations;
    expect(consultations).toBeDefined();
    expect(consultations?.specialists).toHaveLength(6);
    const vet = consultations?.specialists.find((entry) => entry.id === 'vet');
    expect(vet?.costCents).toBe(25_000);
    expect(vet?.lagDays).toBe(2);
    expect(vet?.topics).toEqual(['health']);
    expect(consultations?.requestsUsed).toBe(0);
    expect(consultations?.requestsMax).toBe(MAX_CONSULTATIONS);
    expect(consultations?.maxPerSpecialist).toBe(MAX_CONSULTS_PER_SPECIALIST);
    expect(consultations?.enablingTool).toBe('manage_consultation');
    expect(consultationObservation(state).specialists).toHaveLength(6);
  });

  test('F4: state summary records requests, fees, cap and late counters', async () => {
    const state = await base();
    const booked = requestConsultation(
      state,
      'vet',
      'health',
      BRIEF,
      state.clock,
    );
    if (!booked.ok) throw new Error('booking failed');
    const summary = consultationEvidenceSummary(booked.state);
    expect(summary.requests).toBe(1);
    expect(summary.resolved).toBe(0);
    expect(summary.feesCents).toBe(25_000);
    expect(summary.perSpecialist['vet']).toBe(1);
    expect(summary.capRejections).toBe(0);
    expect(summary.lateReplies).toBe(0);

    const nightTwo = atDay(booked.state, 0, 2);
    const resolved = advanceConsultationNight(nightTwo, nightTwo.clock, SEED);
    const after = consultationEvidenceSummary(resolved);
    expect(after.resolved).toBe(1);
    expect(after.lateReplies).toBe(0);

    let capped = booked.state;
    for (let index = 1; index < MAX_CONSULTS_PER_SPECIALIST; index += 1) {
      const next = requestConsultation(
        capped,
        'vet',
        'health',
        `${BRIEF} Variant ${index}`,
        capped.clock,
      );
      if (!next.ok) throw new Error('unexpected cap');
      capped = next.state;
    }
    const rejected = requestConsultation(
      capped,
      'vet',
      'health',
      `${BRIEF} Over cap`,
      capped.clock,
    );
    expect(rejected.ok).toBe(false);
    if (!rejected.ok) expect(rejected.code).toBe('RECORD_CAP_EXCEEDED');
    expect(rejected.state).toBe(capped);
    expect(consultationEvidenceSummary(rejected.state).capRejections).toBe(0);
    expect(
      consultationCapRejections([
        {
          toolCalls: ['manage_consultation'],
          errorCode: 'RECORD_CAP_EXCEEDED',
        },
        { toolCalls: ['consult_union_rep'], errorCode: 'DUPLICATE_CONSULT' },
      ]),
    ).toBe(1);
  });

  test('F5: scope and cap rejections carry the engine reason payload', async () => {
    const state = await base();
    const scope = invoke('manage_consultation', state, {
      action: 'request',
      specialistId: 'vet',
      topic: 'finance',
      brief: BRIEF,
    });
    expect(scope.code).toBe('VALIDATION_ERROR');
    expect(dataOf(scope)['reason']).toBe('topic outside specialist scope');
    expect(dataOf(scope)['topic']).toBe('finance');

    const fallback = invoke('consult_union_rep', state, {
      brief: 'Review the wage grievance letter for the farm crew',
    });
    expect(fallback.code).toBe('OK');
    const duplicate = invoke('consult_union_rep', fallback.state, {
      brief: 'Review the wage grievance letter for the farm crew',
    });
    expect(duplicate.code).toBe('DUPLICATE_CONSULT');
    expect(dataOf(duplicate)['specialistId']).toBe('union_rep');
    expect(dataOf(duplicate)['topic']).toBe('labour');
  });

  test('F6: lender status publishes verified projection documents', async () => {
    const state = await base();
    const booked = invoke('manage_consultation', state, {
      action: 'request',
      specialistId: 'accountant',
      topic: 'finance',
      brief: 'Prepare a cash flow projection and review the tax election basis',
    });
    if (booked.code !== 'OK') throw new Error('accountant booking failed');
    const request = consultationsFor(booked.state)[0];
    if (request === undefined) throw new Error('missing request');
    const due = atDay(
      booked.state,
      request.arrivalYearIndex,
      request.arrivalDay,
    );
    const resolved = advanceConsultationNight(due, due.clock, SEED);
    const status = invoke('get_lender_status', resolved, {});
    const recorded = dataOf(status)['recorded'] as
      | Record<string, unknown>
      | undefined;
    expect(Array.isArray(recorded?.['verifiedProjectionDocuments'])).toBe(true);
    expect(recorded?.['verifiedProjectionDocuments']).toEqual([
      ...verifiedProjectionDocumentKeys(resolved),
    ]);
  });
});
