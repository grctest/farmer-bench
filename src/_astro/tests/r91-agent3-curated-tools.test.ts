/** Round 91: curated entries for additional raw status and action tools. */
import { describe, expect, test } from 'bun:test';
import type { ToolView, TurnContext } from '../src/api/types.ts';
import { buildGameActions } from '../src/game/action-catalog.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#r91-agent3-curated-tools]]
function tool(name: string): ToolView {
  return {
    domain: 'field_work',
    action: name,
    description: 'Farm status or action.',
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

const names = [
  'get_drift_risk',
  'return_equipment',
  'share_equipment',
  'claim_disaster_aid',
  'settle_power_export',
  'install_security_control',
  'record_crop_plan',
  'get_fsa_payment',
  'get_lender_status',
  'post_custom_offer',
  'get_chain_audit',
  'repair_structure',
  'get_processor_queue',
  'get_programs',
  'get_variety_ranking',
  'get_power_status',
  'set_automation',
  'cancel_ecosystem_enrollment',
  'get_wildlife_status',
];

describe('curated status and action tools', () => {
  test('expose guided actions instead of raw specialist fallbacks', () => {
    const actions = buildGameActions(context(names.map(tool)));
    for (const name of names) {
      const action = actions.find((entry) => entry.toolName === name);
      expect(action?.verb).not.toBe('specialist');
      expect(actions.some((entry) => entry.id === `tool:${name}`)).toBe(false);
    }
  });
});
