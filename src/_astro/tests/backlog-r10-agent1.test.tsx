import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  MarketingSignals,
  PositionBook,
} from '../src/components/game/market-depth.tsx';
import type { TurnContext } from '../src/api/types.ts';
import { buildEntityOptions } from '../src/game/entity-options.ts';
import { receiptLinesFromDetails } from '../src/game/settlement-preview.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r10-agent1]]
const FUTURE = {
  id: 'FUT-1',
  cropId: 'corn',
  side: 'long' as const,
  quantityBu: 100,
  entryPriceCents: 477,
  markCents: 477,
  unrealizedCents: 0,
  marginCents: 3816,
  marginAssetCents: 3816,
  maintenanceFloorCents: 2862,
  equityCents: 3816,
  marginCallRisk: false,
  lastMarkYearIndex: 0,
  lastMarkDay: 1,
  daysToExpiry: 119,
  nightlyCarryCents: 3,
  liquidationPriceCents: 467,
  worstCaseLossCents: 1000,
  expiryDay: 120,
  expiryYearIndex: 0,
};

describe('round-10 position book honesty', () => {
  test('stamps the mark, shows convergence, carry and worst case with actions', () => {
    const html = renderToStaticMarkup(
      createElement(PositionBook, {
        positions: { futures: [FUTURE], options: [] },
        onOpenAction: () => undefined,
      }),
    );
    expect(html).toContain('stamped year 0 · day 1');
    expect(html).toContain('Days to delivery');
    expect(html).toContain('Carry / night');
    expect(html).toContain('Worst case (floor exit)');
    expect(html).toContain('Close');
    expect(html).toContain('Roll');
  });

  test('shows the cure countdown and cure actions on a margin call', () => {
    const html = renderToStaticMarkup(
      createElement(PositionBook, {
        positions: {
          futures: [
            {
              ...FUTURE,
              marginCallRisk: true,
              marginCallAmountCents: 14650,
              marginCallDeadlineDay: 4,
              marginCallYearIndex: 0,
              marginCallDaysLeft: 3,
            },
          ],
          options: [],
        },
        onOpenAction: () => undefined,
      }),
    );
    expect(html).toContain('3 days left');
    expect(html).toContain('Deposit margin');
    expect(html).toContain('Close position');
  });
});

describe('round-10 marketing signal freshness', () => {
  const marketing = {
    planStatus: 'active',
    targets: 1,
    adviceSignal: {
      sourceId: 'advisor-1',
      kind: 'price',
      accuracy: 0.6,
      bias: 0.1,
      conflictOfInterest: false,
      topic: 'price',
      value: 470,
      errorBand: 20,
      observedDay: 300,
      expiresDay: 360,
      expiresYearIndex: 0,
      signalRef: 'SIG-1',
    },
    forecasts: [],
  };

  test('a prior-year expiry is stale even when the day-of-year is smaller', () => {
    const html = renderToStaticMarkup(
      createElement(MarketingSignals, {
        marketing,
        buyerTerms: undefined,
        currentDay: 1,
        currentYearIndex: 1,
        onOpenAction: () => undefined,
      }),
    );
    expect(html).toContain('stale by 6 days');
    expect(html).toContain('Request fresh read');
  });

  test('a current-year expiry in the future is not stale', () => {
    const html = renderToStaticMarkup(
      createElement(MarketingSignals, {
        marketing,
        buyerTerms: undefined,
        currentDay: 350,
        currentYearIndex: 0,
      }),
    );
    expect(html).not.toContain('stale by');
    expect(html).not.toContain('Request fresh read');
  });
});

describe('round-10 per-tool receipt lines', () => {
  test('keeps domain outcomes while dropping identifier references', () => {
    const lines = receiptLinesFromDetails({
      downtimeDays: 4,
      returnDay: 12,
      lotId: 'LOT-9',
      enablingTool: 'repair_machine',
      costCents: 900,
    });
    const byLabel = new Map(
      lines.map((line) => [line.label, line.value] as const),
    );
    expect(byLabel.get('Downtime days')).toBe('4 d');
    expect(byLabel.get('Return day')).toBe('12 d');
    expect(byLabel.get('Cost')).toBe('$9.00');
    expect(byLabel.has('Lot id')).toBe(false);
    expect(byLabel.has('Enabling tool')).toBe(false);
  });
});

describe('round-10 entity option families', () => {
  test('offers custom-hire, lease, colony, zone, contract and profile ids', () => {
    const context = {
      fields: [],
      herds: [],
      housings: [],
      crops: [],
      products: [],
      livestock: [],
      workOrders: [],
      machines: [],
      workers: [],
      inventory: [],
      records: [],
      farms: [],
      session: { day: 10 },
      spatial: {
        fields: [{ strips: [{ zoneId: 'ZONE-1' }] }],
      },
      desks: {
        pasture: {
          leases: [
            {
              leaseId: 'LEASE-1',
              acres: 20,
              annualRentCents: 400_000,
              annualRentCentsPerAcre: 20_000,
              installments: [1],
              noticeDay: 30,
            },
          ],
        },
        apiary: [{ colonyId: 'COL-1', withdrawalActive: false, inBloom: true }],
        sales: {
          customHire: {
            offers: [
              {
                offerId: 'CUSTOM-1',
                rateCents: 2500,
                units: 4,
                licenceRequired: true,
                enablingTool: 'accept_custom_work',
              },
            ],
            buyerStanding: 50,
            capCents: null,
            enablingTool: 'get_custom_hire_offers',
          },
          contracts: {
            contracts: [
              {
                id: 'CON-1',
                cropId: 'corn',
                buyer: 'Co-op',
                quantity: 100,
                unit: 'bu',
                priceCentsPerUnit: 500,
                status: 'open',
              },
            ],
          },
        },
        pest: {
          fieldPests: [
            { fieldId: 'F-1', profiles: [{ profileId: 'PEST-1' }] },
          ],
        },
        beneficials: { profiles: [{ id: 'BEN-1' }] },
      },
    } as unknown as TurnContext;
    const options = buildEntityOptions(context);
    expect(options['offerId']?.map((entry) => entry.value)).toEqual([
      'CUSTOM-1',
    ]);
    expect(options['leaseId']?.map((entry) => entry.value)).toEqual([
      'LEASE-1',
    ]);
    expect(options['colonyId']?.map((entry) => entry.value)).toEqual([
      'COL-1',
    ]);
    expect(options['zoneId']?.map((entry) => entry.value)).toEqual(['ZONE-1']);
    expect(options['contractId']?.map((entry) => entry.value)).toEqual([
      'CON-1',
    ]);
    expect(options['profileId']?.map((entry) => entry.value)).toEqual([
      'PEST-1',
      'BEN-1',
    ]);
  });
});
