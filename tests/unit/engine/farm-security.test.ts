/** Farm security: controls, patrols, alarms and real theft deterrence. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { uniform } from '../../../src/farmbench/core/rng.ts';
import { createEventSystem } from '../../../src/farmbench/engine/events.ts';
import { eventLossCents } from '../../../src/farmbench/engine/events-breadth.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  installSecurityControl,
  investigateSecurityAlarm,
  isSecurityControlId,
  MAX_CONTROL_COVERAGE,
  OPEN_ALARM_UPLIFT,
  raiseSecurityAlarm,
  runSecurityPatrol,
  SECURITY_CONTROL_IDS,
  SECURITY_CONTROLS,
  securityAlerts,
  securityStatusView,
  THEFT_EXPOSURE_CENTS,
  theftDeterrenceBreakdown,
  theftDeterrenceFactor,
  theftSiteId,
  wearSecurityControlsNight,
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
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import {
  exportToolSchemas,
  TOOL_REGISTRY,
} from '../../../src/farmbench/tools/registry.ts';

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
    expect(bad.code).toBe('VALIDATION_ERROR');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(installSecurityControl).not.toBeAny();
expectTypeOf(theftDeterrenceFactor).not.toBeAny();
expectTypeOf(securityAlerts).not.toBeAny();

function theftEvent(
  clock: FarmState['clock'],
  overrides: Partial<EventState> = {},
): EventState {
  return {
    id: 'EV-THEFT-V6',
    eventId: 'theft',
    name: 'Theft',
    day: clock.day,
    yearIndex: clock.yearIndex,
    phase: clock.phase,
    startTick: clock.ticks,
    expiresAtTick: clock.ticks + 1,
    severity: 'low',
    affectedSystems: [],
    ...overrides,
  } as EventState;
}

function controlRecord(
  id: string,
  siteId: string,
  controlId: 'lighting' | 'alarm' | 'lock' | 'gps_tracker',
  installedYearIndex: number,
  installedDay: number,
): {
  readonly id: string;
  readonly siteId: string;
  readonly controlId: 'lighting' | 'alarm' | 'lock' | 'gps_tracker';
  readonly installedYearIndex: number;
  readonly installedDay: number;
  readonly conditionPct: number;
} {
  return {
    id,
    siteId,
    controlId,
    installedYearIndex,
    installedDay,
    conditionPct: 100,
  };
}

describe('v6 farm security remediation', () => {
  test('FS-1 an open alarm raises the site factor and investigation restores it', () => {
    const state = guarded();
    const before = theftDeterrenceFactor(state, SITE);
    const alarmed = raiseSecurityAlarm(state, SITE, state.clock, SEED);
    expect(alarmed.ok).toBe(true);
    if (!alarmed.ok) throw new TypeError('alarm failed');
    const breakdown = theftDeterrenceBreakdown(alarmed.state, SITE);
    expect(breakdown.alarmShare).toBeCloseTo(1 + OPEN_ALARM_UPLIFT, 5);
    expect(theftDeterrenceFactor(alarmed.state, SITE)).toBeGreaterThan(before);
    const investigated = investigateSecurityAlarm(
      alarmed.state,
      alarmed.data.id,
      alarmed.state.clock,
    );
    expect(investigated.ok).toBe(true);
    if (!investigated.ok) throw new TypeError('investigate failed');
    expect(theftDeterrenceFactor(investigated.state, SITE)).toBe(before);
  });

  test('FS-1/FS-4 alarms and controls are scoped to the theft site', () => {
    const secured = guarded();
    const otherSite = secured.fields[0]?.id;
    if (otherSite === undefined) throw new TypeError('missing field');
    expect(theftDeterrenceFactor(secured, SITE)).toBeLessThan(1);
    // No site control at otherSite, so its factor is the farm-wide baseline
    // (the healthy perimeter fence's deterrence share).
    expect(theftDeterrenceFactor(secured, otherSite)).toBe(
      theftDeterrenceFactor(base()),
    );
    const alarmed = raiseSecurityAlarm(secured, otherSite, secured.clock, SEED);
    expect(alarmed.ok).toBe(true);
    if (!alarmed.ok) throw new TypeError('alarm failed');
    expect(theftDeterrenceBreakdown(alarmed.state, SITE).alarmShare).toBe(1);
    expect(
      theftDeterrenceBreakdown(alarmed.state, otherSite).alarmShare,
    ).toBeCloseTo(1 + OPEN_ALARM_UPLIFT, 5);
    const patrolled = runSecurityPatrol(secured, SITE, secured.clock);
    expect(patrolled.ok).toBe(true);
    if (!patrolled.ok) throw new TypeError('patrol failed');
    expect(
      theftDeterrenceBreakdown(patrolled.state, otherSite).patrolShare,
    ).toBe(1);
  });

  test('FS-4 theft targets an installed-control site deterministically', () => {
    const secured = guarded();
    expect(theftSiteId(secured, SEED, 0)).toBe(SITE);
    const fieldSite = secured.fields[0]?.id;
    if (fieldSite === undefined) throw new TypeError('missing field');
    const added = installSecurityControl(
      secured,
      fieldSite,
      'lock',
      secured.clock,
    );
    expect(added.ok).toBe(true);
    if (!added.ok) throw new TypeError('install failed');
    const chosen = theftSiteId(added.state, SEED, 0);
    expect([SITE, fieldSite]).toContain(chosen);
  });

  test('FS-2/FS-8 theft loss uses published exposure, magnitude and compound factor', () => {
    const state = base();
    const clock = { ...state.clock, phase: 'night' as const };
    const expectedLow = eventLossCents({
      eventId: 'theft',
      severity: 'low',
      exposureCents: THEFT_EXPOSURE_CENTS,
    });
    expect(expectedLow).toBe(1_000_000);
    const settle = (event: EventState) => {
      const next = theftNight(
        {
          ...state,
          events: [event],
          finance: { ...state.finance, cashCents: 5_000_000 },
        },
        { clock, seed: SEED, inspectionProbability: 0 },
      );
      return (
        accountBalanceCents(state.ledger, 'cash') -
        accountBalanceCents(next.ledger, 'cash')
      );
    };
    const deterrence = theftDeterrenceFactor(state);
    expect(settle(theftEvent(clock))).toBe(
      Math.round(expectedLow * deterrence),
    );
    expect(settle(theftEvent(clock, { compoundFactor: 2 }))).toBe(
      Math.round(expectedLow * 2 * deterrence),
    );
    expect(settle(theftEvent(clock, { rawSeverity: 1 }))).toBe(
      Math.round(1_500_000 * deterrence),
    );
  });

  test('FS-5 get_security_status declares siteId and site_id and narrows the view', async () => {
    const schema = exportToolSchemas().find(
      (entry) => entry.name === 'get_security_status',
    );
    const properties = schema?.inputSchema['properties'] as
      | Record<string, unknown>
      | undefined;
    expect(properties?.['siteId']).toBeDefined();
    expect(properties?.['site_id']).toBeDefined();
    const tool = TOOL_REGISTRY.find(
      (entry) => entry.name === 'get_security_status',
    );
    if (tool === undefined) throw new TypeError('missing tool');
    expect(validateToolArgs(tool, { siteId: SITE }).ok).toBe(true);
    expect(validateToolArgs(tool, { site_id: SITE }).ok).toBe(true);

    const run = await createRun({ seed: 'security-site-status' });
    const session = createSession(run);
    expect(
      (await invokeTool(session, 'run_security_patrol', { siteId: SITE })).code,
    ).toBe('OK');
    const narrowed = await invokeTool(session, 'get_security_status', {
      siteId: SITE,
    });
    expect(narrowed.code).toBe('OK');
    expect(narrowed.data?.['patrolDaysRemaining']).toBe(7);
    const otherStatus = await invokeTool(session, 'get_security_status', {
      site_id: 'F-001',
    });
    expect(otherStatus.code).toBe('OK');
    expect(otherStatus.data?.['patrolDaysRemaining']).toBe(0);
  });

  test('FS-6 controls wear out over a season of nights', () => {
    const secured = guarded();
    const startPct =
      secured.extendedSystems?.security?.controls[0]?.conditionPct ?? 0;
    expect(startPct).toBe(100);
    let state = secured;
    for (let index = 0; index < 365; index += 1) {
      state = wearSecurityControlsNight(state, state.clock);
    }
    const endPct =
      state.extendedSystems?.security?.controls[0]?.conditionPct ?? -1;
    expect(endPct).toBe(0);
    expect(theftDeterrenceBreakdown(state).controlShare).toBe(1);
  });

  test('FS-7 expired controls are pruned so the cap can be reused', () => {
    const state = base();
    const expired = ['yard', 'F-001', 'barn'].flatMap((siteId) =>
      (['lighting', 'alarm', 'lock', 'gps_tracker'] as const).map((controlId) =>
        controlRecord(`SEC-${siteId}-${controlId}`, siteId, controlId, 0, 1),
      ),
    );
    const old = {
      ...state,
      clock: { ...state.clock, yearIndex: 1, day: 2 },
      extendedSystems: {
        ...state.extendedSystems,
        security: { controls: expired, alarms: [] },
      },
    } as FarmState;
    const installed = installSecurityControl(
      old,
      'machine_shed',
      'lock',
      old.clock,
    );
    expect(installed.ok).toBe(true);
    if (!installed.ok) throw new TypeError('install failed');
    expect(installed.state.extendedSystems?.security?.controls.length).toBe(1);

    const full = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        security: {
          controls: expired.map((record) => ({
            ...record,
            installedYearIndex: state.clock.yearIndex,
            installedDay: state.clock.day,
          })),
          alarms: [],
        },
      },
    } as FarmState;
    expect(
      installSecurityControl(full, 'machine_shed', 'lock', state.clock),
    ).toEqual({ ok: false, code: 'RECORD_CAP_EXCEEDED' });
  });

  test('FS-2 status view publishes expected loss avoided and payback', () => {
    const secured = guarded();
    const view = securityStatusView(secured, SITE);
    expect(view.expectedTheftLossCentsPerYear).toBe(50_000);
    expect(view.expectedLossAvoidedCentsPerYear).toBeGreaterThan(0);
    expect(view.installedControlCostCents).toBe(6_500);
    expect(view.paybackYears).toBeGreaterThan(0);
    expect(view.paybackYears).toBeLessThan(1);
  });
});

describe('infra farm security controls readiness', () => {
  test('F-S3 theft only fires in years whose annual occurrence draw passes', () => {
    const theftRow = catalog.events.events.find(
      (event) => event.id === 'theft',
    );
    if (theftRow === undefined) throw new TypeError('missing theft row');
    const zeroRow = { ...theftRow, annual_probability: 0 };
    const runYear = (seed: string, row = theftRow): number => {
      let state = buildStartingState(catalog);
      const theftDay =
        1 + Math.floor(uniform(seed, 'events', 0, 'theft-day', 0) * 365);
      const ticks = theftDay * 4 - 1;
      const clock = {
        ...state.clock,
        yearIndex: 0,
        day: theftDay,
        phase: 'night' as const,
        ticks,
      };
      state = { ...state, clock };
      const system = createEventSystem({
        events: [row],
      } as unknown as Parameters<typeof createEventSystem>[0]);
      const next = system.run(state, { completedClock: clock, seed });
      return next.events.filter((event) => event.eventId === 'theft').length;
    };
    // sec-seed-6 draws 0.0475 < 0.05; sec-seed-0 draws 0.4457.
    expect(runYear('sec-seed-6')).toBe(1);
    expect(runYear('sec-seed-0')).toBe(0);
    expect(runYear('sec-seed-6')).toBe(1);
    expect(runYear('sec-seed-6', zeroRow)).toBe(0);
  });

  test('F-S5 stacked controls stop at the published coverage cap', () => {
    const state = base();
    const sites = ['yard', 'machine_shed', 'barn', 'field_1', 'field_2'];
    const records = sites.flatMap((siteId, index) =>
      (['lighting', 'alarm', 'lock'] as const).map((controlId, cell) =>
        controlRecord(
          `SEC-${siteId}-${controlId}-${index}-${cell}`,
          siteId,
          controlId,
          0,
          1,
        ),
      ),
    );
    const stacked = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        security: { controls: records, alarms: [] },
      },
    } as FarmState;
    const breakdown = theftDeterrenceBreakdown(stacked);
    expect(breakdown.controlShare).toBeCloseTo(1 - MAX_CONTROL_COVERAGE, 5);
    expect(breakdown.rawFactor).toBeGreaterThanOrEqual(0.05);
    expect(breakdown.floorApplied).toBe(false);
    const single = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        security: {
          controls: [controlRecord('SEC-yard-lock', 'yard', 'lock', 0, 1)],
          alarms: [],
        },
      },
    } as FarmState;
    expect(theftDeterrenceBreakdown(single).controlShare).toBeCloseTo(
      1 - SECURITY_CONTROLS.lock.coverage,
      5,
    );
  });

  test('F-S6 write tools publish required args and the control enum', async () => {
    const schemas = exportToolSchemas();
    const install = schemas.find(
      (entry) => entry.name === 'install_security_control',
    );
    expect(install?.inputSchema['required']).toEqual(['siteId', 'controlId']);
    const properties = install?.inputSchema['properties'] as
      | Record<string, { enum?: readonly string[] }>
      | undefined;
    expect(properties?.['controlId']?.enum).toEqual([...SECURITY_CONTROL_IDS]);
    const patrol = schemas.find(
      (entry) => entry.name === 'run_security_patrol',
    );
    expect(patrol?.inputSchema['required']).toEqual(['siteId']);
    const investigate = schemas.find(
      (entry) => entry.name === 'investigate_security_alarm',
    );
    expect(investigate?.inputSchema['required']).toEqual(['alarmId']);

    const run = await createRun({ seed: 'security-schema' });
    const session = createSession(run);
    const missing = await invokeTool(session, 'install_security_control', {
      siteId: 'yard',
    });
    expect(missing.code).toBe('VALIDATION_ERROR');
    const snake = await invokeTool(session, 'install_security_control', {
      site_id: 'yard',
      control_id: 'lock',
    });
    expect(snake.code).toBe('OK');
  });

  test('F-S4 an expired control can be re-purchased once its window lapses', () => {
    const state = base();
    const first = installSecurityControl(state, SITE, 'lock', state.clock);
    expect(first.ok).toBe(true);
    if (!first.ok) throw new TypeError('install failed');
    expect(
      installSecurityControl(first.state, SITE, 'lock', first.state.clock),
    ).toEqual({ ok: false, code: 'DUPLICATE_CONTROL' });
    const later = {
      ...first.state,
      clock: { ...first.state.clock, yearIndex: 1, day: 10 },
    };
    const again = installSecurityControl(later, SITE, 'lock', later.clock);
    expect(again.ok).toBe(true);
    if (!again.ok) throw new TypeError('reinstall failed');
    expect(again.state.extendedSystems?.security?.controls.length).toBe(1);
  });

  test('F-S2 a single control repays its cost inside the horizon', () => {
    const state = base();
    // The healthy opening perimeter fence deters theft, so the no-control
    // baseline is below 1 rather than exactly 1.
    expect(theftDeterrenceFactor(state)).toBeLessThan(1);
    const installed = installSecurityControl(state, SITE, 'lock', state.clock);
    expect(installed.ok).toBe(true);
    if (!installed.ok) throw new TypeError('install failed');
    const view = securityStatusView(installed.state, SITE);
    expect(view.expectedLossAvoidedCentsPerYear).toBeGreaterThan(
      SECURITY_CONTROLS.lock.costCents,
    );
    expect(view.paybackYears).not.toBeNull();
    expect(view.paybackYears ?? Number.POSITIVE_INFINITY).toBeLessThan(1);
    const stacked = theftDeterrenceBreakdown(installed.state, SITE);
    expect(stacked.factor).toBeGreaterThan(0);
  });

  test('F-S9 status flags expired controls and publishes a next enabling tool', () => {
    const state = base();
    const installed = installSecurityControl(state, SITE, 'lock', state.clock);
    expect(installed.ok).toBe(true);
    if (!installed.ok) throw new TypeError('install failed');
    const live = securityStatusView(installed.state, SITE);
    expect(live.controls[0]?.expired).toBe(false);
    expect(live.controls[0]?.nextEnablingTool).toBeNull();
    expect(live.nextEnablingTool).toBeNull();
    const later = {
      ...installed.state,
      clock: { ...installed.state.clock, yearIndex: 1, day: 10 },
    };
    const stale = securityStatusView(later, SITE);
    expect(stale.controls[0]?.expired).toBe(true);
    expect(stale.controls[0]?.nextEnablingTool).toBe(
      'install_security_control',
    );
    expect(stale.nextEnablingTool).toBe('install_security_control');
  });
});
