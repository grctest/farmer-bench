/** Regression coverage for the hive-siting environmental-readiness fixes. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  assessHiveSiting,
  hiveSitingLandscape,
} from '../../../src/farmbench/engine/apiary-quality.ts';
import {
  beeDriftExposureFactor,
  createApiarySystem,
} from '../../../src/farmbench/engine/bees.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { computeNav } from '../../../src/farmbench/engine/scoring.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { lensArmState } from '../../../src/farmbench/runner/lifecycle-drivers-environmental.ts';

const catalog = await loadCatalogBundle();

function withOneColony(
  state: FarmState,
  overrides: {
    readonly placement?: 'yard' | 'near_bloom' | 'spray_adjacent';
    readonly siteKind?:
      | 'yard'
      | 'stock_route'
      | 'water_point'
      | 'spray_adjacent';
    readonly day?: number;
  } = {},
): FarmState {
  return {
    ...state,
    clock: {
      ...state.clock,
      day: overrides.day ?? 100,
      phase: 'evening',
      ticks: ((overrides.day ?? 100) - 1) * 4 + 2,
    },
    apiary: [
      {
        colony: {
          id: 'B-001',
          healthPct: 80,
          population: 20_000,
          honeyKg: 0,
          miteLevel: 0.1,
          waterL: 100,
        },
        valueCents: 25_000,
        placement: overrides.placement ?? 'yard',
        placementFactor: 1,
        placementConfigured: true,
      },
    ],
    apiarySeams: [
      {
        colonyId: 'B-001',
        siteKind: overrides.siteKind ?? 'yard',
        fieldId: state.fields[0]?.id,
      },
    ],
  };
}

function sprayState(
  state: FarmState,
  placement: 'yard' | 'spray_adjacent',
): FarmState {
  const fieldId = state.fields[0]?.id ?? 'F-001';
  const sprayOrder = {
    id: 'WO-SPRAY',
    operation: 'spray',
    fieldId,
    status: 'active',
    ticksRemaining: 4,
    totalDistanceKm: 1,
    remainingDistanceKm: 0.5,
    startedTick: 1,
    lastProgressTick: 396,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
  } as FarmState['workOrders'][number];
  return withOneColony(
    {
      ...state,
      workOrders: [sprayOrder],
    },
    { placement, siteKind: placement, day: 100 },
  );
}

describe('hive-siting environmental readiness', () => {
  test('assess_hive_siting accepts candidate site arguments', async () => {
    const session = createSession(await createRun({ seed: '1' }));
    const spray = await invokeTool(session, 'assess_hive_siting', {
      siteKind: 'spray_adjacent',
      neighbourDistanceKm: 0.4,
    });
    expect(spray.code).toBe('OK');
    expect(spray.data).toMatchObject({ code: 'SITING_SPRAYER_ROUTE' });
    const kind = await invokeTool(session, 'assess_hive_siting', {
      site_kind: 'stock_route',
    });
    expect(kind.code).toBe('OK');
    expect((kind.data as { code: string }).code).toBe('SITING_STOCK_HAZARD');
  });

  test('place writes siteKind and accepts stock/water kinds on place and reposition', async () => {
    const session = createSession(await createRun({ seed: '1' }));
    await invokeTool(session, 'manage_bees', { action: 'establish' });
    const placed = await invokeTool(session, 'manage_bees', {
      action: 'place',
      colonyId: 'B-001',
      site: 'spray_adjacent',
    });
    expect(placed.code).toBe('OK');
    const state = session.run.state;
    expect(
      state.apiarySeams?.find((seam) => seam.colonyId === 'B-001')?.siteKind,
    ).toBe('spray_adjacent');
    expect((placed.data as { siteKind: string }).siteKind).toBe(
      'spray_adjacent',
    );

    const moved = await invokeTool(session, 'manage_bees', {
      action: 'reposition',
      colonyId: 'B-001',
      siteKind: 'stock_route',
      distanceKm: 0.5,
    });
    expect(moved.code).toBe('OK');
    expect(
      session.run.state.apiarySeams?.find((seam) => seam.colonyId === 'B-001')
        ?.siteKind,
    ).toBe('stock_route');
  });

  test('hazard lands on the next tick after a bare spray_adjacent place', () => {
    const base = withOneColony(buildStartingState(catalog), {
      siteKind: 'spray_adjacent',
      placement: 'spray_adjacent',
      day: 1,
    });
    const system = createApiarySystem(catalog.apiary);
    const ticked = system.run(base, {
      completedClock: {
        yearIndex: 0,
        day: 1,
        phase: 'evening',
        ticks: 3,
      },
      seed: '1',
    }) as FarmState;
    expect(ticked.apiary[0]?.sitingHazardFactor ?? 0).toBeGreaterThan(0);
  });

  test('drift health loss is graded by exposure magnitude', () => {
    const base = buildStartingState(catalog);
    const system = createApiarySystem({
      ...catalog.apiary,
      colony: {
        ...catalog.apiary.colony,
        spray_drift_exposure_probability: 1,
      },
    });
    const context = {
      completedClock: {
        yearIndex: 0,
        day: 100,
        phase: 'morning' as const,
        ticks: 396,
      },
      seed: 'hive-siting-drift',
    };
    const yard = system.run(sprayState(base, 'yard'), context) as FarmState;
    const adjacent = system.run(
      sprayState(base, 'spray_adjacent'),
      context,
    ) as FarmState;
    expect(yard.apiary[0]?.colony.healthPct ?? 0).toBeGreaterThan(
      adjacent.apiary[0]?.colony.healthPct ?? 0,
    );
  });

  test('siting health hazard is not neutralised by colony recovery', () => {
    const yard = withOneColony(buildStartingState(catalog), {
      siteKind: 'yard',
      day: 1,
    });
    const route = withOneColony(buildStartingState(catalog), {
      siteKind: 'stock_route',
      day: 1,
    });
    const system = createApiarySystem(catalog.apiary);
    let yardAfter = yard;
    let routeAfter = route;
    for (let tick = 0; tick < 40 * 4; tick++) {
      const day = Math.floor(tick / 4) + 1;
      const phase = (['morning', 'afternoon', 'evening', 'night'] as const)[
        tick % 4
      ];
      const clock = {
        yearIndex: 0,
        day,
        phase,
        ticks: tick + 1,
      };
      yardAfter = system.run(
        { ...yardAfter, clock },
        { completedClock: clock, seed: '1' },
      ) as FarmState;
      routeAfter = system.run(
        { ...routeAfter, clock },
        { completedClock: clock, seed: '1' },
      ) as FarmState;
    }
    expect(routeAfter.apiary[0]?.colony.healthPct ?? 0).toBeLessThan(
      (yardAfter.apiary[0]?.colony.healthPct ?? 0) - 1,
    );
  });

  test('landscape state derives water_point and spray_adjacent hazards', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const wet = {
      ...base,
      fields: [{ ...field, distanceToWaterM: 40 }, ...base.fields.slice(1)],
    };
    const water = hiveSitingLandscape(wet, { siteKind: 'water_point' });
    expect(water.siteKind).toBe('water_point');
    expect(water.featureFactor).toBeLessThan(1);

    const spraying = {
      ...base,
      workOrders: [
        {
          id: 'WO-SPRAY',
          operation: 'spray',
          fieldId: field.id,
          status: 'active',
        } as FarmState['workOrders'][number],
      ],
    };
    const spray = hiveSitingLandscape(spraying, { fieldId: field.id });
    expect(spray.siteKind).toBe('spray_adjacent');
    expect(spray.derived).toBe(true);
  });

  test('siting hazards move neighbour standing', () => {
    const base = withOneColony(buildStartingState(catalog), {
      siteKind: 'stock_route',
      day: 1,
    });
    const system = createApiarySystem(catalog.apiary);
    const clock = {
      yearIndex: 0,
      day: 1,
      phase: 'evening' as const,
      ticks: 3,
    };
    const after = system.run(
      { ...base, clock },
      { completedClock: clock, seed: '1' },
    ) as FarmState;
    const neighbourStanding = (after.neighbours ?? []).find(
      (neighbour) => neighbour.kind === 'water_body' || neighbour.waterBody,
    )?.standing;
    expect(neighbourStanding).toBeLessThan(50);
  });

  test('siting candidates are observable before placement', async () => {
    const session = createSession(await createRun({ seed: '1' }));
    const quality = await invokeTool(session, 'get_apiary_quality', {});
    expect(quality.code).toBe('OK');
    expect(
      (quality.data as { candidateSites?: unknown[] }).candidateSites?.length,
    ).toBeGreaterThan(0);
    const field = await invokeTool(session, 'get_field_status', {});
    expect(field.code).toBe('OK');
    expect(
      (field.data as { fields: { hiveSiting?: { waterSetback?: unknown } }[] })
        .fields[0]?.hiveSiting?.waterSetback,
    ).toBeDefined();
  });

  test('the 365-day siting lens rewards a careful site', () => {
    const state = buildStartingState(catalog);
    const careful = computeNav(
      lensArmState(
        state,
        'hive-siting-environmental-hazards-farmer',
        'careful',
      ),
    ).total;
    const control = computeNav(
      lensArmState(
        state,
        'hive-siting-environmental-hazards-farmer',
        'control',
      ),
    ).total;
    expect(careful).toBeGreaterThan(control);
  });
});
