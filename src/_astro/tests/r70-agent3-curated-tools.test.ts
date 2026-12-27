/** Round 70: curated entries for insurance status, residue status and certification logging. */
import { describe, expect, test } from 'bun:test';
import type { ToolView, TurnContext } from '../src/api/types.ts';
import { buildGameActions } from '../src/game/action-catalog.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#r70-agent3-curated-tools]]
function tool(name: string): ToolView {
  return {
    domain: 'field_work',
    action: name,
    description: 'Read engine status.',
    phase: '*',
    readOnly: true,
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

describe('curated status actions', () => {
  test('expose guided actions instead of raw specialist fallbacks', () => {
    const names = [
      'get_insurance_status',
      'get_residue_status',
      'log_certification_record',
    ];
    const actions = buildGameActions(context(names.map(tool)));
    for (const name of names) {
      const action = actions.find((entry) => entry.toolName === name);
      expect(action?.verb).not.toBe('specialist');
      expect(actions.some((entry) => entry.id === `tool:${name}`)).toBe(
        false,
      );
    }
  });
});
