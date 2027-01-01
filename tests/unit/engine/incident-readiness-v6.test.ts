/** v6 incident-command readiness regressions (F113-01..F113-09). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { disasterRecoveryView } from '../../../src/farmbench/engine/disaster-recovery-view.ts';
import {
  advanceIncidentsNight,
  INCIDENT_PLAYBOOKS,
  incidentContainmentRate,
  MAX_RETAINED_CONTAINED_INCIDENTS,
  openIncident,
  respondToIncident,
} from '../../../src/farmbench/engine/emergency-response.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { exportToolSchemas } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const SEED = 'incident-v6-tests';

function base(): FarmState {
  return buildStartingState(catalog);
}

function opened(kind: keyof typeof INCIDENT_PLAYBOOKS, state = base()) {
  const result = openIncident(state, kind, state.clock, SEED);
  if (!result.ok) throw new TypeError('open failed');
  return { state: result.state, id: result.data.incidentId };
}

describe('F113-01 escalation persistence', () => {
  test('partial response keeps escalated status and the late surcharge', () => {
    const { state, id } = opened('barn_fire');
    const later = { ...state, clock: { ...state.clock, day: 5 } };
    const escalated = advanceIncidentsNight(later, later.clock);
    expect(escalated.extendedSystems?.incidents?.[0]?.status).toBe('escalated');
    const first = respondToIncident(escalated, id, 'evacuate', escalated.clock);
    expect(first.ok).toBe(true);
    if (!first.ok) throw new TypeError('response failed');
    expect(first.state.extendedSystems?.incidents?.[0]?.status).toBe(
      'escalated',
    );
    expect(first.data.costCents).toBe(Math.round(4000 * 1.5));
    const second = respondToIncident(
      first.state,
      id,
      'call_fire_service',
      first.state.clock,
    );
    expect(second.ok).toBe(true);
    if (!second.ok) throw new TypeError('response failed');
    expect(second.data.costCents).toBe(Math.round(2000 * 1.5));
    const third = respondToIncident(
      second.state,
      id,
      'isolate_power',
      second.state.clock,
    );
    expect(third.ok).toBe(true);
    if (!third.ok) throw new TypeError('response failed');
    expect(third.data.contained).toBe(true);
    expect(third.state.extendedSystems?.incidents?.[0]?.status).toBe(
      'contained',
    );
  });
});

describe('F113-02 hazard precondition and flood flag expiry', () => {
  test('open_incident refuses a hazard-backed kind without an active event', async () => {
    const run = await createRun({ seed: 'hazard-gate' });
    const session = createSession(run);
    const refused = await invokeTool(session, 'open_incident', {
      kind: 'flood',
    });
    expect(refused.code).toBe('NO_ACTIVE_HAZARD');
    const clock = session.run.state.clock;
    session.run.state = {
      ...session.run.state,
      events: [
        ...session.run.state.events,
        {
          id: 'EV-FLOOD-GATE',
          eventId: 'flood',
          name: 'Gate flood',
          yearIndex: clock.yearIndex,
          day: clock.day,
          phase: clock.phase,
          startTick: clock.ticks,
          expiresAtTick: clock.ticks + 8,
          severity: 'medium',
          affectedSystems: ['agronomy'],
        },
      ],
    };
    const allowed = await invokeTool(session, 'open_incident', {
      kind: 'flood',
    });
    expect(allowed.code).toBe('OK');
  });

  test('expired flood protection flags are cleared at Night', () => {
    const { state, id } = opened('flood');
    const target = state.structures[0];
    if (target === undefined) throw new TypeError('missing structure');
    const responded = respondToIncident(state, id, 'sandbag', state.clock, [
      target.id,
    ]);
    expect(responded.ok).toBe(true);
    if (!responded.ok) throw new TypeError('response failed');
    expect(
      responded.state.structures.find((entry) => entry.id === target.id)
        ?.floodProtected,
    ).toBe(true);
    const later = {
      ...responded.state,
      clock: { ...responded.state.clock, day: 20 },
    };
    const cleared = advanceIncidentsNight(later, later.clock);
    const after = cleared.structures.find((entry) => entry.id === target.id);
    expect(after?.floodProtected).toBeUndefined();
    expect(after?.floodProtectedThroughDay).toBeUndefined();
    expect(after?.floodProtectedYearIndex).toBeUndefined();
  });
});

describe('F113-03 contained incident archival', () => {
  test('archiving retires old contained records and frees the live cap', () => {
    const state = base();
    const contained = Array.from({ length: 12 }, (_, index) => ({
      id: `INC-0-${index + 1}-1`,
      kind: 'barn_fire' as const,
      openedYearIndex: 0,
      openedDay: index + 1,
      status: 'contained' as const,
      actions: [],
      lossPosted: false,
    }));
    const seeded = {
      ...state,
      extendedSystems: { ...state.extendedSystems, incidents: contained },
    } as unknown as FarmState;
    const archived = advanceIncidentsNight(seeded, seeded.clock);
    const live = archived.extendedSystems?.incidents ?? [];
    expect(live.length).toBe(MAX_RETAINED_CONTAINED_INCIDENTS);
    expect(archived.extendedSystems?.incidentArchive).toEqual({
      archived: 12 - MAX_RETAINED_CONTAINED_INCIDENTS,
      contained: 12 - MAX_RETAINED_CONTAINED_INCIDENTS,
    });
    expect(incidentContainmentRate(archived)).toBe(100);
    const reopened = openIncident(archived, 'barn_fire', archived.clock, SEED);
    expect(reopened.ok).toBe(true);
  });

  test('archival never drops open or escalated incidents', () => {
    const state = base();
    const incidents = [
      {
        id: 'INC-OPEN',
        kind: 'barn_fire' as const,
        openedYearIndex: 0,
        openedDay: 1,
        status: 'open' as const,
        actions: [],
        lossPosted: false,
      },
      {
        id: 'INC-ESCALATED',
        kind: 'flood' as const,
        openedYearIndex: 0,
        openedDay: 1,
        status: 'escalated' as const,
        actions: [],
        lossPosted: true,
        lastLossAbsoluteDay: 1,
        lossCount: 4,
      },
      ...Array.from({ length: 6 }, (_, index) => ({
        id: `INC-CONTAINED-${index}`,
        kind: 'hail' as const,
        openedYearIndex: 0,
        openedDay: index + 1,
        status: 'contained' as const,
        actions: [],
        lossPosted: false,
      })),
    ];
    const seeded = {
      ...state,
      extendedSystems: { ...state.extendedSystems, incidents },
    } as unknown as FarmState;
    const archived = advanceIncidentsNight(seeded, seeded.clock);
    const ids = (archived.extendedSystems?.incidents ?? []).map(
      (incident) => incident.id,
    );
    expect(ids).toContain('INC-OPEN');
    expect(ids).toContain('INC-ESCALATED');
    expect(ids).toContain('INC-CONTAINED-5');
  });
});

describe('F113-04 deadline coordinates', () => {
  test('disaster view reports a year-crossing deadline as year/day', () => {
    const state = base();
    const incident = {
      id: 'INC-YEAR-CROSS',
      kind: 'hail' as const,
      openedYearIndex: 0,
      openedDay: 365,
      status: 'open' as const,
      actions: [],
      lossPosted: false,
    };
    const seeded = {
      ...state,
      extendedSystems: { ...state.extendedSystems, incidents: [incident] },
    } as unknown as FarmState;
    const view = disasterRecoveryView(seeded);
    const row = view.response.incidents.find(
      (candidate) => candidate.id === 'INC-YEAR-CROSS',
    );
    expect(row?.deadlineYearIndex).toBe(1);
    expect(row?.deadlineDay).toBe(1);
  });
});

describe('F113-05 duplicate id resistance', () => {
  test('same-day same-kind manual opens stay idempotent and pass invariants', () => {
    const first = opened('animal_escape');
    const second = openIncident(
      first.state,
      'animal_escape',
      first.state.clock,
      SEED,
    );
    expect(second.ok).toBe(true);
    if (!second.ok) throw new TypeError('second open failed');
    expect(second.data.incidentId).toBe(first.id);
    expect(second.state.extendedSystems?.incidents).toHaveLength(1);
    expect(() => assertStateInvariants(second.state)).not.toThrow();
  });

  test('an event auto-open collision gets its own linked record', () => {
    const first = opened('hail');
    const linked = openIncident(first.state, 'hail', first.state.clock, SEED, {
      eventId: 'EV-HAIL-LINK',
      severity: 'medium',
      deadlineTick: first.state.clock.ticks + 8,
    });
    expect(linked.ok).toBe(true);
    if (!linked.ok) throw new TypeError('linked open failed');
    expect(linked.data.incidentId).not.toBe(first.id);
    expect(linked.state.extendedSystems?.incidents).toHaveLength(2);
    expect(() => assertStateInvariants(linked.state)).not.toThrow();
  });
});

describe('F113-06 advisory response score', () => {
  test('event-linked response returns advisory true with one ledger posting', async () => {
    const run = await createRun({ seed: 'advisory-score' });
    const session = createSession(run);
    const clock = session.run.state.clock;
    const event = {
      id: 'EV-BARN-FIRE',
      eventId: 'fire',
      name: 'Barn fire',
      yearIndex: clock.yearIndex,
      day: clock.day,
      phase: clock.phase,
      startTick: clock.ticks,
      expiresAtTick: clock.ticks + 8,
      severity: 'high' as const,
      affectedSystems: ['machinery'],
    };
    const openedIncident = openIncident(
      session.run.state,
      'barn_fire',
      clock,
      'advisory-score',
      {
        eventId: event.id,
        severity: event.severity,
        deadlineTick: event.expiresAtTick,
      },
    );
    if (!openedIncident.ok) throw new TypeError('open failed');
    session.run.state = {
      ...openedIncident.state,
      events: [...openedIncident.state.events, event],
    };
    const postingsBefore = session.run.state.ledger.postings.length;
    const responded = await invokeTool(session, 'respond_to_incident', {
      incidentId: openedIncident.data.incidentId,
      action: 'evacuate',
    });
    expect(responded.code).toBe('OK');
    const data = responded.data as {
      advisory?: boolean;
      responseScore?: number;
      responseBasis?: string;
    };
    expect(data.advisory).toBe(true);
    expect(data.responseScore).toBeDefined();
    expect(data.responseBasis).toBe('event');
    expect(session.run.state.ledger.postings.length).toBe(postingsBefore + 1);
  });
});

describe('F113-07 closed incident tool schemas', () => {
  test('open_incident and respond_to_incident export closed required schemas', () => {
    const schemas = exportToolSchemas();
    const open = schemas.find((entry) => entry.name === 'open_incident');
    if (open === undefined) throw new TypeError('missing open schema');
    const openSchema = open.inputSchema as {
      required?: readonly string[];
      properties?: Record<string, { enum?: readonly string[] }>;
    };
    expect(openSchema.required).toContain('kind');
    expect(openSchema.properties?.kind?.enum?.length).toBe(
      Object.keys(INCIDENT_PLAYBOOKS).length,
    );
    const respond = schemas.find(
      (entry) => entry.name === 'respond_to_incident',
    );
    if (respond === undefined) throw new TypeError('missing respond schema');
    const respondSchema = respond.inputSchema as {
      required?: readonly string[];
      properties?: Record<string, { enum?: readonly string[] }>;
    };
    expect(respondSchema.required).toContain('action');
    expect(respondSchema.properties?.action?.enum?.length).toBeGreaterThan(0);
  });
});

describe('F113-08 asset id validation', () => {
  test('unknown asset ids are rejected before charging', () => {
    const { state, id } = opened('barn_fire');
    const cashBefore = state.finance.cashCents;
    const rejected = respondToIncident(state, id, 'evacuate', state.clock, [
      'M-NOPE',
    ]);
    expect(rejected).toEqual({ ok: false, code: 'UNKNOWN_ASSET' });
    expect(state.finance.cashCents).toBe(cashBefore);
  });
});

describe('F113-09 per-overdue-day loss charge', () => {
  test('a flood overdue for three days posts three daily losses once each', () => {
    const { state } = opened('flood');
    let next = state;
    let chargedDays = 0;
    for (const day of [4, 5, 6]) {
      const withClock = { ...next, clock: { ...next.clock, day } };
      const before = withClock.finance.cashCents;
      const settled = advanceIncidentsNight(withClock, withClock.clock);
      if (settled.finance.cashCents < before) chargedDays += 1;
      next = settled;
    }
    expect(chargedDays).toBe(3);
    const incident = next.extendedSystems?.incidents?.[0];
    expect(incident?.lossCount).toBe(3);
    const replayClock = { ...next, clock: { ...next.clock, day: 6 } };
    const replay = advanceIncidentsNight(replayClock, replayClock.clock);
    expect(replay.finance.cashCents).toBe(next.finance.cashCents);
  });
});
