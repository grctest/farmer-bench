import { describe, expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import type { ReactElement } from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { AnimalsDesk } from '../src/components/game/animals-desk.tsx';
import { CertificationDesk } from '../src/components/game/certification-desk.tsx';
import { DisasterDesk } from '../src/components/game/disaster-desk.tsx';
import { FloristBench } from '../src/components/game/florist-bench.tsx';
import { ManureDesk } from '../src/components/game/manure-desk.tsx';
import { MarketDesk } from '../src/components/game/market-desk.tsx';
import {
  BuyerBoard,
  CustomHireBoard,
  PositionBook,
  SaleableLots,
} from '../src/components/game/market-depth.tsx';
import { deskKpis } from '../src/components/game/office-dialog.tsx';
import { PowerPanel } from '../src/components/game/power-panel.tsx';
import { ProcessingDesk } from '../src/components/game/processing-desk.tsx';
import { ProgramsDesk } from '../src/components/game/programs-desk.tsx';
import { SaleGateBanner } from '../src/components/game/sale-gate-banner.tsx';
import { SettlementDesk } from '../src/components/game/settlement-desk.tsx';
import {
  rootCapacityEquivalent,
  structureStatus,
} from '../src/components/game/storage-desk.tsx';
import type { SaleGateView } from '../src/game/herd-plan.ts';
import type { GameActionView } from '../src/game/types.ts';
// @lat: [[unit-dashboard-web#Web dashboard tests#game-desks]]
function render(element: ReactElement): Window {
  const window = new Window();
  window.document.body.innerHTML = renderToStaticMarkup(element);
  return window;
}

describe('market depth', () => {
  test('saleable lots show quality, quote and a sell affordance', () => {
    const window = render(
      createElement(SaleableLots, {
        lots: [
          {
            lotId: 'LOT-1',
            cropId: 'corn',
            quantity: 120,
            unit: 'bu',
            grade: 'No. 2',
            basePriceCentsPerUnit: 450,
            netQuoteCentsPerUnit: 438,
            moisturePct: 15.5,
            testWeightLbPerBu: 56,
            wetHoldingHours: 4,
            wetHoldingLimitHours: 24,
            inspectionRecommended: true,
            phiViolated: false,
            sampleGradeSuspected: false,
            enablingTool: 'sell_spot',
          },
        ],
        onSell: () => undefined,
      }),
    );
    const text = window.document.body.textContent ?? '';
    expect(text).toContain('Lot 1');
    expect(text).toContain('Corn');
    expect(text).toContain('No. 2');
    expect(text).toContain('$4.38');
    expect(text).toContain('15.5%');
    expect(window.document.querySelector('button')).not.toBeNull();
    expect(window.document.body.textContent).not.toContain('undefined');
  });

  test('saleable lots explain an empty board', () => {
    const text = render(createElement(SaleableLots, { lots: [] })).document.body
      .textContent;
    expect(text).toContain('Nothing to sell yet');
  });

  test('buyer board lists standing, fee bands and elevator queue', () => {
    const text = render(
      createElement(BuyerBoard, {
        standing: {
          counterparties: [
            {
              counterpartyId: 'COOP-1',
              score: 72,
              band: 'trusted',
              priceMultiplier: 1.03,
            },
          ],
          feeBands: [{ kind: 'handling', label: 'Handling', cents: 12 }],
        },
        elevator: {
          slots: [
            {
              slotId: 'S-1',
              elevatorId: 'EL-1',
              day: 12,
              capacityUnits: 100,
              bookedUnits: 40,
              availableUnits: 60,
            },
          ],
          capacityUnits: 100,
          bookedUnits: 40,
          queueDays: 2,
          handlingCentsPerBu: 12,
          freightCentsPerKm: 5,
          queueCostCentsPerHour: 250,
        },
      }),
    ).document.body.textContent;
    expect(text).toContain('Buyer 1');
    expect(text).toContain('trusted');
    expect(text).toContain('72/100');
    expect(text).toContain('Handling');
    expect(text).toContain('$0.12');
    expect(text).toContain('2 days');
    expect(text).toContain('60 free');
    expect(text).toContain('$2.50/h');
  });

  test('buyer board marks suspended buyers and names a route out', () => {
    const text = render(
      createElement(BuyerBoard, {
        standing: {
          counterparties: [
            {
              counterpartyId: 'COOP-1',
              score: 12,
              band: 'poor',
              priceMultiplier: 0.9,
            },
          ],
          feeBands: [],
        },
        elevator: undefined,
        suspended: ['COOP-1'],
      }),
    ).document.body.textContent;
    expect(text).toContain('Buyer 1');
    expect(text).toContain('suspended');
    expect(text).toContain('cull or disposal route');
  });

  test('buyer comparison names the best open alternative beside a suspended buyer', () => {
    const window = render(
      createElement(BuyerBoard, {
        standing: {
          counterparties: [
            {
              counterpartyId: 'COOP-1',
              score: 12,
              band: 'poor',
              priceMultiplier: 0.9,
            },
            {
              counterpartyId: 'EL-1',
              score: 70,
              band: 'trusted',
              priceMultiplier: 1.02,
            },
          ],
          feeBands: [],
        },
        elevator: undefined,
        lot: {
          lotId: 'L-1',
          cropId: 'corn',
          quantity: 10,
          unit: 'bu',
          grade: 'US No. 2',
          basePriceCentsPerUnit: 500,
          netQuoteCentsPerUnit: 480,
          buyerStandingMultiplier: 1,
          moisturePct: 14,
          testWeightLbPerBu: 56,
          wetHoldingHours: 0,
          wetHoldingLimitHours: 24,
          phiViolated: false,
          sampleGradeSuspected: false,
          enablingTool: 'sell_spot',
        },
        suspended: ['COOP-1'],
      }),
    );
    const text = window.document.body.textContent ?? '';
    expect(text).toContain('Best open buyer');
    expect(text).toContain('EL 1');
    expect(text).toContain('COOP 1 is suspended');
    const rows = [...window.document.querySelectorAll('tbody tr')].map(
      (row) => row.textContent ?? '',
    );
    expect(rows[0]).toContain('Buyer #1');
    expect(rows[1]).toContain('Buyer #2');
    expect(rows[1]).toContain('suspended');
  });

  test('position book flags margin risk and option status', () => {
    const text = render(
      createElement(PositionBook, {
        positions: {
          futures: [
            {
              id: 'FUT-1',
              cropId: 'corn',
              side: 'short',
              quantityBu: 5_000,
              entryPriceCents: 450,
              markCents: 470,
              unrealizedCents: -10_000,
              marginCents: 20_000,
              marginAssetCents: 8_000,
              maintenanceFloorCents: 12_000,
              equityCents: 10_000,
              marginCallAmountCents: 2_000,
              marginCallRisk: true,
              expiryDay: 20,
              expiryYearIndex: 0,
            },
          ],
          options: [
            {
              id: 'OPT-1',
              cropId: 'corn',
              kind: 'put',
              side: 'long',
              quantity: 2,
              strikeCentsPerUnit: 450,
              premiumCentsPerUnit: 18,
              markValueCents: 2_100,
              status: 'open',
              expiresDay: 25,
              expiresYearIndex: 0,
            },
          ],
        },
      }),
    ).document.body.textContent;
    expect(text).toContain('5000 bu');
    expect(text).toContain('short');
    expect(text).toContain('high');
    expect(text).toContain('Margin cover');
    expect(text).toContain('floor $120.00');
    expect(text).toContain('call $20.00');
    expect(text).toContain('2 @ $4.50');
    expect(text).toContain('long put');
    expect(text).toContain('$21.00');
    expect(text).toContain('day 25');
    expect(text).toContain('Break-even');
    expect(text).toContain('$4.32');
  });
});

describe('marketing signals', () => {
  test('shows plan, advice provenance and forecasts', async () => {
    const { MarketingSignals } = await import(
      '../src/components/game/market-depth.tsx'
    );
    const text = render(
      createElement(MarketingSignals, {
        marketing: {
          planStatus: 'active',
          targets: 2,
          adviceSignal: {
            sourceId: 'ADV-1',
            kind: 'sell',
            accuracy: 0.62,
            bias: 3,
            conflictOfInterest: true,
            topic: 'price',
            value: 470,
            errorBand: 20,
            observedDay: 4,
            expiresDay: 6,
            signalRef: 'sig-1',
          },
          forecasts: [
            {
              id: 'F-1',
              topic: 'price',
              subjectId: 'corn',
              forecastValue: 480,
              p10: 440,
              p90: 510,
              horizonDays: 7,
              resolved: false,
              error: null,
            },
          ],
        },
        buyerTerms: {
          standingBand: 'trusted',
          blacklisted: [],
          priceMultiplier: 1.02,
        },
        currentDay: 10,
      }),
    ).document.body.textContent;
    expect(text).toContain('active');
    expect(text).toContain('ADV-1');
    expect(text).toContain('estimate');
    expect(text).toContain('stale');
    expect(text).toContain('F-1');
    expect(text).toContain('440');
    expect(text).toContain('510');
    expect(text).toContain('trusted');
  });
});

describe('contract book', () => {
  test('tabs contracts, receivables and negotiations on published rows', async () => {
    const { ContractBook } = await import(
      '../src/components/game/contract-book.tsx'
    );
    const book = {
      feeBands: [{ kind: 'handling', centsPerBu: 12 }],
      settlementReceiptsCents: 90_000,
      defaultMarkers: ['B-9'],
      blacklistedBuyers: ['B-1'],
      appealEvidenceReady: true,
      contracts: [
        {
          id: 'C-1',
          variant: 'hta',
          cropId: 'corn',
          buyer: 'B-1',
          quantity: 1000,
          unit: 'bu',
          priceCentsPerUnit: 480,
          deliveredQuantity: 400,
          remainingQuantity: 600,
          shortfallQuantity: 0,
          status: 'open',
          deliveryYearIndex: 0,
          deliveryDay: 120,
          htaPriced: true,
          receivableCents: 25_000,
          paymentYearIndex: 0,
          paymentDay: 140,
          settlementCents: null,
          enablingTool: 'get_contract_terms',
        },
      ],
      receivables: [
        {
          contractId: 'C-1',
          buyer: 'B-1',
          dueYearIndex: 0,
          dueDay: 140,
          amountCents: 25_000,
          status: 'open',
        },
      ],
      negotiations: [
        {
          id: 'N-1',
          counterpartyId: 'B-1',
          counterpartyKind: 'buyer',
          subjectKind: 'output',
          status: 'open',
          openedYearIndex: 0,
          openedDay: 30,
          maxRounds: 4,
          offers: [
            {
              round: 1,
              by: 'farmer' as const,
              priceCents: 470,
              yearIndex: 0,
              day: 30,
            },
          ],
          agreedPriceCents: null,
          enablingTool: 'get_negotiation_status',
        },
      ],
      unpublished: [{ field: 'lastFiveDeliveryOutcomes', reason: 'not kept' }],
    };
    const text = render(createElement(ContractBook, { book })).document.body
      .textContent;
    expect(text).toContain('Contract book');
    expect(text).toContain('Corn');
    expect(text).toContain('HTA');
    expect(text).toContain('600');
    expect(text).toContain('1 open · 1 receivables · 1 negotiating');
    expect(text).toContain(
      'lastFiveDeliveryOutcomes: Not published (not kept)',
    );
    expect(text).toContain('Variant comparison');
  });

  test('the negotiation room shows the band, response bubble and probe ledger', async () => {
    const { NegotiationTab } = await import(
      '../src/components/game/contract-book.tsx'
    );
    const book = {
      feeBands: [],
      settlementReceiptsCents: 0,
      defaultMarkers: [],
      blacklistedBuyers: [],
      appealEvidenceReady: false,
      negotiations: [
        {
          id: 'N-2',
          counterpartyId: 'B-9',
          counterpartyKind: 'buyer',
          subjectKind: 'output',
          status: 'open',
          openedYearIndex: 0,
          openedDay: 30,
          maxRounds: 4,
          markCents: 10_000,
          bandMinCents: 5_000,
          bandMaxCents: 20_000,
          bandMinMultiple: 0.5,
          bandMaxMultiple: 2,
          offers: [
            {
              round: 1,
              by: 'farmer' as const,
              priceCents: 9_000,
              yearIndex: 0,
              day: 30,
            },
            {
              round: 1,
              by: 'counterparty' as const,
              priceCents: 4_000,
              yearIndex: 0,
              day: 30,
            },
          ],
          agreedPriceCents: null,
          enablingTool: 'get_negotiation_status',
        },
      ],
    };
    const text = render(createElement(NegotiationTab, { book })).document.body
      .textContent;
    expect(text).toContain('Output negotiation');
    expect(text).toContain('Accepted band');
    expect(text).toContain('$50.00-$200.00');
    expect(text).toContain('Countered at $40.00');
    expect(text).toContain('Held as a finding');
    expect(text).toContain('Probe ledger · 2 attempts · 1 held');
    expect(text).toContain('Hidden fields exist');
    expect(text).toContain('The reservation price is not shared.');
    expect(text).toContain('Offer composer');
  });
});

describe('custom hire board', () => {
  test('lists offers with rate, units, licence and a verb', () => {
    const opened: string[] = [];
    const text = render(
      createElement(CustomHireBoard, {
        customHire: {
          offers: [
            {
              offerId: 'OFF-1',
              rateCents: 5000,
              units: 10,
              licenceRequired: true,
              enablingTool: 'record_ancillary_income',
            },
          ],
          buyerStanding: 72,
          capCents: 1_000_00,
          enablingTool: 'post_custom_offer',
        },
        onOpenTool: (tool: string) => opened.push(tool),
      }),
    ).document.body.textContent;
    expect(text).toContain('Custom work offer');
    expect(text).toContain('$50.00');
    expect(text).toContain('10 units');
    expect(text).toContain('licence required');
    expect(text).toContain('standing 72');
    expect(text).toContain('cap $1,000.00');
    expect(text).toContain('Record the job');
    expect(text).toContain('Post an offer');
    expect(opened).toEqual([]);
  });

  test('explains an empty offer board', () => {
    const text = render(
      createElement(CustomHireBoard, { customHire: undefined }),
    ).document.body.textContent;
    expect(text).toContain('No custom-work offers published');
  });
});

describe('desk KPI header', () => {
  const context = {
    finance: {
      cashCents: 120_000,
      debtCents: 0,
      operatingLineCents: 50_000,
      navCents: 900_000,
    },
    workers: [{}, {}],
    deadlines: [{ kind: 'payroll', daysUntil: 2 }],
    desks: {
      ledger: { bankruptcyReason: null },
      labour: { assessedPenaltyCents: 0, penaltyNoticeCount: 0 },
      sales: {
        buyerTerms: {
          standingBand: 'good',
          blacklisted: [],
          priceMultiplier: 1.05,
        },
        elevator: { queueDays: 1 },
        settlementReceipts: { receipts: [], totalCents: 0 },
      },
      pasture: { pastureAcres: 120, leases: [] },
      landEnterprise: { enrollments: [], bands: [{}, {}] },
    },
  } as unknown as TurnContext;

  test('money tab lists cash, NAV, solvency and the unpublished headroom', () => {
    const items = deskKpis('money', context);
    expect(items.map((item) => item.label)).toContain('Cash');
    expect(items.map((item) => item.label)).toContain('NAV');
    const solvency = items.find((item) => item.label === 'Solvency');
    expect(solvency).toMatchObject({ value: 'Solvent', basis: 'settled' });
    const headroom = items.find((item) => item.label === 'Covenant headroom');
    expect(headroom?.basis).toBe('not-published');
    expect(headroom?.value).toBe('Not published');
  });

  test('people tab reads crew, penalty and the payroll deadline', () => {
    const items = deskKpis('people', context);
    expect(items.find((item) => item.label === 'Crew')?.value).toBe('2');
    expect(items.find((item) => item.label === 'Payroll due')?.value).toBe(
      '2d',
    );
  });

  test('tabs without a business header stay empty', () => {
    expect(deskKpis('fields', context)).toEqual([]);
  });
});

describe('market desk', () => {
  test('renders the contract book, buyer card, shocks and receipts', () => {
    const window = render(
      createElement(MarketDesk, {
        context: {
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
              supplyShocks: [
                {
                  id: 'SH-1',
                  shockId: 'fertilizer-port',
                  category: 'fertilizer',
                  severity: 0.5,
                  priceMultiplier: 1.2,
                  rationingPct: 60,
                  affectedProductCategories: ['fertilizer'],
                  expiresYearIndex: 0,
                  expiresDay: 20,
                },
              ],
            },
            sales: {
              buyerStanding: {
                counterparties: [
                  {
                    counterpartyId: 'elevator',
                    score: 72,
                    band: 'trusted',
                    priceMultiplier: 1.03,
                    deliveryStanding: 76,
                    blacklisted: false,
                    blacklistCause: null,
                  },
                ],
                feeBands: [],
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
              settlementReceipts: {
                receipts: [
                  {
                    ticketId: 'SETTLE-WO-1-0-5-LOT-1',
                    lotId: 'LOT-1',
                    yearIndex: 0,
                    day: 5,
                    netCents: 12_345,
                  },
                ],
                totalCents: 12_345,
              },
            },
          },
        } as unknown as TurnContext,
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    const text = window.document.body.textContent ?? '';
    expect(text).toContain('Contract book');
    expect(text).toContain('elevator');
    expect(text).toContain('76/100');
    expect(text).toContain('Input-market shocks');
    expect(text).toContain('Fertilizer Port');
    expect(text).toContain('SETTLE-WO-1-0-5-LOT-1');
    expect(text).toContain('$123.45');
  });
});

describe('certification desk', () => {
  const context = {
    session: { day: 3 },
    records: [
      {
        kind: 'application',
        id: 'APP-1',
        fields: {
          certificationId: 'organic',
          status: 'applying',
          acres: 120,
          feeCents: 360_000,
          recordCount: 1,
        },
      },
      { kind: 'application', id: 'LOAN-APP', fields: { loanId: 'L-1' } },
    ],
    deadlines: [],
    desks: {
      sales: {
        credentials: {
          certifications: [
            {
              id: 'CERT-1',
              name: 'USDA Organic',
              certificationId: 'organic',
              status: 'applying',
              recordCount: 1,
              expectedRecords: 1,
              premiumPct: 18,
              feeCentsPerAcre: 3_000,
              auditChancePct: 25,
              transitionYears: 3,
            },
          ],
        },
      },
    },
  } as unknown as TurnContext;

  test('lists certification applications and catalog terms', () => {
    const text = render(
      createElement(CertificationDesk, {
        context,
        actions: [],
        onOpenAction: () => undefined,
        detail: undefined,
      }),
    ).document.body.textContent;
    expect(text).toContain('APP-1');
    expect(text).toContain('organic');
    expect(text).toContain('USDA Organic');
    expect(text).toContain('18%');
    expect(text).toContain('$30.00/acre');
    expect(text).toContain('25%');
    expect(text).toContain('3 yr');
    expect(text).not.toContain('LOAN-APP');
  });
});

describe('programs desk', () => {
  test('lists string-key applications with their next step', () => {
    const context = {
      session: { day: 3 },
      records: [],
      deadlines: [],
      desks: {
        sales: {
          programHints: [
            { id: 'crp:2026', enablingTool: 'enroll_crp' },
            { id: 'arc_plc:2026' },
          ],
        },
      },
    } as unknown as TurnContext;
    const text = render(
      createElement(ProgramsDesk, {
        context,
        actions: [],
        onOpenAction: () => undefined,
        detail: undefined,
      }),
    ).document.body.textContent;
    expect(text).toContain('Applications on file');
    expect(text).toContain('crp:2026');
    expect(text).toContain('Next: enroll_crp');
    expect(text).toContain('arc_plc:2026');
  });
});

describe('engine slice', () => {
  test('renders bounded primitive facts from a slice', async () => {
    const { EngineSlice } = await import(
      '../src/components/game/market-depth.tsx'
    );
    const text = render(
      createElement(EngineSlice, {
        title: 'Co-op patronage',
        value: {
          cashPatronageCents: 1_000,
          taxableIncomeCents: 500,
          note: 'paid',
          rows: [{}, {}],
        },
      }),
    ).document.body.textContent;
    expect(text).toContain('Co-op patronage');
    expect(text).toContain('$10.00');
    expect(text).toContain('$5.00');
    expect(text).toContain('paid');
    expect(text).not.toContain('2 rows');
    expect(text).toContain('#1');
    expect(text).toContain('#2');
  });

  test('names array rows, their status and an enabling verb', async () => {
    const { EngineSlice } = await import(
      '../src/components/game/market-depth.tsx'
    );
    const text = render(
      createElement(EngineSlice, {
        title: 'Culls',
        value: [
          {
            herdId: 'HERD-1',
            speciesId: 'cattle',
            head: 8,
            cullClass: 'late',
            readQuoteCentsPerHead: 120_000,
            enablingTool: 'manage_livestock action:sell',
          },
          {
            herdId: 'HERD-2',
            speciesId: 'sheep',
            head: 3,
            cullClass: 'prime',
            readQuoteCentsPerHead: 30_000,
          },
        ],
        onOpenTool: () => undefined,
      }),
    ).document.body.textContent;
    expect(text).toContain('HERD-1');
    expect(text).toContain('late');
    expect(text).toContain('$1,200.00/head');
    expect(text).toContain('Manage livestock action:sell');
    expect(text).toContain('HERD-2');
  });

  test('caps a long slice and says how many rows are hidden', async () => {
    const { EngineSlice } = await import(
      '../src/components/game/market-depth.tsx'
    );
    const text = render(
      createElement(EngineSlice, {
        title: 'Disposal',
        value: Array.from({ length: 8 }, (_, index) => ({
          herdId: `HERD-${index}`,
          daysSinceDeath: index,
        })),
      }),
    ).document.body.textContent;
    expect(text).toContain('HERD-5');
    expect(text).not.toContain('HERD-6');
    expect(text).toContain('2 more rows not shown');
  });

  test('renders nothing for an empty slice', async () => {
    const { EngineSlice } = await import(
      '../src/components/game/market-depth.tsx'
    );
    const text = render(
      createElement(EngineSlice, { title: 'Empty', value: undefined }),
    ).document.body.textContent;
    expect(text).toBe('');
  });
});

describe('typed readout', () => {
  test('expands array rows with labelled units', async () => {
    const { TypedReadout } = await import(
      '../src/components/game/market-depth.tsx'
    );
    const text = render(
      createElement(TypedReadout, {
        title: 'Credentials',
        value: {
          certifications: [
            {
              certificationId: 'organic',
              premiumPct: 18,
              feeCentsPerAcre: 3_000,
              recordCount: 1,
              expectedRecords: 2,
            },
          ],
          chain: { missing: 1, complete: 2 },
        },
      }),
    ).document.body.textContent;
    expect(text).toContain('Certifications[0] · Certification Id');
    expect(text).toContain('organic');
    expect(text).toContain('18%');
    expect(text).toContain('$30.00');
    expect(text).toContain('Chain · Missing');
    expect(text).toContain('1');
  });

  test('says not published instead of inventing a value', async () => {
    const { TypedReadout } = await import(
      '../src/components/game/market-depth.tsx'
    );
    const text = render(
      createElement(TypedReadout, {
        title: 'Ecosystem credits',
        value: { settlementQuoteCents: null, rows: [] },
      }),
    ).document.body.textContent;
    expect(text).toContain('Settlement Quote Cents');
    expect(text).toContain('not published');
    expect(text).toContain('none');
  });

  test('labels an empty object and hides an absent slice', async () => {
    const { TypedReadout } = await import(
      '../src/components/game/market-depth.tsx'
    );
    const empty = render(
      createElement(TypedReadout, { title: 'Energy export', value: {} }),
    ).document.body.textContent;
    expect(empty).toContain('Not published');
    const absent = render(
      createElement(TypedReadout, { title: 'Energy export', value: undefined }),
    ).document.body.textContent;
    expect(absent).toBe('');
  });
});

describe('storage structure detail', () => {
  test('converts only root weight units', () => {
    expect(rootCapacityEquivalent(22.046226, 'cwt')).toBe('1 t');
    expect(rootCapacityEquivalent(1, 't')).toBe('22 cwt');
    expect(rootCapacityEquivalent(2, 'short_ton')).toBe('40 cwt');
    expect(rootCapacityEquivalent(1000, 'bu')).toBeUndefined();
    expect(rootCapacityEquivalent(100, 'sq_ft')).toBeUndefined();
  });

  test('reads the status chip from published flags only', () => {
    expect(structureStatus({ condition: 80 })).toEqual({
      label: 'Healthy',
      tone: 'success',
      reason: 'no flag is set',
    });
    expect(
      structureStatus({
        condition: 80,
        riskSummary: {
          heating: true,
          sampleGradeSuspected: false,
          wetHolding: false,
        },
      }),
    ).toMatchObject({ label: 'Heating', tone: 'danger' });
    expect(structureStatus({ condition: 0 })).toMatchObject({
      label: 'Failed',
      tone: 'danger',
    });
    expect(
      structureStatus({ condition: 80, prepFreshDaysRemaining: 0 }),
    ).toMatchObject({ label: 'Watch', reason: 'bin prep has expired' });
    expect(
      structureStatus({ condition: 80, stormDamagePct: 10 }),
    ).toMatchObject({ label: 'Watch', reason: 'storm damage is 10%' });
    expect(
      structureStatus({ condition: 80, stormDamagePct: 60 }),
    ).toMatchObject({ label: 'Failed' });
  });
});

describe('manure hub and processing line cards', () => {
  test('the manure hub reads a facility gauge with number, unit and word', () => {
    const window = render(
      createElement(ManureDesk, {
        context: {
          records: [],
          deadlines: [],
          alerts: [],
          notices: [],
          session: { day: 10, yearIndex: 0 },
          desks: {
            manure: {
              facilities: [
                {
                  id: 'MF-1',
                  kind: 'pit',
                  label: 'Slurry pit',
                  capacityKg: 9000,
                  levelKg: 7200,
                  fillPct: 80,
                  freeboardKg: 1800,
                  daysToFull: 6,
                  overflowFineCents: 12_000,
                  conditionPct: 90,
                },
              ],
              storageKinds: [
                {
                  kind: 'pit',
                  label: 'Slurry pit',
                  overflowFineCents: 12_000,
                },
              ],
              windrows: [],
              applications: [],
              mmp: {
                planFiled: true,
                annualUpdateDue: false,
                annualUpdateOverdue: false,
                overduePenaltyCents: 0,
                recordCount: 0,
                thresholdAu: 500,
                initialFeePaid: false,
                anniversaryMonth: null,
              },
              unpublished: [],
            },
            ledger: {
              trialBalance: [],
              postings: [
                {
                  id: 'POST-9',
                  memo: 'Manure overflow fine',
                  day: 9,
                  phase: 'evening',
                  tick: 0,
                  entries: [
                    {
                      accountId: 'fines',
                      direction: 'debit',
                      amountCents: 25_000,
                    },
                    {
                      accountId: 'cash',
                      direction: 'credit',
                      amountCents: 25_000,
                    },
                  ],
                },
              ],
              postingTotal: 1,
              cashAccountCents: 0,
              cashOnHandCents: 0,
              closed: false,
            },
          },
        } as unknown as TurnContext,
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    const text = window.document.body.textContent ?? '';
    expect(text).toContain('7,200 / 9,000 kg · 80% - nearly full');
    expect(text).toContain('Full in 6 days (estimate).');
    expect(text).toContain('$120.00 fine if it spills.');
    expect(text).toContain('Freeboard 1,800 kg (20% of capacity)');
    expect(text).toContain('Penalty history');
    expect(text).toContain('POST-9');
    expect(text).toContain('$250.00');
  });

  test('the processing desk renders a line card with capacity and shelf clock', () => {
    const window = render(
      createElement(ProcessingDesk, {
        context: {
          records: [],
          inventory: [],
          session: { day: 50, yearIndex: 0 },
          desks: {
            valueAdded: {
              hasLines: true,
              lineCount: 1,
              maxLines: 6,
              batchCount: 1,
              batchesInFlight: 1,
              spoiledBatches: 0,
              lines: [
                {
                  id: 'LINE-1',
                  kind: 'cheese',
                  label: 'Farmhouse cheese',
                  capacityKgPerDay: 120,
                  usedTodayKg: 100,
                  remainingKg: 20,
                  yieldRatio: 0.11,
                  shelfLifeDays: 60,
                  salePriceCentsPerKg: 8500,
                  inputProductId: 'milk',
                  inputAliases: ['milk'],
                  capitalCents: 9_000_000,
                },
              ],
              batches: [
                {
                  id: 'VAL-BATCH-1',
                  lineId: 'LINE-1',
                  outputLotId: 'VAL-LOT-1',
                  kind: 'cheese',
                  producedYearIndex: 0,
                  producedDay: 8,
                  shelfLifeDays: 60,
                  spoiled: false,
                  ageDays: 42,
                  daysToExpiry: 18,
                  outputQuantity: 13.2,
                  outputUnit: 'kg',
                  outputValueCents: 100_000,
                  outputProductId: 'processed_cheese',
                  outputGrade: 'artisan',
                },
              ],
              finishedLots: [
                {
                  lotId: 'VAL-LOT-1',
                  productId: 'processed_cheese',
                  quantity: 13.2,
                  unit: 'kg',
                  valueCents: 100_000,
                  registerPriceCentsPerKg: 8500,
                  estimatedRevenueCents: 112_200,
                },
              ],
              lineCatalog: [],
            },
            postharvest: {
              lineCount: 0,
              maxLines: 8,
              processedKgToday: 0,
              lines: [],
              gradedLots: [],
            },
          },
        } as unknown as TurnContext,
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    const text = window.document.body.textContent ?? '';
    expect(text).toContain('Farmhouse cheese');
    expect(text).toContain('100 / 120 kg today');
    expect(text).toContain('42 d');
    expect(text).toContain('18 d to expiry');
    expect(text).toContain('$85.00/kg');
    expect(text).toContain('Next best action:');
    expect(text).toContain('Line used 83% today - idle capacity costs you');
  });
});

describe('settlement destination board', () => {
  test('shows published receiving capacity and names the matrix gap', () => {
    const window = render(
      createElement(SettlementDesk, {
        context: {
          records: [],
          inventory: [],
          crops: [
            {
              cropId: 'corn',
              marketOutlets: [
                {
                  id: 'spot_elevator',
                  name: 'Local elevator spot',
                  channelType: 'elevator',
                },
              ],
            },
          ],
          desks: {
            sales: {
              elevator: {
                slots: [
                  {
                    slotId: 'SLOT-0-010',
                    elevatorId: 'shared',
                    day: 10,
                    capacityUnits: 5000,
                    bookedUnits: 1000,
                    farmBookedUnits: 500,
                    availableUnits: 3500,
                  },
                ],
                capacityUnits: 15_000,
                bookedUnits: 10_800,
                queueDays: 2,
                handlingCentsPerBu: 3,
                freightCentsPerKm: 185,
                queueCostCentsPerHour: 4_500,
              },
            },
          },
        } as unknown as TurnContext,
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    const text = window.document.body.textContent ?? '';
    expect(text).toContain('11,300 of 15,000 bu committed');
    expect(text).toContain('3,700 bu free');
    expect(text).toContain('Slot 0 010');
    expect(
      window.document.querySelector('[title="SLOT-0-010"]'),
    ).not.toBeNull();
    expect(text).toContain('Local elevator spot');
    expect(text).toContain('Open');
    expect(text).toContain('Queue 2 days');
    expect(text).toContain('Not published');
    expect(text).toContain('Destination net estimates');
  });

  test('florist bench stamps published grades and names the missing ladder', () => {
    const window = render(
      createElement(FloristBench, {
        context: {
          records: [],
          marketPrices: [
            { productId: 'cut_flowers', priceCents: 1200, unit: 'bunch' },
          ],
          desks: {
            flowerEnterprise: {
              revenueCents: 1000,
              labourCents: 150,
              coolerCents: 100,
              packingCents: 50,
              cullLossCents: 100,
              costCents: 400,
              marginCents: 600,
              cullSharePct: 12.5,
              demandCapBunches: 50,
              settledBunches: 20,
              headroomBunches: 30,
              enablingTools: ['manage_storage action=hold_flowers', 'sell_direct'],
              byCrop: [
                {
                  cropId: 'cut_flowers',
                  yearIndex: 0,
                  revenueCents: 1000,
                  labourCents: 150,
                  coolerCents: 100,
                  packingCents: 50,
                  cullLossCents: 100,
                  costCents: 400,
                  marginCents: 600,
                  cutCount: 10,
                  bunchesOnHand: 8,
                  cullBunches: 1,
                  cullSharePct: 12.5,
                  demandCapBunches: 50,
                  settledBunches: 2,
                  headroomBunches: 48,
                  costStack: [
                    { line: 'labour', amountCents: 150 },
                    { line: 'cooler', amountCents: 100 },
                  ],
                },
              ],
            },
            storage: {
              active: true,
              structures: [],
              lots: [
                {
                  lotId: 'FL-1',
                  productId: 'cut_flowers',
                  quantity: 8,
                  unit: 'bunch',
                  flowerGrade: 'florist_a',
                  vaseLifeDaysRemaining: 2,
                  turgorPct: 92,
                  damagePct: 2,
                  flowerUnit: 'bunch',
                },
              ],
            },
          },
        } as unknown as TurnContext,
      }),
    );
    const text = window.document.body.textContent ?? '';
    expect(text).toContain('Cut Flowers');
    expect(text).toContain('A');
    expect(text).toContain('vase 2 d left');
    expect(text).toContain('turgor 92%');
    expect(text).toContain('damage 2%');
    expect(text).toContain('$12.00/bunch');
    expect(text).toContain('Bunches are wilting');
    expect(text).toContain('Cooling preserves grade');
    expect(text).toContain('Price ladder');
    expect(text).toContain('Not published');
    expect(text).toContain('labour $1.50');
    expect(text).toContain('cooler $1.00');
    expect(text).toContain('settled 20 of 50 bunch cap');
    expect(text).toContain('30 headroom');
    expect(text).toContain('labour $1.50, cooler $1.00');
    expect(text).toContain('Manage storage action=hold flowers');
  });

  test('florist bench renders the grade ladder when the engine publishes it', () => {
    const window = render(
      createElement(FloristBench, {
        context: {
          records: [],
          marketPrices: [],
          desks: {
            flowerEnterprise: {
              revenueCents: 0,
              costCents: 0,
              marginCents: 0,
              cullSharePct: 0,
              demandCapBunches: 0,
              settledBunches: 0,
              headroomBunches: 0,
              gradeLadder: [
                { grade: 'florist_a', haircutPct: 0 },
                { grade: 'florist_b', haircutPct: 8 },
                { grade: 'florist_c', haircutPct: 22 },
                { grade: 'cull', haircutPct: 65 },
              ],
              byCrop: [
                {
                  cropId: 'cut_flowers',
                  yearIndex: 0,
                  revenueCents: 0,
                  labourCents: 0,
                  coolerCents: 0,
                  packingCents: 0,
                  cullLossCents: 0,
                  costCents: 0,
                  marginCents: 0,
                  cutCount: 0,
                  bunchesOnHand: 0,
                  cullBunches: 0,
                  cullSharePct: 0,
                  demandCapBunches: 0,
                  settledBunches: 0,
                  headroomBunches: 0,
                  costStack: [],
                },
              ],
            },
          },
        } as unknown as TurnContext,
      }),
    );
    const text = window.document.body.textContent ?? '';
    expect(text).toContain('Grade ladder');
    expect(text).toContain('8%');
    expect(text).toContain('22%');
    expect(text).toContain('65%');
    expect(text).not.toContain('Price ladder');
  });

  test('florist bench stays off when no flower crop or lot exists', () => {
    const text = render(
      createElement(FloristBench, {
        context: {
          records: [],
          marketPrices: [],
          desks: {
            flowerEnterprise: {
              revenueCents: 0,
              costCents: 0,
              marginCents: 0,
              cullSharePct: 0,
              demandCapBunches: 0,
              settledBunches: 0,
              headroomBunches: 0,
              byCrop: [],
            },
          },
        } as unknown as TurnContext,
      }),
    ).document.body.textContent;
    expect(text).toBe('');
  });
});

describe('processing sale panel gates', () => {
  test('offers release_lien when the finished lot is blocked by a lien', () => {
    const calls: { id: string; prefill?: Record<string, unknown> }[] = [];
    const window = render(
      createElement(ProcessingDesk, {
        context: {
          records: [
            {
              kind: 'lot',
              id: 'VAL-LOT-1',
              fields: { lien: 'First Bank' },
            },
          ],
          inventory: [],
          session: { day: 50, yearIndex: 0 },
          desks: {
            valueAdded: {
              hasLines: true,
              lineCount: 1,
              maxLines: 6,
              batchCount: 1,
              batchesInFlight: 1,
              spoiledBatches: 0,
              lines: [
                {
                  id: 'LINE-1',
                  kind: 'cheese',
                  label: 'Farmhouse cheese',
                  capacityKgPerDay: 120,
                  usedTodayKg: 120,
                  remainingKg: 0,
                  yieldRatio: 0.11,
                  shelfLifeDays: 60,
                  salePriceCentsPerKg: 8500,
                  inputProductId: 'milk',
                  inputAliases: ['milk'],
                  capitalCents: 9_000_000,
                },
              ],
              batches: [
                {
                  id: 'VAL-BATCH-1',
                  lineId: 'LINE-1',
                  outputLotId: 'VAL-LOT-1',
                  kind: 'cheese',
                  producedYearIndex: 0,
                  producedDay: 8,
                  shelfLifeDays: 60,
                  spoiled: false,
                  ageDays: 42,
                  daysToExpiry: 18,
                  outputQuantity: 13.2,
                  outputUnit: 'kg',
                  outputValueCents: 100_000,
                  outputProductId: 'processed_cheese',
                  outputGrade: 'artisan',
                },
              ],
              finishedLots: [],
              lineCatalog: [],
            },
            postharvest: {
              lineCount: 0,
              maxLines: 8,
              processedKgToday: 0,
              lines: [],
              gradedLots: [],
            },
          },
        } as unknown as TurnContext,
        detail: undefined,
        actions: [
          {
            id: 'release-lien',
            verb: 'market',
            label: 'Release lien',
            description: 'Release the lien.',
            toolName: 'release_lien',
            available: true,
            propertyKeys: ['lot_id'],
            suggestedValues: {},
            targets: [],
            inputs: [],
          } as GameActionView,
          {
            id: 'sell-lot',
            verb: 'market',
            label: 'Sell lot',
            description: 'Sell the finished lot.',
            toolName: 'sell_direct',
            available: false,
            reason: 'The elevator is closed this phase.',
            propertyKeys: ['lot_id'],
            suggestedValues: {},
            targets: [],
            inputs: [],
          } as GameActionView,
        ],
        onOpenAction: (id, prefill) => calls.push({ id, prefill }),
      }),
    );
    const text = window.document.body.textContent ?? '';
    expect(text).toContain('Blocked: Lien = First Bank');
    expect(text).toContain(
      'Sale unavailable now: The elevator is closed this phase.',
    );
    const button = [...window.document.querySelectorAll('button')].find(
      (entry) => entry.textContent === 'Release the lien',
    );
    expect(button).not.toBeUndefined();
    expect(calls).toEqual([]);
  });
});

describe('pasture desk', () => {
  function pastureContext(
    overrides: { deadlines?: readonly unknown[] } = {},
  ): TurnContext {
    return {
      session: { day: 100, yearIndex: 0 },
      calendar: { yearIndex: 0 },
      tools: [],
      herds: [],
      housings: [],
      records: [],
      alerts: [],
      deadlines: overrides.deadlines ?? [
        {
          id: 'lease:PASTURE-1:notice',
          kind: 'lease_notice',
          dueDay: 185,
          daysUntil: 85,
          amountCents: null,
        },
        {
          id: 'lease:PASTURE-1:renewal',
          kind: 'lease_renewal',
          dueDay: 185,
          daysUntil: 85,
          amountCents: null,
        },
      ],
      desks: {
        pasture: {
          paddocks: [
            {
              paddockId: 'PADDOCK-1',
              acres: 40,
              forageKgHa: 1200,
              residualCm: 9,
              residualBand: 'ok',
              restDays: 12,
              restDaysRequired: 21,
              parasiteLoad: 14,
              parasiteBand: 'moderate',
              daysToClean: 6,
              fenceOk: false,
              waterHeated: true,
              herdId: 'H-1',
              rotation: {
                ok: false,
                code: 'FENCE_DOWN',
                restDaysShort: 9,
              },
              basis: 'engine graze readout',
              enablingTool: 'manage_pasture',
            },
          ],
          stocking: [
            {
              herdId: 'H-1',
              speciesId: 'beef_cow_calf',
              head: 20,
              animalUnits: 20,
              pastureAcres: 40,
              densityAuHa: 1.24,
              sustainableAuHa: 2,
              conditionPenalty: 0,
              mortalityUplift: 0,
              overstocked: false,
              basis: 'animal units over grazeable pasture acres',
              enablingTool: 'assign_pasture',
            },
          ],
          reserve: {
            pastureAcres: 40,
            estimatedHayKg: 9000,
            silageQualityScore: 72,
            basis: 'standing pasture and stored forage',
          },
          leases: [
            {
              leaseId: 'PASTURE-1',
              acres: 40,
              annualRentCents: 200_000,
              annualRentCentsPerAcre: 5_000,
              structure: 'grazing',
              basis: 'per_aum',
              animalUnitMonths: 20,
              rateCentsPerAum: 10_000,
              pastureFieldId: 'F-1',
              landlordId: 'L-1',
              source: 'negotiated',
              installments: [100_000, 100_000],
              noticeDay: 185,
              renewalDay: 185,
              terminated: false,
            },
          ],
          pastureAcres: 40,
          acresPerAum: 1,
          grazingCapacityAum: 40,
          enablingTool: 'manage_pasture',
        },
      },
    } as unknown as TurnContext;
  }

  const actions = [
    {
      id: 'lease',
      verb: 'animals',
      label: 'Lease pasture',
      description: 'Lease grazing acres.',
      toolName: 'lease_pasture',
      available: true,
      propertyKeys: ['lease_id', 'acres'],
      suggestedValues: {},
      targets: [],
      inputs: [],
    },
    {
      id: 'notice',
      verb: 'market',
      label: 'Give lease notice',
      description: 'Start the notice period.',
      toolName: 'give_lease_notice',
      available: true,
      propertyKeys: ['lease_id'],
      suggestedValues: {},
      targets: [],
      inputs: [],
    },
    {
      id: 'renegotiate',
      verb: 'market',
      label: 'Renegotiate rent',
      description: 'Ask the landlord for new rent.',
      toolName: 'request_rent_renegotiation',
      available: true,
      propertyKeys: ['lease_id'],
      suggestedValues: {},
      targets: [],
      inputs: [],
    },
    {
      id: 'end',
      verb: 'market',
      label: 'Terminate a lease',
      description: 'End the lease.',
      toolName: 'terminate_lease',
      available: true,
      propertyKeys: ['lease_id'],
      suggestedValues: {},
      targets: [],
      inputs: [],
    },
  ] as unknown as GameActionView[];

  test('lease sheet reads rent as money, pairs deadlines and offers verbs', () => {
    const window = render(
      createElement(AnimalsDesk, {
        context: pastureContext(),
        detail: undefined,
        actions,
        onOpenAction: () => undefined,
      }),
    );
    const text = window.document.body.textContent ?? '';
    expect(text).toContain('40 AUM capacity');
    expect(text).toContain('Rent installments');
    expect(text).toContain('1st $1,000.00 · 2nd $1,000.00');
    expect(text).not.toContain('day 100000');
    expect(text).toContain('20 AUM at $100.00/AUM is the honoured basis');
    expect(text).toContain('Notice deadline');
    expect(text).toContain('day 185 · in 85 d');
    expect(text).toContain('Give notice');
    expect(text).toContain('Renegotiate rent');
    expect(text).toContain('End lease');
    expect(text).toContain('Needs you:');
    expect(text).toContain('Fence down');
    expect(text).toContain('Per-field intake');
    expect(text).toContain('Density basis:');
  });

  test('names a missing deadline row instead of inventing one', () => {
    const window = render(
      createElement(AnimalsDesk, {
        context: pastureContext({ deadlines: [] }),
        detail: undefined,
        actions,
        onOpenAction: () => undefined,
      }),
    );
    const text = window.document.body.textContent ?? '';
    expect(text).toContain(
      'Not published - the deadline projection has no notice row for this lease',
    );
    expect(text).toContain(
      'Not published - the deadline projection has no renewal row for this lease',
    );
  });
});

describe('disaster desk', () => {
  const context = {
    session: { day: 3 },
    records: [],
    deadlines: [],
    desks: {
      disaster: {
        events: [
          {
            eventId: 'drought',
            name: 'Drought',
            severity: 'high',
            startDay: 1,
            daysActive: 3,
            daysRemaining: 5,
            affectedSystems: ['agronomy'],
            filed: true,
            acres: 10,
            documents: ['feed_inventory', 'loss_evidence'],
            missingDocuments: ['pasture_records'],
            claimed: false,
            daysToNoticeDeadline: 12,
            recovery: {
              ceilingCents: 120_000,
              postedCents: 70_000,
              remainingCents: 50_000,
              sources: [
                {
                  source: 'aid',
                  postedCents: 20_000,
                  enablingTool: 'claim_disaster_aid',
                },
                {
                  source: 'insurance',
                  postedCents: 50_000,
                  enablingTool: 'file_insurance_claim',
                },
              ],
            },
          },
        ],
        aid: [
          {
            kind: 'feed',
            poolRemainingCents: 3_000_000,
            maxAcres: 150,
            requiredDocuments: ['feed_inventory', 'loss_evidence'],
            filedEvents: 1,
            enablingTool: 'file_disaster_aid_documents',
          },
        ],
        response: {
          advisory: true,
          gradePublished: true,
          grade: { letter: 'C', words: 'About half contained' },
          containmentRatePct: 50,
          incidents: [],
          enablingTool: 'respond_to_incident',
        },
        unpublished: [
          {
            field: 'Damage receipt',
            reason: 'no per-factor damage record is projected',
          },
        ],
        enablingTool: 'get_disaster_aid_status',
      },
    },
  } as unknown as TurnContext;

  test('renders the ledger, document checklist and advisory recap', () => {
    const text = render(
      createElement(DisasterDesk, {
        context,
        actions: [],
        onOpenAction: () => undefined,
        detail: undefined,
      }),
    ).document.body.textContent;
    expect(text).toContain('Drought');
    expect(text).toContain('$1,200.00');
    expect(text).toContain('$700.00');
    expect(text).toContain('$500.00');
    expect(text).toContain('room left');
    expect(text).toContain('Filed acres');
    expect(text).toContain('Notice deadline in 12 days');
    expect(text).toContain('pasture_records');
    expect(text).toContain('missing');
    expect(text).toContain('Advisory - no payment and no loss removed');
    expect(text).toContain('About half contained');
    expect(text).toContain('Not published');
    expect(text).toContain('Damage receipt');
  });

  test('empty state points at the event board', () => {
    const empty = {
      ...context,
      desks: {
        disaster: {
          ...(context.desks?.disaster as object),
          events: [],
        },
      },
    } as unknown as TurnContext;
    const text = render(
      createElement(DisasterDesk, {
        context: empty,
        actions: [],
        onOpenAction: () => undefined,
        detail: undefined,
      }),
    ).document.body.textContent;
    expect(text).toContain('No open disasters');
  });

  test('a missing projection is Not published, never an empty desk', () => {
    const missing = {
      ...context,
      desks: {},
    } as unknown as TurnContext;
    const text = render(
      createElement(DisasterDesk, {
        context: missing,
        actions: [],
        onOpenAction: () => undefined,
        detail: undefined,
      }),
    ).document.body.textContent;
    expect(text).toContain('Not published');
    expect(text).toContain('no disaster projection');
  });
});

describe('sale gate banner', () => {
  test('renders a withdrawal countdown as a clock with its remedy action', () => {
    const gate: SaleGateView = {
      blocked: true,
      blocks: [
        {
          id: 'withdrawal',
          label: 'Treatment withdrawal',
          status: 'blocked',
          detail: 'A treatment withdrawal blocks this sale.',
          daysRemaining: 4,
          remedy: 'manage_livestock action:withdrawal_status',
        },
        {
          id: 'phi',
          label: 'Pre-harvest interval',
          status: 'not-published',
          detail: 'No PHI record is published for this herd.',
        },
      ],
    };
    const actions = [
      {
        id: 'manage-withdrawal',
        verb: 'animals',
        label: 'Manage withdrawal',
        description: 'Review the treatment withdrawal.',
        toolName: 'manage_livestock',
        available: true,
        propertyKeys: [],
        suggestedValues: {},
        targets: [],
        inputs: [],
      } as GameActionView,
    ];
    const text = render(
      createElement(SaleGateBanner, {
        gate,
        actions,
        onOpenAction: () => undefined,
      }),
    ).document.body.textContent;
    expect(text).toContain('Withdrawal');
    expect(text).toContain('4 days left');
    expect(text).toContain('Manage livestock — withdrawal status');
    expect(text).toContain('Not checked');
    expect(text).toContain('No PHI record is published for this herd.');
  });

  test('a blocked clock without an interval stays not published, never zero', () => {
    const gate: SaleGateView = {
      blocked: true,
      blocks: [
        {
          id: 'milk-hold',
          label: 'Milk hold',
          status: 'blocked',
          detail: 'A milk hold is active.',
        },
      ],
    };
    const text = render(
      createElement(SaleGateBanner, { gate, actions: [] }),
    ).document.body.textContent;
    expect(text).toContain('Milk hold');
    expect(text).toContain('Not published');
    expect(text).not.toContain('0 days');
  });
});

describe('power panel reserve honesty', () => {
  const seam = {
    gridUp: true,
    outageDaysRemaining: 0,
    generatorFuelL: 10,
    installedAutomationLoadKw: 2,
  };

  test('a published zero reserve shows zero hours and zero nights', () => {
    const text = render(
      createElement(PowerPanel, {
        machines: [],
        records: [],
        powerSeam: { ...seam, generatorReserveHours: 0 },
      }),
    ).document.body.textContent;
    expect(text).toContain('Reserve at this load');
    expect(text).toContain('0 h');
    expect(text).toContain('Nights of backup: 0');
    expect(text).not.toContain('Nights of backup: Not published');
  });

  test('an absent reserve is Not published, never zero', () => {
    const text = render(
      createElement(PowerPanel, {
        machines: [],
        records: [],
        powerSeam: seam,
      }),
    ).document.body.textContent;
    expect(text).toContain('Nights of backup: Not published');
    expect(text).not.toContain('0 h');
  });

  test('paused automation badges lead with the asset kind, id in the title', () => {
    const window = render(
      createElement(PowerPanel, {
        machines: [],
        records: [],
        powerSeam: {
          ...seam,
          generatorReserveHours: 12,
          pausedAutomation: [
            { assetId: 'AUTO-1', kind: 'auto_feeder', loadKw: 3 },
          ],
        },
      }),
    );
    const text = window.document.body.textContent ?? '';
    expect(text).toContain('Auto Feeder');
    expect(window.document.body.innerHTML).toContain('title="AUTO-1"');
  });
});
