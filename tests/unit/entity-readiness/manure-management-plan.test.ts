/** Entity-readiness regressions for the manure management plan (MMP). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { activeDomains } from '../../../src/farmbench/engine/active-domains.ts';
import {
  complianceRequirements,
  sweepMmpDeadlines,
} from '../../../src/farmbench/engine/compliance.ts';
import {
  dailyManureKg,
  manureAlerts,
  mmpCadenceView,
  mmpOverduePenaltyCents,
} from '../../../src/farmbench/engine/manure-storage.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  ManureManagementPlanState,
} from '../../../src/farmbench/engine/state/types.ts';
import { advanceWasteNightTick } from '../../../src/farmbench/engine/waste-system.ts';
import {
  availableToolsForState,
  exportToolSchemas,
} from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();

function withBeefHerd(state: FarmState, head: number): FarmState {
  const herd = state.livestock[0];
  if (herd === undefined) throw new TypeError('missing opening herd');
  return {
    ...state,
    livestock: [{ ...herd, speciesId: 'beef_cow_calf', head }],
  };
}

function priorYearPlan(): ManureManagementPlanState {
  return {
    initialFiledAt: { yearIndex: -1, day: 100, phase: 'morning', ticks: 0 },
    initialFeePaid: true,
    anniversaryMonth: 4,
    anniversaryDayOfCropYear: 100,
    filings: [
      {
        id: 'MMP-PRIOR',
        kind: 'initial',
        filedAt: { yearIndex: -1, day: 100, phase: 'morning', ticks: 0 },
        coveredCropYearIndices: [-1],
        animalUnitCapacity: 600,
        facilityInstanceIds: [],
        manureApplicationRecordIds: [],
        feeCents: 25_000,
        recordsRetainedThroughYearIndex: 4,
        submissionStatus: 'simulation_recorded_unverified',
      },
    ],
  };
}

function atDay(state: FarmState, day: number): FarmState {
  return { ...state, clock: { ...state.clock, day } };
}

describe('manure management plan entity readiness', () => {
  test('MMP-01 an applicable unfiled plan exposes an initial-filing requirement', () => {
    const base = withBeefHerd(buildStartingState(catalog), 600);
    const unfiled = complianceRequirements(base, [], catalog.animals);
    const row = unfiled.find((item) => item.kind === 'mmp:initial_filing');
    expect(row).toBeDefined();
    expect(row?.enablingTool).toBe('file_report');

    const filed = buildStartingState(catalog, {
      manureManagementPlan: {
        initialFiledAt: { yearIndex: 0, day: 1, phase: 'morning', ticks: 0 },
        initialFeePaid: true,
        anniversaryMonth: null,
        filings: [
          {
            id: 'MMP-INIT',
            kind: 'initial',
            filedAt: { yearIndex: 0, day: 1, phase: 'morning', ticks: 0 },
            coveredCropYearIndices: [0],
            animalUnitCapacity: 600,
            facilityInstanceIds: [],
            manureApplicationRecordIds: [],
            feeCents: 25_000,
            recordsRetainedThroughYearIndex: 5,
            submissionStatus: 'simulation_recorded_unverified',
          },
        ],
      },
    });
    const required = complianceRequirements(
      withBeefHerd(filed, 600),
      [],
      catalog.animals,
    );
    expect(required.some((item) => item.kind === 'mmp:initial_filing')).toBe(
      false,
    );
  });

  test('MMP-02 a prior-year plan makes the year-0 annual update reachable', () => {
    const base = withBeefHerd(
      buildStartingState(catalog, { manureManagementPlan: priorYearPlan() }),
      600,
    );
    const state = atDay(base, 150);
    const view = mmpCadenceView(state, state.clock);
    expect(view.annualUpdateDue).toBe(true);
    expect(view.overdueYears).toEqual([0]);
    expect(view.overduePenaltyCents).toBeGreaterThan(0);
    expect(mmpOverduePenaltyCents(state)).toBe(view.overduePenaltyCents);

    const fined = sweepMmpDeadlines(state, state.clock, catalog.animals);
    expect(
      fined.notices.filter(
        (notice) => notice.code === 'MMP_ANNUAL_UPDATE_LATE',
      ),
    ).toHaveLength(1);
    const again = sweepMmpDeadlines(fined, fined.clock, catalog.animals);
    expect(
      again.notices.filter(
        (notice) => notice.code === 'MMP_ANNUAL_UPDATE_LATE',
      ),
    ).toHaveLength(1);
  });

  test('MMP-11 a plan without a filings row still alerts and falls back to state AU', () => {
    const noFilings: ManureManagementPlanState = {
      initialFiledAt: { yearIndex: -1, day: 100, phase: 'morning', ticks: 0 },
      initialFeePaid: true,
      anniversaryMonth: 4,
      anniversaryDayOfCropYear: 100,
    };
    const bare = atDay(
      buildStartingState(catalog, { manureManagementPlan: noFilings }),
      150,
    );
    const alerts = manureAlerts(bare);
    expect(alerts.some((alert) => alert.id === 'manure:mmp_overdue')).toBe(
      true,
    );

    const stocked = atDay(
      withBeefHerd(
        buildStartingState(catalog, { manureManagementPlan: noFilings }),
        600,
      ),
      150,
    );
    const view = mmpCadenceView(stocked, stocked.clock);
    expect(view.annualUpdateOverdue).toBe(true);
    expect(view.overduePenaltyCents).toBeGreaterThan(0);
  });

  test('MMP-13 the manure domain is a capability signal and does not gate tools', () => {
    const opening = buildStartingState(catalog);
    const filed = buildStartingState(catalog, {
      manureManagementPlan: priorYearPlan(),
    });
    expect(activeDomains(opening)).not.toContain('manure');
    expect(activeDomains(filed)).toContain('manure');
    const before = availableToolsForState(opening, 'morning').map(
      (tool) => tool.name,
    );
    const after = availableToolsForState(filed, 'morning').map(
      (tool) => tool.name,
    );
    expect(before).toContain('manage_manure');
    expect(after).toContain('manage_manure');
  });

  test('MMP-17 a worn storage facility raises a repair alert', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        manureStorage: {
          facilities: [
            {
              id: 'MF-WORN',
              kind: 'pit',
              capacityKg: 10_000,
              levelKg: 0,
              conditionPct: 40,
            },
          ],
          windrows: [],
          hauls: [],
        },
      },
    };
    const alerts = manureAlerts(state);
    const alert = alerts.find((item) => item.id === 'manure:condition:MF-WORN');
    expect(alert).toBeDefined();
    expect(alert?.enablingTool).toBe('manage_manure');
  });

  test('MMP-10 an untouched opening still misses the first published waste pickup', () => {
    const base = atDay(buildStartingState(catalog), 9);
    expect(base.extendedSystems?.waste).toBeDefined();
    const swept = advanceWasteNightTick(base, base.clock);
    expect(
      swept.notices.filter((notice) => notice.code === 'COLLECTION_MISSED'),
    ).toHaveLength(1);
  });

  test('MMP-14 the daily estimator maps feedlot to its 20 kg/head baseline', () => {
    const base = buildStartingState(catalog);
    const herd = base.livestock[0];
    if (herd === undefined) throw new TypeError('missing opening herd');
    const feedlot: FarmState = {
      ...base,
      livestock: [{ ...herd, speciesId: 'feedlot', head: 100 }],
    };
    expect(dailyManureKg(feedlot)).toBe(2_000);
  });

  test('MMP-16 apply_manure declares its required argument groups', () => {
    const schema = exportToolSchemas().find(
      (item) => item.name === 'apply_manure',
    );
    expect(schema).toBeDefined();
    const serialized = JSON.stringify(schema?.inputSchema ?? {});
    expect(serialized).toContain('herdId');
    expect(serialized).toContain('fieldId');
    expect(serialized).toContain('manureKg');
    expect(serialized).toContain('applicationMethod');
  });
});
