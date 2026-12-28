/** Round-26b business/market: newly published projection fields render in owning desks. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ApiaryDesk } from '../src/components/game/apiary-desk.tsx';
import { CertificationDesk } from '../src/components/game/certification-desk.tsx';
import { FinanceDesk } from '../src/components/game/finance-desk.tsx';
import {
  MarketingSignals,
  PositionBook,
  SaleableLots,
} from '../src/components/game/market-depth.tsx';
import { PeopleDesk } from '../src/components/game/people-desk.tsx';
import { ProcessingDesk } from '../src/components/game/processing-desk.tsx';
import { workerReadiness } from '../src/game/crew-plan.ts';
import { dairyHerdRows } from '../src/game/dairy-plan.ts';
import { herdCareRows } from '../src/game/herd-plan.ts';
import { programPlan, spotCheckStatus } from '../src/game/program-plan.ts';

const { Window } = await import('happy-dom');
const testWindow = new Window({ url: 'http://localhost/play?session=A' });
const testGlobals = globalThis as Record<string, unknown>;
testGlobals['window'] = testWindow;
testGlobals['document'] = testWindow.document;
testGlobals['navigator'] = testWindow.navigator;
testGlobals['HTMLElement'] = testWindow.HTMLElement;
testGlobals['Node'] = testWindow.Node;
testGlobals['MutationObserver'] = testWindow.MutationObserver;
testGlobals['getComputedStyle'] = testWindow.getComputedStyle.bind(testWindow);
testGlobals['IS_REACT_ACT_ENVIRONMENT'] = true;
const { createRoot } = await import('react-dom/client');
const { fireEvent, getByRole } = await import('@testing-library/dom');
const { HaulSettleWizard } = await import(
  '../src/components/game/haul-settle-wizard.tsx'
);
const reactAct = (await import('react')).act;

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r26b-agent2]]
describe('dairy SCC settlement discount factor', () => {
  test('carries the published sccDiscountFactor from the quality slice', () => {
    const [row] = dairyHerdRows(
      [{ id: 'H-1', speciesId: 'dairy_cow', tankTempC: 4 }],
      [{ herdId: 'H-1', scc: 320 }],
      [{ herdId: 'H-1', sccScore: 320, sccDiscountFactor: 0.92 }],
    );
    expect(row?.sccDiscountFactor).toBe(0.92);
  });

  test('stays absent when the observation publishes no SCC discount', () => {
    const [row] = dairyHerdRows(
      [{ id: 'H-1', speciesId: 'dairy_cow', tankTempC: 4 }],
      [{ herdId: 'H-1', scc: null }],
      [{ herdId: 'H-1', sccScore: null }],
    );
    expect(row?.sccDiscountFactor).toBeUndefined();
  });
});

describe('worker cert exam pass probabilities', () => {
  test('reads the published per-cert probability map', () => {
    const readiness = workerReadiness({
      workerId: 'W-1',
      skill: 0.6,
      certExamPassProbabilities: { cdl: 0.42, sprayer_applicator: 0.5 },
    });
    expect(readiness.certExamPassProbabilities).toEqual({
      cdl: 0.42,
      sprayer_applicator: 0.5,
    });
  });

  test('stays absent when the observation publishes no probability map', () => {
    const readiness = workerReadiness({ workerId: 'W-2', skill: 0.6 });
    expect(readiness.certExamPassProbabilities).toBeUndefined();
  });
});

describe('option intrinsic and time value readout', () => {
  test('renders the published intrinsic and time value beside the premium', () => {
    const markup = renderToStaticMarkup(
      createElement(PositionBook, {
        positions: {
          futures: [],
          options: [
            {
              id: 'OPT-1',
              cropId: 'corn',
              kind: 'call' as const,
              side: 'long' as const,
              quantity: 100,
              strikeCentsPerUnit: 450,
              premiumCentsPerUnit: 20,
              markValueCents: 1000,
              status: 'open',
              underlyingPriceCents: 470,
              intrinsicValueCents: 2000,
              timeValueCents: 300,
            },
          ],
        },
      }),
    );
    expect(markup).toContain('Intrinsic value');
    expect(markup).toContain('Time value');
  });
});

describe('lender covenant headroom column', () => {
  test('renders engine headroom and the watch verdict', () => {
    const markup = renderToStaticMarkup(
      createElement(FinanceDesk, {
        context: {
          turnId: 't',
          session: { day: 20, phase: 'morning' },
          observation: undefined,
          weather: { today: {}, days: [] },
          alerts: [],
          deadlines: [],
          records: [],
          marketPrices: [],
          finance: { cashCents: 1000 },
          tools: [],
          roundBudget: { used: 0, left: 3, max: 3 },
          desks: {
            lender: {
              pledgedCollateralIds: [],
              payoffReadyIds: [],
              releasedLienIds: [],
              pledgedLots: [],
              receiptedGrainCents: 0,
              advanceCents: 0,
              enforcementActive: false,
              nextCovenantCheckDay: 30,
              covenants: [
                {
                  covenant: 'min_working_capital',
                  breached: false,
                  observed: 1_010_000,
                  threshold: 1_000_000,
                  headroom: 10_000,
                  status: 'watch',
                },
              ],
            },
          },
        } as never,
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(markup).toContain('Headroom');
    expect(markup).toContain('Watch');
    expect(markup).toContain('$100.00');
  });
});

describe('borrowing base lender advance and co-op not-cash label', () => {
  test('renders the lender advance base and a not-cash co-op note', () => {
    const markup = renderToStaticMarkup(
      createElement(FinanceDesk, {
        context: {
          turnId: 't',
          session: { day: 20, phase: 'morning' },
          observation: undefined,
          weather: { today: {}, days: [] },
          alerts: [],
          deadlines: [],
          records: [
            {
              kind: 'coop_membership',
              id: 'COOP-1',
              fields: {
                patronageCents: 10_000,
                retainedEquityCents: 5_000,
              },
            },
          ],
          marketPrices: [],
          finance: { cashCents: 1000 },
          tools: [],
          roundBudget: { used: 0, left: 3, max: 3 },
          desks: {
            lender: {
              pledgedCollateralIds: [],
              payoffReadyIds: [],
              releasedLienIds: [],
              pledgedLots: [],
              receiptedGrainCents: 0,
              advanceCents: 250_000,
              enforcementActive: false,
              nextCovenantCheckDay: 30,
            },
          },
        } as never,
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(markup).toContain('Lender advance base');
    expect(markup).toContain('$2,500.00');
    expect(markup).toContain('Not cash');
    expect(markup).toContain('net worth $150.00');
  });
});

describe('people desk worker wellbeing readout', () => {
  test('renders stress, sleep debt and wellbeing band on the worker card', () => {
    const markup = renderToStaticMarkup(
      createElement(PeopleDesk, {
        context: {
          turnId: 'turn-1',
          session: {
            sessionId: 's',
            runRef: 'r',
            mode: 'manual',
            status: 'awaiting_turn',
            participant: 'local',
            seedVisible: false,
            day: 3,
            yearIndex: 0,
            horizonDays: 365,
            phase: 'morning',
            roundsLeft: 4,
            cashCents: 100_000,
            debtCents: 0,
            autonomyLabel: 'human',
            practice: false,
            resumable: false,
          },
          observation: {},
          weather: { today: null, days: [] },
          alerts: [],
          deadlines: [],
          fields: [],
          herds: [],
          workOrders: [],
          machines: [],
          workers: [
            {
              workerId: 'W-1',
              name: 'Alex',
              role: 'hand',
              wageCentsPerHour: 1800,
              skill: 0.6,
              fatigue: 40,
              stress: 62,
              sleepDebt: 7,
              wellbeingBand: 'watch',
              restDayRecommended: true,
              hoursUsedToday: 3,
              hoursBudget: 10,
              shiftHours: 12,
            },
          ],
          housings: [],
          inventory: [],
          crops: [],
          products: [],
          records: [],
          marketPrices: [],
          finance: { cashCents: 100_000, debtCents: 0, operatingLineCents: 0 },
          tools: [],
          roundBudget: { used: 1, left: 4, max: 5 },
        } as never,
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(markup).toContain('Stress 62');
    expect(markup).toContain('Sleep debt 7');
    expect(markup).toContain('Wellbeing Watch');
    expect(markup).toContain('rest day recommended');
  });
});

describe('processing line ungraded states', () => {
  test('names not graded and shelf date unknown instead of n/a', () => {
    const markup = renderToStaticMarkup(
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
                  outputQuantity: 13.2,
                  outputUnit: 'kg',
                  outputValueCents: 100_000,
                  outputProductId: 'processed_cheese',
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
        } as never,
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(markup).toContain('age not graded');
    expect(markup).toContain('shelf date unknown');
    expect(markup).toContain('grade not graded');
    expect(markup).not.toContain('grade n/a');
  });
});

describe('saleable lot projected value badge', () => {
  test('labels the pre-ticket projected sale value as an estimate', () => {
    const markup = renderToStaticMarkup(
      createElement(SaleableLots, {
        lots: [
          {
            lotId: 'lot-1',
            cropId: 'soybean',
            quantity: 1000,
            unit: 'bu',
            grade: '2',
            basePriceCentsPerUnit: 1200,
            netQuoteCentsPerUnit: 1140,
            moisturePct: 13,
            testWeightLbPerBu: 60,
            wetHoldingHours: 0,
            wetHoldingLimitHours: null,
            phiViolated: false,
            sampleGradeSuspected: false,
            enablingTool: 'sell_grain',
          },
        ],
      }),
    );
    expect(markup).toContain('Projected sale value');
    expect(markup).toContain('$11,400.00');
    expect(markup).toContain('estimate');
    expect(markup).toContain('settlement ticket is the final word');
  });
});

describe('marketing forecast unit', () => {
  test('renders the published forecast unit beside the value', () => {
    const markup = renderToStaticMarkup(
      createElement(MarketingSignals, {
        marketing: {
          planStatus: null,
          targets: 0,
          adviceSignal: null,
          forecasts: [
            {
              id: 'FC-1',
              topic: 'price',
              subjectId: 'corn',
              forecastValue: 450,
              unit: 'c/bu',
              horizonDays: 30,
              resolved: false,
              error: null,
            },
          ],
        },
        buyerTerms: undefined,
      }),
    );
    expect(markup).toContain('450 c/bu over 30d');
  });
});

describe('apiary rented colony readout', () => {
  test('renders the on-farm versus rented count and the colony pollination role', () => {
    const markup = renderToStaticMarkup(
      createElement(ApiaryDesk, {
        context: {
          session: {
            day: 100,
            yearIndex: 1,
            horizonDays: 365,
            phase: 'morning',
            roundsLeft: 3,
          },
          finance: { cashCents: 100_000, debtCents: 0, operatingLineCents: 0 },
          weather: {
            today: {
              tMaxC: 24,
              tMinC: 12,
              windMs: 3,
              precipMm: 0,
              relativeHumidityPct: 55,
            },
            days: [],
          },
          fields: [],
          herds: [],
          machines: [],
          workers: [],
          housings: [],
          inventory: [],
          crops: [],
          products: [],
          records: [],
          marketPrices: [],
          alerts: [],
          deadlines: [],
          workOrders: [],
          tools: [],
          roundBudget: { used: 0, left: 3, max: 3 },
          desks: {
            apiary: {
              hives: [
                {
                  colonyId: 'B-001',
                  healthPct: 82,
                  honeyKg: 12.5,
                  queenStatus: 'queenright',
                  inBloom: true,
                  rentedForPollination: true,
                  creditedBlockId: 'F-1',
                },
              ],
            },
          },
        } as never,
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(markup).toContain('On-farm: 0');
    expect(markup).toContain('rented out: 1');
    expect(markup).toContain('rented out');
  });
});

describe('dairy milk check net', () => {
  test('carries the published grade multiplier beside the SCC and missed-milking factors', () => {
    const [row] = dairyHerdRows(
      [{ id: 'H-1', speciesId: 'dairy_cow', tankTempC: 4 }],
      [{ herdId: 'H-1', scc: 100, milkingsMissed: 1 }],
      [
        {
          herdId: 'H-1',
          sccScore: 100,
          sccDiscountFactor: 0.98,
          missedMilkingFactor: 0.85,
          milkGrade: { grade: 'standard', multiplier: 0.95, reasons: [] },
        },
      ],
    );
    expect(row?.milkGrade).toBe('standard');
    expect(row?.milkGradeMultiplier).toBe(0.95);
  });
});

describe('program plan per-acre fee text', () => {
  test('formats feeCentsPerAcre as money per acre and adds the acres total', () => {
    const plan = programPlan({
      program: {
        id: 'APP-1',
        kind: 'application',
        label: 'EQIP application',
        fields: { feeCentsPerAcre: 2500 },
      },
      acres: 40,
    });
    const texts = plan.lines.map((line) => `${line.label}: ${line.value}`);
    expect(texts).toContain('Fee Cents Per Acre: $25.00/acre');
    expect(texts).toContain('Fee Cents Per Acre total: $1,000.00');
  });
});

describe('finance desk insurance appeal policy', () => {
  test('renders the published appeal window and prevented-planting events', () => {
    const markup = renderToStaticMarkup(
      createElement(FinanceDesk, {
        context: {
          turnId: 't',
          session: { day: 20, phase: 'morning' },
          observation: undefined,
          weather: { today: {}, days: [] },
          alerts: [],
          deadlines: [],
          records: [],
          marketPrices: [],
          finance: { cashCents: 1000 },
          tools: [],
          roundBudget: { used: 0, left: 3, max: 3 },
          desks: {
            insurance: {
              policies: [
                {
                  policyId: 'POL-1',
                  status: 'active',
                  covering: true,
                  coverageLevel: 0.75,
                  unitStructure: 'basic',
                  fields: [],
                  insuredAcres: 10,
                  aph: 150,
                  projectedPriceCents: 450,
                  guaranteeCentsPerAcre: 50_625,
                  guaranteeCents: 506_250,
                  premiumCents: 5000,
                  subsidyPct: 60,
                  salesClosingDay: 40,
                  acreageReportDay: 70,
                  premiumDueDay: 200,
                },
              ],
              totalGuaranteeCents: 506_250,
              totalPremiumCents: 5000,
              coveringPolicies: 1,
              appealPolicy: {
                windowDays: 30,
                windowStarts: 'loss day',
                restores: ['indemnity'],
                doesNotRestore: ['fee'],
                requires: ['records'],
                paysAs: 'cash',
              },
              preventedPlantingEvents: ['flood', 'drought'],
              adjusterHoldDays: 14,
            },
          },
        } as never,
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(markup).toContain('Appeal window: 30 days from loss day');
    expect(markup).toContain('restores indemnity');
    expect(markup).toContain('Prevented-planting events: flood, drought');
    expect(markup).toContain('Adjuster hold after a reported loss: 14 days');
  });
});

describe('finance desk obligations urgency sections', () => {
  test('groups obligations by engine severity with headings', () => {
    const markup = renderToStaticMarkup(
      createElement(FinanceDesk, {
        context: {
          turnId: 't',
          session: { day: 20, phase: 'morning' },
          observation: undefined,
          weather: { today: {}, days: [] },
          alerts: [],
          deadlines: [
            { id: 'd-overdue', kind: 'loan', daysUntil: -2 },
            { id: 'd-soon', kind: 'tax', daysUntil: 5 },
            { id: 'd-later', kind: 'policy', daysUntil: 40 },
          ],
          records: [],
          marketPrices: [],
          finance: { cashCents: 1000 },
          tools: [],
          roundBudget: { used: 0, left: 3, max: 3 },
          desks: {},
        } as never,
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(markup).toContain('Overdue (1)');
    expect(markup).toContain('Soon (1)');
    expect(markup).toContain('Later (1)');
  });
});

describe('haul and settle wizard gating', () => {
  test('blocks the delivery step when the quantity is zero', async () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    const context = {
      session: { day: 10, yearIndex: 0, roundsLeft: 3, phase: 'morning' },
      finance: { cashCents: 1000, debtCents: 0, operatingLineCents: 0 },
      weather: { today: null, days: [] },
      fields: [],
      herds: [],
      machines: [],
      workers: [],
      housings: [],
      inventory: [],
      crops: [],
      products: [],
      records: [],
      marketPrices: [],
      alerts: [],
      deadlines: [],
      workOrders: [],
      tools: [],
      roundBudget: { used: 0, left: 3, max: 3 },
      desks: {
        sales: {
          saleableLots: [
            {
              lotId: 'LOT-1',
              cropId: 'corn',
              quantity: 100,
              unit: 'bu',
              grade: '2',
              basePriceCentsPerUnit: 450,
              netQuoteCentsPerUnit: 430,
              moisturePct: 15,
              phiViolated: false,
              sampleGradeSuspected: false,
              wetHoldingHours: 0,
              wetHoldingLimitHours: null,
              enablingTool: 'sell_grain',
            },
          ],
        },
      },
    };
    const actions = [
      {
        id: 'schedule-delivery',
        verb: 'market',
        label: 'Schedule delivery',
        description: 'Book a haul.',
        toolName: 'schedule_delivery',
        available: true,
        propertyKeys: ['lot_id', 'quantity'],
        suggestedValues: {},
        targets: [],
        inputs: [],
      },
    ];
    await reactAct(async () => {
      root.render(
        createElement(HaulSettleWizard, {
          context: context as never,
          actions: actions as never,
          onOpenAction: () => undefined,
          onClose: () => undefined,
        }),
      );
    });
    await reactAct(async () => {
      fireEvent.click(getByRole(container, 'button', { name: /Review/i }));
    });
    const quantity = container.querySelector(
      'input[aria-label="Quantity to deliver"]',
    );
    expect(quantity).not.toBeNull();
    await reactAct(async () => {
      fireEvent.input(quantity as Element, { target: { value: '0' } });
    });
    expect(container.textContent).toContain(
      'Quantity must be between 1 and 100 bu.',
    );
    const nextButtons = Array.from(container.querySelectorAll('button')).filter(
      (button) =>
        /Review|Confirm|Schedule delivery/i.test(button.textContent ?? ''),
    );
    expect(
      nextButtons.every((button) => (button as HTMLButtonElement).disabled),
    ).toBe(true);
    await reactAct(async () => {
      root.unmount();
    });
    container.remove();
  });
  test('refuses to offer a settle action for an unrecognised booking status', async () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    const context = {
      session: { day: 10, yearIndex: 0, roundsLeft: 3, phase: 'morning' },
      finance: { cashCents: 1000, debtCents: 0, operatingLineCents: 0 },
      weather: { today: null, days: [] },
      fields: [],
      herds: [],
      machines: [],
      workers: [],
      housings: [],
      inventory: [],
      crops: [],
      products: [],
      records: [
        {
          kind: 'delivery_booking',
          id: 'BOOK-7',
          fields: { status: 'mystery_state', dueDay: 12 },
        },
      ],
      marketPrices: [],
      alerts: [],
      deadlines: [],
      workOrders: [],
      tools: [],
      roundBudget: { used: 0, left: 3, max: 3 },
      desks: {
        sales: {
          saleableLots: [
            {
              lotId: 'LOT-1',
              cropId: 'corn',
              quantity: 100,
              unit: 'bu',
              grade: '2',
              basePriceCentsPerUnit: 450,
              netQuoteCentsPerUnit: 430,
              moisturePct: 15,
              phiViolated: false,
              sampleGradeSuspected: false,
              wetHoldingHours: 0,
              wetHoldingLimitHours: null,
              enablingTool: 'sell_grain',
            },
          ],
        },
      },
    };
    const actions = [
      {
        id: 'settle-elevator',
        verb: 'market',
        label: 'Settle at elevator',
        description: 'Settle the haul.',
        toolName: 'settle_elevator',
        available: true,
        propertyKeys: ['lot_id', 'ticket_id'],
        suggestedValues: {},
        targets: [],
        inputs: [],
      },
    ];
    await reactAct(async () => {
      root.render(
        createElement(HaulSettleWizard, {
          context: context as never,
          actions: actions as never,
          onOpenAction: () => undefined,
          onClose: () => undefined,
        }),
      );
    });
    await reactAct(async () => {
      fireEvent.click(getByRole(container, 'button', { name: /Review/i }));
    });
    await reactAct(async () => {
      fireEvent.click(getByRole(container, 'button', { name: /Booking/i }));
    });
    expect(container.textContent).toContain('is not recognised');
    const review = getByRole(container, 'button', { name: /Review/i });
    expect((review as HTMLButtonElement).disabled).toBe(true);
    expect(container.textContent).not.toContain(
      'Next step: Settle at elevator',
    );
    await reactAct(async () => {
      root.unmount();
    });
    container.remove();
  });
});

describe('program spot-check tolerance and variance', () => {
  test('parses the published tolerance and current variance beside the note', () => {
    const spot = spotCheckStatus({
      spot_check_due_day: 120,
      spot_check_tolerance: 5,
      spot_check_variance: 7,
    });
    expect(spot.dueDay).toBe(120);
    expect(spot.tolerance).toBe(5);
    expect(spot.variance).toBe(7);
    expect(spot.note).toContain('5');
  });
});

describe('welfare transition timeline', () => {
  test('renders a year-by-year transition milestone strip with days remaining', () => {
    const markup = renderToStaticMarkup(
      createElement(CertificationDesk, {
        context: {
          session: { day: 50, yearIndex: 0 },
          records: [],
          deadlines: [],
          alerts: [],
          desks: {},
          observation: {
            welfareCertification: {
              certificationId: 'welfare',
              name: 'Welfare certification',
              status: 'applying',
              transitionYears: 3,
              transitionStartedYearIndex: 0,
              transitionDaysRemaining: 200,
              premiumCarryoverOnly: false,
              productIds: [],
              processorOutlets: [],
              recordsComplete: false,
              herds: [],
            },
          },
        } as never,
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(markup).toContain('Transition timeline');
    expect(markup).toContain('Year 1 · transition');
    expect(markup).toContain('Year 3 · certification');
    expect(markup).toContain('200 day(s) remaining in the transition');
  });

  test('renders the published welfare band thresholds', () => {
    const markup = renderToStaticMarkup(
      createElement(CertificationDesk, {
        context: {
          session: { day: 50, yearIndex: 0 },
          records: [],
          deadlines: [],
          alerts: [],
          desks: {},
          observation: {
            welfareCertification: {
              certificationId: 'welfare',
              name: 'Welfare certification',
              status: 'not_enrolled',
              premiumPct: 5,
              feeCentsPerAcre: 100,
              auditChancePct: 5,
              annualRecordRequirement: 2,
              transitionYears: 1,
              minimumStandard: 50,
              premiumFloor: 65,
              premiumCarryoverOnly: false,
              productIds: [],
              processorOutlets: [],
              recordsComplete: false,
              herds: [],
            },
          },
        } as never,
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(markup).toContain('at 65+ earns the premium');
    expect(markup).toContain('at 50+ it meets the buyer minimum standard');
  });
});

describe('people desk span-of-control gate', () => {
  test('flags a full span and offers the release-report action', () => {
    const markup = renderToStaticMarkup(
      createElement(PeopleDesk, {
        context: {
          turnId: 'turn-1',
          session: {
            sessionId: 's',
            runRef: 'r',
            mode: 'manual',
            status: 'awaiting_turn',
            participant: 'local',
            seedVisible: false,
            day: 3,
            yearIndex: 0,
            horizonDays: 365,
            phase: 'morning',
            roundsLeft: 4,
            cashCents: 100_000,
            debtCents: 0,
            autonomyLabel: 'human',
            practice: false,
            resumable: false,
          },
          observation: {},
          weather: { today: null, days: [] },
          alerts: [],
          deadlines: [],
          fields: [],
          herds: [],
          workOrders: [],
          machines: [],
          workers: [
            {
              workerId: 'W-1',
              name: 'Sam',
              role: 'foreman',
              wageCentsPerHour: 2500,
              skill: 0.7,
              fatigue: 20,
              hoursUsedToday: 2,
              hoursBudget: 10,
              shiftHours: 12,
              spanUsed: 6,
              spanLimit: 6,
            },
          ],
          housings: [],
          inventory: [],
          crops: [],
          products: [],
          records: [],
          marketPrices: [],
          finance: { cashCents: 100_000, debtCents: 0, operatingLineCents: 0 },
          tools: [],
          roundBudget: { used: 1, left: 4, max: 5 },
        } as never,
        detail: undefined,
        actions: [
          {
            id: 'assign-report',
            verb: 'people',
            label: 'Assign a reporting line',
            description:
              'Place a hand under a foreman or back under the owner.',
            toolName: 'assign_report',
            available: true,
            propertyKeys: [],
            suggestedValues: {},
            targets: [],
            inputs: [],
          },
          {
            id: 'hire-worker',
            verb: 'people',
            label: 'Hire a worker',
            description: 'Hire a worker.',
            toolName: 'hire_worker',
            available: true,
            propertyKeys: [],
            suggestedValues: {},
            targets: [],
            inputs: [],
          },
        ] as never,
        onOpenAction: () => undefined,
      }),
    );
    expect(markup).toContain('Span of control full');
    expect(markup).toContain('Release a report');
  });
});

describe('herd disease contact factor', () => {
  test('carries the published within-herd contact factor on the care row', () => {
    const rows = herdCareRows({
      herdCare: [
        {
          herdId: 'H-1',
          due: [],
          neglected: false,
          withdrawalTicks: 0,
          disease: {
            pathogen: 'brd',
            severity: 2,
            quarantined: false,
            contactFactor: 1.35,
            neighbourPressure: 1.1,
          },
        },
      ],
    });
    expect(rows[0]?.disease?.contactFactor).toBe(1.35);
    expect(rows[0]?.disease?.neighbourPressure).toBe(1.1);
  });
});

describe('nav machinery drilldown', () => {
  test('lists per-machine resale and condition inside the NAV breakdown', () => {
    const markup = renderToStaticMarkup(
      createElement(FinanceDesk, {
        context: {
          turnId: 't',
          session: { day: 20, phase: 'morning' },
          observation: undefined,
          weather: { today: {}, days: [] },
          alerts: [],
          deadlines: [],
          records: [],
          marketPrices: [],
          finance: { cashCents: 1_000, navCents: 5_000 },
          tools: [],
          roundBudget: { used: 0, left: 3, max: 3 },
          machines: [
            {
              machineId: 'M-1',
              name: 'Tractor',
              condition: 82,
              resaleValueCents: 1_245_000,
            },
          ],
          desks: {},
        } as never,
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(markup).toContain('Machinery values (1)');
    expect(markup).toContain('Tractor');
    expect(markup).toContain('$12,450.00');
    expect(markup).toContain('condition 82%');
  });
});
