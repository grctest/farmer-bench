import { describe, expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { ToolView, TurnContext } from '../src/api/types.ts';
import { PeopleDesk } from '../src/components/game/people-desk.tsx';
import { buildGameActions } from '../src/game/action-catalog.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#owner-day-side-income]]
function tool(overrides: Partial<ToolView> & Pick<ToolView, 'name'>): ToolView {
  return {
    domain: 'finance',
    action: 'act',
    description: 'Do the thing.',
    phase: '*',
    readOnly: false,
    acceptsDryRun: true,
    available: true,
    inputSchema: { type: 'object', properties: {} },
    inputSchemaGenerated: true,
    ...overrides,
  };
}

function context(overrides: Partial<TurnContext> = {}): TurnContext {
  return {
    turnId: 'turn-1',
    session: {
      sessionId: 'session-1',
      runRef: 'run-ref',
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
      createdAt: '2026-12-08T00:00:00.000Z',
      updatedAt: '2026-12-08T00:00:00.000Z',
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
        workerId: 'W-owner',
        name: 'Owner (you)',
        role: 'owner',
        owner: true,
        wageCentsPerHour: 0,
        fatigue: 30,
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
    tools: [
      tool({ name: 'quote_custom_job', domain: 'markets' }),
      tool({ name: 'accept_custom_job', domain: 'markets' }),
      tool({ name: 'record_ancillary_income' }),
      tool({ name: 'get_owner_status', domain: 'observe', readOnly: true }),
    ],
    roundBudget: { used: 1, left: 4, max: 5 },
    ...overrides,
  };
}

function render(element: ReturnType<typeof createElement>): Window {
  const window = new Window();
  window.document.body.innerHTML = renderToStaticMarkup(element);
  return window;
}

describe('owner day and side income catalog', () => {
  test('custom-job and ancillary tools are in the guided catalog', () => {
    const actions = buildGameActions(context());
    const byTool = new Map(actions.map((action) => [action.toolName, action]));
    expect(byTool.get('quote_custom_job')?.available).toBe(true);
    expect(byTool.get('accept_custom_job')?.available).toBe(true);
    const ancillary = byTool.get('record_ancillary_income');
    expect(ancillary?.available).toBe(true);
    expect(ancillary?.verb).toBe('market');
  });

  test("people desk renders the owner's day with the published hour budget", () => {
    const base = context();
    const window = render(
      createElement(PeopleDesk, {
        context: context({
          workOrders: [
            {
              id: 'WO-1',
              operation: 'till',
              fieldId: 'F-001',
              status: 'active',
              progressPct: 20,
              priority: 3,
              dueDay: 5,
              pausedReason: null,
              pausedDay: null,
              machineId: 'M-001',
              operatorId: 'W-owner',
              acres: 40,
            },
          ],
        }),
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    const text = window.document.body.textContent ?? '';
    expect(base.workOrders).toEqual([]);
    expect(text).toContain("Owner's day");
    expect(text).toContain('3 of 12 owner hours used');
    expect(text).toContain('9 left today');
    expect(text).toContain('10 h sustainable');
    expect(text).toContain('Owner-bound orders');
    expect(text).toContain('Till · Active');
    expect(
      window.document.querySelector('[aria-label="Copy order id: WO-1"]'),
    ).not.toBeNull();
  });

  test('side income lists published custom-work offers with their cap', () => {
    const base = context();
    const withDesk = context({
      desks: {
        sales: {
          customHire: {
            offers: [
              {
                offerId: 'OFF-1',
                rateCents: 5000,
                units: 10,
                licenceRequired: false,
                enablingTool: 'record_ancillary_income',
              },
            ],
            buyerStanding: 72,
            capCents: 100_000,
            enablingTool: 'post_custom_offer',
          },
        },
      },
    });
    expect(base.desks).toBeUndefined();
    const text = render(
      createElement(PeopleDesk, {
        context: withDesk,
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    ).document.body.textContent;
    expect(text).toContain('Side income');
    expect(text).toContain('OFF-1');
    expect(text).toContain('$50.00');
    expect(text).toContain('10 units');
    expect(text).toContain('season cap left $1,000.00');
  });

  test('side income explains an empty offer board', () => {
    const text = render(
      createElement(PeopleDesk, {
        context: context(),
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    ).document.body.textContent;
    expect(text).toContain(
      'No off-farm hours today. Your owner hours are all in the farm.',
    );
  });

  test('shows injury kind and days remaining on the injured worker badge', () => {
    const text = render(
      createElement(PeopleDesk, {
        context: context({
          workers: [
            {
              workerId: 'W-injured',
              name: 'Cutter',
              role: 'cutter',
              wageCentsPerHour: 2_000,
              fatigue: 10,
              injured: true,
              injury: {
                kind: 'sprain',
                severity: 'minor',
                daysRemaining: 2,
              },
            } as unknown as TurnContext['workers'][number],
          ],
        }),
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    ).document.body.textContent;
    expect(text).toContain('Injured · sprain 2d');
  });
});
