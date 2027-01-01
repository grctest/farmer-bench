/** Pollination contract timing readiness regressions (F-01..F-07). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  createApiarySystem,
  hiveMoveStress,
} from '../../../src/farmbench/engine/bees.ts';
import { PHASES } from '../../../src/farmbench/engine/clock.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import {
  createCropStand,
  gddForDay,
} from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { weatherForRunDay } from '../../../src/farmbench/engine/weather.ts';
import {
  manageApiaryContracts,
  nextPollinationOffer,
} from '../../../src/farmbench/tools/livestock/registry-apiary-contracts.ts';
import { manageBees } from '../../../src/farmbench/tools/livestock/registry-livestock.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-runner#Runner unit tests#pollination contract timing readiness]]
const catalog = await loadCatalogBundle();
const SEED = 'pollination-contract-timing-readiness';

type Offer = {
  readonly offerId: string;
  readonly yearIndex: number;
  readonly startDay: number;
  readonly endDay: number;
  readonly feeCentsPerHive: number;
  readonly maxHives: number;
  readonly fieldId?: string;
  readonly cropId?: string;
  readonly acres?: number;
  readonly requiredHives?: number;
  readonly requiredHivesPerAcre?: number;
  readonly coverageAtMaxHives?: number;
  readonly yieldDeltaPctAtFullCoverage?: number;
  readonly feeBasis?: string;
  readonly advisory?: string;
  readonly settlementRisk: string;
};

function stand(overrides: Record<string, unknown> = {}) {
  return {
    ...createCropStand({
      cropId: 'pumpkin',
      baseTempC: 10,
      gddTarget: 1100,
      plantingDay: 1,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 200,
      yieldUnit: 'bu',
      valuation: {
        kind: 'annual',
        referencePriceCentsPerUnit: 500,
        harvestCostCentsPerUnit: 100,
        expectedCutsPerYear: 1,
        standLifeYears: 1,
        establishmentCostCentsPerAcre: 0,
      },
    }),
    gddAccrued: 0,
    stage: 'vegetative' as const,
    ...overrides,
  };
}

function pumpkinState(day = 1, acres = 40) {
  const base = buildStartingState(catalog);
  const established = manageBees(
    base,
    { action: 'establish' },
    { catalog, seed: SEED },
  );
  const field = established.state.fields[0];
  if (field === undefined) throw new Error('missing field');
  const state: FarmState = {
    ...established.state,
    clock: {
      ...established.state.clock,
      yearIndex: 0,
      day,
      phase: 'night',
      ticks: (day - 1) * PHASES.length + 3,
    },
    fields: established.state.fields.map((candidate, index) =>
      index === 0 ? { ...candidate, acres, cropStand: stand() } : candidate,
    ),
  };
  return { state, fieldId: field.id };
}

function offersOf(state: FarmState, seed = SEED): Offer[] {
  const result = manageApiaryContracts(
    state,
    { action: 'offers' },
    { catalog, seed },
  );
  if (result.code !== 'OK') throw new Error('offers failed');
  return (result.data as { offers: Offer[] }).offers;
}

describe('pollination contract timing readiness', () => {
  test('F-02 offers publish a stable id while the projected window moves', () => {
    const { state, fieldId } = pumpkinState(1);
    const day1 = offersOf(state)[0];
    expect(day1?.offerId).toBe(`POLL-0-${fieldId}`);
    const moved: FarmState = {
      ...state,
      clock: { ...state.clock, day: 40 },
      fields: state.fields.map((field, index) =>
        index === 0
          ? {
              ...field,
              cropStand: { ...field.cropStand!, gddAccrued: 400 },
            }
          : field,
      ),
    };
    const day40 = offersOf(moved)[0];
    expect(day40?.offerId).toBe(day1?.offerId);
    expect(day40?.startDay).not.toBe(day1?.startDay);
    expect(nextPollinationOffer(state, { catalog, seed: SEED })?.offerId).toBe(
      day1?.offerId,
    );
  });

  test('F-04 offer window walks the seasonal GDD series instead of today rate', () => {
    const { state } = pumpkinState(1);
    const offer = offersOf(state)[0];
    const cropStand = state.fields[0]?.cropStand;
    if (cropStand === undefined) throw new Error('missing stand');
    let accrued = cropStand.gddAccrued;
    let day = state.clock.day;
    while (accrued < cropStand.gddTarget * 0.5 && day < 365) {
      day += 1;
      const weather = weatherForRunDay({
        seed: SEED,
        ...(state.climate === undefined ? {} : { climate: state.climate }),
        yearIndex: 0,
        day,
      });
      accrued += gddForDay(
        cropStand.baseTempC,
        weather.tMinC,
        weather.tMaxC,
        cropStand.upperTempC ?? Number.POSITIVE_INFINITY,
      );
    }
    expect(offer?.startDay).toBe(day);
  });

  test('F-05 a vernalization-held stand is not treated as flowering', () => {
    const { state, fieldId } = pumpkinState(1);
    const held: FarmState = {
      ...state,
      fields: state.fields.map((field, index) =>
        index === 0
          ? {
              ...field,
              cropStand: {
                ...field.cropStand!,
                vernalizationIncluded: true,
                vernalizationHours: 0,
                gddAccrued: 60,
                gddTarget: 100,
                stage: 'vegetative' as const,
              },
            }
          : field,
      ),
    };
    const offer = offersOf(held)[0];
    expect(offer?.settlementRisk).toBe('projected bloom from vegetative');
    const withContract: FarmState = {
      ...held,
      clock: {
        ...held.clock,
        day: 100,
        phase: 'night',
        ticks: 99 * PHASES.length + 3,
      },
      apiarySeams: [{ colonyId: 'B-001', fieldId }],
      apiaryContracts: [
        {
          id: 'POLL-HELD',
          yearIndex: 0,
          startDay: 100,
          endDay: 101,
          feeCentsPerHive: 10_000,
          colonyIds: ['B-001'],
          acceptedYearIndex: 0,
          acceptedDay: 1,
          status: 'accepted' as const,
        },
      ],
    };
    const run = createApiarySystem(catalog.apiary).run(withContract, {
      completedClock: {
        yearIndex: 0,
        day: 100,
        phase: 'night',
        ticks: 99 * PHASES.length + 3,
      },
      seed: SEED,
    }) as FarmState;
    expect(run.apiaryContracts?.[0]?.bloomOverlapDays ?? 0).toBe(0);
  });

  test('F-01 accepting onto a new field applies hive-move stress without a plan', () => {
    const { state, fieldId } = pumpkinState(30);
    const offer = offersOf(state)[0];
    const accepted = manageApiaryContracts(
      state,
      {
        action: 'accept_contract',
        offerId: offer?.offerId ?? '',
        hiveCount: 1,
        fieldId,
      },
      { catalog, seed: SEED },
    );
    expect(accepted.code).toBe('OK');
    const expected = hiveMoveStress({
      planned: false,
      phase: state.clock.phase,
    });
    const colonyBefore = state.apiary.find(
      (entry) => entry.colony.id === 'B-001',
    );
    const colony = accepted.state.apiary.find(
      (entry) => entry.colony.id === 'B-001',
    );
    expect(colony?.colony.healthPct).toBe(
      (colonyBefore?.colony.healthPct ?? 0) - expected.healthLoss,
    );
    expect(
      accepted.state.notices.some(
        (notice) => notice.code === 'HIVE_MOVE_STRESS',
      ),
    ).toBe(true);
    expect(() => assertStateInvariants(accepted.state)).not.toThrow();
  });

  test('F-03 a field-less offer accepted without a field is the paid rent-out path', () => {
    const base = buildStartingState(catalog);
    const established = manageBees(
      base,
      { action: 'establish' },
      { catalog, seed: SEED },
    );
    const state: FarmState = {
      ...established.state,
      fields: established.state.fields.map((field) => {
        const { cropStand: _cleared, ...withoutStand } = field;
        return withoutStand;
      }),
    };
    const offer = offersOf(state)[0];
    expect(offer?.offerId).toBe('POLL-0');
    const cashBefore = accountBalanceCents(state.ledger, 'cash');
    const incomeBefore = accountBalanceCents(state.ledger, 'custom_work');
    const accepted = manageApiaryContracts(
      state,
      {
        action: 'accept_contract',
        offerId: offer?.offerId ?? '',
        hiveCount: 1,
      },
      { catalog, seed: SEED },
    );
    expect(accepted.code).toBe('OK');
    const contract = accepted.state.apiaryContracts?.[0];
    expect(contract?.direction).toBe('rent-out');
    expect(contract?.feePosted).toBe(true);
    expect(contract?.feeDepositCents).toBeGreaterThan(0);
    expect(accountBalanceCents(accepted.state.ledger, 'cash')).toBe(
      cashBefore + (contract?.feeDepositCents ?? 0),
    );
    expect(accountBalanceCents(accepted.state.ledger, 'custom_work')).toBe(
      incomeBefore + (contract?.feeDepositCents ?? 0),
    );
    expect(() => assertStateInvariants(accepted.state)).not.toThrow();
  });

  test('F-03 a field-less rent-out contract settles delivery cash into custom_work', () => {
    const base = buildStartingState(catalog);
    const established = manageBees(
      base,
      { action: 'establish' },
      { catalog, seed: SEED },
    );
    const state: FarmState = {
      ...established.state,
      fields: established.state.fields.map((field) => {
        const { cropStand: _cleared, ...withoutStand } = field;
        return withoutStand;
      }),
    };
    const offer = offersOf(state)[0];
    const accepted = manageApiaryContracts(
      state,
      {
        action: 'accept_contract',
        offerId: offer?.offerId ?? '',
        hiveCount: 1,
      },
      { catalog, seed: SEED },
    );
    expect(accepted.code).toBe('OK');
    const contract = accepted.state.apiaryContracts?.[0];
    if (contract === undefined) throw new Error('missing contract');
    const cashBefore = accountBalanceCents(accepted.state.ledger, 'cash');
    const incomeBefore = accountBalanceCents(
      accepted.state.ledger,
      'custom_work',
    );
    const settled = createApiarySystem(catalog.apiary).run(accepted.state, {
      completedClock: {
        ...accepted.state.clock,
        day: contract.endDay,
        phase: 'night',
      },
      seed: SEED,
    }) as FarmState;
    const settledContract = settled.apiaryContracts?.[0];
    expect(settledContract?.status).toBe('settled');
    expect(settledContract?.settlementKind).toBe('delivery');
    expect(settledContract?.fulfilledColonies).toBe(1);
    const payable =
      (settledContract?.settlementCents ?? 0) -
      (settledContract?.depositAppliedCents ?? 0);
    expect(payable).toBeGreaterThan(0);
    expect(accountBalanceCents(settled.ledger, 'custom_work')).toBe(
      incomeBefore + payable,
    );
    expect(accountBalanceCents(settled.ledger, 'cash')).toBe(
      cashBefore + payable,
    );
    expect(() => assertStateInvariants(settled)).not.toThrow();
  });

  test('F-06 offers publish the fee ceiling, coverage and yield breakdown', () => {
    const { state } = pumpkinState(1, 40);
    const offer = offersOf(state)[0];
    expect(offer?.requiredHives).toBe(40);
    expect(offer?.requiredHivesPerAcre).toBe(1);
    expect(offer?.coverageAtMaxHives).toBe(0.025);
    expect(offer?.yieldDeltaPctAtFullCoverage).toBe(15);
    expect(offer?.feeBasis).toContain('ceiling');
    expect(offer?.advisory).toContain('re-check');
  });

  test('acceptance with partial coverage files a coverage-shortfall notice', () => {
    const { state, fieldId } = pumpkinState(30, 40);
    const offer = offersOf(state)[0];
    const accepted = manageApiaryContracts(
      state,
      {
        action: 'accept_contract',
        offerId: offer?.offerId ?? '',
        hiveCount: 1,
        fieldId,
      },
      { catalog, seed: SEED },
    );
    expect(accepted.code).toBe('OK');
    expect(
      accepted.state.notices.some(
        (notice) => notice.code === 'POLLINATION_COVERAGE_SHORTFALL',
      ),
    ).toBe(true);
  });

  test('F-07 a closing window with no overlap emits an at-risk notice', () => {
    const { state, fieldId } = pumpkinState(97);
    const contractState: FarmState = {
      ...state,
      fields: state.fields.map((field, index) =>
        index === 0
          ? { ...field, cropStand: { ...field.cropStand!, gddAccrued: 5 } }
          : field,
      ),
      apiarySeams: [{ colonyId: 'B-001', fieldId }],
      apiaryContracts: [
        {
          id: 'POLL-AT-RISK',
          yearIndex: 0,
          startDay: 50,
          endDay: 100,
          feeCentsPerHive: 10_000,
          colonyIds: ['B-001'],
          acceptedYearIndex: 0,
          acceptedDay: 1,
          status: 'accepted' as const,
        },
      ],
    };
    const run = createApiarySystem(catalog.apiary).run(contractState, {
      completedClock: {
        yearIndex: 0,
        day: 97,
        phase: 'night',
        ticks: 96 * PHASES.length + 3,
      },
      seed: SEED,
    }) as FarmState;
    expect(
      run.notices.some(
        (notice) => notice.code === 'POLLINATION_OVERLAP_AT_RISK',
      ),
    ).toBe(true);
  });

  test('get_field_status publishes pollination planning before flowering', () => {
    const { state, fieldId } = pumpkinState(1);
    const tool = findTool('get_field_status');
    if (tool === undefined) throw new Error('missing get_field_status');
    const result = tool.invoke(state, {}, { catalog, seed: SEED });
    expect(result.code).toBe('OK');
    const rows = (
      result.data as {
        fields: {
          fieldId?: string;
          pollinationPlanning?: {
            predictedFloweringDay?: number | null;
            enablingTool?: string;
          };
        }[];
      }
    ).fields;
    const row = rows.find((candidate) => candidate.fieldId === fieldId);
    expect(row?.pollinationPlanning?.enablingTool).toBe('manage_bees');
    expect(
      row?.pollinationPlanning?.predictedFloweringDay ?? 0,
    ).toBeGreaterThan(0);
  });
});
