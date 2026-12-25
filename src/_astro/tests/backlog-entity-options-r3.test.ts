import { describe, expect, test } from 'bun:test';
import type { ToolView, TurnContext } from '../src/api/types.ts';
import { buildGameActions } from '../src/game/action-catalog.ts';
import { buildEntityOptions } from '../src/game/entity-options.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#entity-options]]
function tool(overrides: Partial<ToolView> & Pick<ToolView, 'name'>): ToolView {
  return {
    domain: 'animals',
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
    fields: [{ fieldId: 'F-001', cropId: 'corn', stage: 'growing', acres: 40 }],
    herds: [
      { id: 'H-001', herdId: 'H-001', speciesId: 'beef', head: 20 },
      { id: 'H-002', herdId: 'H-002', speciesId: 'beef', head: 12 },
    ],
    workOrders: [],
    machines: [],
    workers: [{ workerId: 'W-001', name: 'Alex', skill: 4 }],
    housings: [],
    inventory: [],
    crops: [],
    products: [],
    records: [],
    marketPrices: [],
    finance: { cashCents: 100_000, debtCents: 0, operatingLineCents: 0 },
    tools: [],
    roundBudget: { used: 0, left: 8, max: 8 },
    ...overrides,
  } as unknown as TurnContext;
}

function contextWithDesks(desks: Record<string, unknown>): TurnContext {
  return context({
    desks: desks as unknown as TurnContext['desks'],
  });
}

describe('backlog r3 entity option sources', () => {
  test('publishes incidentId and eventId from the incident projection', () => {
    const options = buildEntityOptions(
      contextWithDesks({
        incidents: [
          {
            id: 'INC-1',
            kind: 'flood',
            status: 'open',
            severity: 'high',
            eventId: 'EVT-1',
            openedDay: 10,
            remainingActions: ['sandbag'],
            deadlineDay: 12,
            lossPerDayCents: 50_000,
          },
        ],
        disaster: {
          events: [
            {
              eventId: 'EVT-1',
              name: 'Spring flood',
              severity: 'high',
              daysRemaining: 4,
              filed: false,
            },
            {
              eventId: 'EVT-2',
              name: 'Hail storm',
              severity: 'medium',
              daysRemaining: 2,
              filed: true,
            },
          ],
        },
        information: {
          eventOffers: [
            {
              eventId: 'EVT-3',
              phase: 'summer',
              feeCents: 2_000,
              ownerHours: 1,
              alreadyAttended: false,
            },
          ],
        },
      }),
    );
    expect(options['incidentId']?.map((entry) => entry.value)).toEqual([
      'INC-1',
    ]);
    expect(options['eventId']?.map((entry) => entry.value)).toEqual([
      'EVT-1',
      'EVT-2',
      'EVT-3',
    ]);
  });

  test('publishes auctionId from the open land auctions', () => {
    const options = buildEntityOptions(
      contextWithDesks({
        sales: {
          auctions: {
            land: [
              {
                lotId: 'LOT-9',
                parcelId: 'P-7',
                kind: 'auction',
                status: 'open',
                openingBidCents: 400_000,
                reserveCents: 500_000,
              },
            ],
            machines: [],
          },
        },
      }),
    );
    expect(options['auctionId']?.map((entry) => entry.value)).toEqual([
      'LOT-9',
    ]);
  });

  test('publishes colonyId from the apiary colonies', () => {
    const options = buildEntityOptions(
      contextWithDesks({
        apiary: [
          {
            colonyId: 'COL-1',
            healthPct: 82,
            honeyKg: 14,
            withdrawalActive: false,
            inBloom: true,
          },
        ],
      }),
    );
    expect(options['colonyId']?.map((entry) => entry.value)).toEqual(['COL-1']);
  });

  test('publishes planId, neighbourId, complaintId and custom-hire offerId', () => {
    const options = buildEntityOptions(
      contextWithDesks({
        farmPlan: {
          id: 'PLAN-1',
          yearIndex: 0,
          filedYearIndex: 0,
          filedDay: 4,
          plannedRevenueCents: 1,
          plannedExpenseCents: 1,
          capitalIntentCents: 0,
          acreageByEnterprise: [],
          enablingTool: 'get_farm_plan_status',
          varianceEnablingTool: 'get_farm_plan_variance',
        },
        community: {
          neighbours: [
            {
              id: 'N-1',
              name: 'East farm',
              kind: 'farm',
              distanceKm: 2,
              standing: 55,
              complaints: 1,
            },
          ],
          standing: {
            complaintChain: [
              {
                id: 'CMP-1',
                kind: 'drift',
                neighbourId: 'N-1',
                day: 9,
                standingDelta: -2,
              },
            ],
          },
        },
        sales: {
          customHire: {
            offers: [
              {
                offerId: 'OFFER-1',
                rateCents: 20_000,
                units: 3,
                licenceRequired: false,
                enablingTool: 'record_ancillary_income',
              },
            ],
            buyerStanding: 50,
            capCents: 100_000,
            enablingTool: 'post_custom_offer',
          },
        },
        finance: {
          emergencyLoan: {
            openLoans: [
              {
                id: 'LOAN-1',
                balanceCents: 120_000,
                dueDay: 45,
                defaulted: false,
              },
            ],
          },
        },
        lender: {
          pledgedCollateralIds: ['LOT-1'],
          payoffReadyIds: [],
          releasedLienIds: [],
          pledgedLots: [
            {
              lotId: 'LOT-1',
              valueCents: 500_000,
              lienReleased: false,
            },
          ],
          receiptedGrainCents: 0,
          advanceCents: 0,
          enforcementActive: false,
          nextCovenantCheckDay: 30,
        },
      }),
    );
    expect(options['planId']?.map((entry) => entry.value)).toEqual(['PLAN-1']);
    expect(options['neighbourId']?.map((entry) => entry.value)).toEqual([
      'N-1',
    ]);
    expect(options['complaintId']?.map((entry) => entry.value)).toEqual([
      'CMP-1',
    ]);
    expect(options['offerId']?.map((entry) => entry.value)).toEqual([
      'OFFER-1',
    ]);
    expect(options['loanId']?.map((entry) => entry.value)).toEqual(['LOAN-1']);
    expect(options['collateralId']?.map((entry) => entry.value)).toEqual([
      'LOT-1',
    ]);
  });

  test('publishes signalRef from delivered advice reads', () => {
    const options = buildEntityOptions(
      contextWithDesks({
        information: {
          adviceReads: [
            {
              id: 'SIG-1',
              sourceId: 'crop_consultant',
              topic: 'price',
              ageDays: 2,
              expiresAt: 'day 30',
              confidence: { accuracy: 0.7, bias: 0.05 },
            },
          ],
        },
      }),
    );
    expect(options['signalRef']?.map((entry) => entry.value)).toEqual([
      'SIG-1',
    ]);
  });
});

describe('backlog r3 action inputs hydrate pickers', () => {
  function actions(contextValue: TurnContext) {
    const built = buildGameActions(contextValue);
    return (id: string, key: string) =>
      built
        .find((action) => action.id === id)
        ?.inputs.find((input) => input.key === key);
  }

  test('operatorId and donorHerdId resolve to worker and herd pickers', () => {
    const contextValue = context({
      tools: [
        tool({
          name: 'manage_livestock',
          inputSchema: {
            type: 'object',
            properties: { action: {}, operatorId: {} },
          },
        }),
        tool({
          name: 'transfer_embryo',
          inputSchema: {
            type: 'object',
            properties: { donorHerdId: {}, recipientHerdId: {} },
          },
        }),
      ],
    });
    const input = actions(contextValue);
    expect(
      input('assist-birth', 'operatorId')?.options?.map((o) => o.value),
    ).toEqual(['W-001']);
    expect(
      input('embryo-transfer', 'donorHerdId')?.options?.map((o) => o.value),
    ).toEqual(['H-001', 'H-002']);
  });

  test('auctionId, incidentId, eventId and complaintId inputs are selects', () => {
    const contextValue = contextWithDesks({
      sales: {
        auctions: {
          land: [
            {
              lotId: 'LOT-9',
              parcelId: 'P-7',
              kind: 'auction',
              status: 'open',
              openingBidCents: 400_000,
              reserveCents: 500_000,
            },
          ],
          machines: [],
        },
      },
      incidents: [
        {
          id: 'INC-1',
          kind: 'flood',
          status: 'open',
          eventId: 'EVT-1',
          remainingActions: ['sandbag'],
          deadlineDay: 12,
          lossPerDayCents: 50_000,
        },
      ],
      community: {
        standing: {
          complaintChain: [{ id: 'CMP-1', kind: 'drift', day: 9 }],
        },
      },
    });
    const tools: ToolView[] = [
      tool({
        name: 'bid_on_land_auction',
        inputSchema: {
          type: 'object',
          properties: { auctionId: {}, bidCents: {}, bidCentsPerAcre: {} },
        },
      }),
      tool({
        name: 'respond_to_incident',
        inputSchema: {
          type: 'object',
          properties: { incidentId: {}, action: {} },
        },
      }),
      tool({
        name: 'claim_prevented_planting',
        inputSchema: {
          type: 'object',
          properties: { eventId: {}, acres: {} },
        },
      }),
      tool({
        name: 'respond_to_complaint',
        inputSchema: {
          type: 'object',
          properties: { complaintId: {} },
        },
      }),
    ];
    const input = actions({ ...contextValue, tools });
    expect(input('bid-land', 'auctionId')?.kind).toBe('select');
    expect(input('pp-claim', 'eventId')?.kind).toBe('select');
    expect(input('respond-complaint', 'complaintId')?.kind).toBe('select');
    const incidentAction = buildGameActions(contextValue).find(
      (action) => action.id === 'respond-incident',
    );
    expect(incidentAction?.targets.map((target) => target.id)).toEqual([
      'INC-1',
    ]);
  });

  test('get_advice source and batchId options come from the desks', () => {
    const contextValue = contextWithDesks({
      information: {
        adviceSources: [
          {
            id: 'crop_consultant',
            kind: 'agronomist',
            accuracy: 0.75,
            bias: 0,
            costCents: 12_000,
            lagDays: 1,
            ownerHours: 0.5,
            sellsRecommendation: false,
          },
        ],
      },
      transplants: {
        batches: [
          {
            batchId: 'BATCH-1',
            cropId: 'tomato',
            nurseryFieldId: 'F-001',
            cells: 100,
            healthPct: 95,
            readyNow: true,
            readyDay: 2,
            readyThroughDay: 5,
            daysToReady: 0,
            windowDaysRemaining: 4,
          },
        ],
      },
    });
    const tools: ToolView[] = [
      tool({
        name: 'get_advice',
        inputSchema: {
          type: 'object',
          properties: { source: {}, signalRef: {} },
        },
      }),
      tool({
        name: 'plant_transplants',
        inputSchema: {
          type: 'object',
          properties: { batchId: {} },
        },
      }),
    ];
    const input = actions({ ...contextValue, tools });
    expect(input('request-advice', 'source')?.kind).toBe('select');
    expect(
      input('request-advice', 'source')?.options?.map((o) => o.value),
    ).toEqual(['crop_consultant']);
    expect(input('plant-transplants', 'batchId')?.kind).toBe('select');
    expect(
      input('plant-transplants', 'batchId')?.options?.map((o) => o.value),
    ).toEqual(['BATCH-1']);
  });

  test('haul_load field, certification confirm and till depth hints render', () => {
    const contextValue = context();
    const tools: ToolView[] = [
      tool({
        name: 'haul_load',
        inputSchema: {
          type: 'object',
          properties: { fieldId: {}, lotId: {}, quantity: {} },
        },
      }),
      tool({
        name: 'apply_certification',
        inputSchema: {
          type: 'object',
          properties: { certification: {}, acres: {}, confirm: {} },
        },
      }),
      tool({
        name: 'start_work_order',
        inputSchema: {
          type: 'object',
          properties: { depthCm: {}, deepDepthCm: {}, shankSpacingCm: {} },
        },
      }),
      tool({
        name: 'buy_land',
        inputSchema: {
          type: 'object',
          properties: { parcelId: {}, financed: {}, amountCents: {} },
        },
      }),
    ];
    const input = actions({ ...contextValue, tools });
    expect(input('haul-load', 'fieldId')?.label).toBe('Field');
    expect(input('haul-load', 'quantity')?.hint).toContain(
      'Ignored when a lot',
    );
    expect(input('certification', 'confirm')?.kind).toBe('boolean');
    expect(input('till', 'depthCm')?.unit).toBe('cm');
    expect(input('till', 'deepDepthCm')?.max).toBe(60);
    expect(input('till', 'shankSpacingCm')?.min).toBe(15);
    expect(input('buy-land', 'financed')?.kind).toBe('boolean');
    expect(input('buy-land', 'amountCents')?.unit).toBe('cents');
  });

  test('residue, unload and verify actions are curated', () => {
    const contextValue = contextWithDesks({
      apiary: [
        {
          colonyId: 'COL-1',
          healthPct: 82,
          withdrawalActive: false,
          inBloom: true,
        },
      ],
    });
    const tools: ToolView[] = [
      tool({
        name: 'clear_honey_residue',
        inputSchema: {
          type: 'object',
          properties: { colonyId: {}, verified: {} },
        },
      }),
      tool({
        name: 'unload_grain',
        inputSchema: { type: 'object', properties: {} },
      }),
      tool({
        name: 'verify_field',
        inputSchema: {
          type: 'object',
          properties: { workOrderId: {}, checkKind: {}, zoneId: {} },
        },
      }),
      tool({
        name: 'get_verification_status',
        inputSchema: { type: 'object', properties: {} },
      }),
    ];
    const input = actions({ ...contextValue, tools });
    expect(
      input('clear-honey-residue', 'colonyId')?.options?.map((o) => o.value),
    ).toEqual(['COL-1']);
    expect(input('clear-honey-residue', 'verified')?.kind).toBe('boolean');
    expect(input('unload-grain', 'machineId')?.label).toBe('Machine');
    expect(input('unload-grain', 'structureId')?.label).toBe('Bin');
    expect(input('verify-field', 'checkKind')?.kind).toBe('select');
    expect(input('verify-field', 'workOrderId')?.label).toBe('Work order');
  });
});
