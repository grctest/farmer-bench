/** Emergency incidents: playbooks, responses, escalation and alerts. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  advanceIncidentsNight,
  INCIDENT_PLAYBOOKS,
  incidentAlerts,
  incidentContainmentRate,
  isIncidentKind,
  openIncident,
  respondToIncident,
} from '../../../src/farmbench/engine/emergency-response.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { installGenerator } from '../../../src/farmbench/engine/power-system.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();
const SEED = 'incident-tests';

function base(): FarmState {
  return buildStartingState(catalog);
}

function opened(kind: 'barn_fire' | 'power_outage' = 'barn_fire') {
  const state = base();
  const result = openIncident(state, kind, state.clock, SEED);
  if (!result.ok) throw new TypeError('open failed');
  return { state: result.state, id: result.data.incidentId };
}

// @lat: [[unit-engine#Emergency response playbooks]]
describe('emergency response playbooks', () => {
  test('incident kinds are a closed vocabulary with ordered actions', () => {
    expect(isIncidentKind('barn_fire')).toBe(true);
    expect(isIncidentKind('dragon')).toBe(false);
    expect(INCIDENT_PLAYBOOKS.barn_fire.actions.length).toBeGreaterThan(1);
  });

  test('opening records a notice and a high-severity alert', () => {
    const { state } = opened();
    expect(
      state.notices.some((notice) => notice.code.startsWith('INCIDENT_')),
    ).toBe(true);
    expect(incidentAlerts(state)[0]?.severity).toBe('high');
    expect(
      buildObservation(state).alerts.some((alert) =>
        alert.id.startsWith('incident:'),
      ),
    ).toBe(true);
    expect(incidentContainmentRate(state)).toBe(0);
  });

  test('responses charge costs and contain once all actions are done', () => {
    const { state, id } = opened('power_outage');
    const refused = respondToIncident(state, id, 'not_an_action', state.clock);
    expect(refused).toEqual({ ok: false, code: 'VALIDATION_ERROR' });
    const noGenerator = respondToIncident(
      state,
      id,
      'start_generator',
      state.clock,
    );
    expect(noGenerator).toEqual({
      ok: false,
      code: 'NO_GENERATOR_SOURCE',
    });
    const powered = installGenerator(state, 20, 100);
    const cashBefore = powered.finance.cashCents;
    let next = powered;
    for (const action of INCIDENT_PLAYBOOKS.power_outage.actions) {
      const result = respondToIncident(next, id, action.id, next.clock);
      expect(result.ok).toBe(true);
      if (!result.ok) throw new TypeError('response failed');
      next = result.state;
    }
    expect(next.extendedSystems?.power?.autoTransfer).toBe(true);
    expect(next.finance.cashCents).toBeLessThan(cashBefore);
    expect(incidentContainmentRate(next)).toBe(100);
    expect(incidentAlerts(next)).toHaveLength(0);
    expect(respondToIncident(next, id, 'start_generator', next.clock)).toEqual({
      ok: false,
      code: 'PRECONDITION_FAILED',
    });
    expect(() => assertStateInvariants(next)).not.toThrow();
  });

  test('a missed deadline posts one loss and escalates', () => {
    const { state } = opened('barn_fire');
    const later = { ...state, clock: { ...state.clock, day: 5 } };
    const first = advanceIncidentsNight(later, later.clock);
    const second = advanceIncidentsNight(first, later.clock);
    expect(first.finance.cashCents).toBeLessThan(later.finance.cashCents);
    expect(second.finance.cashCents).toBe(first.finance.cashCents);
    expect(first.extendedSystems?.incidents?.[0]?.status).toBe('escalated');
  });

  test('invariants reject malformed incidents', () => {
    const { state } = opened();
    const invalid = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        incidents: [
          { ...state.extendedSystems?.incidents?.[0], kind: 'dragon' },
        ],
      },
    } as unknown as FarmState;
    expect(() => assertStateInvariants(invalid)).toThrow();
  });

  test('incident tools are reachable through the dispatcher', async () => {
    const run = await createRun({ seed: 'incident-tools' });
    const session = createSession(run);
    const status = await invokeTool(session, 'get_incident_status', {});
    expect(status.code).toBe('OK');
    const openedTool = await invokeTool(session, 'open_incident', {
      kind: 'animal_escape',
    });
    expect(openedTool.code).toBe('OK');
    const missingKind = await invokeTool(session, 'open_incident', {});
    expect(missingKind.code).toBe('VALIDATION_ERROR');
    const bad = await invokeTool(session, 'open_incident', { kind: 'dragon' });
    expect(bad.code).toBe('VALIDATION_ERROR');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(openIncident).not.toBeAny();
expectTypeOf(respondToIncident).not.toBeAny();
expectTypeOf(advanceIncidentsNight).not.toBeAny();
expectTypeOf(incidentAlerts).not.toBeAny();
