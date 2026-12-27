/** Round 73: curated entries for remaining raw status/structure tools. */
import { describe, expect, test } from 'bun:test';
import type { ToolView, TurnContext } from '../src/api/types.ts';
import { buildGameActions } from '../src/game/action-catalog.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#r73-agent3-curated-tools]]
function tool(name: string): ToolView {
  return {
    domain: 'market',
    action: name,
    description: 'Read or act on engine status.',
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

describe('curated status and structure actions', () => {
  test('expose guided actions instead of raw specialist fallbacks', () => {
    const names = [
      'get_livestock_movements',
      'get_disaster_aid_status',
      'report_crop_loss',
      'appeal_insurance_denial',
      'get_option_contracts',
      'get_contract_terms',
      'get_waste_status',
      'get_ecosystem_markets',
      'get_sensors',
      'get_lot_provenance',
      'sell_structure',
      'build_structure',
      'retire_enterprise',
    ];
    const actions = buildGameActions(context(names.map(tool)));
    for (const name of names) {
      const action = actions.find((entry) => entry.toolName === name);
      expect(action?.verb).not.toBe('specialist');
      expect(actions.some((entry) => entry.id === `tool:${name}`)).toBe(false);
    }
  });
});
