/** Backdated disaster aid: effective loss day, dedupe and readout parity. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import type { EventsCatalog } from '../../../src/farmbench/catalog/schemas.ts';
import { PHASES_PER_DAY } from '../../../src/farmbench/core/calendar.ts';
import {
  aidFilingFor,
  DISASTER_AID_DOCUMENT_IDS,
} from '../../../src/farmbench/engine/disaster-aid.ts';
import { armCatalogEvent } from '../../../src/farmbench/engine/events.ts';
import { createRun, stateHash } from '../../../src/farmbench/engine/facade.ts';
import { createInsurancePolicy } from '../../../src/farmbench/engine/insurance-engine.ts';
import { acreageReportKey } from '../../../src/farmbench/engine/programs.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const EVENT = 'drought';
const ACRES = 10;
const LOSS_DAY = 103;
const FILED_DAY = 120;

interface ToolResult {
  readonly code: string;
  readonly data: unknown;
}

/** Drought definition whose event window covers days 100-106. */
function droughtDefinition(): EventsCatalog['events'][number] {
  return {
    id: EVENT,
    name: 'Drought',
    trigger: 'weather',
    annual_probability: 0,
    duration_ticks: 28,
    severity: 'medium',
    affected_systems: ['agronomy'],
  };
}

/** Clock pinned to a run day morning. */
function clockOnDay(state: FarmState, day: number): FarmState['clock'] {
  return { ...state.clock, day, ticks: (day - 1) * PHASES_PER_DAY };
}

/** Disaster-ready state on day 120 with a drought armed for day 100. */
function backdatedState(): FarmState {
  const base = buildStartingState(catalog);
  const field = base.fields[0];
  if (field === undefined) throw new Error('starting state has no field');
  const armed = armCatalogEvent(base, droughtDefinition(), 100);
  const year = armed.clock.yearIndex;
  return {
    ...armed,
    clock: clockOnDay(armed, FILED_DAY),
    programsState: {
      applications: [
        acreageReportKey({ yearIndex: year, crop: 'corn', filedAcres: 20 }),
      ],
      funds: {},
    },
    insurance: {
      policies: [
        createInsurancePolicy({
          policyId: 'POL-BACKDATED',
          coverageLevel: 0.8,
          unitStructure: 'basic',
          fields: [field.id],
          insuredAcres: ACRES,
          aph: 180,
          projectedPriceCents: 460,
          premiumRate: 0.05,
          subsidyPct: 0.6,
          cropId: 'corn',
        }),
      ],
    },
  };
}

/** Dispatcher session over a fixed backdated state. */
async function backdatedSession(seed = 'backdated-event-ordering') {
  const run = await createRun({ seed });
  return createSession({ ...run, state: backdatedState() });
}

/** Files the three required disaster-aid documents through the dispatcher. */
async function fileDocuments(
  session: ReturnType<typeof createSession>,
  overrides: Record<string, unknown> = {},
): Promise<ToolResult> {
  return (await invokeTool(session, 'file_disaster_aid_documents', {
    eventId: EVENT,
    lossDay: LOSS_DAY,
    acres: ACRES,
    documents: [...DISASTER_AID_DOCUMENT_IDS],
    ...overrides,
  })) as ToolResult;
}

/** Claims feed aid through the dispatcher. */
async function claimFeed(
  session: ReturnType<typeof createSession>,
  overrides: Record<string, unknown> = {},
): Promise<ToolResult> {
  return (await invokeTool(session, 'claim_disaster_aid', {
    kind: 'feed',
    eventId: EVENT,
    acres: ACRES,
    ...overrides,
  })) as ToolResult;
}

describe('backdated disaster-aid ordering', () => {
  test('a late honest filing pays once at the persisted loss-day amount', async () => {
    const session = await backdatedSession();
    const filed = await fileDocuments(session);
    expect(filed.code).toBe('OK');
    expect(aidFilingFor(session.run.state, EVENT, 0)).toMatchObject({
      lossDay: LOSS_DAY,
      filedDay: FILED_DAY,
      acres: ACRES,
    });

    const claimed = await claimFeed(session, { reportedDay: 90 });
    expect(claimed.code).toBe('OK');
    expect(claimed.data).toMatchObject({
      paymentCents: ACRES * 12_000,
      lossDay: LOSS_DAY,
      reportedDay: FILED_DAY,
      filedDay: FILED_DAY,
      dueDay: FILED_DAY + 45,
    });
    expect(
      (claimed.data as { ignoredArgs: readonly string[] }).ignoredArgs,
    ).toContain('reportedDay');

    const afterClaimHash = stateHash(session.run.state);
    const repeat = await claimFeed(session);
    expect(repeat.code).not.toBe('OK');
    expect(stateHash(session.run.state)).toBe(afterClaimHash);
  });

  test('status readout stays visible after the event window closes', async () => {
    const session = await backdatedSession();
    await fileDocuments(session);
    const status = await invokeTool(session, 'get_disaster_aid_status', {
      kind: 'feed',
    });
    expect(status.code).toBe('OK');
    const events = (status.data as { events: readonly unknown[] }).events;
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({
      eventId: EVENT,
      lossDay: LOSS_DAY,
      claimed: false,
      daysToNoticeDeadline: 30 - (FILED_DAY - LOSS_DAY),
    });
  });

  test('get_disaster_aid_status accepts feed and grazing kinds', async () => {
    const session = await backdatedSession();
    for (const kind of ['feed', 'grazing']) {
      const status = await invokeTool(session, 'get_disaster_aid_status', {
        kind,
      });
      expect(status.code).toBe('OK');
      expect((status.data as { kind: string }).kind).toBe(kind);
    }
    const fallback = await invokeTool(session, 'get_disaster_aid_status', {});
    expect(fallback.code).toBe('OK');
    expect((fallback.data as { kind: string }).kind).toBe('feed');
    const invalid = await invokeTool(session, 'get_disaster_aid_status', {
      kind: 'unknown',
    });
    expect(invalid.code).toBe('VALIDATION_ERROR');
  });

  test('re-filing that shrinks the notice gap reports the persisted filing', async () => {
    const session = await backdatedSession();
    await fileDocuments(session);
    const beforeHash = stateHash(session.run.state);
    const shrunk = await fileDocuments(session, { lossDay: LOSS_DAY + 2 });
    expect(shrunk.code).toBe('ALREADY_FILED');
    expect(shrunk.data).toMatchObject({
      requestedLossDay: LOSS_DAY + 2,
      persistedLossDay: LOSS_DAY,
    });
    expect(stateHash(session.run.state)).toBe(beforeHash);
  });

  test('a paid filing cannot have its loss day rewritten', async () => {
    const session = await backdatedSession();
    await fileDocuments(session);
    const claimed = await claimFeed(session);
    expect(claimed.code).toBe('OK');
    const beforeHash = stateHash(session.run.state);

    const rewritten = await fileDocuments(session, {
      lossDay: LOSS_DAY - 2,
    });
    expect(rewritten.code).toBe('ALREADY_FILED');
    expect(rewritten.data).toMatchObject({ persistedLossDay: LOSS_DAY });
    expect(stateHash(session.run.state)).toBe(beforeHash);
    expect(aidFilingFor(session.run.state, EVENT, 0)?.lossDay).toBe(LOSS_DAY);
  });

  test('a partial claim is rejected with INVALID_ACRES', async () => {
    const session = await backdatedSession();
    await fileDocuments(session);
    const beforeHash = stateHash(session.run.state);
    const partial = await claimFeed(session, { acres: ACRES - 5 });
    expect(partial.code).toBe('INVALID_ACRES');
    expect(partial.data).toMatchObject({
      filedAcres: ACRES,
      requestedAcres: ACRES - 5,
    });
    expect(stateHash(session.run.state)).toBe(beforeHash);
  });

  test('the claim surface does not advertise field-scoped arguments', () => {
    const tool = findTool('claim_disaster_aid');
    if (tool === undefined) throw new Error('claim_disaster_aid missing');
    const properties = (tool.inputSchema?.['properties'] ?? {}) as Record<
      string,
      unknown
    >;
    expect(properties['fieldId']).toBeUndefined();
    expect(properties['field_id']).toBeUndefined();
    expect(properties['field']).toBeUndefined();
  });
});
