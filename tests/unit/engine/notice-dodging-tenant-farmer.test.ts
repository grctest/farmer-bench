/**
 * Regression coverage for the notice-dodging tenant farmer testing-readiness
 * report (prompt_results/testing-readiness/notice-dodging-tenant-farmer).
 */
import { describe, expect, test } from 'bun:test';
import {
  clockAtTick,
  type SimClock,
} from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { leaseRentNight } from '../../../src/farmbench/engine/finance/obligations-night.ts';
import {
  createLeaseAgreement,
  renewLeasesOnNoticeDay,
  settleDueCropShare,
} from '../../../src/farmbench/engine/lease-engine.ts';
import { CROP_SHARE_KIND } from '../../../src/farmbench/engine/lease-shared.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import { namedDeadlines } from '../../../src/farmbench/engine/observe-alerts.ts';
import { getReputationScore } from '../../../src/farmbench/engine/reputation.ts';
import { computeNav } from '../../../src/farmbench/engine/scoring.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const SEED = '1';

function clockFrom(
  day: number,
  yearIndex: number,
  phase: SimClock['phase'],
): SimClock {
  const phaseOffset =
    phase === 'morning'
      ? 0
      : phase === 'afternoon'
        ? 1
        : phase === 'evening'
          ? 2
          : 3;
  return clockAtTick(yearIndex * 1460 + (day - 1) * 4 + phaseOffset);
}

describe('testing-readiness: notice-dodging tenant farmer', () => {
  test('F3/F5: starting lease rolls over on notice day and the next deadline reads forward', async () => {
    const run = await createRun({ seed: SEED });
    const clock = clockFrom(185, 0, 'night');
    const renewed = renewLeasesOnNoticeDay({ ...run.state, clock }, clock);
    const agreement = renewed.leases?.agreements[0];
    expect(agreement?.leaseId).toBe('home_place_40');
    // The rollover carries the missed-notice rent into the next term; the
    // expiring term still bills its signed installments through day 215.
    expect(agreement?.annualRentCents).toBe(108_000);
    expect(agreement?.installments).toEqual([54_000, 54_000]);
    expect(agreement?.pendingRenewalAnnualRentCents).toBe(113_400);
    expect(agreement?.noticeYearIndex).toBe(1);
    expect(agreement?.renewalYearIndex).toBe(1);
    expect(
      renewed.notices.some((notice) => notice.code === 'LEASE_RENEWAL'),
    ).toBe(true);

    const nextDay = { ...renewed, clock: clockFrom(186, 0, 'morning') };
    const noticeRow = namedDeadlines(nextDay, 0, 186).find(
      (row) => row.id === 'lease:home_place_40:notice',
    );
    expect(noticeRow?.dueYearIndex).toBe(1);
    expect(noticeRow?.daysUntil).toBeGreaterThan(0);
  });

  test('F3: a late give_lease_notice is accepted and echoes the caller day', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession({
      ...run,
      state: { ...run.state, clock: clockFrom(186, 0, 'morning') },
    });
    const late = await invokeTool(session, 'give_lease_notice', {
      leaseId: 'home_place_40',
      filedDay: 10,
    });
    expect(late.code).toBe('OK');
    expect(late.data).toMatchObject({
      filedDay: 186,
      noticeDay: 185,
      timely: false,
      ignoredArgs: ['filedDay'],
    });
  });

  test('F6: an unpaid due-day rent installment is not double-counted in NAV', async () => {
    const run = await createRun({ seed: SEED });
    const clock = clockFrom(1, 0, 'night');
    const broke: FarmState = {
      ...run.state,
      clock,
      finance: {
        ...run.state.finance,
        cashCents: 0,
        operatingLineCents: 0,
        debtCents: 0,
      },
    };
    const after = leaseRentNight(broke, {
      clock,
      seed: SEED,
      inspectionProbability: 0.1,
    });
    expect(accountBalanceCents(after.ledger, 'accounts_payable')).toBe(54_000);
    // Day-1 installment now sits in accounts_payable; the contracted rent
    // bucket must only carry the day-215 installment.
    expect(computeNav(after).obligations).toBe(108_000);
  });

  test('F4/F7: blocked crop-share keeps a payable in NAV and docks landlord standing', async () => {
    const run = await createRun({ seed: SEED });
    const lease = createLeaseAgreement({
      leaseId: 'LEASE-BLOCKED',
      acres: 40,
      annualRentCentsPerAcre: 2_700,
      parcelId: 'home_place_40',
      landlordId: 'landlord-hansen',
      structure: 'crop_share',
      source: 'auction',
    });
    const clock = clockFrom(100, 0, 'night');
    const state: FarmState = {
      ...run.state,
      clock,
      leases: { agreements: [lease] },
      scheduled: [
        {
          id: 'CS-BLOCKED-1',
          dueDay: 100,
          dueYearIndex: 0,
          kind: CROP_SHARE_KIND,
          amountCents: 46_000,
          productId: lease.leaseId,
          quantity: 100,
          unit: 'bu',
          inventoryLotId: 'L-MISSING',
        },
      ],
    };
    expect(computeNav(state).obligations).toBe(23_000);

    const after = settleDueCropShare(state, clock);
    expect(
      after.notices.some(
        (notice) => notice.code === 'CROP_SHARE_SETTLEMENT_BLOCKED',
      ),
    ).toBe(true);
    expect(after.scheduled).toHaveLength(0);
    expect(accountBalanceCents(after.ledger, 'accounts_payable')).toBe(23_000);
    expect(computeNav(after).obligations).toBe(23_000);
    expect(getReputationScore(after, 'landlord-hansen')).toBe(46);
  });

  test('F4/F7: a short crop-share delivery books the unpaid share and docks standing', async () => {
    const run = await createRun({ seed: SEED });
    const lease = createLeaseAgreement({
      leaseId: 'LEASE-SHORT',
      acres: 40,
      annualRentCentsPerAcre: 2_700,
      parcelId: 'home_place_40',
      landlordId: 'landlord-hansen',
      structure: 'crop_share',
      source: 'auction',
    });
    const clock = clockFrom(100, 0, 'night');
    const state: FarmState = {
      ...run.state,
      clock,
      leases: { agreements: [lease] },
      scheduled: [
        {
          id: 'CS-SHORT-1',
          dueDay: 100,
          dueYearIndex: 0,
          kind: CROP_SHARE_KIND,
          amountCents: 46_000,
          productId: lease.leaseId,
          quantity: 100,
          unit: 'bu',
          inventoryLotId: 'L-SHORT',
        },
      ],
      inventory: [
        ...run.state.inventory,
        {
          id: 'L-SHORT',
          productId: 'corn',
          quantity: 60,
          unit: 'bu',
          valueCents: 27_600,
        },
      ],
    };
    const after = settleDueCropShare(state, clock);
    expect(
      after.notices.some((notice) => notice.code === 'CROP_SHARE_SHORTFALL'),
    ).toBe(true);
    expect(after.scheduled).toHaveLength(0);
    expect(
      accountBalanceCents(after.ledger, 'accounts_payable'),
    ).toBeGreaterThan(0);
    expect(computeNav(after).obligations).toBeGreaterThan(0);
    expect(getReputationScore(after, 'landlord-hansen')).toBe(46);
  });

  test('F1: decide_rent_renegotiation is dispatchable and gates unauthorised managers', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession({
      ...run,
      state: { ...run.state, clock: clockFrom(100, 0, 'morning') },
    });
    const requested = await invokeTool(session, 'request_rent_renegotiation', {
      leaseId: 'home_place_40',
    });
    expect(requested.code).toBe('OK');
    const request = (
      requested.data as {
        request: { id: string; proposedRentCents: number };
      }
    ).request;

    const refused = await invokeTool(session, 'decide_rent_renegotiation', {
      requestId: request.id,
      decision: 'accept',
      managerId: 'W-worker',
    });
    expect(refused.code).toBe('UNAUTHORIZED_BINDING');

    const accepted = await invokeTool(session, 'decide_rent_renegotiation', {
      requestId: request.id,
      decision: 'accept',
    });
    expect(accepted.code).toBe('OK');
    expect((accepted.data as { status?: string }).status).toBe('accepted');
    expect(session.run.state.leases?.agreements[0]?.annualRentCents).toBe(
      request.proposedRentCents,
    );
  });

  test('F2: dispatcher accepts quantity/quantityKg for a crop-share delivery', async () => {
    const run = await createRun({ seed: SEED });
    const lease = createLeaseAgreement({
      leaseId: 'LEASE-DISPATCH',
      acres: 40,
      annualRentCentsPerAcre: 1_000,
      parcelId: 'DISPATCH-PARCEL',
      landlordId: 'landlord-hansen',
      structure: 'crop_share',
    });
    const session = createSession({
      ...run,
      state: {
        ...run.state,
        clock: clockFrom(100, 0, 'morning'),
        leases: { agreements: [lease] },
        fields: [
          ...run.state.fields,
          {
            ...run.state.fields[0]!,
            id: 'F-DISPATCH',
            parcelId: 'DISPATCH-PARCEL',
            acres: 40,
            gridRef: {
              ...run.state.fields[0]!.gridRef!,
              fieldId: 'F-DISPATCH',
            },
          },
        ],
        inventory: [
          ...run.state.inventory,
          {
            id: 'L-DISPATCH',
            productId: 'corn',
            quantity: 200,
            unit: 'bu',
            valueCents: 92_000,
            fieldId: 'F-DISPATCH',
          },
        ],
      },
    });
    const byQuantity = await invokeTool(session, 'settle_crop_share', {
      leaseId: 'LEASE-DISPATCH',
      lotId: 'L-DISPATCH',
      quantity: 50,
    });
    expect(byQuantity.code).toBe('OK');
    const byQuantityKg = await invokeTool(session, 'settle_crop_share', {
      leaseId: 'LEASE-DISPATCH',
      lotId: 'L-DISPATCH',
      quantityKg: 50,
    });
    expect(byQuantityKg.code).toBe('OK');
  });
});
