import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { EntityRecordView, TurnContext } from '../src/api/types.ts';
import { LandDesk } from '../src/components/game/land-desk.tsx';
import {
  auctionRows,
  easementRows,
  leaseFiles,
  parcelRows,
} from '../src/game/land-plan.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#land-plan]]
function record(
  kind: string,
  id: string,
  fields: Readonly<Record<string, string | number | boolean>> = {},
): EntityRecordView {
  return { kind, id, fields };
}

describe('parcelRows', () => {
  test('maps tenure, rent, owner and expiry when reported', () => {
    const rows = parcelRows([
      record('parcel', 'P-1', {
        acres: 120,
        tenure: 'leased',
        rentCentsPerAcre: 20_000,
        owner: 'Hansen',
        expiresYearIndex: 3,
      }),
      record('parcel', 'P-2', { acres: 40 }),
      record('landlord', 'LL-1', { name: 'Hansen' }),
    ]);
    expect(rows).toEqual([
      {
        id: 'P-1',
        acres: 120,
        tenure: 'leased',
        rentCentsPerAcre: 20_000,
        owner: 'Hansen',
      },
      { id: 'P-2', acres: 40 },
    ]);
    expect(Object.keys(rows[1] ?? {})).toEqual(['id', 'acres']);
  });

  test('reads tenure from an owned flag', () => {
    const rows = parcelRows([
      record('parcel', 'P-3', { acres: 80, owned: true }),
    ]);
    expect(rows[0]?.tenure).toBe('owned');
  });

  test('keeps the published soil class', () => {
    const rows = parcelRows([
      record('parcel', 'P-4', { acres: 60, soilClass: 'B' }),
    ]);
    expect(rows[0]?.soilClass).toBe('B');
  });

  test('carries the record label through for a name-first row', () => {
    const rows = parcelRows([
      { kind: 'parcel', id: 'P-9', label: 'North 80', fields: { acres: 80 } },
    ]);
    expect(rows[0]?.label).toBe('North 80');
    expect(rows[0]?.id).toBe('P-9');
  });
});

describe('leaseFiles', () => {
  test('maps lease terms and obligations', () => {
    const files = leaseFiles([
      record('agreement', 'L-1', {
        acres: 80,
        annualRentCents: 1_200_000,
        noticeDay: 185,
        renewalDay: 185,
        terminated: false,
      }),
      record('lease', 'L-2', {
        acres: 10,
        rentCents: 1_000,
        termEndDay: 120,
        noticeDays: 30,
      }),
    ]);
    expect(files).toEqual([
      {
        id: 'L-1',
        acres: 80,
        rentCents: 1_200_000,
        obligations: ['noticeDay: 185', 'renewalDay: 185'],
      },
      {
        id: 'L-2',
        acres: 10,
        rentCents: 1_000,
        termEndDay: 120,
        noticeDays: 30,
        obligations: ['noticeDays: 30'],
      },
    ]);
  });

  test('does not treat a rent obligation or rent auction lot as a lease file', () => {
    expect(
      leaseFiles([
        record('obligation', 'O-1', {
          kind: 'lease_rent',
          dueDay: 1,
          amountCents: 500,
        }),
        record('lot', 'AU-1', {
          acres: 40,
          rentCentsPerAcre: 20_000,
          openingBidCents: 5_000_000,
        }),
      ]),
    ).toEqual([]);
  });
});

describe('easementRows', () => {
  test('maps conservation enrollments and easements', () => {
    const rows = easementRows([
      record('enrollment', 'EN-1', {
        kind: 'conservation_easement',
        acres: 35,
        annualPaymentCents: 227_500,
        expiresYearIndex: 2,
        paymentDueDay: 30,
      }),
      record('easement', 'E-1', {
        acres: 5,
        widthM: 12.345,
        expiresDay: 200,
        mowRequirement: 'annual',
      }),
      record('lease', 'L-1', { acres: 10, rentCents: 1 }),
    ]);
    expect(rows).toEqual([
      {
        id: 'EN-1',
        kind: 'conservation_easement',
        acres: 35,
        annualPaymentCents: 227_500,
        obligations: [],
      },
      {
        id: 'E-1',
        kind: 'easement',
        acres: 5,
        widthM: 12.35,
        expiresDay: 200,
        obligations: ['mowRequirement: annual'],
      },
    ]);
  });
});

describe('auctionRows', () => {
  test('maps auction lots and ignores ordinary inventory', () => {
    const rows = auctionRows([
      record('lot', 'AU-1', {
        parcelId: 'P-1',
        status: 'open',
        openingBidCents: 5_000_000,
        reservePriceCents: 6_000_000,
        currentBidCents: 5_200_000,
      }),
      record('inventoryLot', 'INV-1', { productId: 'corn', quantity: 10 }),
      record('auction', 'AU-2'),
    ]);
    expect(rows).toEqual([
      {
        id: 'AU-1',
        parcelId: 'P-1',
        status: 'open',
        openingBidCents: 5_000_000,
        reserveCents: 6_000_000,
      },
      { id: 'AU-2' },
    ]);
  });
});

describe('land desk', () => {
  test('renders parcels, lease files, easements and auctions', () => {
    const context = {
      turnId: 'turn-1',
      session: { day: 100, yearIndex: 0, phase: 'planning' },
      observation: undefined,
      weather: { today: {}, days: [] },
      alerts: [],
      deadlines: [
        {
          kind: 'lease_rent',
          affectedIds: ['L-1'],
          daysUntil: 10,
          amountCents: 600_000,
        },
      ],
      fields: [{ id: 'F-1', acres: 120, parcelId: 'P-1' }],
      herds: [],
      workOrders: [],
      machines: [],
      workers: [],
      housings: [],
      inventory: [],
      crops: [],
      products: [],
      records: [
        {
          kind: 'parcel',
          id: 'P-1',
          fields: { acres: 120, tenure: 'leased', rentCentsPerAcre: 20_000 },
        },
        {
          kind: 'agreement',
          id: 'L-1',
          fields: { acres: 80, annualRentCents: 1_200_000, noticeDay: 185 },
        },
        {
          kind: 'easement',
          id: 'E-1',
          fields: { acres: 5, widthM: 12, expiresDay: 200 },
        },
        {
          kind: 'lot',
          id: 'AU-1',
          fields: {
            parcelId: 'P-1',
            status: 'open',
            openingBidCents: 5_000_000,
            reservePriceCents: 6_000_000,
          },
        },
      ],
      marketPrices: [],
      finance: {
        cashCents: 100_000,
        debtCents: 50_000,
        operatingLineCents: 200_000,
      },
      tools: [],
      roundBudget: { used: 0, left: 3, max: 3 },
    } as unknown as TurnContext;
    const markup = renderToStaticMarkup(
      createElement(LandDesk, {
        context,
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    for (const text of [
      'Parcels',
      'P-1',
      'Lease files',
      'L-1',
      'noticeDay: 185',
      'Easements',
      'E-1',
      'Land auctions',
      'AU-1',
      'No land actions are available right now.',
    ]) {
      expect(markup).toContain(text);
    }
  });

  test('shows a notice countdown header when a notice deadline is present', () => {
    const context = {
      turnId: 'turn-1',
      session: { day: 100, yearIndex: 0, phase: 'planning' },
      observation: undefined,
      weather: { today: {}, days: [] },
      alerts: [],
      deadlines: [
        {
          kind: 'lease_notice',
          affectedIds: ['L-1'],
          daysUntil: 12,
        },
      ],
      fields: [],
      herds: [],
      workOrders: [],
      machines: [],
      workers: [],
      housings: [],
      inventory: [],
      crops: [],
      products: [],
      records: [],
      marketPrices: [],
      finance: { cashCents: 0, debtCents: 0, operatingLineCents: 0 },
      tools: [],
      roundBudget: { used: 0, left: 3, max: 3 },
    } as unknown as TurnContext;
    const markup = renderToStaticMarkup(
      createElement(LandDesk, {
        context,
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(markup).toContain('Notice day in 12 days');
  });

  test('renders a disabled quick action reason as visible text', () => {
    const context = {
      turnId: 'turn-1',
      session: { day: 100, yearIndex: 0, phase: 'planning' },
      observation: undefined,
      weather: { today: {}, days: [] },
      alerts: [],
      deadlines: [],
      fields: [],
      herds: [],
      workOrders: [],
      machines: [],
      workers: [],
      housings: [],
      inventory: [],
      crops: [],
      products: [],
      records: [],
      marketPrices: [],
      finance: { cashCents: 0, debtCents: 0, operatingLineCents: 0 },
      tools: [],
      roundBudget: { used: 0, left: 3, max: 3 },
    } as unknown as TurnContext;
    const markup = renderToStaticMarkup(
      createElement(LandDesk, {
        context,
        detail: undefined,
        actions: [
          {
            id: 'bid-land',
            label: 'Bid on land',
            toolName: 'bid_land',
            verb: 'market',
            available: false,
            reason: 'Not enough cash for the reserve',
            description: 'Place a bid.',
          } as unknown as Parameters<typeof LandDesk>[0]['actions'][number],
        ],
        onOpenAction: () => undefined,
      }),
    );
    expect(markup).toContain('Not enough cash for the reserve');
  });

  test('empty states offer the next available land action', () => {
    const context = {
      turnId: 'turn-1',
      session: { day: 100, yearIndex: 0, phase: 'planning' },
      observation: undefined,
      weather: { today: {}, days: [] },
      alerts: [],
      deadlines: [],
      fields: [],
      herds: [],
      workOrders: [],
      machines: [],
      workers: [],
      housings: [],
      inventory: [],
      crops: [],
      products: [],
      records: [],
      marketPrices: [],
      finance: { cashCents: 0, debtCents: 0, operatingLineCents: 0 },
      tools: [],
      roundBudget: { used: 0, left: 3, max: 3 },
    } as unknown as TurnContext;
    const markup = renderToStaticMarkup(
      createElement(LandDesk, {
        context,
        detail: undefined,
        actions: [
          {
            id: 'bid-land',
            label: 'Bid on land',
            toolName: 'bid_land',
            verb: 'market',
            available: true,
            description: 'Place a bid.',
          } as unknown as Parameters<typeof LandDesk>[0]['actions'][number],
        ],
        onOpenAction: () => undefined,
      }),
    );
    expect(markup).toContain('No parcel records reported.');
    expect(markup).toContain('Bid on land');
  });
});
