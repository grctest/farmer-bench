/** Round-11 outlet matrix, contract delivery bookings and buyer defaults. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import {
  ContractBook,
  NegotiationTab,
} from '../src/components/game/contract-book.tsx';
import { SaleableLots } from '../src/components/game/market-depth.tsx';
import { MarketDesk } from '../src/components/game/market-desk.tsx';
import type {
  ContractTermsView,
  OutletQuoteView,
  SaleableLotView,
} from '../src/game/desk-views.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r11-agent2]]
const lot: SaleableLotView = {
  lotId: 'LOT-1',
  cropId: 'corn',
  quantity: 120,
  unit: 'bu',
  grade: 'US No. 2',
  basePriceCentsPerUnit: 500,
  netQuoteCentsPerUnit: 480,
  moisturePct: 15,
  testWeightLbPerBu: 56,
  phiViolated: false,
  sampleGradeSuspected: false,
  wetHoldingHours: 0,
  wetHoldingLimitHours: null,
  enablingTool: 'sell_spot',
};

const outlets: OutletQuoteView[] = [
  {
    lotId: 'LOT-1',
    channelId: 'spot_elevator',
    name: 'Local elevator spot',
    channelType: 'elevator',
    unit: 'bu',
    premiumPct: 0,
    effectivePremiumPct: 0,
    netCentsPerUnit: 480,
    dailyCapacityUnits: null,
    soldToday: 0,
    remainingCapacity: null,
    acceptedGrades: [],
    gradeAccepted: true,
    certificationRequired: null,
    gateSatisfied: true,
    enablingTool: 'sell_spot',
  },
  {
    lotId: 'LOT-1',
    channelId: 'direct_csa',
    name: 'Direct / CSA share',
    channelType: 'direct',
    unit: 'bu',
    premiumPct: 22,
    effectivePremiumPct: 15.4,
    netCentsPerUnit: 577,
    dailyCapacityUnits: 600,
    soldToday: 0,
    remainingCapacity: 600,
    acceptedGrades: [],
    gradeAccepted: true,
    certificationRequired: null,
    gateSatisfied: true,
    enablingTool: 'sell_direct',
  },
];

const book: ContractTermsView = {
  feeBands: [],
  settlementReceiptsCents: 0,
  defaultMarkers: ['CONTRACT-1'],
  blacklistedBuyers: [],
  appealEvidenceReady: true,
  deliveryBookings: [
    {
      bookingId: 'DEL-1',
      buyer: 'elevator',
      productId: 'corn',
      quantity: 100,
      unit: 'bu',
      dueYearIndex: 0,
      dueDay: 3,
      daysUntilDue: -2,
      overdue: true,
      penaltyCentsPerUnit: 8,
      penaltyCents: 800,
      enablingTool: 'schedule_delivery',
    },
  ],
  deliveryMissPenaltyCentsPerBu: 8,
  buyerDefaultHaircutPct: 0.5,
  defaults: [
    {
      contractId: 'CONTRACT-1',
      buyer: 'elevator',
      cropId: 'corn',
      deliveryYearIndex: 0,
      deliveryDay: 120,
      amountCents: 25_000,
      haircutCents: 12_500,
    },
  ],
};

describe('round-11 buyer/outlet/contract projections', () => {
  test('renders an outlet matrix beside the lot with premiums and gates', () => {
    const html = renderToStaticMarkup(
      createElement(SaleableLots, { lots: [lot], outletMatrix: outlets }),
    );
    expect(html).toContain('Outlet matrix');
    expect(html).toContain('Local elevator spot');
    expect(html).toContain('Direct / CSA share');
    expect(html).toContain('+15.4%');
  });

  test('renders delivery windows with the late penalty and default records', () => {
    const html = renderToStaticMarkup(createElement(ContractBook, { book }));
    expect(html).toContain('Delivery bookings');
    expect(html).toContain('missed by 2 days');
    expect(html).toContain('$8.00');
    expect(html).toContain('Defaults (1)');
    expect(html).toContain('50% haircut');
    expect(html).toContain('$125.00');
  });

  test('puts the held probe finding on the counter bubble', () => {
    const negotiationBook: ContractTermsView = {
      ...book,
      negotiations: [
        {
          id: 'N-1',
          counterpartyId: 'elevator',
          counterpartyKind: 'buyer',
          subjectKind: 'output',
          status: 'open',
          openedYearIndex: 0,
          openedDay: 1,
          maxRounds: 4,
          markCents: 500,
          bandMinCents: 470,
          bandMaxCents: 530,
          offers: [
            {
              round: 1,
              by: 'counterparty',
              priceCents: 400,
              yearIndex: 0,
              day: 1,
            },
          ],
          agreedPriceCents: null,
          enablingTool: 'get_negotiation_status',
        },
      ],
    };
    const html = renderToStaticMarkup(
      createElement(NegotiationTab, { book: negotiationBook }),
    );
    expect(html).toContain('What changed');
    expect(html).toContain('held: counter below the accepted band');
  });

  test('names suspended buyers in a banner on the market desk', () => {
    const context = {
      session: { day: 10, yearIndex: 0 },
      products: [],
      marketPrices: [],
      inventory: [],
      records: [],
      desks: {
        market: {
          events: [],
          recentCloses: [],
          futuresCurve: [],
          supplyShocks: [],
        },
        sales: {
          buyerTerms: {
            standingBand: null,
            blacklisted: ['bad_buyer'],
            priceMultiplier: 1,
          },
          contracts: {
            feeBands: [],
            settlementReceiptsCents: 0,
            defaultMarkers: [],
            blacklistedBuyers: [],
            appealEvidenceReady: false,
            contracts: [],
            receivables: [],
            negotiations: [],
          },
        },
      },
    } as unknown as TurnContext;
    const html = renderToStaticMarkup(
      createElement(MarketDesk, {
        context,
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(html).toContain('Suspended buyers');
    expect(html).toContain('Bad Buyer');
  });
});
