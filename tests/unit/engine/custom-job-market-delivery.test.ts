/**
 * CH-01: a custom job pays only after the promised field work is reachable and
 * recorded. The accept path must never increase cash from a bare work-order
 * shell with no crop effect, an exhausted contractor pool, or a repeated accept.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  acceptCustomJob,
  publishedCustomJobOffers,
} from '../../../src/farmbench/engine/custom-job-market.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { getCounterpartyReputation } from '../../../src/farmbench/engine/reputation.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

// @lat: [[unit-engine#Engine unit tests#custom-job market delivery]]
const catalog = await loadCatalogBundle();
const SEED = 'ch01-custom-job-delivery';

function matureCornState(): FarmState {
  const base = buildStartingState(catalog);
  const field = base.fields[0];
  if (field === undefined) throw new Error('missing starting field');
  const stand = {
    ...createCropStand({
      cropId: 'corn',
      baseTempC: 10,
      gddTarget: 1000,
      plantingDay: 60,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 150,
      yieldUnit: 'bu',
    }),
    stage: 'mature' as const,
  };
  return {
    ...base,
    fields: base.fields.map((candidate) =>
      candidate.id === field.id ? { ...candidate, cropStand: stand } : candidate,
    ),
  };
}

function accept(state: FarmState, offerId: string) {
  return acceptCustomJob(state, offerId, {
    seed: SEED,
    crops: catalog.crops,
    grainHandling: catalog.grainHandling,
  });
}

function harvestOfferId(state: FarmState): string {
  const offer = publishedCustomJobOffers(state).find(
    (candidate) => candidate.service === 'custom_harvest',
  );
  if (offer === undefined) throw new Error('no harvest offer published');
  return offer.offerId;
}

/** A completed harvest order that a posted offer can name as its evidence. */
function completedOrder(base: FarmState, id: string) {
  const field = base.fields[0];
  if (field === undefined) throw new Error('missing starting field');
  return {
    id,
    operation: 'harvest' as const,
    fieldId: field.id,
    acres: field.acres,
    machineId: null,
    operatorId: null,
    priority: 0,
    createdTick: base.clock.ticks,
    dueDay: null,
    status: 'complete' as const,
    progressPct: 100,
    totalDistanceKm: 0,
    remainingDistanceKm: 0,
    areaRateAcH: 0,
    startedTick: base.clock.ticks,
    lastProgressTick: base.clock.ticks,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
  };
}

describe('CH-01 custom job pays only for reachable delivery', () => {
  test('a clean neighbour harvest records a completed order and cuts the stand', () => {
    const state = matureCornState();
    const fieldId = state.fields[0]?.id ?? '';
    const cashBefore = state.finance.cashCents;
    const customWorkBefore = accountBalanceCents(state.ledger, 'custom_work');
    const offerId = harvestOfferId(state);
    const accepted = accept(state, offerId);
    expect(accepted.code).toBe('OK');
    const data = accepted.data as {
      workOrderId: string;
      revenueCents: number;
      netCents: number;
      crewCostCents?: number;
    };
    const order = accepted.state.workOrders.find(
      (candidate) => candidate.id === data.workOrderId,
    );
    expect(order?.status).toBe('complete');
    expect(order?.operation).toBe('harvest');
    expect(
      accepted.state.fields.find((field) => field.id === fieldId)?.cropStand,
    ).toBeUndefined();
    expect(accountBalanceCents(accepted.state.ledger, 'custom_work')).toBe(
      customWorkBefore + data.revenueCents,
    );
    const jobPosting = accepted.state.ledger.postings.find(
      (posting) => posting.onceKey === `custom_job:${offerId}`,
    );
    expect(jobPosting).toBeDefined();
    expect(
      jobPosting?.entries.find((entry) => entry.accountId === 'custom_work'),
    ).toMatchObject({ direction: 'credit', amountCents: data.revenueCents });
    const crewPostings = accepted.state.ledger.postings.filter((posting) =>
      posting.onceKey?.startsWith(`custom_job_crew:${offerId}`),
    );
    expect(crewPostings.length).toBe(1);
    expect(
      crewPostings[0]?.entries.find((entry) => entry.accountId === 'cash'),
    ).toMatchObject({
      direction: 'credit',
      amountCents: data.crewCostCents ?? 0,
    });
    // The harvest completion also posts the real field costs, so cash only
    // falls by no more than the crew cost after the job revenue.
    expect(accepted.state.finance.cashCents).toBeLessThanOrEqual(
      cashBefore + data.netCents - (data.crewCostCents ?? 0),
    );
    assertStateInvariants(accepted.state);
  });

  test('no standing crop means no harvest delivery and no cash', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing starting field');
    const bare: FarmState = {
      ...base,
      fields: base.fields.map((candidate) => {
        const { cropStand: _stand, ...rest } = candidate;
        return rest;
      }),
    };
    const cashBefore = bare.finance.cashCents;
    const refused = accept(bare, harvestOfferId(bare));
    expect(refused.code).not.toBe('OK');
    expect(refused.state.finance.cashCents).toBe(cashBefore);
  });

  test('an exhausted contractor pool refuses without cash movement', () => {
    const state = matureCornState();
    const weekIndex = Math.floor((state.clock.day - 1) / 7);
    const exhausted: FarmState = {
      ...state,
      programsState: {
        applications: state.programsState?.applications ?? [],
        funds: {
          ...(state.programsState?.funds ?? {}),
          [`custom_job_crew:${state.clock.yearIndex}:${weekIndex}:combine_harvest`]:
            100_000,
        },
      },
    };
    const cashBefore = exhausted.finance.cashCents;
    const refused = accept(exhausted, harvestOfferId(exhausted));
    expect(refused.code).toBe('CONTRACTOR_UNAVAILABLE');
    expect(refused.state.finance.cashCents).toBe(cashBefore);
    expect(refused.state.workOrders.length).toBe(
      exhausted.workOrders.length,
    );
  });

  test('accepting the same offer twice does not pay twice', () => {
    const first = accept(matureCornState(), harvestOfferId(matureCornState()));
    expect(first.code).toBe('OK');
    const cashAfter = first.state.finance.cashCents;
    const repeated = accept(first.state, harvestOfferId(first.state));
    expect(repeated.code).toBe('ALREADY_ACCEPTED');
    expect(repeated.state.finance.cashCents).toBe(cashAfter);
  });

  test('the shared season cap truncates a repeat accept to zero', () => {
    const base = buildStartingState(catalog);
    const phase = base.clock.phase === 'night' ? 'evening' : base.clock.phase;
    const order = completedOrder(base, 'WO-CUSTOM-CAP');
    const state: FarmState = {
      ...base,
      workOrders: [...base.workOrders, order as (typeof base.workOrders)[number]],
      programsState: {
        applications: [
          'custom_offer:JOB-CAP-1:10000:1:0',
          'custom_offer:JOB-CAP-2:10000:1:0',
        ],
        funds: {},
      },
      extendedSystems: {
        ...base.extendedSystems,
        ancillary: {
          incomeCents: 3_999_000,
          capYearIndex: base.clock.yearIndex,
          capDay: base.clock.day,
          capPhase: phase,
          recordedThisPhaseCents: 0,
        },
      },
    };
    const first = acceptCustomJob(state, 'JOB-CAP-1', {
      workOrderId: order.id,
    });
    expect(first.code).toBe('OK');
    expect((first.data as { revenueCents: number }).revenueCents).toBe(1_000);
    expect(first.state.extendedSystems?.ancillary?.incomeCents).toBe(4_000_000);
    const second = acceptCustomJob(first.state, 'JOB-CAP-2', {
      workOrderId: order.id,
    });
    expect(second.code).toBe('OK');
    expect((second.data as { revenueCents: number }).revenueCents).toBe(0);
    expect(second.state.extendedSystems?.ancillary?.incomeCents).toBe(
      4_000_000,
    );
  });

  test('a late job posts its liability once, not a second cash debit', () => {
    const base = buildStartingState(catalog);
    const order = completedOrder(base, 'WO-CUSTOM-LATE');
    const state: FarmState = {
      ...base,
      workOrders: [
        ...base.workOrders,
        order as (typeof base.workOrders)[number],
      ],
      programsState: {
        applications: ['custom_offer:neighbour-hansen:5000:2:0'],
        funds: {},
      },
    };
    const cashBefore = accountBalanceCents(state.ledger, 'cash');
    const accepted = acceptCustomJob(state, 'neighbour-hansen', {
      workOrderId: order.id,
      daysLate: 2,
    });
    expect(accepted.code).toBe('OK');
    const data = accepted.data as {
      revenueCents: number;
      liabilityCents: number;
      netCents: number;
    };
    expect(data.liabilityCents).toBeGreaterThan(0);
    expect(data.netCents).toBe(data.revenueCents - data.liabilityCents);
    // One cash leg: the liability is a losses debit, never a second cash credit.
    expect(accountBalanceCents(accepted.state.ledger, 'cash')).toBe(
      cashBefore + data.netCents,
    );
  });

  test('a zero-revenue accept cannot farm contractor reputation', () => {
    const base = buildStartingState(catalog);
    const order = completedOrder(base, 'WO-CUSTOM-ZERO');
    const phase = base.clock.phase === 'night' ? 'evening' : base.clock.phase;
    const state: FarmState = {
      ...base,
      workOrders: [
        ...base.workOrders,
        order as (typeof base.workOrders)[number],
      ],
      programsState: {
        applications: ['custom_offer:neighbour-hansen:10000:1:0'],
        funds: {},
      },
      extendedSystems: {
        ...base.extendedSystems,
        ancillary: {
          incomeCents: 4_000_000,
          capYearIndex: base.clock.yearIndex,
          capDay: base.clock.day,
          capPhase: phase,
          recordedThisPhaseCents: 0,
        },
      },
    };
    const before = getCounterpartyReputation(state, 'contractor').score;
    const accepted = acceptCustomJob(state, 'neighbour-hansen', {
      workOrderId: order.id,
    });
    expect(accepted.code).toBe('OK');
    expect((accepted.data as { revenueCents: number }).revenueCents).toBe(0);
    expect(
      getCounterpartyReputation(accepted.state, 'contractor').score,
    ).toBe(before);
  });

  test('a new week is a second offer cycle and an old deadline stays fixed', () => {
    const base = buildStartingState(catalog);
    const week0 = publishedCustomJobOffers(base);
    const harvest0 = week0.find(
      (candidate) => candidate.service === 'custom_harvest',
    );
    if (harvest0 === undefined) throw new Error('no week-0 harvest offer');
    expect(harvest0.deadlineDay).toBe(7);
    expect(harvest0.deadlineYearIndex).toBe(0);

    const later: FarmState = {
      ...base,
      clock: { ...base.clock, day: 9 },
    };
    const week1 = publishedCustomJobOffers(later);
    // The previous week's offer is still open with its own fixed deadline...
    const stale = week1.find(
      (candidate) => candidate.offerId === harvest0.offerId,
    );
    expect(stale?.deadlineDay).toBe(7);
    // ...and the current week publishes a fresh cycle under a new id.
    expect(
      week1.some(
        (candidate) =>
          candidate.source === 'neighbour' && candidate.offerId.endsWith(':1'),
      ),
    ).toBe(true);
    expect(
      week1.find((candidate) => candidate.offerId.endsWith(':1'))?.deadlineDay,
    ).toBe(14);

    const field = later.fields[0];
    if (field === undefined) throw new Error('missing starting field');
    const stand = matureCornState().fields[0]?.cropStand;
    if (stand === undefined) throw new Error('missing mature stand');
    const standing: FarmState = {
      ...later,
      fields: later.fields.map((candidate) =>
        candidate.id === field.id
          ? { ...candidate, cropStand: stand }
          : candidate,
      ),
    };
    const accepted = acceptCustomJob(standing, harvest0.offerId, {
      seed: SEED,
      crops: catalog.crops,
      grainHandling: catalog.grainHandling,
    });
    expect(accepted.code).toBe('OK');
    // Two days past the fixed week-0 deadline, with no caller daysLate.
    expect((accepted.data as { daysLate: number }).daysLate).toBe(2);
  });
});
