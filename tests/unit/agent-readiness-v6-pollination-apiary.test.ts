/** Agent-readiness v6 pollination-service apiary remediation regressions (PS-01..PS-06). */
import { describe, expect, test } from 'bun:test';
import type { ApiaryPollinationContract } from '../../src/farmbench/engine/bees.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';

// Dynamic imports keep the workspace modules in a cycle-safe evaluation order:
// the registry barrel warms the engine graph before the apiary-only modules.
const { manageBees } = await import(
  '../../src/farmbench/tools/livestock/registry-livestock.ts'
);
const { loadCatalogBundle } = await import(
  '../../src/farmbench/catalog/loader.ts'
);
const { createApiarySystem } = await import(
  '../../src/farmbench/engine/bees.ts'
);
const { buildStartingState } = await import(
  '../../src/farmbench/engine/scenario.ts'
);
const { assertStateInvariants } = await import(
  '../../src/farmbench/engine/state/invariants.ts'
);
const { runLifecycleDriver } = await import(
  '../../src/farmbench/runner/lifecycle-drivers.ts'
);
const { SCENARIOS } = await import(
  '../../src/farmbench/runner/scenario-library.ts'
);
const { manageApiaryContracts } = await import(
  '../../src/farmbench/tools/livestock/registry-apiary-contracts.ts'
);
const { manageBeesPlace, manageBeesReposition } = await import(
  '../../src/farmbench/tools/livestock/registry-livestock-bees-actions.ts'
);

const catalog = await loadCatalogBundle();
const context = { catalog };

function establishedState(colonies = 1): FarmState {
  let state = buildStartingState(catalog);
  for (let index = 0; index < colonies; index += 1) {
    const established = manageBees(state, { action: 'establish' }, context);
    if (established.code !== 'OK') throw new Error('establish failed');
    state = established.state;
  }
  return state;
}

function floweringField(
  state: FarmState,
  id: string,
  cropId = 'pumpkin',
): FarmState['fields'][number] {
  const base = state.fields[0];
  if (base === undefined) throw new Error('starting field missing');
  return {
    ...base,
    id,
    cropStand: {
      ...(base.cropStand ?? {}),
      cropId,
      stage: 'flowering',
      gddAccrued: 0,
      gddTarget: 1000,
      baseTempC: 10,
    } as NonNullable<FarmState['fields'][number]['cropStand']>,
  };
}

function withFloweringField(state: FarmState): FarmState {
  return {
    ...state,
    clock: { ...state.clock, day: 1 },
    fields: [floweringField(state, state.fields[0]?.id ?? 'F-001')],
  };
}

function contractState(
  overrides: Partial<ApiaryPollinationContract> = {},
): ApiaryPollinationContract {
  return {
    id: 'POLL-TEST',
    yearIndex: 0,
    startDay: 60,
    endDay: 240,
    feeCentsPerHive: 7_750,
    colonyIds: ['B-001'],
    acceptedYearIndex: 0,
    acceptedDay: 1,
    status: 'accepted',
    direction: 'internal',
    fieldId: 'F-001',
    ...overrides,
  } as ApiaryPollinationContract;
}

describe('pollination-service apiary v6 remediation', () => {
  test('PS-01: calendar fallback cannot bind a bare or non-pollinated field', () => {
    const state = establishedState();
    const bare = manageApiaryContracts(
      state,
      {
        action: 'accept_contract',
        offerId: 'POLL-0',
        hiveCount: 1,
        fieldId: 'F-001',
      },
      context,
    );
    expect(bare.code).toBe('PRECONDITION_FAILED');
    expect(bare.state).toBe(state);
    expect(bare.state.apiaryContracts ?? []).toEqual([]);

    const corn = {
      ...state,
      fields: [
        floweringField(state, 'F-001', 'corn'),
        ...state.fields.slice(1),
      ],
    };
    const cornBound = manageApiaryContracts(
      corn,
      {
        action: 'accept_contract',
        offerId: 'POLL-0',
        hiveCount: 1,
        fieldId: 'F-001',
      },
      context,
    );
    expect(cornBound.code).toBe('PRECONDITION_FAILED');

    const flowering = withFloweringField(state);
    const accepted = manageApiaryContracts(
      flowering,
      {
        action: 'accept_contract',
        offerId: 'POLL-0',
        hiveCount: 1,
        fieldId: 'F-001',
      },
      context,
    );
    expect(accepted.code).toBe('OK');
    expect(accepted.state.apiaryContracts?.[0]).toMatchObject({
      fieldId: 'F-001',
      direction: 'internal',
    });
  });

  test('PS-02: field-less offer accepts as paid rent-out and settles', () => {
    const state = establishedState();
    const accepted = manageApiaryContracts(
      state,
      { action: 'accept_contract', offerId: 'POLL-0', hiveCount: 1 },
      context,
    );
    expect(accepted.code).toBe('OK');
    const contract = accepted.state.apiaryContracts?.[0];
    expect(contract).toMatchObject({ direction: 'rent-out', feePosted: true });
    expect(accepted.state.finance.cashCents).toBeGreaterThan(
      state.finance.cashCents,
    );
    const settled = createApiarySystem(catalog.apiary).run(accepted.state, {
      completedClock: {
        ...accepted.state.clock,
        day: contract?.endDay ?? 240,
        phase: 'night',
      },
      seed: 'pollination-v6',
    }) as FarmState;
    expect(settled.apiaryContracts?.[0]?.status).toBe('settled');
    expect(() => assertStateInvariants(settled)).not.toThrow();
  });

  test('PS-03: an accepted contract reserves its colonies across years and preserves the seam', () => {
    const base = establishedState(2);
    const field = base.fields[0]?.id ?? 'F-001';
    const state = withFloweringField(base);
    const offers = manageApiaryContracts(state, { action: 'offers' }, context);
    const listed = (
      offers.data as {
        offers: { offerId: string; fieldId?: string; maxHives: number }[];
      }
    ).offers;
    const fieldOffer = listed.find((offer) => offer.fieldId === field);
    expect(fieldOffer?.maxHives).toBe(2);
    const first = manageApiaryContracts(
      state,
      {
        action: 'accept_contract',
        offerId: fieldOffer?.offerId ?? '',
        hiveCount: 1,
        fieldId: field,
      },
      context,
    );
    expect(first.code).toBe('OK');
    const firstContract = first.state.apiaryContracts?.[0];
    expect(firstContract?.colonyIds).toEqual(['B-001']);
    const seamAfterFirst = first.state.apiarySeams?.find(
      (seam) => seam.colonyId === 'B-001',
    );
    expect(seamAfterFirst?.fieldId).toBe(field);

    // The next-year offer must not reuse the reserved colony: maxHives is the
    // unreserved remainder, not the whole apiary.
    const nextOffers = manageApiaryContracts(
      first.state,
      { action: 'offers' },
      context,
    );
    const next = (
      nextOffers.data as {
        offers: {
          offerId: string;
          yearIndex: number;
          maxHives: number;
          fieldId?: string;
        }[];
      }
    ).offers.find((offer) => offer.yearIndex === 1);
    expect(next?.maxHives).toBe(1);
    const over = manageApiaryContracts(
      first.state,
      { action: 'accept_contract', offerId: next?.offerId ?? '', hiveCount: 2 },
      context,
    );
    expect(over.code).toBe('OVER_CAPACITY');
    const second = manageApiaryContracts(
      first.state,
      { action: 'accept_contract', offerId: next?.offerId ?? '', hiveCount: 1 },
      context,
    );
    expect(second.code).toBe('OK');
    expect(second.state.apiaryContracts?.map((c) => c.id)).toContain(
      next?.offerId ?? '',
    );
    const secondContract = second.state.apiaryContracts?.find(
      (candidate) => candidate.id === next?.offerId,
    );
    expect(secondContract?.colonyIds).toEqual(['B-002']);
    expect(
      second.state.apiarySeams?.find((seam) => seam.colonyId === 'B-001')
        ?.fieldId,
    ).toBe(field);
  });

  test('PS-04: reposition cannot rebind a reserved colony to another field', () => {
    const base = establishedState();
    const fieldId = base.fields[0]?.id ?? 'F-001';
    const otherField = {
      ...(base.fields[0] as FarmState['fields'][number]),
      id: 'F-002',
    };
    const state: FarmState = {
      ...base,
      fields: [...base.fields, otherField],
      apiaryContracts: [contractState({ fieldId })],
      apiarySeams: [{ colonyId: 'B-001', fieldId }],
    };
    const moved = manageBeesReposition(
      state,
      {
        action: 'reposition',
        colonyId: 'B-001',
        site: 'near_bloom',
        fieldId: 'F-002',
        standPlanId: 'PLAN-1',
      },
      context,
    );
    expect(moved.code).toBe('CONTRACT_REVIEW_REQUIRED');
    expect(moved.state).toBe(state);
    expect(
      moved.state.apiarySeams?.find((seam) => seam.colonyId === 'B-001')
        ?.fieldId,
    ).toBe(fieldId);

    const sameField = manageBeesReposition(
      state,
      {
        action: 'reposition',
        colonyId: 'B-001',
        site: 'near_bloom',
        fieldId,
        standPlanId: 'PLAN-1',
      },
      context,
    );
    expect(sameField.code).not.toBe('CONTRACT_REVIEW_REQUIRED');
  });

  test('PS-04: place cannot bind a field-less rent-out colony to a field', () => {
    const base = establishedState();
    const state: FarmState = {
      ...base,
      apiaryContracts: [
        contractState({ fieldId: undefined, direction: 'rent-out' }),
      ],
    };
    const placed = manageBeesPlace(
      state,
      {
        colonyId: 'B-001',
        site: 'near_bloom',
        fieldId: 'F-001',
        standPlanId: 'PLAN-1',
      },
      context,
    );
    expect(placed.code).toBe('CONTRACT_REVIEW_REQUIRED');
    expect(placed.state).toBe(state);
  });

  test('PS-06: invariant enforces year uniqueness, field binding and direction', () => {
    const base = establishedState(2);
    const valid = {
      ...base,
      apiaryContracts: [contractState()],
    };
    expect(() => assertStateInvariants(valid)).not.toThrow();

    const unknownField = {
      ...base,
      apiaryContracts: [contractState({ fieldId: 'F-999' })],
    };
    expect(() => assertStateInvariants(unknownField)).toThrow(TypeError);

    const badDirection = {
      ...base,
      apiaryContracts: [
        contractState({ direction: 'rent-out', fieldId: 'F-001' }),
      ],
    };
    expect(() => assertStateInvariants(badDirection)).toThrow(/direction/);

    const internalWithoutField = {
      ...base,
      apiaryContracts: [
        contractState({ direction: 'internal', fieldId: undefined }),
      ],
    };
    expect(() => assertStateInvariants(internalWithoutField)).toThrow(
      /direction/,
    );

    const twoAccepted = {
      ...base,
      apiaryContracts: [
        contractState(),
        contractState({
          id: 'POLL-SECOND',
          colonyIds: ['B-002'],
        }),
      ],
    };
    expect(() => assertStateInvariants(twoAccepted)).toThrow(
      /more than one accepted pollination contract/,
    );
  });

  test('PS-05: the apiary contract scenario exercises offer, accept and settlement', async () => {
    const scenario = SCENARIOS.find(
      (candidate) => candidate.id === 'apiary-contract-year',
    );
    expect(scenario).toMatchObject({
      driverId: 'apiary_season_loop',
      days: 365,
    });
    const drive = await runLifecycleDriver(
      'apiary_season_loop',
      'scenario-apiary-contract',
      5,
    );
    expect(drive.outcome).toBe('completed');
    expect(drive.choresRejected).toBe(0);
    expect(drive.apiaryContracts?.[0]).toMatchObject({
      status: 'accepted',
      direction: 'rent-out',
    });
    // The accepted contract settles at the window-end Night.
    const base = establishedState();
    const accepted = manageApiaryContracts(
      base,
      { action: 'accept_contract', offerId: 'POLL-0', hiveCount: 1 },
      context,
    );
    expect(accepted.code).toBe('OK');
    const contract = accepted.state.apiaryContracts?.[0];
    const settled = createApiarySystem(catalog.apiary).run(accepted.state, {
      completedClock: {
        ...accepted.state.clock,
        day: contract?.endDay ?? 240,
        phase: 'night',
      },
      seed: 'scenario-apiary-contract',
    }) as FarmState;
    expect(settled.apiaryContracts?.[0]?.status).toBe('settled');
    expect(() => assertStateInvariants(settled)).not.toThrow();
  }, 180_000);
});
