/** Farm security: controls, patrols, alarms and real theft deterrence. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  installSecurityControl,
  investigateSecurityAlarm,
  isSecurityControlId,
  raiseSecurityAlarm,
  runSecurityPatrol,
  securityAlerts,
  theftDeterrenceFactor,
} from '../../../src/farmbench/engine/farm-security.ts';
import { theftNight } from '../../../src/farmbench/engine/finance/transfers-night.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type {
  EventState,
  FarmState,
} from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();
const SITE = 'yard';
const SEED = 'security-tests';

function base(): FarmState {
  return buildStartingState(catalog);
}

function guarded() {
  const state = base();
  const result = installSecurityControl(state, SITE, 'lighting', state.clock);
  if (!result.ok) throw new TypeError('install failed');
  return result.state;
}

// @lat: [[unit-engine#Farm security]]
describe('farm security', () => {
  test('control ids are a closed vocabulary', () => {
    expect(isSecurityControlId('lighting')).toBe(true);
    expect(isSecurityControlId('dragon')).toBe(false);
  });

  test('installing a control charges cash and lowers deterrence factor', () => {
    const state = base();
    const before = theftDeterrenceFactor(state);
    const secured = guarded();
    expect(secured.finance.cashCents).toBeLessThan(state.finance.cashCents);
    expect(theftDeterrenceFactor(secured)).toBeLessThan(before);
    expect(() => assertStateInvariants(secured)).not.toThrow();
  });

  test('a fresh patrol lowers the deterrence factor', () => {
    const secured = guarded();
    const before = theftDeterrenceFactor(secured);
    const patrolled = runSecurityPatrol(secured, SITE, secured.clock);
    expect(patrolled.ok).toBe(true);
    if (!patrolled.ok) throw new TypeError('patrol failed');
    expect(theftDeterrenceFactor(patrolled.state)).toBeLessThan(before);
  });

  test('alarms raise alerts and investigation clears them at a cost', () => {
    const state = base();
    const alarm = raiseSecurityAlarm(state, SITE, state.clock, SEED);
    expect(alarm.ok).toBe(true);
    if (!alarm.ok) throw new TypeError('alarm failed');
    expect(securityAlerts(alarm.state)).toHaveLength(1);
    expect(
      buildObservation(alarm.state).alerts.some((a) =>
        a.id.startsWith('security:'),
      ),
    ).toBe(true);
    const cashBefore = alarm.state.finance.cashCents;
    const investigated = investigateSecurityAlarm(
      alarm.state,
      alarm.data.id,
      alarm.state.clock,
    );
    expect(investigated.ok).toBe(true);
    if (!investigated.ok) throw new TypeError('investigate failed');
    expect(securityAlerts(investigated.state)).toHaveLength(0);
    expect(investigated.state.finance.cashCents).toBeLessThan(cashBefore);
    expect(
      investigateSecurityAlarm(
        investigated.state,
        alarm.data.id,
        alarm.state.clock,
      ),
    ).toEqual({ ok: false, code: 'ALREADY_CONTAINED' });
  });

  test('theft night charges a smaller loss on a secured farm', () => {
    const state = base();
    const clock = state.clock;
    const event = {
      id: 'EV-THEFT-TEST',
      eventId: 'theft',
      name: 'Theft',
      day: clock.day,
      yearIndex: clock.yearIndex,
      phase: clock.phase,
      startTick: clock.ticks,
      expiresAtTick: clock.ticks + 1,
      severity: 'high',
      affectedSystems: [],
    } as unknown as EventState;
    const ctx = { clock, seed: SEED, inspectionProbability: 0 };
    const exposed = theftNight(
      {
        ...state,
        events: [event],
        finance: { ...state.finance, cashCents: 1_000_000 },
      },
      ctx,
    );
    const secured = theftNight(
      {
        ...guarded(),
        events: [event],
        finance: { ...state.finance, cashCents: 1_000_000 },
      },
      ctx,
    );
    const exposedLoss =
      accountBalanceCents(state.ledger, 'cash') -
      accountBalanceCents(exposed.ledger, 'cash');
    const guardedState = guarded();
    const guardedLoss =
      accountBalanceCents(guardedState.ledger, 'cash') -
      accountBalanceCents(secured.ledger, 'cash');
    expect(guardedLoss).toBeLessThan(exposedLoss);
  });

  test('invariants reject malformed security records', () => {
    const secured = guarded();
    const invalid = {
      ...secured,
      extendedSystems: {
        ...secured.extendedSystems,
        security: {
          controls: [
            {
              ...secured.extendedSystems?.security?.controls[0],
              controlId: 'dragon',
            },
          ],
          alarms: [],
        },
      },
    } as unknown as FarmState;
    expect(() => assertStateInvariants(invalid)).toThrow();
  });

  test('security tools are reachable through the dispatcher', async () => {
    const run = await createRun({ seed: 'security-tools' });
    const session = createSession(run);
    const status = await invokeTool(session, 'get_security_status', {});
    expect(status.code).toBe('OK');
    const bad = await invokeTool(session, 'install_security_control', {
      siteId: SITE,
      controlId: 'dragon',
    });
    expect(bad.code).toBe('UNKNOWN_PRODUCT');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(installSecurityControl).not.toBeAny();
expectTypeOf(theftDeterrenceFactor).not.toBeAny();
expectTypeOf(securityAlerts).not.toBeAny();
