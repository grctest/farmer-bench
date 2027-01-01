/** Consultation budget scope, refund policy and second-opinion coverage. */
import '../../../src/farmbench/runner/tool-validation.ts';
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  DAYS_PER_CROP_YEAR,
  PHASES_PER_DAY,
} from '../../../src/farmbench/core/calendar.ts';
import {
  type ConsultationRecord,
  type ConsultTopic,
  cancelConsultation,
  consultationAlerts,
  consultationsFor,
  consultationsForYear,
  MAX_CONSULTATIONS,
  MAX_CONSULTS_PER_SPECIALIST,
  requestConsultation,
  resolveSecondOpinion,
  SPECIALISTS,
  type SpecialistId,
} from '../../../src/farmbench/engine/consultation.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-engine#Engine unit tests#consultation-budget-scope]]
const BRIEF =
  'A detailed brief covering the field history, current scouting counts and the decision that needs a professional opinion this week.';
const SEED = 'consultation-budget-scope';

const TOPIC: Record<SpecialistId, ConsultTopic> = {
  vet: 'health',
  agronomist: 'crop',
  nutritionist: 'nutrition',
  accountant: 'finance',
  lawyer: 'contract',
  union_rep: 'labour',
};

async function base(): Promise<FarmState> {
  return buildStartingState(await loadCatalogBundle());
}

function withHerd(state: FarmState): FarmState {
  return {
    ...state,
    livestock: [
      { id: 'H-DAIRY', speciesId: 'dairy_cow', head: 20, valueCents: 100_000 },
    ],
  };
}

function at(state: FarmState, yearIndex: number, day: number): FarmState {
  const ticks = (yearIndex * DAYS_PER_CROP_YEAR + (day - 1)) * PHASES_PER_DAY;
  return { ...state, clock: { ...state.clock, yearIndex, day, ticks } };
}

function withRecords(
  state: FarmState,
  requests: readonly ConsultationRecord[],
): FarmState {
  return {
    ...state,
    extendedSystems: { ...state.extendedSystems, consultations: { requests } },
  };
}

function syntheticRecord(
  specialistId: SpecialistId,
  overrides: Partial<ConsultationRecord> = {},
): ConsultationRecord {
  return {
    id: `CONSULT-SYNTH-${specialistId}`,
    specialistId,
    topic: TOPIC[specialistId],
    brief: BRIEF.slice(0, 120),
    costCents: SPECIALISTS[specialistId].costCents,
    requestedYearIndex: 0,
    requestedDay: 1,
    arrivalYearIndex: 0,
    arrivalDay: 2,
    briefQuality: 1,
    conflictOfInterest: SPECIALISTS[specialistId].conflict,
    suggestion: 'treat',
    confidence: 0.8,
    ...overrides,
  };
}

function recordsForYear(
  yearIndex: number,
  specialists: readonly SpecialistId[] = [
    'agronomist',
    'accountant',
    'lawyer',
    'union_rep',
  ],
): ConsultationRecord[] {
  return specialists.flatMap((specialistId) =>
    Array.from({ length: MAX_CONSULTS_PER_SPECIALIST }, (_, index) =>
      syntheticRecord(specialistId, {
        id: `CONSULT-${yearIndex}-1-${specialistId}-${index}`,
        requestedYearIndex: yearIndex,
        arrivalYearIndex: yearIndex,
      }),
    ),
  );
}

function lifetimeRecords(): ConsultationRecord[] {
  return [
    ...recordsForYear(0, ['agronomist', 'accountant']),
    ...recordsForYear(1, ['lawyer', 'union_rep']),
  ];
}

function dataOf(result: ToolInvocationResult): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function status(state: FarmState): Record<string, unknown> {
  const tool = findTool('manage_consultation');
  if (tool === undefined) throw new Error('missing manage_consultation');
  return dataOf(tool.invoke(state, { action: 'status' }));
}

describe('consultation budget scope', () => {
  test('a year-2 booking succeeds after 24 lifetime records and readouts reset', async () => {
    const fresh = await base();
    const seeded = withRecords(at(fresh, 2, 1), lifetimeRecords());
    expect(() => assertStateInvariants(seeded)).not.toThrow();
    expect(consultationsForYear(seeded, 2)).toHaveLength(0);

    const before = status(seeded);
    expect(before['budgetYearIndex']).toBe(2);
    expect(before['requestsUsed']).toBe(0);
    expect(before['perSpecialistUsed']).toEqual({});
    expect(before['requestsUsedLifetime']).toBe(MAX_CONSULTATIONS);

    const booked = requestConsultation(
      seeded,
      'vet',
      'health',
      BRIEF,
      seeded.clock,
    );
    if (!booked.ok) throw new Error(`booking failed: ${booked.code}`);
    const requests = consultationsFor(booked.state);
    expect(requests).toHaveLength(MAX_CONSULTATIONS);
    expect(new Set(requests.map((request) => request.id)).size).toBe(
      requests.length,
    );
    expect(() => assertStateInvariants(booked.state)).not.toThrow();

    const after = status(booked.state);
    expect(after['requestsUsed']).toBe(1);
    expect(after['perSpecialistUsed']).toEqual({ vet: 1 });
    expect(after['requestsUsedLifetime']).toBe(MAX_CONSULTATIONS);
    const alert = consultationAlerts(booked.state)[0];
    expect(alert?.used).toBe(1);
    expect(alert?.perSpecialist).toBe(1);
    expect(alert?.max).toBe(MAX_CONSULTATIONS);
    expect(alert?.maxPerSpecialist).toBe(MAX_CONSULTS_PER_SPECIALIST);
    expect(alert?.lifetimeUsed).toBe(MAX_CONSULTATIONS);
  });

  test('the shared 24 cap counts the current year only', async () => {
    const fresh = await base();
    const state = withRecords(at(withHerd(fresh), 0, 1), recordsForYear(0));
    const cash = state.finance.cashCents;
    const rejected = requestConsultation(
      state,
      'nutritionist',
      'nutrition',
      BRIEF,
      state.clock,
    );
    if (rejected.ok) throw new Error('expected shared cap rejection');
    expect(rejected.code).toBe('RECORD_CAP_EXCEEDED');
    expect(rejected.state.finance.cashCents).toBe(cash);
  });

  test('the seventh same-year consult from one specialist is refused', async () => {
    const fresh = await base();
    const state = withRecords(
      at(fresh, 0, 1),
      Array.from({ length: MAX_CONSULTS_PER_SPECIALIST }, (_, index) =>
        syntheticRecord('agronomist', { id: `CONSULT-0-1-${index}` }),
      ),
    );
    const cash = state.finance.cashCents;
    const rejected = requestConsultation(
      state,
      'agronomist',
      'crop',
      BRIEF,
      state.clock,
    );
    if (rejected.ok) throw new Error('expected specialist cap rejection');
    expect(rejected.code).toBe('RECORD_CAP_EXCEEDED');
    expect(rejected.state.finance.cashCents).toBe(cash);
  });
});

describe('consultation cancellation refunds', () => {
  test('an unreplied pre-arrival cancel refunds every specialist', async () => {
    const fresh = withHerd(await base());
    for (const specialistId of Object.keys(SPECIALISTS) as SpecialistId[]) {
      const booked = requestConsultation(
        fresh,
        specialistId,
        TOPIC[specialistId],
        BRIEF,
        fresh.clock,
      );
      if (!booked.ok) {
        throw new Error(`booking failed for ${specialistId}: ${booked.code}`);
      }
      const cancelled = cancelConsultation(booked.state, booked.data.id);
      if (!cancelled.ok) {
        throw new Error(`cancel failed for ${specialistId}: ${cancelled.code}`);
      }
      expect(cancelled.data.costCents).toBe(booked.data.costCents);
      expect(cancelled.state.finance.cashCents).toBe(fresh.finance.cashCents);
      expect(consultationsFor(cancelled.state)).toHaveLength(0);
    }
  });

  test('a cancel after the reply is due forfeits the fee', async () => {
    const fresh = await base();
    const booked = requestConsultation(
      fresh,
      'lawyer',
      'contract',
      BRIEF,
      fresh.clock,
    );
    if (!booked.ok) throw new Error('booking failed');
    const record = consultationsFor(booked.state)[0];
    if (record === undefined) throw new Error('no record');
    const arrived = at(
      booked.state,
      record.arrivalYearIndex,
      record.arrivalDay,
    );
    const cancelled = cancelConsultation(arrived, record.id);
    if (!cancelled.ok) throw new Error('cancel failed');
    expect(cancelled.data.costCents).toBe(0);
    expect(cancelled.state.finance.cashCents).toBe(
      booked.state.finance.cashCents,
    );
    expect(consultationsFor(cancelled.state)).toHaveLength(0);
  });
});

describe('consultation second opinions', () => {
  test('lawyer and union low-confidence replies resolve; vet names a rebooking', async () => {
    const fresh = await base();
    const targets = (['lawyer', 'union_rep', 'vet'] as const).map(
      (specialistId) =>
        syntheticRecord(specialistId, {
          id: `CONSULT-SECOND-${specialistId}`,
          suggestion: 'seek_second_opinion',
          confidence: 0.4,
        }),
    );
    const state = withRecords(fresh, targets);
    for (const target of targets) {
      const result = resolveSecondOpinion(state, target.id, state.clock, SEED);
      if (target.specialistId === 'vet') {
        // A health reply gates no decision, so a second opinion would report a
        // clearance nothing consumes (F111-09).
        expect(result.ok).toBe(false);
        if (result.ok) continue;
        expect(result.code).toBe('PRECONDITION_FAILED');
        expect(result.data?.['enablingTool']).toBe(
          'manage_consultation action=request',
        );
        continue;
      }
      if (!result.ok) {
        throw new Error(
          `resolve failed for ${target.specialistId}: ${result.code}`,
        );
      }
      const resolved = consultationsFor(result.state).find(
        (request) => request.id === target.id,
      );
      expect(resolved?.secondOpinion).toBeDefined();
      expect(resolved?.secondOpinion?.confidence ?? 0).toBeGreaterThanOrEqual(
        0.3,
      );
    }
  });

  test('two persisted lawyer replies reconcile into a cleared opinion', async () => {
    const fresh = await base();
    const target = syntheticRecord('lawyer', {
      id: 'CONSULT-LAW-A',
      suggestion: 'treat',
      confidence: 0.7,
    });
    const second = syntheticRecord('lawyer', {
      id: 'CONSULT-LAW-B',
      suggestion: 'investigate',
      confidence: 0.8,
    });
    const state = withRecords(fresh, [target, second]);
    const result = resolveSecondOpinion(
      state,
      target.id,
      state.clock,
      SEED,
      second.id,
    );
    if (!result.ok) throw new Error('resolve failed');
    const resolved = consultationsFor(result.state).find(
      (request) => request.id === target.id,
    );
    expect(resolved?.secondOpinion?.reconciled).toBe(true);
    expect(resolved?.secondOpinion?.cleared).toBe(true);
  });

  test('the manage_consultation tool resolves a union-rep opinion', async () => {
    const fresh = await base();
    const target = syntheticRecord('union_rep', {
      id: 'CONSULT-UNION-SECOND',
      suggestion: 'seek_second_opinion',
      confidence: 0.4,
    });
    const state = withRecords(fresh, [target]);
    const tool = findTool('manage_consultation');
    if (tool === undefined) throw new Error('missing manage_consultation');
    const result = tool.invoke(
      state,
      { action: 'resolve_second_opinion', id: target.id },
      { seed: SEED },
    );
    expect(result.code).toBe('OK');
    expect(dataOf(result)['cleared']).toBeDefined();
  });
});
