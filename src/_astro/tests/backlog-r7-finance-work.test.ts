import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { ApiaryDesk } from '../src/components/game/apiary-desk.tsx';
import { FinanceDesk } from '../src/components/game/finance-desk.tsx';
import { InboxTab } from '../src/components/game/journal-panel.tsx';
import { WorkOrdersDesk } from '../src/components/game/work-orders-desk.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r7-finance-work]]
function context(overrides: Record<string, unknown> = {}): TurnContext {
  return {
    turnId: 'turn-r7',
    session: { day: 12, phase: 'morning' },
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
    finance: { cashCents: 100_000 },
    tools: [],
    roundBudget: { used: 0, left: 3, max: 3 },
    ...overrides,
  } as unknown as TurnContext;
}

function order(overrides: Record<string, unknown> = {}) {
  return {
    id: 'WO-1',
    operation: 'till',
    fieldId: 'F-001',
    status: 'queued',
    progressPct: 0,
    priority: 5,
    dueDay: 20,
    pausedReason: null,
    pausedDay: null,
    machineId: null,
    operatorId: null,
    acres: 10,
    createdTick: 40,
    createdDay: 11,
    createdYearIndex: 0,
    fairness: {
      waitTicks: 24,
      waitDays: 6,
      starvationWaitTicks: 32,
      longestWaiting: false,
    },
    ...overrides,
  };
}

describe('work orders round-7 renders', () => {
  test('prints day-based ages and the stale flag', () => {
    const markup = renderToStaticMarkup(
      createElement(WorkOrdersDesk, {
        context: context({
          workOrders: [order({ stale: true })],
        }),
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(markup).toContain('queued since day 11');
    expect(markup).toContain('waited 6 days');
    expect(markup).toContain('dispatch stale');
  });

  test('prints the current phase, per-phase boards and truck bound/free slots', () => {
    const markup = renderToStaticMarkup(
      createElement(WorkOrdersDesk, {
        context: context({
          capacity: {
            active: 1,
            queued: 0,
            paused: 0,
            machineSlots: 1,
            crewSlots: 2,
            serviceableTrucks: 1,
            phase: 'morning',
            windowHours: 4,
            daylightHours: 3,
            fieldHours: 3,
            overtimeHours: 0,
            crewHours: 4,
            machineHours: 4,
            truckHours: 4,
            truckSlots: 1,
            truckSlotsBound: 1,
            truckSlotsFree: 0,
            phases: [
              {
                phase: 'morning',
                windowHours: 4,
                daylightHours: 3,
                fieldHours: 3,
                overtimeHours: 0,
                crewHours: 4,
                machineHours: 4,
                truckHours: 4,
              },
              {
                phase: 'afternoon',
                windowHours: 4,
                daylightHours: 4,
                fieldHours: 4,
                overtimeHours: 0,
                crewHours: 4,
                machineHours: 4,
                truckHours: 4,
              },
              {
                phase: 'evening',
                windowHours: 4,
                daylightHours: 1,
                fieldHours: 1,
                overtimeHours: 0,
                crewHours: 4,
                machineHours: 4,
                truckHours: 4,
              },
              {
                phase: 'night',
                windowHours: 4,
                daylightHours: 0,
                fieldHours: 0,
                overtimeHours: 0,
                crewHours: 4,
                machineHours: 4,
                truckHours: 4,
              },
            ],
          },
        }),
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(markup).toContain('morning phase');
    expect(markup).toContain('Per-phase capacity');
    expect(markup).toContain('1 bound');
    expect(markup).toContain('0 free');
  });

  test('titles the capacity control with a player label, not the raw tool id', () => {
    const markup = renderToStaticMarkup(
      createElement(WorkOrdersDesk, {
        context: context({
          capacity: {
            active: 0,
            queued: 0,
            paused: 0,
            machineSlots: 1,
            crewSlots: 1,
            serviceableTrucks: 0,
          },
        }),
        actions: [
          {
            toolName: 'get_action_capacity',
            available: true,
            domain: 'scheduler',
          } as never,
        ],
        onOpenAction: () => undefined,
      }),
    );
    expect(markup).toContain('Open capacity details');
    expect(markup).toContain('title="Check action capacity"');
    expect(markup).not.toContain('title="get_action_capacity"');
  });

  test('warns on the last day before auto-cancel', () => {
    const markup = renderToStaticMarkup(
      createElement(WorkOrdersDesk, {
        context: context({
          desks: {
            carryover: {
              yearIndex: 0,
              day: 12,
              orders: [
                {
                  id: 'WO-P',
                  status: 'paused_weather',
                  pausedDays: 6,
                  overdueDays: 0,
                  overdueBumps: 0,
                  bumpCap: 2,
                  autoCancelDays: 7,
                  machineHoldRemainingDays: 0,
                  windowOpen: true,
                  operation: 'spray',
                  pausedReason: 'weather',
                },
              ],
              totalOrders: 1,
              shownOrders: 1,
              truncated: false,
            },
          },
        }),
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(markup).toContain('last day before auto-cancel');
    expect(markup).toContain('spray');
    expect(markup).toContain('weather');
  });
});

describe('finance desk round-7 renders', () => {
  test('renders credit build, lender review window and information spend', () => {
    const markup = renderToStaticMarkup(
      createElement(FinanceDesk, {
        context: context({
          desks: {
            finance: {
              cashCents: 100_000,
              creditBuild: {
                primePct: 7.5,
                rateBps: 950,
                rating: 'B',
                product: 'operating_line',
                denialOnRecord: false,
                standingScore: 72,
                standingFactor: 0.9,
                rolloverDay: 120,
              },
              informationFees: [
                {
                  category: 'subscription',
                  label: 'market_report',
                  totalCents: 2500,
                  entries: 2,
                  lastDay: 99,
                },
              ],
            },
            lender: {
              pledgedCollateralIds: [],
              payoffReadyIds: [],
              releasedLienIds: [],
              pledgedLots: [],
              receiptedGrainCents: 0,
              advanceCents: 120_000,
              advancePct: 60,
              enforcementActive: false,
              nextCovenantCheckDay: 160,
              reviewWindow: {
                open: true,
                openDay: 100,
                closeDay: 105,
                operatingLineDueDay: 200,
              },
              cureWindowDays: 10,
              standingBand: 'STABLE',
              rating: 'B',
              openBreaches: 0,
              packageComplete: true,
            },
          },
        }),
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    for (const text of [
      'Credit build',
      'Prime',
      '7.5%',
      '9.5%',
      'Lender standing',
      '72',
      'Rollover day',
      'Review window',
      'line due day 200',
      'cure window 10d',
      'Standing STABLE',
      '60% of collateral',
      'Information spend',
      '$25.00',
    ]) {
      expect(markup).toContain(text);
    }
  });
});

describe('apiary honey sale gate', () => {
  test('renders the honey grade, sale gate and grading issues', () => {
    const markup = renderToStaticMarkup(
      createElement(ApiaryDesk, {
        context: context({
          desks: {
            sales: {
              honey: {
                grade: 'B',
                moisturePct: 18.4,
                priceMultiplier: 0.9,
                saleBlocked: false,
                buyerPremiumPct: 3,
                issues: ['moisture 18.4% above grade A'],
              },
            },
          },
        }),
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(markup).toContain('Honey sale gate');
    expect(markup).toContain('grade B');
    expect(markup).toContain('Grading issues');
    expect(markup).toContain('moisture 18.4% above grade A');
  });
});

describe('journal inbox ten-row cap', () => {
  test('offers a show-all path past the ten-row cap', () => {
    const entries = Array.from({ length: 12 }, (_, index) => ({
      id: `I-${index + 1}`,
      tool: 'get_advice',
      code: 'OK',
      text: `Entry ${index + 1}`,
      at: '2026-01-01T00:00:00Z',
    }));
    const markup = renderToStaticMarkup(
      createElement(InboxTab, {
        entries,
        devMode: false,
        records: [],
        journal: [],
      }),
    );
    expect(markup).toContain('Showing 10 of 12 inbox entries');
    expect(markup).toContain('Show all 12');
  });
});
