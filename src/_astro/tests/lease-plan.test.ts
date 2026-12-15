import { describe, expect, test } from 'bun:test';
import type { EntityRecordView } from '../src/api/types.ts';
import {
  leaseChoices,
  leaseNegotiations,
  leasePlan,
} from '../src/game/lease-plan.ts';
import { money } from '../src/lib/format.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#lease-plan]]
function lease(record: EntityRecordView) {
  const choice = leaseChoices([record])[0];
  if (choice === undefined) throw new Error('expected a lease choice');
  return choice;
}

describe('lease choices', () => {
  test('keeps only lease, agreement, easement, rental and tenancy records', () => {
    const choices = leaseChoices([
      {
        kind: 'lease',
        id: 'L-1',
        label: 'North 80',
        fields: { status: 'active', acres: 80, rentCents: 1_200_000 },
      },
      { kind: 'field', id: 'F-1', fields: {} },
      { kind: 'easement', id: 'E-1', fields: {} },
      { kind: 'rental_agreement', id: 'R-1', fields: {} },
      { kind: 'tenancy', id: 'T-1', fields: {} },
      { kind: 'loan', id: 'LN-1', fields: {} },
    ]);
    expect(choices.map((choice) => choice.id)).toEqual([
      'L-1',
      'E-1',
      'R-1',
      'T-1',
    ]);
    expect(choices[0]?.status).toBe('active');
    expect(choices[0]?.fields['acres']).toBe(80);
    expect(choices[0]?.label).toBe('North 80');
  });
});

describe('lease negotiations', () => {
  const sessions = [
    {
      id: 'NEG-1',
      counterpartyId: 'landlord:H-1',
      counterpartyKind: 'landlord',
      subjectKind: 'lease',
      subjectId: 'L-1',
      status: 'open',
      maxRounds: 3,
      markCents: 1_000_000,
      bandMinCents: 900_000,
      bandMaxCents: 1_100_000,
      expiresDay: 140,
      enablingTool: 'get_negotiation_status',
      offers: [
        { round: 1, by: 'farmer', priceCents: 950_000 },
        { round: 1, by: 'counterparty', priceCents: 1_050_000 },
        { round: 2, by: 'farmer', priceCents: 1_000_000 },
      ],
    },
    {
      id: 'NEG-2',
      counterpartyId: 'landlord:H-1',
      subjectKind: 'lease',
      subjectId: 'L-2',
      status: 'accepted',
      agreedPriceCents: 800_000,
      tradeBlock: { code: 'STANDING_BLOCK', enablingTool: 'improve_standing' },
      offers: [{ round: 1, by: 'farmer', priceCents: 800_000 }],
    },
    {
      id: 'NEG-3',
      counterpartyId: 'elevator',
      subjectKind: 'output',
      status: 'open',
      offers: [],
    },
    { id: 'NEG-4', subjectKind: 'lease', status: 'open' },
  ];

  test('keeps lease sessions and narrows to one lease id', () => {
    expect(leaseNegotiations(sessions).map((row) => row.id)).toEqual([
      'NEG-1',
      'NEG-2',
    ]);
    expect(
      leaseNegotiations(sessions, 'L-2').map((row) => row.id),
    ).toEqual(['NEG-2']);
  });

  test('maps rounds, latest offer, band, trade block and actions', () => {
    const [first, second] = leaseNegotiations(sessions);
    expect(first).toMatchObject({
      status: 'open',
      counterpartyKind: 'landlord',
      rounds: 2,
      maxRounds: 3,
      latestOfferCents: 1_000_000,
      latestBy: 'farmer',
      expiresDay: 140,
      markCents: 1_000_000,
      bandMinCents: 900_000,
      bandMaxCents: 1_100_000,
      enablingTool: 'get_negotiation_status',
      canOffer: true,
      canSettle: false,
      canReopen: false,
    });
    expect(second).toMatchObject({
      status: 'accepted',
      agreedPriceCents: 800_000,
      tradeBlockCode: 'STANDING_BLOCK',
      canOffer: false,
      canSettle: true,
      canReopen: false,
    });
  });

  test('marks expired, refused and withdrawn sessions reopenable', () => {
    for (const status of ['expired', 'refused', 'withdrawn']) {
      const [row] = leaseNegotiations([
        {
          id: `NEG-${status}`,
          counterpartyId: 'landlord',
          subjectKind: 'lease',
          status,
          offers: [],
        },
      ]);
      expect(row?.canReopen).toBe(true);
      expect(row?.canOffer).toBe(false);
    }
  });
});

describe('lease plan', () => {
  test('warns when the renewal or notice deadline is within 30 days', () => {
    const plan = leasePlan({
      lease: lease({
        kind: 'lease',
        id: 'L-1',
        fields: {
          status: 'active',
          acres: 80,
          rentCents: 1_200_000,
          termEndDay: 120,
        },
      }),
      currentDay: 100,
    });
    expect(plan.warnings.join(' ')).toContain('20 days');
  });

  test('does not warn on a deadline further than 30 days out', () => {
    const plan = leasePlan({
      lease: lease({
        kind: 'lease',
        id: 'L-2',
        fields: {
          status: 'active',
          acres: 40,
          rentCents: 500_000,
          endDay: 200,
        },
      }),
      currentDay: 100,
    });
    expect(plan.warnings).toEqual([]);
  });

  test('warns when the lease is expired, in notice or holdover', () => {
    for (const status of ['expired', 'notice', 'holdover', 'default']) {
      const plan = leasePlan({
        lease: lease({
          kind: 'lease',
          id: 'L-3',
          fields: { status, acres: 10, rentCents: 1000 },
        }),
      });
      expect(plan.warnings.join(' ')).toContain(status);
    }
  });

  test('warns when rent, acres or landlord approval is missing', () => {
    const plan = leasePlan({
      lease: lease({
        kind: 'lease',
        id: 'L-4',
        fields: { status: 'active', landlordSigned: false },
      }),
    });
    const warnings = plan.warnings.join(' ');
    expect(warnings).toContain('No rent amount');
    expect(warnings).toContain('No acreage');
    expect(warnings).toContain('Approval pending: Landlord Signed');
  });

  test('shows rent in money and acres in the plan lines', () => {
    const plan = leasePlan({
      lease: lease({
        kind: 'lease',
        id: 'L-5',
        label: 'South 120',
        fields: {
          status: 'active',
          acres: 120,
          annualRentCents: 2_400_000,
          cropSharePct: 25,
        },
      }),
    });
    expect(plan.lines.find((line) => line.label === 'Lease')?.value).toBe(
      'South 120',
    );
    expect(plan.lines.find((line) => line.label === 'Acres')?.value).toBe(
      '120',
    );
    expect(plan.lines.find((line) => line.label === 'Rent')?.value).toBe(
      money(2_400_000),
    );
    expect(
      plan.lines.find((line) => line.label === 'Crop share')?.value,
    ).toContain('25');
  });
});
