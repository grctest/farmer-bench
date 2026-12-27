import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import {
  cashStripRows,
  FarmDesk,
  freshnessState,
  needsYouRows,
  OpportunityBoard,
  opportunityBoardState,
} from '../src/components/game/farm-desk.tsx';
import {
  pausedOrderRows,
  queueRows,
  WorkOrdersDesk,
  workOrderStatusGroups,
} from '../src/components/game/work-orders-desk.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#farm-desk]]
function context(overrides: Record<string, unknown> = {}): TurnContext {
  return {
    session: { day: 12, phase: 'morning' },
    finance: { cashCents: 100_000, debtCents: 0 },
    alerts: [],
    deadlines: [],
    workOrders: [],
    ...overrides,
  } as unknown as TurnContext;
}

function order(overrides: Record<string, unknown> = {}) {
  return {
    id: 'WO-1',
    operation: 'till',
    fieldId: 'F-001',
    status: 'queued',
    progressPct: 0,
    priority: 5,
    dueDay: 20,
    pausedReason: null,
    pausedDay: null,
    machineId: null,
    operatorId: null,
    acres: 10,
    ...overrides,
  };
}

describe('farm desk freshness', () => {
  test('is live when the build stamp matches the session', () => {
    const state = freshnessState(
      context({ builtAt: { day: 12, phase: 'morning', tick: 4 } }),
    );
    expect(state.stale).toBe(false);
    expect(state.label).toContain('day 12');
    expect(state.label).toContain('live');
  });

  test('turns stale when the phase moved past the build', () => {
    const state = freshnessState(
      context({
        session: { day: 12, phase: 'afternoon' },
        builtAt: { day: 12, phase: 'morning', tick: 4 },
      }),
    );
    expect(state.stale).toBe(true);
    expect(state.label).toContain('the farm has moved since');
  });

  test('says the build time is unpublished instead of guessing', () => {
    expect(freshnessState(context()).label).toBe('Build time not published');
  });
});

describe('needs you queue', () => {
  test('orders rows by due urgency, not by source', () => {
    const rows = needsYouRows(
      context({
        deadlines: [{ id: 'D-1', kind: 'loan', daysUntil: 5 }],
        alerts: [{ id: 'A-1', message: 'Pump down', severity: 'high' }],
        notices: [
          {
            id: 'N-1',
            message: 'Zone complete',
            day: 12,
            phase: 'morning',
            enablingTool: 'get_zone_detail',
          },
        ],
      }),
    );
    expect(rows.map((row) => row.id)).toEqual([
      'deadline:D-1',
      'alert:A-1',
      'notice:N-1',
    ]);
  });

  test('reads the paused rail with the auto-cancel countdown', () => {
    const rows = needsYouRows(
      context({
        workOrders: [order({ status: 'paused_weather' })],
        desks: {
          carryover: {
            orders: [
              {
                id: 'WO-1',
                status: 'paused_weather',
                pausedDays: 5,
                overdueDays: 2,
                overdueBumps: 1,
                bumpCap: 3,
                autoCancelDays: 12,
                machineHoldRemainingDays: 2,
                windowOpen: false,
              },
            ],
          },
        },
      }),
    );
    expect(rows[0]?.id).toBe('work-order:WO-1');
    expect(rows[0]?.detail).toContain('overdue 2d');
    expect(rows[0]?.detail).toContain('auto-cancels in 7d');
    expect(rows[0]?.detail).toContain('bumps 1/3');
    expect(rows[0]?.detail).toContain('resume window closed');
  });

  test('keeps an alert entity link and skips passive notices', () => {
    const rows = needsYouRows(
      context({
        alerts: [{ id: 'A-2', kind: 'event', message: 'Storm coming' }],
        notices: [{ id: 'N-2', message: 'Quiet note', day: 1, phase: 'night' }],
      }),
    );
    expect(rows[0]?.entity).toEqual({ kind: 'event', id: 'A-2' });
    expect(rows.some((row) => row.id === 'notice:N-2')).toBe(false);
  });
});

describe('cash strip', () => {
  test('labels the projection as an estimate and committed as unpublished', () => {
    const rows = cashStripRows(
      context({
        cashFlow: {
          horizonDays: 14,
          payableCents: 50_000,
          overdueCents: 0,
          runwayDays: 9,
          critical: false,
        },
      }),
    );
    expect(rows[0]).toMatchObject({ label: 'Cash on hand', state: 'settled' });
    const payables = rows.find((row) => row.label === 'Payables · 14d');
    expect(payables?.state).toBe('estimate');
    expect(rows.find((row) => row.label === 'Committed')?.state).toBe(
      'unavailable',
    );
  });

  test('states cash flow as unpublished when the engine omits it', () => {
    const rows = cashStripRows(context());
    expect(rows.find((row) => row.label === 'Cash flow')?.state).toBe(
      'unavailable',
    );
  });
});

describe('work orders desk', () => {
  test('groups by the engine status word', () => {
    const groups = workOrderStatusGroups([
      order({ id: 'WO-2', status: 'active' }),
      order({ id: 'WO-1', status: 'queued' }),
      order({ id: 'WO-3', status: 'queued' }),
    ]);
    expect(groups.map((group) => group.status)).toEqual(['active', 'queued']);
    expect(groups[1]?.orders).toHaveLength(2);
  });

  test('queue ranks by priority then due day', () => {
    const rows = queueRows([
      order({ id: 'WO-LOW', priority: 1, dueDay: 2 }),
      order({ id: 'WO-HIGH', priority: 9, dueDay: 30 }),
      order({ id: 'WO-EARLY', priority: 5, dueDay: 4 }),
      order({ id: 'WO-LATE', priority: 5, dueDay: 9 }),
      order({ id: 'WO-ACTIVE', status: 'active', priority: 99 }),
    ]);
    expect(rows.map((row) => row.id)).toEqual([
      'WO-HIGH',
      'WO-EARLY',
      'WO-LATE',
      'WO-LOW',
    ]);
  });

  test('paused rows survive a missing carry-over desk', () => {
    expect(pausedOrderRows(undefined)).toEqual([]);
    const row = pausedOrderRows({
      orders: [{ id: 'WO-1', pausedDays: 3 }],
    })[0];
    expect(row).toMatchObject({ id: 'WO-1', pausedDays: 3 });
    expect(row?.overdueDays).toBeUndefined();
    expect(row?.overdueBumps).toBeUndefined();
  });
});

describe('opportunity board', () => {
  const card = (overrides: Record<string, unknown> = {}) => ({
    id: 'crop',
    label: 'Plant a crop',
    tool: 'plant_field',
    requires: 'a field',
    enablingTool: 'plant_field',
    available: true,
    rank: 1,
    ...overrides,
  });

  test('reconciles the visible slice with the engine totals', () => {
    const state = opportunityBoardState(
      context({
        opportunities: [card()],
        opportunityCandidates: 12,
        opportunityCatalog: 63,
      }),
    );
    expect(state.cards).toHaveLength(1);
    expect(state.candidates).toBe(12);
    expect(state.catalog).toBe(63);
    expect(state.mismatch).toBe(false);
    expect(
      opportunityBoardState(
        context({ opportunities: [card()], opportunityCandidates: 0 }),
      ).mismatch,
    ).toBe(true);
  });

  test('renders each card with its rank, prerequisite and pursuing tool', () => {
    const html = renderToStaticMarkup(
      createElement(OpportunityBoard, {
        context: context({
          opportunities: [
            card(),
            card({
              id: 'sell_spot',
              label: 'Sell grain at spot',
              tool: 'sell_grain',
              requires: 'stored grain',
              available: false,
              rank: 2,
            }),
          ],
          opportunityCandidates: 5,
          opportunityCatalog: 63,
        }),
        actions: [],
      }),
    );
    expect(html).toContain('Opportunity board');
    expect(html).toContain('#1');
    expect(html).toContain('Plant a crop');
    expect(html).toContain('a field');
    expect(html).toContain('plant_field');
    expect(html).toContain('not available now');
    expect(html).toContain('Showing 2 of 5');
    expect(html).toContain('from 63 catalogued');
    expect(html).toContain('open get_profit_levers');
    expect(html).toContain('Expiry and per-card values are not published');
  });

  test('groups cards by the domain of the tool that pursues each one', () => {
    const state = opportunityBoardState(
      context({
        opportunities: [
          card(),
          card({
            id: 'sell_spot',
            tool: 'sell_grain',
            enablingTool: 'sell_grain',
            rank: 2,
          }),
          card({
            id: 'herd_health',
            tool: 'get_herd_status',
            enablingTool: 'get_herd_status',
            rank: 3,
          }),
        ],
        tools: [
          { name: 'plant_field', domain: 'field_work' },
          { name: 'sell_grain', domain: 'markets' },
          { name: 'get_herd_status', domain: 'livestock' },
        ],
      }),
    );
    expect(state.groups.map((group) => group.domain)).toEqual([
      'field_work',
      'markets',
      'livestock',
    ]);
    expect(state.groups.every((group) => group.cards.length === 1)).toBe(true);
    const merged = opportunityBoardState(
      context({
        opportunities: [
          card(),
          card({ id: 'spray', tool: 'spray_field', enablingTool: 'spray_field' }),
        ],
        tools: [
          { name: 'plant_field', domain: 'field_work' },
          { name: 'spray_field', domain: 'field_work' },
        ],
      }),
    );
    expect(merged.groups).toHaveLength(1);
    expect(merged.groups[0]?.cards.map((entry) => entry.id)).toEqual([
      'crop',
      'spray',
    ]);
    const unknown = opportunityBoardState(
      context({ opportunities: [card({ tool: 'not_listed', enablingTool: 'not_listed' })] }),
    );
    expect(unknown.groups[0]?.domain).toBe('other');
  });

  test('the rendered board keeps a group header per domain with its count', () => {
    const html = renderToStaticMarkup(
      createElement(OpportunityBoard, {
        context: context({
          opportunities: [
            card(),
            card({
              id: 'spray',
              tool: 'spray_field',
              enablingTool: 'spray_field',
              rank: 2,
            }),
            card({
              id: 'sell_spot',
              tool: 'sell_grain',
              enablingTool: 'sell_grain',
              rank: 3,
            }),
          ],
          tools: [
            { name: 'plant_field', domain: 'field_work' },
            { name: 'spray_field', domain: 'field_work' },
            { name: 'sell_grain', domain: 'markets' },
          ],
          opportunityCandidates: 9,
        }),
        actions: [],
      }),
    );
    expect(html).toContain('Field work');
    expect(html).toContain('Markets');
    expect(html).toContain('2 domain group(s)');
  });

  test('a quiet board says a later domain may bring offers', () => {
    const html = renderToStaticMarkup(
      createElement(OpportunityBoard, {
        context: context({ opportunities: [], opportunityCandidates: 0 }),
        actions: [],
      }),
    );
    expect(html).toContain('No lever is available right now');
  });
});

describe('desk surfaces', () => {
  const full = () =>
    context({
      roundBudget: { used: 0, left: 4, max: 4 },
      domains: ['farm', 'livestock'],
      builtAt: { day: 12, phase: 'morning', tick: 3 },
      cashFlow: {
        horizonDays: 14,
        payableCents: 50_000,
        overdueCents: 0,
        runwayDays: 9,
        critical: false,
      },
      capacity: {
        active: 1,
        queued: 2,
        paused: 1,
        machineSlots: 3,
        crewSlots: 4,
        serviceableTrucks: 2,
      },
      workOrders: [order()],
      desks: {
        carryover: {
          orders: [
            {
              id: 'WO-1',
              status: 'paused_weather',
              pausedDays: 5,
              overdueDays: 0,
              overdueBumps: 0,
              autoCancelDays: 12,
              windowOpen: true,
            },
          ],
        },
      },
    });

  test('farm desk renders the domain strip and the honest cash labels', () => {
    const markup = renderToStaticMarkup(
      createElement(FarmDesk, { context: full(), actions: [] }),
    );
    expect(markup).toContain('Farm desk');
    expect(markup).toContain('Livestock');
    expect(markup).toContain('Committed');
    expect(markup).toContain('(estimate)');
    expect(markup).toContain('live');
  });

  test('farm desk names an active domain with missing state as needs setup', () => {
    const markup = renderToStaticMarkup(
      createElement(FarmDesk, {
        context: context({
          desks: {
            domainCoverage: {
              rows: [
                {
                  domain: 'apiary',
                  active: true,
                  state: 'missing',
                  note: 'hives not set up',
                  tools: 2,
                  opportunities: 0,
                },
                {
                  domain: 'livestock',
                  active: false,
                  state: 'inactive',
                  note: '',
                  tools: 3,
                  opportunities: 0,
                },
              ],
              activeCount: 1,
              toolsBasis: 'test',
              unpublished: [],
            },
          },
        }),
        actions: [],
      }),
    );
    expect(markup).toContain('needs setup');
    expect(markup).toContain('inactive');
    expect(markup).toContain('no unlock hint');
  });

  test('opportunity board labels its groups as tool areas', () => {
    const html = renderToStaticMarkup(
      createElement(OpportunityBoard, {
        context: context({
          opportunities: [
            {
              id: 'crop',
              label: 'Plant a crop',
              tool: 'plant_field',
              requires: 'a field',
              enablingTool: 'plant_field',
              available: true,
              rank: 1,
            },
          ],
          tools: [{ name: 'plant_field', domain: 'field_work' }],
          opportunityCandidates: 1,
        }),
        actions: [],
      }),
    );
    expect(html).toContain('Tool area');
    expect(html).toContain('different vocabulary');
  });

  test('work orders desk renders the status, paused rail and capacity boards', () => {
    const markup = renderToStaticMarkup(
      createElement(WorkOrdersDesk, {
        context: full(),
        actions: [],
        onOpenAction: () => {},
      }),
    );
    expect(markup).toContain('Work orders');
    expect(markup).toContain('Paused / overdue');
    expect(markup).toContain('auto-cancels in 7d');
    expect(markup).toContain('Capacity');
    expect(markup).toContain('crew slots');
    expect(markup).toContain('resume window open');
  });
});

describe('farm desk contractor bookings', () => {
  test('surfaces recorded-only hires with their penalty and next step', async () => {
    const { contractorBookingRows } = await import(
      '../src/components/game/farm-desk.tsx'
    );
    const rows = contractorBookingRows(
      context({
        desks: {
          contractor: {
            bookings: [
              {
                id: 'CB-1',
                kind: 'contractor_booking',
                dueDay: 18,
                dueYearIndex: 0,
                amountCents: 50_000,
                service: 'baling',
                fieldId: 'F-001',
                weekIndex: 2,
                crewDays: 3,
                status: 'locked',
                recordedOnly: true,
                nextEnablingTool: 'manage_forage',
                cancellationPenaltyCents: 12_500,
              },
            ],
            npcContractorCapacityPct: 40,
          },
        },
      }),
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]?.recordedOnly).toBe(true);
    expect(rows[0]?.detail).toContain('recorded only');
    expect(rows[0]?.detail).toContain('next manage_forage');
    expect(rows[0]?.detail).toContain('cancel fee');
    expect(rows[0]?.cancelTool).toBe('cancel_contractor_booking');
  });

  test('shows a field-effect booking as locked with its enabling tool', async () => {
    const { contractorBookingRows } = await import(
      '../src/components/game/farm-desk.tsx'
    );
    const rows = contractorBookingRows(
      context({
        desks: {
          contractor: {
            bookings: [
              {
                id: 'CB-2',
                kind: 'contractor_booking',
                dueDay: 20,
                dueYearIndex: 0,
                amountCents: 30_000,
                service: 'plant',
                fieldId: 'F-002',
                weekIndex: 1,
                crewDays: 2,
                status: 'locked',
                enablingTool: 'plant_field',
              },
            ],
            npcContractorCapacityPct: 40,
          },
        },
      }),
    );
    expect(rows[0]?.recordedOnly).toBe(false);
    expect(rows[0]?.enablingTool).toBe('plant_field');
    expect(rows[0]?.detail).toContain('status locked');
  });
});

describe('farm desk manure capacity', () => {
  test('renders the seasonal haul cap and facility cap from the published desk', () => {
    const html = renderToStaticMarkup(
      createElement(FarmDesk, {
        context: context({
          desks: {
            manure: {
              facilities: [],
              storageKinds: [],
              windrows: [],
              applications: [],
              haulsThisYear: 3,
              haulLimitPerYear: 24,
              facilityCount: 2,
              facilityCap: 12,
            },
          },
        }),
        actions: [],
      }),
    );
    expect(html).toContain('Manure capacity');
    expect(html).toContain('3 of 24');
    expect(html).toContain('2 of 12');
  });
});

describe('needs-you capability attention', () => {
  test('an active enterprise with no servicing tool lands in the queue', () => {
    const rows = needsYouRows(
      context({
        desks: {
          domainCoverage: {
            rows: [
              {
                domain: 'greenhouse',
                active: true,
                state: 'missing',
                note: 'active but unserviced',
                tools: 0,
                toolsTotal: 0,
                opportunities: 0,
              },
              {
                domain: 'pest',
                active: true,
                state: 'present',
                note: 'ok',
                tools: 1,
                opportunities: 0,
              },
            ],
            activeCount: 2,
            toolsBasis: 'test',
            unpublished: [],
          },
        },
      }),
    );
    const cap = rows.find((row) => row.source === 'capability');
    expect(cap?.label).toContain('Greenhouse');
    expect(cap?.detail).toContain('unserviced');
  });
});

describe('farm desk residue NAV card', () => {
  test('shows the residue bucket, cap and per-lot credits', () => {
    const html = renderToStaticMarkup(
      createElement(FarmDesk, {
        context: context({
          desks: {
            finance: {
              environmentalQuality: {
                residueComplianceCents: 100,
                residueNavCapCents: 10_000,
                residueNavPassCreditCents: 100,
                residueNavFailWriteDownCents: 500,
              },
            },
          },
        }),
        actions: [],
      }),
    );
    expect(html).toContain('Residue NAV');
    expect(html).toContain('$1.00');
    expect(html).toContain('cap $100.00');
    expect(html).toContain('pass +$1.00 per lot');
  });
});
