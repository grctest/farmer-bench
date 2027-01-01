/**
 * CH-01: a custom job pays only after the promised field work is reachable and
 * recorded. The accept path must never increase cash from a bare work-order
 * shell with no crop effect, an exhausted contractor pool, or a repeated accept.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import {
  acceptCustomJob,
  publishedCustomJobOffers,
} from '../../../src/farmbench/engine/custom-job-market.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import { getCounterpartyReputation } from '../../../src/farmbench/engine/reputation.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

// @lat: [[unit-engine#Engine unit tests#custom-job market delivery]]
const catalog = await loadCatalogBundle();
const SEED = 'ch01-custom-job-delivery';

function accept(state: FarmState, offerId: string) {
  return acceptCustomJob(state, offerId, {
    seed: SEED,
    crops: catalog.crops,
    grainHandling: catalog.grainHandling,
    equipment: catalog.equipment.machines,
  });
}

function harvestOfferId(state: FarmState): string {
  const offer = publishedCustomJobOffers(state).find(
    (candidate) => candidate.service === 'custom_harvest',
  );
  if (offer === undefined) throw new Error('no harvest offer published');
  return offer.offerId;
}

/** A completed, machine-bound harvest order a posted offer can name as evidence. */
function completedOrder(base: FarmState, id: string) {
  const field = base.fields[0];
  if (field === undefined) throw new Error('missing starting field');
  return {
    id,
    operation: 'harvest' as const,
    fieldId: field.id,
    acres: field.acres,
    machineId: 'CONTRACTOR',
    operatorId: 'CONTRACTOR',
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
    effectData: { kind: 'harvest_crop' as const, cropId: 'corn' },
  };
}

describe('CH-01 custom job pays only for reachable delivery', () => {
  test('a clean neighbour harvest records a completed order on the neighbour site, not operator land', () => {
    const state = buildStartingState(catalog);
    const cashBefore = state.finance.cashCents;
    const customWorkBefore = accountBalanceCents(state.ledger, 'custom_work');
    const offerId = harvestOfferId(state);
    const accepted = accept(state, offerId);
    expect(accepted.code).toBe('OK');
    const data = accepted.data as {
      workOrderId: string;
      revenueCents: number;
      netCents: number;
      basis: string;
      machineId?: string;
      fuelCents?: number;
      wearCents?: number;
    };
    const order = accepted.state.workOrders.find(
      (candidate) => candidate.id === data.workOrderId,
    );
    expect(order?.status).toBe('complete');
    expect(order?.operation).toBe('harvest');
    expect(order?.fieldId.startsWith('neighbour-site:')).toBe(true);
    // The operator's own field and grain are untouched by neighbour work.
    expect(accepted.state.fields).toEqual(state.fields);
    expect(accepted.state.inventory.length).toBe(state.inventory.length);
    // The operator's own combine was bound and its engine hours advanced.
    expect(data.basis).toBe('own_machine');
    expect(order?.machineId).toBe('combine_class7');
    const machineBefore = state.machinery.machines.find(
      (candidate) => candidate.machineId === 'combine_class7',
    );
    const machineAfter = accepted.state.machinery.machines.find(
      (candidate) => candidate.machineId === 'combine_class7',
    );
    expect(machineAfter?.engineHours ?? 0).toBeGreaterThan(
      machineBefore?.engineHours ?? 0,
    );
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
    expect(
      accepted.state.scheduled.some((item) => item.kind === 'custom_work'),
    ).toBe(false);
    expect(accepted.state.finance.cashCents).toBeLessThanOrEqual(
      cashBefore + data.netCents,
    );
    assertStateInvariants(accepted.state);
  });

  test('an operator with no own crop can still accept a neighbour harvest offer', () => {
    const base = buildStartingState(catalog);
    const bare: FarmState = {
      ...base,
      fields: base.fields.map((candidate) => {
        const { cropStand: _stand, ...rest } = candidate;
        return rest;
      }),
    };
    const cashBefore = bare.finance.cashCents;
    const accepted = accept(bare, harvestOfferId(bare));
    expect(accepted.code).toBe('OK');
    expect(accepted.state.finance.cashCents).toBeGreaterThan(cashBefore);
  });

  test('an exhausted contractor pool refuses without cash movement', () => {
    const state = buildStartingState(catalog);
    const weekIndex = Math.floor((state.clock.day - 1) / 7);
    const exhausted: FarmState = {
      ...state,
      programsState: {
        applications: state.programsState?.applications ?? [],
        funds: {
          ...(state.programsState?.funds ?? {}),
          [`custom_job_crew:${state.clock.yearIndex}:${weekIndex}:combine_harvest`]: 100_000,
        },
      },
    };
    const cashBefore = exhausted.finance.cashCents;
    // No owned equipment supplied: the job must fall back to contractor crew.
    const refused = acceptCustomJob(exhausted, harvestOfferId(exhausted), {
      seed: SEED,
    });
    expect(refused.code).toBe('CONTRACTOR_UNAVAILABLE');
    expect(refused.state.finance.cashCents).toBe(cashBefore);
    expect(refused.state.workOrders.length).toBe(exhausted.workOrders.length);
  });

  test('accepting the same offer twice does not pay twice', () => {
    const base = buildStartingState(catalog);
    const first = accept(base, harvestOfferId(base));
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
    const secondOrder = completedOrder(base, 'WO-CUSTOM-CAP-2');
    const state: FarmState = {
      ...base,
      workOrders: [
        ...base.workOrders,
        order as (typeof base.workOrders)[number],
        secondOrder as (typeof base.workOrders)[number],
      ],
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
      workOrderId: secondOrder.id,
    });
    expect(second.code).toBe('ANCILLARY_DOMINANCE');
    expect(
      (second.data as { dominanceBlocked: boolean }).dominanceBlocked,
    ).toBe(true);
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
    expect(accepted.code).toBe('ANCILLARY_DOMINANCE');
    expect(
      (accepted.data as { dominanceBlocked: boolean }).dominanceBlocked,
    ).toBe(true);
    expect(getCounterpartyReputation(accepted.state, 'contractor').score).toBe(
      before,
    );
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
      clock: clockAtTick(32),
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

    const accepted = accept(later, harvest0.offerId);
    expect(accepted.code).toBe('OK');
    // Two days past the fixed week-0 deadline, with no caller daysLate.
    expect((accepted.data as { daysLate: number }).daysLate).toBe(2);
  });
});

describe('custom-hire operator v6 regressions', () => {
  test('a zone-only operator stand does not crash accept_custom_job', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing starting field');
    const zoned: FarmState = {
      ...base,
      fields: base.fields.map((candidate) =>
        candidate.id === field.id
          ? {
              ...candidate,
              zones: (candidate.zones ?? []).map((zone) => ({
                ...zone,
                cropStand: { cropId: 'corn', stage: 'mature' },
              })),
            }
          : candidate,
      ),
    };
    const accepted = accept(zoned, harvestOfferId(zoned));
    expect(accepted.code).toBe('OK');
  });

  test('a spraying job records a real site service, not cash-only', () => {
    const base = buildStartingState(catalog);
    const offer = publishedCustomJobOffers(base).find(
      (candidate) => candidate.service === 'custom_spraying',
    );
    if (offer === undefined) throw new Error('no spraying offer published');
    const accepted = accept(base, offer.offerId);
    expect(accepted.code).toBe('OK');
    const order = accepted.state.workOrders.find(
      (candidate) =>
        candidate.id === (accepted.data as { workOrderId: string }).workOrderId,
    );
    expect(order?.operation).toBe('spray');
    const site = accepted.state.extendedSystems?.customJobMarket?.sites?.find(
      (candidate) => candidate.clientId === offer.clientId,
    );
    expect(site?.lastService).toBe('spraying');
  });

  test('neighbour standing lowers the rate and hides offers below the floor', () => {
    const base = buildStartingState(catalog);
    const raiseStanding = (standing: number): FarmState => ({
      ...base,
      neighbours: base.neighbours.map((neighbour) =>
        neighbour.kind === 'farm' || neighbour.kind === 'coop'
          ? { ...neighbour, standing }
          : neighbour,
      ),
    });
    const high = publishedCustomJobOffers(raiseStanding(90));
    const low = publishedCustomJobOffers(raiseStanding(25));
    const highTillage = high.find(
      (candidate) => candidate.service === 'custom_tillage',
    );
    const lowTillage = low.find(
      (candidate) => candidate.service === 'custom_tillage',
    );
    expect(highTillage?.rateCents ?? 0).toBeGreaterThan(
      lowTillage?.rateCents ?? 0,
    );
    const hostile = publishedCustomJobOffers(raiseStanding(10));
    expect(hostile.some((candidate) => candidate.source === 'neighbour')).toBe(
      false,
    );
  });

  test('a posted offer requires machine-bound harvest evidence and cannot reuse it', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing starting field');
    const tillOrder = {
      id: 'WO-POSTED-TILL',
      operation: 'till' as const,
      fieldId: field.id,
      acres: field.acres,
      machineId: 'CONTRACTOR' as const,
      operatorId: 'CONTRACTOR' as const,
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
    const harvestOrder = {
      ...tillOrder,
      id: 'WO-POSTED-HARVEST',
      operation: 'harvest' as const,
    };
    const state: FarmState = {
      ...base,
      workOrders: [
        ...base.workOrders,
        tillOrder as (typeof base.workOrders)[number],
        harvestOrder as (typeof base.workOrders)[number],
      ],
      programsState: {
        applications: [
          'custom_offer:POST-1:5000:1:0',
          'custom_offer:POST-2:5000:1:0',
        ],
        funds: {},
      },
    };
    const nonHarvest = acceptCustomJob(state, 'POST-1', {
      workOrderId: 'WO-POSTED-TILL',
    });
    expect(nonHarvest.code).toBe('NO_WORK_EVIDENCE');
    const first = acceptCustomJob(state, 'POST-1', {
      workOrderId: 'WO-POSTED-HARVEST',
    });
    expect(first.code).toBe('OK');
    const reused = acceptCustomJob(first.state, 'POST-2', {
      workOrderId: 'WO-POSTED-HARVEST',
    });
    expect(reused.code).toBe('ALREADY_SETTLED');
  });

  test('a late job records a standing-hit notice and mirrors the neighbour reputation record', () => {
    const base = buildStartingState(catalog);
    const later: FarmState = { ...base, clock: clockAtTick(32) };
    const stale = publishedCustomJobOffers(later).find(
      (candidate) =>
        candidate.source === 'neighbour' &&
        candidate.deadlineYearIndex * 365 + candidate.deadlineDay < 9,
    );
    if (stale === undefined) throw new Error('no stale offer');
    const accepted = accept(later, stale.offerId);
    expect(accepted.code).toBe('OK');
    const codes = accepted.state.notices.map((notice) => notice.code);
    expect(codes).toContain('CUSTOM_WORK_STANDING_HIT');
    expect(
      accepted.state.reputation?.counterparties[`${stale.clientId}`]
        ?.lastReason,
    ).toContain('custom work');
  });

  test('the settled row reconciles netCents to revenue minus liability', () => {
    const base = buildStartingState(catalog);
    const till = publishedCustomJobOffers(base).find(
      (candidate) => candidate.service === 'custom_tillage',
    );
    if (till === undefined) throw new Error('no tillage offer');
    const accepted = accept(base, till.offerId);
    expect(accepted.code).toBe('OK');
    const settled =
      accepted.state.extendedSystems?.customJobMarket?.settled?.[0];
    expect(settled?.netCents).toBe(
      (settled?.revenueCents ?? 0) - (settled?.liabilityCents ?? 0),
    );
  });
});
