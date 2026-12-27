/** Round 74: curated entries for utility, structure, crew and subscription tools. */
import { describe, expect, test } from 'bun:test';
import type { ToolView, TurnContext } from '../src/api/types.ts';
import { buildGameActions } from '../src/game/action-catalog.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#r74-agent3-curated-tools]]
function tool(name: string): ToolView {
  return {
    domain: 'field_work',
    action: name,
    description: 'Farm action.',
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

describe('curated utility actions', () => {
  test('expose guided actions instead of raw specialist fallbacks', () => {
    const names = [
      'apply_manure',
      'build_root_storage',
      'cancel_work_order',
      'manage_greenhouse',
      'set_autonomy_policy',
      'subscribe',
    ];
    const actions = buildGameActions(context(names.map(tool)));
    for (const name of names) {
      const action = actions.find((entry) => entry.toolName === name);
      expect(action?.verb).not.toBe('specialist');
      expect(actions.some((entry) => entry.id === `tool:${name}`)).toBe(false);
    }
  });
});
