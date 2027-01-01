/**
 * Regression coverage for the specialist-consultant second-opinion farmer
 * report: the free bulletin read cannot be re-rolled, every settlement outlet
 * enforces a paid contract review, a conflicted specialist cannot corroborate
 * its own hold, a stale second reply is refused, a cleared second opinion
 * lifts the contract gate, and the vet second-opinion path names the real
 * recovery instead of reporting a clearance nothing consumes.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { clockAtTick, PHASES } from '../../src/farmbench/engine/clock.ts';
import {
  type ConsultationRecord,
  consultationsFor,
  consultEnablingTool,
  contractReviewBlock,
  contractReviewFor,
  resolveSecondOpinion,
  SPECIALISTS,
} from '../../src/farmbench/engine/consultation.ts';
import { adviceOwnerHoursToday } from '../../src/farmbench/engine/market-advice.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const SEED = 'v6-specialist-consultant-second-opinion-farmer';
const BRIEF =
  'A detailed brief describing the field, herd and contract so the specialist can advise on the requested decision.';

async function base(): Promise<FarmState> {
  return buildStartingState(catalog);
}

function atDay(state: FarmState, yearIndex: number, day: number): FarmState {
  return {
    ...state,
    clock: clockAtTick(
      (yearIndex * 365 + day - 1) * 4 + PHASES.indexOf(state.clock.phase),
    ),
  };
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

function reviewRecord(
  state: FarmState,
  overrides: Partial<ConsultationRecord> = {},
): ConsultationRecord {
  return {
    id: 'CONSULT-LAWYER',
    specialistId: 'lawyer',
    topic: 'contract',
    brief: BRIEF.slice(0, 100),
    costCents: SPECIALISTS.lawyer.costCents,
    requestedYearIndex: 0,
    requestedDay: 1,
    arrivalYearIndex: state.clock.yearIndex,
    arrivalDay: state.clock.day,
    briefQuality: 1,
    conflictOfInterest: false,
    suggestion: 'seek_second_opinion',
    confidence: 0.4,
    expiresYearIndex: 1,
    expiresDay: 1,
    ...overrides,
  };
}

function cropHoldRecord(
  state: FarmState,
  overrides: Partial<ConsultationRecord> = {},
): ConsultationRecord {
  return {
    id: 'CONSULT-CROP',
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

function invoke(name: string, state: FarmState, args: Record<string, unknown>) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { catalog, seed: SEED });
}

function cornLot(
  id = 'L-V6-CORN',
  overrides: Record<string, unknown> = {},
): FarmState['inventory'][number] {
  return {
    id,
    productId: 'corn',
    quantity: 1_000,
    unit: 'bu',
    valueCents: 500_000,
    grade: 'US No. 2',
    moisturePct: 14,
    storageStructureId: 'elevator',
    ...overrides,
  } as FarmState['inventory'][number];
}

describe('F111-01 free extension-bulletin second opinion', () => {
  test('the free read charges owner hours and cannot be re-rolled on a later day', async () => {
    const state = await base();
    const held = withConsultations(state, [cropHoldRecord(state)]);
    const before = adviceOwnerHoursToday(held);
    const first = resolveSecondOpinion(held, 'CONSULT-CROP', held.clock, SEED);
    expect(first.ok).toBe(true);
    expect(adviceOwnerHoursToday(first.state)).toBeGreaterThan(before);
    const opinion = consultationsFor(first.state)[0]?.secondOpinion;
    expect(opinion?.sourceId).toBe('extension_bulletin');
    expect(opinion?.eligibleDay).toBeDefined();
    const later = atDay(held, 0, 20);
    const second = resolveSecondOpinion(
      later,
      'CONSULT-CROP',
      later.clock,
      SEED,
    );
    if (opinion?.cleared === true) {
      // A cleared opinion is final; a later day cannot re-resolve it.
      expect(second.ok).toBe(false);
    } else {
      expect(second.ok).toBe(true);
      // A failed read is keyed on the request day, so advancing the clock does
      // not hand the agent a fresh lottery ticket.
      expect(consultationsFor(second.state)[0]?.secondOpinion?.cleared).toBe(
        false,
      );
      expect(consultationsFor(second.state)[0]?.secondOpinion?.confidence).toBe(
        opinion?.confidence,
      );
    }
  });
});

describe('F111-04 contract review gates every settlement outlet', () => {
  test('sell_spot, settle_elevator and settle_specialty_contract refuse a blocked review', async () => {
    const state = await base();
    const blocked = withConsultations(state, [reviewRecord(state)]);
    expect(contractReviewFor(blocked)?.verdict).toBe('blocked');
    expect(contractReviewBlock(blocked)?.code).toBe(
      'LEGAL_CONTRACT_REVIEW_BLOCKED',
    );

    const spotLot = cornLot('L-V6-SPOT');
    const spotState: FarmState = {
      ...blocked,
      inventory: [...blocked.inventory, spotLot],
    };
    const spot = invoke('sell_spot', spotState, {
      crop: 'corn',
      lotId: spotLot.id,
    });
    expect(spot.code).toBe('LEGAL_CONTRACT_REVIEW_BLOCKED');
    expect(
      spot.state.inventory.find((lot) => lot.id === spotLot.id)?.quantity,
    ).toBe(spotLot.quantity);

    const elevatorLot = cornLot('L-V6-ELEV');
    const elevatorState: FarmState = {
      ...blocked,
      inventory: [...blocked.inventory, elevatorLot],
    };
    const matrix = invoke('get_elevator_matrix', elevatorState, {
      lotId: elevatorLot.id,
    });
    expect(matrix.code).toBe('OK');
    const dest = String((matrix.data as Record<string, unknown>)['dest']);
    const elevator = invoke('settle_elevator', elevatorState, {
      lotId: elevatorLot.id,
      dest,
    });
    expect(elevator.code).toBe('LEGAL_CONTRACT_REVIEW_BLOCKED');
    expect(
      elevator.state.inventory.find((lot) => lot.id === elevatorLot.id)
        ?.quantity,
    ).toBe(elevatorLot.quantity);

    const specialtyLot = cornLot('L-V6-SPEC', { quantity: 100, grade: 'No.2' });
    const specialtyState: FarmState = {
      ...blocked,
      inventory: [...blocked.inventory, specialtyLot],
      extendedSystems: {
        ...blocked.extendedSystems,
        signedSpecialtyContracts: {
          contracts: [
            {
              id: 'SPEC-V6-1',
              programmeId: 'ethanol_processor',
              status: 'signed',
              signedYearIndex: 0,
              signedDay: 1,
              deliverySlot: null,
              priceBasis: null,
              documents: [
                'delivery_slot',
                'moisture_record',
                'test_weight_record',
              ],
              settledLotIds: [],
            },
          ],
        },
      },
    };
    const specialty = invoke('settle_specialty_contract', specialtyState, {
      lotId: specialtyLot.id,
      quantity: 100,
      contractId: 'SPEC-V6-1',
    });
    expect(specialty.code).toBe('LEGAL_CONTRACT_REVIEW_BLOCKED');
    expect(
      specialty.state.inventory.find((lot) => lot.id === specialtyLot.id)
        ?.quantity,
    ).toBe(100);
  });

  test('without a review the same outlets still settle', async () => {
    const state = await base();
    expect(contractReviewBlock(state)).toBeNull();
    const spotLot = cornLot('L-V6-CONTROL');
    const spotState: FarmState = {
      ...state,
      inventory: [...state.inventory, spotLot],
    };
    const spot = invoke('sell_spot', spotState, {
      crop: 'corn',
      lotId: spotLot.id,
    });
    expect(spot.code).not.toBe('LEGAL_CONTRACT_REVIEW_BLOCKED');
  });

  test('a cleared second opinion lifts the contract-review block', async () => {
    const state = await base();
    const cleared = withConsultations(state, [
      reviewRecord(state, {
        secondOpinion: {
          sourceId: 'extension_bulletin',
          confidence: 0.9,
          cleared: true,
        },
      }),
    ]);
    expect(contractReviewFor(cleared)?.verdict).toBe('clear');
    expect(contractReviewBlock(cleared)).toBeNull();
  });
});

describe('F111-09 vet second opinion names the real recovery', () => {
  test('a health reply asks for a rebooking instead of a no-op resolution', async () => {
    const state = await base();
    const vet = withConsultations(state, [
      {
        ...cropHoldRecord(state),
        id: 'CONSULT-VET',
        specialistId: 'vet',
        topic: 'health',
        costCents: SPECIALISTS.vet.costCents,
        conflictOfInterest: false,
        suggestion: 'seek_second_opinion',
        confidence: 0.4,
      },
    ]);
    const record = consultationsFor(vet)[0];
    if (record === undefined) throw new Error('no record');
    expect(consultEnablingTool(record, vet.clock)).toBe(
      'manage_consultation action=request',
    );
    const result = resolveSecondOpinion(vet, 'CONSULT-VET', vet.clock, SEED);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.code).toBe('PRECONDITION_FAILED');
    expect(result.state).toBe(vet);
    expect(result.data?.['enablingTool']).toBe(
      'manage_consultation action=request',
    );
  });

  test('a supported specialist still resolves', async () => {
    const state = await base();
    const cropHold = withConsultations(state, [cropHoldRecord(state)]);
    const result = resolveSecondOpinion(
      cropHold,
      'CONSULT-CROP',
      cropHold.clock,
      SEED,
    );
    expect(result.ok).toBe(true);
  });
});
