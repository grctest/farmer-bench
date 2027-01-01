/** Activated-domain coverage: opportunity levers, capability rows and hub labels. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  activeDomains,
  domainCapabilityMap,
} from '../../../src/farmbench/engine/active-domains.ts';
import { runNightAutomations } from '../../../src/farmbench/engine/automation.ts';
import { domainCoverageReport } from '../../../src/farmbench/engine/domain-coverage.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import {
  PROFIT_OPPORTUNITIES,
  visibleProfitOpportunities,
} from '../../../src/farmbench/engine/profit-opportunities.ts';
import { stateInvariantVerdicts } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();
const baseRun = await createRun({ seed: '1', catalog });

function observationOf(state: FarmState): ReturnType<typeof buildObservation> {
  return buildObservation(state, { catalog });
}

// @lat: [[unit-engine#Engine unit tests#activated domain coverage]]
describe('activated domain opportunity coverage', () => {
  test('manure has a profit lever once the domain activates', () => {
    const lever = PROFIT_OPPORTUNITIES.find((item) => item.id === 'manure');
    expect(lever).toBeDefined();
    expect(lever?.tool).toBe('manage_manure');

    const bare = structuredClone(baseRun.state);
    expect(
      visibleProfitOpportunities(bare).some((item) => item.id === 'manure'),
    ).toBe(false);

    const withMmp = structuredClone(baseRun.state);
    Reflect.set(withMmp, 'extendedSystems', {
      ...withMmp.extendedSystems,
      compliance: {
        ...(withMmp.extendedSystems?.compliance ?? {}),
        manureManagementPlan: {
          ...(withMmp.extendedSystems?.compliance?.manureManagementPlan ?? {}),
          initialFiledAt: { yearIndex: 0, day: 1, phase: 'night' },
        } as never,
      } as never,
    });
    expect(
      visibleProfitOpportunities(withMmp).some((item) => item.id === 'manure'),
    ).toBe(true);
  });

  test('aquaculture has a surfaced lever once a pond exists', () => {
    const withPond = structuredClone(baseRun.state);
    Reflect.set(withPond, 'extendedSystems', {
      ...withPond.extendedSystems,
      aquaculture: {
        ...(withPond.extendedSystems?.aquaculture ?? {}),
        ponds: [
          {
            id: 'POND-TEST',
            fieldId: 'F-001',
            acres: 40,
            fingerlings: 0,
            healthPct: 100,
            survivalPct: 100,
            growthDays: 0,
          },
        ],
      } as never,
    });
    const levers = visibleProfitOpportunities(withPond).map((item) => item.id);
    expect(levers).toContain('pond_care');
    const slice = observationOf(withPond).opportunities.map((item) => item.id);
    expect(slice).toContain('pond_care');
  });

  test('machinery has a surfaced service lever when a machine is worn', () => {
    const worn = structuredClone(baseRun.state);
    Reflect.set(worn, 'machinery', {
      ...worn.machinery,
      machines: worn.machinery.machines.map((machine, index) =>
        index === 0 ? { ...machine, condition: 55 } : machine,
      ),
    });
    const levers = visibleProfitOpportunities(worn).map((item) => item.id);
    expect(levers).toContain('machinery_service');
    const slice = observationOf(worn).opportunities.map((item) => item.id);
    expect(slice).toContain('machinery_service');
  });

  test('a multi-domain pivot keeps every active enterprise lever in the slice', () => {
    const pivot = structuredClone(baseRun.state);
    Reflect.set(pivot, 'extendedSystems', {
      ...pivot.extendedSystems,
      aquaculture: {
        ponds: [{ id: 'POND-PIVOT', fieldId: 'F-001', acres: 40 }],
      },
      diversified: { events: [], energySites: [], digesters: [] },
      ancillary: { incomeCents: 0 },
      postharvest: { lines: [{ id: 'PL-PIVOT' }] },
    } as never);
    Reflect.set(pivot, 'programsState', {
      applications: ['noncrop_policy:pivot'],
    });
    const observation = observationOf(pivot);
    const slice = (observation.opportunities ?? []).map((item) => item.id);
    expect(activeDomains(pivot)).toContain('aquaculture');
    for (const id of [
      'pond_care',
      'custom_work',
      'postharvest_line',
      'risk_crop_policy',
    ]) {
      expect(slice, id).toContain(id);
    }
  });

  test('the bounded slice reconciles its total with the dropped count', () => {
    const observation = observationOf(baseRun.state);
    const shown = observation.opportunities?.length ?? 0;
    expect(shown).toBeLessThanOrEqual(8);
    expect(observation.opportunityCount ?? 0).toBeGreaterThanOrEqual(shown);
    expect(observation.opportunitiesDropped).toBe(
      (observation.opportunityCount ?? 0) - shown,
    );
    expect(
      observation.alerts.some(
        (alert) => alert.enablingTool === 'get_profit_levers',
      ),
    ).toBe(true);
  });

  test('a real ancillary-income action rotates custom_work into the slice', async () => {
    const run = await createRun({ seed: '1', catalog });
    const session = createSession(run);
    const before = buildObservation(session.run.state, {
      catalog,
    }).opportunities?.map((item) => item.id);
    expect(before).not.toContain('custom_work');
    const recorded = await invokeTool(session, 'record_ancillary_income', {
      offFarmHours: 10,
      wageCentsPerHour: 2000,
    });
    expect(recorded.code).toBe('OK');
    const after = buildObservation(session.run.state, {
      catalog,
    }).opportunities?.map((item) => item.id);
    expect(after).toContain('custom_work');
  });
});

describe('activated domain capability and coverage readout', () => {
  test('contract covers farm and bees and names activation tools', () => {
    const rows = domainCapabilityMap(baseRun.state);
    const byDomain = new Map(rows.map((row) => [row.domain, row]));
    expect(byDomain.get('farm')?.enabled).toBe(true);
    expect(byDomain.get('bees')?.activationTool).toBe(
      'manage_bees action=establish',
    );
    expect(byDomain.get('manure')?.activationTool).toContain('manage_manure');
    expect(byDomain.get('aquaculture')?.activationTool).toContain('buy_land');
  });

  test('observation publishes per-domain coverage and the last Night stamp', () => {
    const observation = observationOf(baseRun.state);
    expect(observation.domainCoverage).toBeDefined();
    const coverage = observation.domainCoverage;
    if (coverage === undefined) throw new Error('missing coverage');
    expect(coverage.rows.map((row) => row.domain)).toEqual([
      'farm',
      'livestock',
      'apiary',
      'bees',
      'machinery',
      'storage',
      'manure',
      'aquaculture',
    ]);
    for (const row of coverage.rows) {
      expect(row.validators.length, row.domain).toBeGreaterThan(0);
      expect(row.nightCapable, row.domain).toBe(true);
      expect(row.validated, row.domain).toBe(true);
    }
    expect(coverage.invariantVerdicts.total).toBeGreaterThanOrEqual(86);
    expect(coverage.invariantVerdicts.failed).toEqual([]);
    expect(coverage.lastAutomationNight).toBeNull();
  });

  test('invalid pond attributes to the aquaculture verdict, not expansion', () => {
    const corrupt = structuredClone(baseRun.state);
    Reflect.set(corrupt, 'extendedSystems', {
      ...corrupt.extendedSystems,
      aquaculture: {
        ...(corrupt.extendedSystems?.aquaculture ?? {}),
        ponds: [
          {
            id: 'POND-BAD',
            fieldId: 'F-001',
            acres: 40,
            healthPct: 200,
          },
        ],
      } as never,
    });
    const failures = stateInvariantVerdicts(corrupt)
      .filter((verdict) => !verdict.ok)
      .map((verdict) => verdict.domain);
    expect(failures).toContain('aquaculture');
    expect(failures).not.toContain('expansion');
  });
});

describe('domain activation tick-set and activation discovery', () => {
  test('observation systems stay fixed across apiary activation', async () => {
    const run = await createRun({ seed: '1', catalog });
    const session = createSession(run);
    const expected = [...session.expectedSystems];
    expect(buildObservation(session.run.state, { catalog }).systems).toEqual(
      expected,
    );
    // The catalog-less fallback must be the same fixed slot set, never derived
    // from live enterprise state.
    expect(buildObservation(session.run.state).systems).toEqual(expected);

    const established = await invokeTool(session, 'manage_bees', {
      action: 'establish',
    });
    expect(established.ok).toBe(true);
    expect(activeDomains(session.run.state)).toContain('apiary');
    expect(buildObservation(session.run.state, { catalog }).systems).toEqual(
      expected,
    );
    expect(buildObservation(session.run.state).systems).toEqual(expected);
  });

  test('inactive optional domains report present=false', () => {
    const rows = domainCapabilityMap(baseRun.state);
    const byDomain = new Map(rows.map((row) => [row.domain, row]));
    expect(byDomain.get('apiary')).toMatchObject({
      enabled: false,
      present: false,
    });
    expect(byDomain.get('bees')).toMatchObject({
      enabled: false,
      present: false,
    });
    expect(byDomain.get('manure')?.present).toBe(false);
    expect(byDomain.get('aquaculture')?.present).toBe(false);
  });

  test('capability present reflects populated seam evidence, not array presence', async () => {
    const run = await createRun({ seed: '1', catalog });
    const session = createSession(run);
    await invokeTool(session, 'manage_bees', { action: 'establish' });
    const populated = domainCapabilityMap(session.run.state).find(
      (row) => row.domain === 'apiary',
    );
    expect(populated).toMatchObject({ enabled: true, present: true });

    const broken = structuredClone(session.run.state);
    const brokenApiary = broken.apiary.map((entry) => ({
      ...entry,
      colony: { ...entry.colony, population: 0 },
    }));
    const brokenState = { ...broken, apiary: brokenApiary } as FarmState;
    const brokenRow = domainCapabilityMap(brokenState).find(
      (entry) => entry.domain === 'apiary',
    );
    expect(brokenRow?.enabled).toBe(true);
    expect(brokenRow?.present).toBe(false);
  });

  test('buy_land activates the land domain and its capability row', async () => {
    const run = await createRun({ seed: '1', catalog });
    const session = createSession(run);
    expect(activeDomains(session.run.state)).not.toContain('land');
    expect(
      domainCapabilityMap(session.run.state).find(
        (row) => row.domain === 'land',
      ),
    ).toMatchObject({ enabled: false, present: false });
    const bought = await invokeTool(session, 'buy_land', {
      parcelId: 'home_place_40',
    });
    expect(bought.code).toBe('OK');
    expect(activeDomains(session.run.state)).toContain('land');
    expect(
      domainCapabilityMap(session.run.state).find(
        (row) => row.domain === 'land',
      ),
    ).toMatchObject({
      enabled: true,
      present: true,
      activationTool: 'buy_land',
    });
    const observed = observationOf(session.run.state);
    expect(observed.domains).toContain('land');
    expect(
      observed.capabilities?.find((row) => row.domain === 'land')?.enabled,
    ).toBe(true);
  });

  test('bootstrap_apiary is advertised before activation and withdrawn after', async () => {
    const run = await createRun({ seed: '1', catalog });
    const session = createSession(run);
    expect(
      visibleProfitOpportunities(session.run.state).some(
        (item) => item.id === 'bootstrap_apiary',
      ),
    ).toBe(true);
    await invokeTool(session, 'manage_bees', { action: 'establish' });
    const levers = visibleProfitOpportunities(session.run.state).map(
      (item) => item.id,
    );
    expect(levers).not.toContain('bootstrap_apiary');
    expect(levers).toContain('bees');
  });

  test('pond lever is withheld when the seed field is leased', () => {
    expect(
      visibleProfitOpportunities(baseRun.state).some(
        (item) => item.id === 'pond',
      ),
    ).toBe(false);
  });
});

describe('night automation stamp', () => {
  test('lastAutomationNight is written even when no rules execute', () => {
    const nightClock = { ...baseRun.state.clock, phase: 'night' as const };
    const result = runNightAutomations(baseRun.state, nightClock, '1');
    expect(result.executions).toEqual([]);
    expect(result.state.extendedSystems?.lastAutomationNight).toMatchObject({
      yearIndex: nightClock.yearIndex,
      day: nightClock.day,
      executions: [],
    });
    expect(activeDomains(result.state).length).toBeGreaterThan(0);
  });

  test('domain coverage report includes the stamped night count', () => {
    const nightClock = { ...baseRun.state.clock, phase: 'night' as const };
    const night = runNightAutomations(baseRun.state, nightClock, '1');
    const coverage = domainCoverageReport(night.state);
    expect(coverage.lastAutomationNight).toEqual({
      yearIndex: nightClock.yearIndex,
      day: nightClock.day,
      executionCount: 0,
      appliedCount: 0,
    });
  });
});
