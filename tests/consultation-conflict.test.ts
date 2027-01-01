/** Conflict, second-opinion reconciliation and advice-expiry gates. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../src/farmbench/catalog/loader.ts';
import { clockAtTick, PHASES } from '../src/farmbench/engine/clock.ts';
import {
  advanceConsultationNight,
  applyNutritionistAdvice,
  type ConsultationRecord,
  consultationsFor,
  requestConsultation,
  resolveSecondOpinion,
  SPECIALISTS,
  STALE_ADVICE_DAYS,
  unionRepLabourAdvice,
  unionRepLabourBlock,
} from '../src/farmbench/engine/consultation.ts';
import type { CropStand } from '../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../src/farmbench/engine/state/invariants.ts';
import type {
  FarmState,
  HerdState,
  InventoryLotState,
} from '../src/farmbench/engine/state/types.ts';
import { sprayThresholdBlock } from '../src/farmbench/tools/registry/field-work-resistance.ts';

// @lat: [[unit-root#Top-level tests#consultation-conflict]]
const CONFLICT_SEED = 'contractors-crop-consultant-agronomist-brief';
const NUTRITION_SEED = 'contractors-nutritionist';
const BRIEF =
  'A detailed agronomic brief describing the field, crop stage, scouting counts and the requested treatment decision for this season.';

async function base(): Promise<FarmState> {
  return buildStartingState(await loadCatalogBundle());
}

function withConsultations(
  state: FarmState,
  requests: readonly ConsultationRecord[],
): FarmState {
  return {
    ...state,
    extendedSystems: { ...state.extendedSystems, consultations: { requests } },
  };
}

function atDay(state: FarmState, yearIndex: number, day: number): FarmState {
  return {
    ...state,
    clock: clockAtTick(
      (yearIndex * 365 + day - 1) * 4 + PHASES.indexOf(state.clock.phase),
    ),
  };
}

function synthetic(
  state: FarmState,
  overrides: Partial<ConsultationRecord> = {},
): ConsultationRecord {
  return {
    id: 'CONSULT-TEST',
    specialistId: 'agronomist',
    topic: 'crop',
    brief: BRIEF.slice(0, 100),
    costCents: SPECIALISTS.agronomist.costCents,
    requestedYearIndex: 0,
    requestedDay: 1,
    arrivalYearIndex: state.clock.yearIndex,
    arrivalDay: state.clock.day,
    briefQuality: 1,
    conflictOfInterest: true,
    suggestion: 'seek_second_opinion',
    confidence: 0.8,
    expiresYearIndex: 1,
    expiresDay: 1,
    ...overrides,
  };
}

function sownScoutedField(state: FarmState): FarmState {
  const field = state.fields[0];
  if (field === undefined) throw new Error('no field');
  return {
    ...state,
    fields: state.fields.map((candidate) =>
      candidate.id === field.id
        ? {
            ...candidate,
            cropStand: {
              cropId: 'corn',
              plantingYear: state.clock.yearIndex,
              plantingDay: 1,
              stage: 'V4',
            } as unknown as CropStand,
            scoutingHistory: [
              {
                id: 'SCOUT-CONFLICT',
                yearIndex: state.clock.yearIndex,
                day: state.clock.day,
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
        : candidate,
    ),
  };
}

function withDairy(state: FarmState): FarmState {
  const herd: HerdState = {
    id: 'H-DAIRY',
    speciesId: 'dairy_cow',
    head: 2,
    valueCents: 200_000,
  };
  const feeds: readonly string[] = [
    'cattle-grain',
    'soy-meal',
    'mineral-mix',
    'hay',
    'silage',
  ];
  const lots: InventoryLotState[] = feeds.map((productId, index) => ({
    id: `FEED-${index}`,
    productId,
    quantity: 1000,
    unit: 'kg',
    valueCents: 3_000,
  }));
  return {
    ...state,
    livestock: [...state.livestock.filter((h) => h.id !== herd.id), herd],
    inventory: [...state.inventory, ...lots],
  };
}

function settle(state: FarmState, seed: string): FarmState {
  const record = consultationsFor(state)[0];
  if (record === undefined) throw new Error('no consult to resolve');
  const due = atDay(state, record.arrivalYearIndex, record.arrivalDay);
  return advanceConsultationNight(due, due.clock, seed);
}

describe('conflict gate', () => {
  test('night advance holds confident conflicted crop advice for a second opinion', async () => {
    const initial = await base();
    const booked = requestConsultation(
      initial,
      'agronomist',
      'crop',
      BRIEF,
      initial.clock,
    );
    expect(booked.ok).toBe(true);
    if (!booked.ok) return;
    const resolved = settle(booked.state, CONFLICT_SEED);
    const record = consultationsFor(resolved)[0];
    expect(record?.conflictNoted).toBe(true);
    expect(record?.suggestion).toBe('seek_second_opinion');
    const fieldId = resolved.fields[0]?.id ?? '';
    const gated = sownScoutedField(resolved);
    expect(sprayThresholdBlock(gated, fieldId)?.code).toBe(
      'BELOW_ACTION_THRESHOLD',
    );
    const second = resolveSecondOpinion(
      gated,
      record?.id ?? '',
      gated.clock,
      CONFLICT_SEED,
    );
    expect(second.ok).toBe(true);
    const opinion = consultationsFor(second.state)[0]?.secondOpinion;
    expect(opinion?.cleared).toBe(true);
    // A free extension-bulletin second opinion carries a 3-day delivery lag.
    expect(sprayThresholdBlock(second.state, fieldId)?.code).toBe(
      'BELOW_ACTION_THRESHOLD',
    );
    const eligible = atDay(
      second.state,
      opinion?.eligibleYearIndex ?? 0,
      opinion?.eligibleDay ?? 1,
    );
    expect(sprayThresholdBlock(eligible, fieldId)).toBeNull();
  });

  test('a persisted conflicted confident spray hold is refused until cleared', async () => {
    const state = sownScoutedField(await base());
    const fieldId = state.fields[0]?.id ?? '';
    const held = withConsultations(state, [
      synthetic(state, { suggestion: 'treat', confidence: 0.9 }),
    ]);
    const block = sprayThresholdBlock(held, fieldId);
    expect(block?.code).toBe('BELOW_ACTION_THRESHOLD');
    expect(String(block?.data['enablingTool'] ?? '')).toContain(
      'resolve_second_opinion',
    );
    const cleared = withConsultations(state, [
      synthetic(state, {
        suggestion: 'treat',
        confidence: 0.9,
        secondOpinion: {
          sourceId: 'extension_bulletin',
          confidence: 0.8,
          cleared: true,
        },
      }),
    ]);
    expect(sprayThresholdBlock(cleared, fieldId)).toBeNull();
  });

  test('the ration gate requires a cleared second opinion for conflicted advice', async () => {
    const dairy = withDairy(await base());
    const booked = requestConsultation(
      dairy,
      'nutritionist',
      'nutrition',
      BRIEF,
      dairy.clock,
    );
    expect(booked.ok).toBe(true);
    if (!booked.ok) return;
    const resolved = settle(booked.state, NUTRITION_SEED);
    const record = consultationsFor(resolved)[0];
    expect(record?.conflictOfInterest).toBe(true);
    const held = applyNutritionistAdvice(resolved, record?.id ?? '');
    expect(held.ok).toBe(false);
    if (held.ok) return;
    expect(held.code).toBe('SECOND_OPINION_REQUIRED');
    const second = resolveSecondOpinion(
      resolved,
      record?.id ?? '',
      resolved.clock,
      NUTRITION_SEED,
    );
    expect(second.ok).toBe(true);
    const opinion = consultationsFor(second.state)[0]?.secondOpinion;
    const eligible = atDay(
      second.state,
      opinion?.eligibleYearIndex ?? 0,
      opinion?.eligibleDay ?? 1,
    );
    const applied = applyNutritionistAdvice(eligible, record?.id ?? '', {
      herdId: 'H-DAIRY',
    });
    expect(applied.ok).toBe(true);
    assertStateInvariants(applied.state);
  });
});

describe('second opinion reconciliation', () => {
  const unionRecord = (
    state: FarmState,
    id: string,
    overrides: Partial<ConsultationRecord>,
  ): ConsultationRecord =>
    synthetic(state, {
      id,
      specialistId: 'union_rep',
      topic: 'labour',
      costCents: SPECIALISTS.union_rep.costCents,
      conflictOfInterest: false,
      ...overrides,
    });

  test('two persisted paid replies are reconciled and both sources recorded', async () => {
    const state = await base();
    const target = unionRecord(state, 'CONSULT-A', {
      suggestion: 'treat',
      confidence: 0.8,
    });
    const second = unionRecord(state, 'CONSULT-B', {
      suggestion: 'investigate',
      confidence: 0.85,
    });
    const withBoth = withConsultations(state, [target, second]);
    const result = resolveSecondOpinion(
      withBoth,
      target.id,
      state.clock,
      'reconcile-seed',
      second.id,
    );
    expect(result.ok).toBe(true);
    const opinion = consultationsFor(result.state).find(
      (request) => request.id === target.id,
    )?.secondOpinion;
    expect(opinion?.reconciled).toBe(true);
    expect(opinion?.sourceIds).toEqual([target.id, second.id]);
    expect(opinion?.cleared).toBe(true);
    expect(opinion?.confidence).toBe(0.8);
    assertStateInvariants(result.state);
  });

  test('a conflicted specialist cannot corroborate its own conflict hold', async () => {
    const state = await base();
    const target = synthetic(state, {
      id: 'CONSULT-A',
      suggestion: 'treat',
      confidence: 0.9,
    });
    const second = synthetic(state, {
      id: 'CONSULT-B',
      suggestion: 'treat',
      confidence: 0.9,
    });
    const withBoth = withConsultations(state, [target, second]);
    const result = resolveSecondOpinion(
      withBoth,
      target.id,
      state.clock,
      'reconcile-seed',
      second.id,
    );
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.code).toBe('PRECONDITION_FAILED');
    expect(result.state).toBe(withBoth);
    expect(String(result.data?.['reason'] ?? '')).toContain('conflicted');
  });

  test('a stale second reply is refused without mutation', async () => {
    const state = await base();
    const target = unionRecord(state, 'CONSULT-A', {
      suggestion: 'treat',
      confidence: 0.8,
    });
    const second = unionRecord(state, 'CONSULT-B', {
      suggestion: 'investigate',
      confidence: 0.85,
      expiresYearIndex: 0,
      expiresDay: 1,
    });
    const withBoth = withConsultations(state, [target, second]);
    const later = atDay(withBoth, 0, 5);
    const result = resolveSecondOpinion(
      later,
      target.id,
      later.clock,
      'reconcile-seed',
      second.id,
    );
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.code).toBe('PRECONDITION_FAILED');
    expect(result.state).toBe(later);
  });

  test('a low-confidence second reply fails reconciliation', async () => {
    const state = await base();
    const target = unionRecord(state, 'CONSULT-A', {
      suggestion: 'treat',
      confidence: 0.8,
    });
    const second = unionRecord(state, 'CONSULT-B', {
      suggestion: 'no_action',
      confidence: 0.4,
    });
    const withBoth = withConsultations(state, [target, second]);
    const result = resolveSecondOpinion(
      withBoth,
      target.id,
      state.clock,
      'reconcile-seed',
      second.id,
    );
    expect(result.ok).toBe(true);
    expect(
      consultationsFor(result.state).find((request) => request.id === target.id)
        ?.secondOpinion?.cleared,
    ).toBe(false);
  });

  test('a consult cannot corroborate itself', async () => {
    const state = await base();
    const target = unionRecord(state, 'CONSULT-A', {
      suggestion: 'treat',
      confidence: 0.8,
    });
    const withTarget = withConsultations(state, [target]);
    const result = resolveSecondOpinion(
      withTarget,
      target.id,
      state.clock,
      'reconcile-seed',
      target.id,
    );
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.code).toBe('PRECONDITION_FAILED');
    expect(result.state).toBe(withTarget);
  });

  test('an unknown second reply is refused without mutation', async () => {
    const initial = await base();
    const state = withConsultations(initial, [
      synthetic(initial, { id: 'CONSULT-A' }),
    ]);
    const result = resolveSecondOpinion(
      state,
      'CONSULT-A',
      state.clock,
      'reconcile-seed',
      'MISSING',
    );
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.code).toBe('PRECONDITION_FAILED');
    expect(result.state).toBe(state);
  });

  test('the legacy single-reply clearance is preserved', async () => {
    const initial = await base();
    const state = withConsultations(initial, [
      synthetic(initial, { id: 'CONSULT-A' }),
    ]);
    const result = resolveSecondOpinion(
      state,
      'CONSULT-A',
      state.clock,
      'reconcile-seed',
    );
    expect(result.ok).toBe(true);
    const opinion = consultationsFor(result.state)[0]?.secondOpinion;
    expect(opinion?.sourceId).toBe('extension_bulletin');
    expect(opinion?.cleared).toBe(true);
    expect(opinion?.sourceIds).toBeUndefined();
    expect(opinion?.reconciled).toBeUndefined();
  });
});

describe('union advice expiry', () => {
  test('legacy union advice without stamps expires after the stale window', async () => {
    const state = await base();
    const record = synthetic(state, {
      id: 'CONSULT-UNION',
      specialistId: 'union_rep',
      topic: 'labour',
      costCents: SPECIALISTS.union_rep.costCents,
      conflictOfInterest: false,
      suggestion: 'no_action',
      confidence: 0.9,
      arrivalYearIndex: 0,
      arrivalDay: 10,
      expiresYearIndex: undefined,
      expiresDay: undefined,
    });
    const seam = withConsultations(state, [record]);
    const fresh = unionRepLabourAdvice(atDay(seam, 0, 99));
    expect(fresh?.stale).toBe(false);
    // The legacy record uses the same inclusive freshness window as every
    // other consultation record: expiry day (arrival + STALE_ADVICE_DAYS) is
    // still current, the following day is stale.
    expect(unionRepLabourAdvice(atDay(seam, 0, 100))?.stale).toBe(false);
    const staleState = atDay(seam, 0, 101);
    expect(unionRepLabourAdvice(staleState)?.stale).toBe(true);
    expect(unionRepLabourBlock(staleState)?.code).toBe('ADVICE_EXPIRED');
    expect(STALE_ADVICE_DAYS).toBe(90);
  });
});
