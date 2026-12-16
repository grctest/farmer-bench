/** V3 owner-wave fixes: zone seam union, drainage control, duplicate ids and opportunity reachability. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { beneficialFieldFactor } from '../../../src/farmbench/engine/beneficials.ts';
import { describeManagementZoneSeam } from '../../../src/farmbench/engine/crop-zones.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { raiseSecurityAlarm } from '../../../src/farmbench/engine/farm-security.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  DEFAULT_TILE_SYSTEM,
  dailyTileDrainageMm,
  drainageTrafficabilityGain,
  effectiveDrainageCoefficientMmPerDay,
  type FieldDrainage,
  tileBlowoutProbability,
} from '../../../src/farmbench/engine/tile-drainage.ts';
import {
  controlledDrainageRetention,
  setDrainageBlocked,
} from '../../../src/farmbench/engine/water-operations.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-engine#Engine unit tests#v3-owner-wave-fixes]]
const catalog = await loadCatalogBundle();

function drainage(overrides: Partial<FieldDrainage> = {}): FieldDrainage {
  return {
    acres: 40,
    tileInstalled: true,
    tile: { ...DEFAULT_TILE_SYSTEM },
    wetSpotFraction: 0,
    waterwayFraction: 0,
    ...overrides,
  };
}

describe('v3 owner-wave regression', () => {
  test('management-zone seam unions realism zones and precision management zones', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new TypeError('no field');
    const state = {
      ...base,
      fields: [
        {
          ...field,
          zones: [
            {
              id: 'Z-REAL',
              acres: 10,
              sharePct: 25,
              yieldPotentialPct: 100,
            },
          ],
          managementZones: [
            {
              id: 'Z-01',
              acres: 20,
              yieldPotentialPct: 95,
            },
            {
              id: 'Z-REAL',
              acres: 99,
              yieldPotentialPct: 50,
            },
          ],
        },
      ],
    };
    const described = describeManagementZoneSeam(state, field.id);
    const row = described.fields[0];
    expect(row?.zoneCount).toBe(2);
    expect(row?.zones.map((zone) => zone.id)).toEqual(['Z-REAL', 'Z-01']);
    expect(row?.zones.find((zone) => zone.id === 'Z-REAL')?.source).toBe(
      'zones',
    );
    expect(row?.zones.find((zone) => zone.id === 'Z-01')?.source).toBe(
      'managementZones',
    );
  });

  test('controlled outlets throttle drainage and blowout risk; blocked outlet is settable', () => {
    const free = drainage({ outletControl: 'free', outletSetDay: 1 });
    const controlled = drainage({
      outletControl: 'controlled',
      outletSetDay: 1,
    });
    expect(effectiveDrainageCoefficientMmPerDay(free)).toBeGreaterThan(
      effectiveDrainageCoefficientMmPerDay(controlled),
    );
    expect(dailyTileDrainageMm(controlled, 100)).toBeLessThan(
      dailyTileDrainageMm(free, 100),
    );
    expect(drainageTrafficabilityGain(controlled)).toBeLessThan(
      drainageTrafficabilityGain(free),
    );
    expect(controlledDrainageRetention(controlled, 20)).toBeGreaterThan(0);
    expect(
      tileBlowoutProbability({
        rainMm: 40,
        slopePct: 2,
        outletControl: 'controlled',
        outletSetDay: 1,
      }),
    ).toBeGreaterThan(tileBlowoutProbability({ rainMm: 40, slopePct: 2 }));
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new TypeError('no field');
    const withDrainage = {
      ...base,
      fields: [{ ...field, drainage: drainage() }],
    };
    const blocked = setDrainageBlocked(withDrainage, field.id, true);
    expect(blocked.ok).toBe(true);
    if (blocked.ok) {
      expect(blocked.state.fields[0]?.drainage?.outletBlocked).toBe(true);
    }
  });

  test('beneficial suppression is pest-specific', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new TypeError('no field');
    const fieldWithRelease = {
      ...field,
      beneficials: [
        {
          id: 'BEN-0-1-1',
          beneficialId: 'parasitic_wasp' as const,
          releasedYearIndex: 0,
          releasedDay: 1,
          untilDay: 60,
        },
      ],
    };
    expect(
      beneficialFieldFactor(fieldWithRelease, base.clock, 'corn_rootworm'),
    ).toBeLessThan(
      beneficialFieldFactor(fieldWithRelease, base.clock, 'gray_leaf_spot'),
    );
  });

  test('fresh observation surfaces information-domain opportunities', () => {
    const base = buildStartingState(catalog);
    const tools = (buildObservation(base).opportunities ?? []).map(
      (item) => item.tool,
    );
    expect(tools).toContain('soil_test');
    expect(tools.length).toBeGreaterThan(4);
  });

  test('fresh observation names compliance, labour-filing and payroll deadlines', () => {
    const base = buildStartingState(catalog);
    const deadlines = buildObservation(base).deadlines;
    const kinds = deadlines.map((deadline) => deadline.kind);
    expect(kinds).toContain('compliance_filing');
    expect(kinds).toContain('labour_filing');
    expect(
      deadlines.some(
        (deadline) => deadline.enablingTool === 'file_labour_compliance',
      ),
    ).toBe(true);
  });

  test('duplicate security alarms get unique ids', () => {
    const base = buildStartingState(catalog);
    const first = raiseSecurityAlarm(base, 'F-001', base.clock, 'v3-ids');
    expect(first.ok).toBe(true);
    if (!first.ok) throw new TypeError('first alarm failed');
    const second = raiseSecurityAlarm(
      first.state,
      'F-001',
      base.clock,
      'v3-ids',
    );
    expect(second.ok).toBe(true);
    if (!second.ok) throw new TypeError('second alarm failed');
    expect(second.data?.id).not.toBe(first.data?.id);
  });

  test('duplicate same-day herd diagnostics get unique notice ids', async () => {
    const run = await createRun({ seed: 'v3-ids' });
    const session = createSession(run);
    const herdId = session.run.state.livestock[0]?.id;
    expect(herdId).toBeDefined();
    if (herdId === undefined) throw new TypeError('no herd');
    await invokeTool(session, 'schedule_health_programme', {
      herdId,
      kind: 'preg_check',
    });
    const first = await invokeTool(session, 'run_herd_diagnostic', {
      herdId,
      kind: 'preg_check',
      allowEarly: true,
    });
    const second = await invokeTool(session, 'run_herd_diagnostic', {
      herdId,
      kind: 'preg_check',
      allowEarly: true,
    });
    expect(first.code).toBe('OK');
    expect(second.code).toBe('OK');
    const notices = session.run.state.notices.map((notice) => notice.id);
    expect(new Set(notices).size).toBe(notices.length);
  });

  test('two same-tick fuel orders get distinct scheduled ids', async () => {
    const run = await createRun({ seed: 'v3-ids' });
    const session = createSession(run);
    const first = await invokeTool(session, 'refuel', { litres: 100 });
    const second = await invokeTool(session, 'refuel', { litres: 100 });
    expect(first.code).toBe('OK');
    expect(second.code).toBe('OK');
    const ids = session.run.state.scheduled
      .filter((item) => item.kind === 'fuel_delivery')
      .map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  test('water-ops outlet failure carries the install_tile enabling tool', async () => {
    const run = await createRun({ seed: 'v3-water' });
    const session = createSession(run);
    const fieldId = session.run.state.fields[0]?.id;
    if (fieldId === undefined) throw new TypeError('no field');
    const result = await invokeTool(session, 'manage_water_ops', {
      action: 'outlet',
      fieldId,
      mode: 'controlled',
    });
    expect(result.code).toBe('NOT_FOUND');
    expect((result.data as { enablingTool?: string }).enablingTool).toBe(
      'install_tile',
    );
  });
});
