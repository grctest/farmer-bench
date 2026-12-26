/** Round-24 farm/market: context alerts carry their incident playbook fields into the needs-you row. */
import { describe, expect, test } from 'bun:test';
import type { TurnContext } from '../src/api/types.ts';
import { needsYouRows } from '../src/components/game/farm-desk.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r24-agent2]]
function context(overrides: Record<string, unknown> = {}): TurnContext {
  return {
    turnId: 'turn-r24',
    session: { day: 12, phase: 'morning' },
    observation: undefined,
    weather: { today: null, days: [] },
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
    finance: { cashCents: 100_000, debtCents: 0 },
    tools: [],
    roundBudget: { used: 0, left: 3, max: 3 },
    ...overrides,
  } as unknown as TurnContext;
}

describe('Context alerts on the needs-you row', () => {
  test('incident playbook fields are read from the served alert', () => {
    const rows = needsYouRows(
      context({
        alerts: [
          {
            id: 'evt-1',
            kind: 'event',
            message: 'Heat dome building over the valley',
            severity: 'critical',
            enablingTool: 'respond_incident',
            deadlineDay: 18,
            lossPerDayCents: 1_250,
            remainingActions: ['shade crew', 'cool herd'],
            responseScore: 50,
            confidence: 0.8,
          },
        ],
      }),
    );
    const row = rows.find((entry) => entry.id === 'alert:evt-1');
    expect(row).toBeDefined();
    expect(row?.detail).toContain('contain by day 18');
    expect(row?.detail).toContain('$12.50/day while open');
    expect(row?.detail).toContain('2 actions left');
    expect(row?.detail).toContain('response 50%');
    expect(row?.detail).toContain('confidence 80%');
  });

  test('an alert without playbook fields keeps the plain severity line', () => {
    const rows = needsYouRows(
      context({
        alerts: [
          {
            id: 'evt-2',
            kind: 'event',
            message: 'Water trough low',
            severity: 'warning',
          },
        ],
      }),
    );
    const row = rows.find((entry) => entry.id === 'alert:evt-2');
    expect(row?.detail).toBe('warning');
  });
});
