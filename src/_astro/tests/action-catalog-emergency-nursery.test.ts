import { describe, expect, test } from 'bun:test';
import type { ToolView, TurnContext } from '../src/api/types.ts';
import { buildGameActions } from '../src/game/action-catalog.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#action-catalog-emergency-nursery]]
function tool(overrides: Partial<ToolView> & Pick<ToolView, 'name'>): ToolView {
  return {
    domain: 'operations',
    action: 'act',
    description: 'Do the thing.',
    phase: '*',
    readOnly: false,
    acceptsDryRun: true,
    available: true,
    inputSchema: { type: 'object', properties: {} },
    inputSchemaGenerated: false,
    ...overrides,
  };
}

function context(overrides: Partial<TurnContext> = {}): TurnContext {
  const desks = {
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
          { id: 'sandbag', label: 'Sandbag openings', costCents: 2500 },
        ],
        lateResponse: false,
        deadlineDay: 42,
        lossPerDayCents: 22_000,
        responseScore: 0,
      },
    ],
    transplants: {
      batchCount: 1,
      readyBatches: 1,
      nightMinC: 3,
      weatherFactor: 0.95,
      batches: [
        {
          batchId: 'TRANS-0-1',
          cropId: 'pumpkin',
          nurseryFieldId: 'F-001',
          cells: 100,
          healthPct: 96,
          readyYearIndex: 0,
          readyDay: 1,
          readyThroughYearIndex: 0,
          readyThroughDay: 30,
          readyNow: true,
          daysToReady: 0,
          windowDaysRemaining: 20,
          nightMinC: 3,
          nightWeatherFactor: 0.95,
          expectedEstablishmentPct: 91,
        },
      ],
      alerts: [],
    },
    infrastructure: {
      structures: [
        {
          id: 'ST-1',
          condition: 80,
          resaleValueCents: 500_000,
          stormDamagePct: 0,
          floodProtected: true,
          cause: null,
        },
      ],
      assets: [],
    },
  } as unknown as TurnContext['desks'];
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
    fields: [{ fieldId: 'F-001', cropId: 'corn', stage: 'growing', acres: 40 }],
    herds: [],
    workOrders: [],
    machines: [
      {
        machineId: 'M-001',
        name: 'Tractor',
        condition: 60,
        resaleValueCents: 4_000_000,
      },
    ],
    workers: [],
    housings: [],
    inventory: [],
    crops: [{ cropId: 'pumpkin', name: 'Pumpkin' }],
    products: [],
    records: [],
    marketPrices: [],
    finance: { cashCents: 100_000, debtCents: 0, operatingLineCents: 0 },
    tools: [
      tool({
        name: 'respond_to_incident',
        inputSchema: {
          type: 'object',
          properties: {
            incidentId: { type: 'string' },
            action: { type: 'string' },
          },
        },
      }),
      tool({
        name: 'protect_flood_assets',
        inputSchema: {
          type: 'object',
          properties: {
            assetId: { type: 'string' },
            payForSandbags: { type: 'boolean' },
          },
        },
      }),
      tool({
        name: 'raise_transplants',
        domain: 'field_work',
        inputSchema: {
          type: 'object',
          properties: {
            fieldId: { type: 'string' },
            cropId: { type: 'string' },
            cells: { type: 'integer' },
          },
        },
      }),
      tool({
        name: 'plant_transplants',
        domain: 'field_work',
        inputSchema: {
          type: 'object',
          required: ['batchId'],
          properties: {
            fieldId: { type: 'string' },
            batchId: { type: 'string' },
            frostOverride: { type: 'boolean' },
          },
        },
      }),
    ],
    roundBudget: { used: 1, left: 4, max: 5 },
    desks,
    ...overrides,
  };
}

describe('emergency and nursery verbs', () => {
  test('respond-incident targets the open incident and asks for a playbook action', () => {
    const action = buildGameActions(context()).find(
      (entry) => entry.id === 'respond-incident',
    );
    expect(action?.available).toBe(true);
    expect(action?.targets[0]).toMatchObject({ id: 'INC-1' });
    expect(action?.targets[0]?.detail).toContain('next: sandbag');
    expect(action?.inputs.map((input) => input.key)).toContain('action');
  });

  test('protect-flood-assets offers real machines, structures and assets', () => {
    const action = buildGameActions(context()).find(
      (entry) => entry.id === 'protect-flood-assets',
    );
    const assetInput = action?.inputs.find((input) => input.key === 'assetId');
    expect(assetInput?.kind).toBe('select');
    const values = assetInput?.options?.map((option) => option.value) ?? [];
    expect(values).toContain('M-001');
    expect(values).toContain('ST-1');
  });

  test('plant-transplants takes the destination field and a batch id', () => {
    const action = buildGameActions(context()).find(
      (entry) => entry.id === 'plant-transplants',
    );
    expect(action?.available).toBe(true);
    expect(action?.targets[0]).toMatchObject({ id: 'F-001' });
    expect(action?.inputs.map((input) => input.key)).toContain('batchId');
    expect(action?.inputs.map((input) => input.key)).toContain('frostOverride');
  });

  test('raise-transplants takes the crop and the plug count', () => {
    const action = buildGameActions(context()).find(
      (entry) => entry.id === 'raise-transplants',
    );
    expect(action?.available).toBe(true);
    const cropInput = action?.inputs.find((input) => input.key === 'cropId');
    expect(cropInput?.kind).toBe('select');
    expect(cropInput?.options?.[0]).toMatchObject({ value: 'pumpkin' });
    expect(action?.inputs.map((input) => input.key)).toContain('cells');
  });
});
