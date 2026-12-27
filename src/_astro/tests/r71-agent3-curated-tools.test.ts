/** Round 71: curated generator refuel and outage reporting actions. */
import { describe, expect, test } from 'bun:test';
import type { ToolView, TurnContext } from '../src/api/types.ts';
import { buildGameActions } from '../src/game/action-catalog.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#r71-agent3-curated-tools]]
function tool(name: string): ToolView {
  return {
    domain: 'machinery',
    action: name,
    description: 'Generator operation.',
    phase: '*',
    readOnly: false,
    acceptsDryRun: true,
    available: true,
    inputSchema: { type: 'object', properties: {} },
    inputSchemaGenerated: true,
    name,
  } as ToolView;
}

function context(tools: readonly ToolView[]): TurnContext {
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
    workers: [],
    housings: [],
    inventory: [],
    crops: [],
    products: [],
    records: [],
    marketPrices: [],
    finance: { cashCents: 100_000, debtCents: 0, operatingLineCents: 0 },
    tools,
  } as unknown as TurnContext;
}

describe('generator actions', () => {
  test('expose curated refuel and report actions instead of specialist fallbacks', () => {
    const names = [
      'refuel_generator',
      'report_grid_outage',
      'get_certifications',
    ];
    const actions = buildGameActions(context(names.map(tool)));
    for (const name of names) {
      const action = actions.find((entry) => entry.toolName === name);
      expect(action?.verb).not.toBe('specialist');
      expect(actions.some((entry) => entry.id === `tool:${name}`)).toBe(false);
    }
  });
});
