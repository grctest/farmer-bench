import { describe, expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { SecurityDesk } from '../src/components/game/security-desk.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#security-desk]]
function context(overrides: Record<string, unknown> = {}): TurnContext {
  return {
    session: {
      day: 40,
      yearIndex: 0,
      horizonDays: 365,
      phase: 'morning',
      roundsLeft: 3,
    },
    finance: { cashCents: 500_000, debtCents: 0, operatingLineCents: 0 },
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
    desks: {},
    ...overrides,
  } as unknown as TurnContext;
}

function render(props: Parameters<typeof SecurityDesk>[0]): Window {
  const markup = renderToStaticMarkup(createElement(SecurityDesk, props));
  const window = new Window();
  window.document.body.innerHTML = markup;
  return window;
}

describe('security desk', () => {
  test('empty desk states what is missing without inventing a meter', () => {
    const text = render({
      context: context(),
      detail: undefined,
      actions: [],
      onOpenAction: () => undefined,
    }).document.body.textContent;
    expect(text).toContain('Security desk');
    expect(text).toContain('No security controls installed');
    expect(text).toContain('Deterrence meter: unavailable');
    expect(text).toContain('Patrol clock: unavailable');
    expect(text).not.toContain('undefined');
  });

  test('lists installed controls and open alarms from records', () => {
    const text = render({
      context: context({
        records: [
          {
            kind: 'control',
            id: 'SC-1',
            label: 'Perimeter alarm',
            fields: { controlId: 'alarm', siteId: 'yard', conditionPct: 92 },
          },
          {
            kind: 'alarm',
            id: 'ALARM-1',
            fields: { siteId: 'yard', investigated: false },
          },
        ],
        alerts: [{ message: 'Uninvestigated alarm at yard' }],
      }),
      detail: undefined,
      actions: [],
      onOpenAction: () => undefined,
    }).document.body.textContent;
    expect(text).toContain('Controls: 1');
    expect(text).toContain('Alarms: 1');
    expect(text).toContain('Open alarms: 1');
    expect(text).toContain('SC-1');
    expect(text).toContain('condition 92%');
    expect(text).toContain('Uninvestigated alarm at yard');
  });

  test('shows inbox theft notes when the session log has them', () => {
    const text = render({
      context: context(),
      detail: {
        inbox: [
          {
            id: 'I-1',
            tool: 'get_security_status',
            code: 'OK',
            text: 'Theft at yard: 2 tools stolen',
            at: '2026-01-01T00:00:00Z',
          },
        ],
      },
      actions: [],
      onOpenAction: () => undefined,
    } as unknown as Parameters<typeof SecurityDesk>[0]).document.body
      .textContent;
    expect(text).toContain('Theft at yard: 2 tools stolen');
    expect(text).toContain('get_security_status');
  });
});

describe('security desk gates', () => {
  test('teaches what a gate is when none exist', () => {
    const text = render({
      context: context({
        desks: {
          infrastructure: {
            gates: [],
            perimeter: {
              theftExposureFactor: 1,
              theftDeterrenceFactor: 1,
              gateUpliftPct: 0,
              fenceUpliftPct: 0,
              failedAssetIds: [],
            },
          },
        },
      }),
      detail: undefined,
      actions: [],
      onOpenAction: () => undefined,
    }).document.body.textContent;
    expect(text).toContain('No gates yet');
  });

  test('shows lock state, access list and theft contribution', () => {
    const text = render({
      context: context({
        desks: {
          infrastructure: {
            gates: [
              {
                id: 'GATE-1',
                conditionPct: 34,
                dueDay: 140,
                daysUntilDue: 2,
                overdueDays: 0,
                failed: true,
                servesFieldId: 'F-001',
                lastInspectedDay: 12,
                lastInspectedYearIndex: 0,
                lock: { siteId: 'F-001', installed: true },
                access: [
                  {
                    entry: 'F-001',
                    state: 'blocked',
                    reason:
                      'gate failed; pasture assignment is blocked and theft exposure rises',
                  },
                ],
              },
            ],
            perimeter: {
              theftExposureFactor: 1.2,
              theftDeterrenceFactor: 0.8,
              gateUpliftPct: 20,
              fenceUpliftPct: 0,
              failedAssetIds: ['GATE-1'],
            },
          },
        },
      }),
      detail: undefined,
      actions: [],
      onOpenAction: () => undefined,
    }).document.body.textContent;
    expect(text).toContain('Gate access');
    expect(text).toContain('GATE-1');
    expect(text).toContain('Serves field F-001');
    expect(text).toContain('2 days until inspection');
    expect(text).toContain('blocked');
    expect(text).toContain('Locks: installed');
    expect(text).toContain('1.20x');
    expect(text).toContain('gate contributed +20%');
    expect(text).toContain('failed perimeter: GATE-1');
    expect(text).not.toContain('undefined');
  });

  test('marks an overdue gate inspection', () => {
    const text = render({
      context: context({
        desks: {
          infrastructure: {
            gates: [
              {
                id: 'GATE-2',
                conditionPct: 90,
                dueDay: 140,
                daysUntilDue: 0,
                overdueDays: 4,
                failed: false,
                servesFieldId: null,
                lastInspectedDay: null,
                lastInspectedYearIndex: null,
                lock: { siteId: 'yard', installed: false },
                access: [
                  {
                    entry: 'yard',
                    state: 'open',
                    reason: 'gate passable; no access block is recorded',
                  },
                ],
              },
            ],
          },
        },
      }),
      detail: undefined,
      actions: [],
      onOpenAction: () => undefined,
    }).document.body.textContent;
    expect(text).toContain('Serves yard and all fields');
    expect(text).toContain('overdue 4 days');
    expect(text).toContain('Last inspected: never');
    expect(text).toContain('Locks: not installed');
  });
});

describe('security desk incidents', () => {
  test('shows open incidents with deadline, daily loss and remaining steps', () => {
    const text = render({
      context: context({
        desks: {
          incidents: [
            {
              id: 'INC-1',
              kind: 'diesel_spill',
              status: 'responding',
              remainingActions: ['contain', 'report'],
              deadlineDay: 45,
              lossPerDayCents: 12_500,
              responseScore: 40,
            },
          ],
          floodProtected: { machines: 3, structures: 1 },
        },
      }),
      detail: undefined,
      actions: [],
      onOpenAction: () => undefined,
    }).document.body.textContent;
    expect(text).toContain('INC-1');
    expect(text).toContain('diesel_spill');
    expect(text).toContain('deadline day 45');
    expect(text).toContain('5 days left');
    expect(text).toContain('$125.00/day at risk');
    expect(text).toContain('containment 40%');
    expect(text).toContain('contain');
    expect(text).toContain('report');
    expect(text).toContain('3 machines');
  });

  test('says no open incidents when the slice is empty', () => {
    const text = render({
      context: context({ desks: { incidents: [] } }),
      detail: undefined,
      actions: [],
      onOpenAction: () => undefined,
    }).document.body.textContent;
    expect(text).toContain('No open incidents');
  });

  test('marks an overdue incident', () => {
    const text = render({
      context: context({
        desks: {
          incidents: [
            {
              id: 'INC-2',
              kind: 'fire',
              status: 'open',
              remainingActions: [],
              deadlineDay: 10,
              lossPerDayCents: 100,
            },
          ],
        },
      }),
      detail: undefined,
      actions: [],
      onOpenAction: () => undefined,
    }).document.body.textContent;
    expect(text).toContain('overdue');
  });
});

describe('security desk flood incident board', () => {
  test('attributes the flood, prices responses and lists yard assets', () => {
    const text = render({
      context: context({
        machines: [
          {
            machineId: 'M-1',
            name: 'Combine',
            condition: 90,
            resaleValueCents: 1_000_000,
            floodSafe: true,
            floodProtectedThroughDay: 44,
            floodProtectedYearIndex: 0,
          },
          {
            machineId: 'M-2',
            name: 'Baler',
            condition: 70,
            resaleValueCents: 200_000,
            lastFloodDamageEventId: 'EV-FLOOD',
            lastFloodDamageYearIndex: 0,
          },
        ],
        desks: {
          incidents: [
            {
              id: 'INC-1',
              kind: 'flood',
              status: 'open',
              openedDay: 40,
              openedYearIndex: 0,
              severity: 'high',
              eventId: 'EV-FLOOD',
              remainingActions: ['sandbag'],
              remainingActionOptions: [
                {
                  id: 'sandbag',
                  label: 'Sandbag critical openings',
                  costCents: 2500,
                },
              ],
              lateResponse: false,
              deadlineDay: 42,
              lossPerDayCents: 22_000,
              responseScore: 0,
            },
          ],
          floodProtected: { machines: 1, structures: 1 },
          infrastructure: {
            structures: [
              {
                id: 'ST-1',
                condition: 80,
                resaleValueCents: 500_000,
                stormDamagePct: 20,
                floodProtected: true,
                coldStore: true,
                floodProtectedThroughDay: 44,
                floodProtectedYearIndex: 0,
                cause: 'flood',
              },
            ],
            assets: [],
          },
        },
      }),
      detail: undefined,
      actions: [],
      onOpenAction: () => undefined,
    }).document.body.textContent;
    expect(text).toContain('severity high');
    expect(text).toContain('opened day 40');
    expect(text).toContain('from EV-FLOOD');
    expect(text).toContain('Sandbag critical openings');
    expect(text).toContain('$25.00');
    expect(text).toContain('flood-safe');
    expect(text).toContain('protected through day 44');
    expect(text).toContain('cold store');
    expect(text).toContain('last flood damage');
    expect(text).toContain('Not published');
    expect(text).not.toContain('undefined');
  });

  test('teaches the quiet yard when no flood incident is open', () => {
    const text = render({
      context: context(),
      detail: undefined,
      actions: [],
      onOpenAction: () => undefined,
    }).document.body.textContent;
    expect(text).toContain('No flood incident open');
  });
});

describe('security desk flood watch', () => {
  test('shows rain, flood incidents, protection and emergency actions with reasons', () => {
    const text = render({
      context: context({
        weather: {
          today: null,
          days: [
            {
              offset: 0,
              day: 40,
              tMinC: 12,
              tMaxC: 24,
              precipMm: 12.5,
              windMs: 3,
              relativeHumidityPct: 70,
              solarMj: 10,
              basis: 'settled',
            },
          ],
        },
        desks: {
          incidents: [
            {
              id: 'INC-FLOOD',
              kind: 'flood',
              status: 'open',
              severity: 'high',
              eventId: 'EV-FLOOD',
              remainingActions: ['sandbag'],
              deadlineDay: 42,
              lossPerDayCents: 22_000,
            },
            {
              id: 'INC-SPILL',
              kind: 'diesel_spill',
              status: 'open',
              remainingActions: [],
              deadlineDay: 45,
              lossPerDayCents: 12_500,
            },
          ],
          floodProtected: { machines: 2, structures: 1 },
        },
      }),
      detail: undefined,
      actions: [
        {
          id: 'protect-flood-assets',
          verb: 'specialist',
          label: 'Protect assets from a flood',
          description: 'Move a machine to high ground or sandbag a structure.',
          toolName: 'protect_flood_assets',
          propertyKeys: [],
          suggestedValues: {},
          targets: [],
          inputs: [],
          available: true,
        },
        {
          id: 'emergency-cool',
          verb: 'specialist',
          label: 'Emergency cool the tank',
          description: 'Cool the milk tank before the temperature spikes.',
          toolName: 'emergency_cool_tank',
          propertyKeys: [],
          suggestedValues: {},
          targets: [],
          inputs: [],
          available: false,
          reason: 'no milk in the tank',
        },
        {
          id: 'sell-grain',
          verb: 'market',
          label: 'Sell grain',
          description: 'Sell a lot at the elevator.',
          toolName: 'sell_crop',
          propertyKeys: [],
          suggestedValues: {},
          targets: [],
          inputs: [],
          available: true,
        },
      ],
      onOpenAction: () => undefined,
    } as unknown as Parameters<typeof SecurityDesk>[0]).document.body
      .textContent;
    expect(text).toContain('Flood watch');
    expect(text).toContain('12.5 mm');
    expect(text).toContain('settled');
    expect(text).toContain('Active flood incidents 1');
    expect(text).toContain('Protected 2 machines · 1 structure');
    expect(text).toContain('INC-FLOOD');
    expect(text).toContain('severity high');
    expect(text).toContain('deadline day 42');
    expect(text).toContain('$220.00/day at risk');
    expect(text).toContain('Protect assets from a flood');
    expect(text).toContain('Emergency cool the tank');
    expect(text).toContain('no milk in the tank');
    expect(text).not.toContain('Sell grain');
    expect(text).not.toContain('undefined');
  });

  test('does not invent rain, protection or a flood risk when nothing is published', () => {
    const text = render({
      context: context(),
      detail: undefined,
      actions: [],
      onOpenAction: () => undefined,
    }).document.body.textContent;
    expect(text).toContain('Flood watch');
    expect(text).toContain('Rain today unavailable · no weather row');
    expect(text).toContain(
      'Active flood incidents unavailable · no incident slice',
    );
    expect(text).toContain('Protected unavailable');
    expect(text).toContain('No flood incident open');
    expect(text).toContain(
      'No flood or emergency actions are offered in this turn',
    );
    expect(text).toContain('not published');
    expect(text).not.toContain('undefined');
  });
});
