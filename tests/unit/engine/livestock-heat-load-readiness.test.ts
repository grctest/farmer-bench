/** Heat-load readiness: single heat factor, graded shelter relief, humid timed-AI, heat outlook alerts. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createLivestockSystem } from '../../../src/farmbench/engine/livestock.ts';
import { syncProtocolConception } from '../../../src/farmbench/engine/livestock-genetics.ts';
import {
  conceptionProbability,
  heatFactorForHerd,
  heatIntakeFactor,
  herdRationStatus,
} from '../../../src/farmbench/engine/livestock-ration.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { domainObservationAlerts } from '../../../src/farmbench/engine/observe-alerts.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  HerdState,
} from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const SEED = '1';
const context = { catalog, seed: SEED };

function tickNight(state: FarmState, day: number): FarmState {
  const system = createLivestockSystem(catalog.animals);
  const clock = { ...state.clock, day, phase: 'night' as const };
  return system.run(
    { ...state, clock },
    { completedClock: clock, seed: SEED },
  ) as FarmState;
}

function layerState(overrides: Partial<HerdState> = {}): FarmState {
  const base = buildStartingState(catalog, { seed: SEED } as never);
  const herd: HerdState = {
    ...base.livestock[0]!,
    id: 'H-001',
    speciesId: 'layer',
    head: 60,
    valueCents: 48_000,
    healthPct: 100,
    feedReserveKg: 500,
    feedReserveValueCents: 15_000,
    waterReserveL: 4_000,
    productUnits: 0,
    feedLot: undefined,
    shelterKind: undefined,
    ventilationAirflowHours: undefined,
    ...overrides,
  };
  return { ...base, livestock: [herd] };
}

describe('livestock heat-load readiness', () => {
  test('F1: unmanaged layers pay the heat-intake factor once, not squared', () => {
    const state = layerState();
    const cool = tickNight(state, 50);
    const hot = tickNight(state, 143);
    const coolUnits = cool.livestock[0]?.productUnits ?? 0;
    const hotUnits = hot.livestock[0]?.productUnits ?? 0;
    expect(coolUnits).toBeGreaterThan(0);
    expect(hotUnits / coolUnits).toBeCloseTo(heatIntakeFactor(41), 2);
    expect(hotUnits / coolUnits).toBeGreaterThan(heatIntakeFactor(41) ** 2);
  });

  test('F4: intake relief grades barn > field shelter > windbreak > open', () => {
    const layerFactors = (
      ['open', 'windbreak', 'shelter', 'barn'] as const
    ).map(
      (shelterKind) =>
        heatFactorForHerd({
          speciesId: 'layer',
          tMaxC: 38,
          relativeHumidityPct: 60,
          shelterKind,
        }).factor,
    );
    expect(layerFactors[0]).toBeLessThan(layerFactors[1]!);
    expect(layerFactors[1]).toBeLessThan(layerFactors[2]!);
    expect(layerFactors[2]).toBeLessThan(layerFactors[3]!);
    expect(layerFactors[3]).toBeLessThan(1);
  });

  test('F3: timed-AI conception reads the same humidity as the breed tool', () => {
    const withRh = syncProtocolConception({
      args: {},
      tMaxC: 35,
      rhPct: 85,
    }).probability;
    const direct = conceptionProbability({
      heatDetection: 'synchronized',
      tMaxC: 35,
      rhPct: 85,
    }).probability;
    const dryOnly = conceptionProbability({
      heatDetection: 'synchronized',
      tMaxC: 35,
    }).probability;
    expect(withRh).toBe(direct);
    expect(withRh).toBeLessThan(dryOnly);
  });

  test('F5: heat outlook alert covers non-poultry herds and reports today and target day', () => {
    const base = layerState({ speciesId: 'dairy_cow', head: 12 });
    const state: FarmState = {
      ...base,
      clock: { ...base.clock, yearIndex: 0, day: 95 },
    };
    const alerts = domainObservationAlerts(state, SEED);
    const heat = alerts.find((alert) => alert.id.includes('heat_window:H-001'));
    expect(heat).toBeDefined();
    expect(heat?.message).toContain('today');
    expect(heat?.message).toContain('outlook');
    expect(heat?.message).toContain('day 96');
    expect(
      alerts.some((alert) => alert.id.includes('fertility_heat:H-001')),
    ).toBe(true);
  });

  test('F6: ration status surfaces the heat intake factor and adjusted needs', () => {
    const cool = herdRationStatus({
      herdId: 'H-001',
      speciesId: 'layer',
      fedComponents: ['layer-ration'],
      feedReserveKg: 500,
      feedReserveValueCents: 15_000,
      waterReserveL: 4_000,
      tMinC: 10,
      dailyFeedKg: 0.11,
      dailyWaterL: 0.25,
      head: 60,
      tMaxC: 20,
      relativeHumidityPct: 50,
    });
    const hot = herdRationStatus({
      herdId: 'H-001',
      speciesId: 'layer',
      fedComponents: ['layer-ration'],
      feedReserveKg: 500,
      feedReserveValueCents: 15_000,
      waterReserveL: 4_000,
      tMinC: 10,
      dailyFeedKg: 0.11,
      dailyWaterL: 0.25,
      head: 60,
      tMaxC: 38,
      relativeHumidityPct: 60,
    });
    expect(cool.heatIntakeFactor).toBe(1);
    expect(hot.heatIntakeFactor).toBeLessThan(1);
    expect(hot.heatAdjustedFeedKg).toBeLessThan(cool.heatAdjustedFeedKg);
    expect(hot.heatAdjustedWaterL).toBeGreaterThan(cool.heatAdjustedWaterL);
    expect(hot.waterDaysRemaining).toBeLessThan(cool.waterDaysRemaining);
  });

  test('F7: observation normalizes shelterKind and status publishes ventilation', () => {
    const state = layerState({
      ventilationAirflowHours: 16,
      shelterKind: undefined,
    });
    const observation = buildObservation(state, { seed: SEED });
    expect(observation.herds[0]?.shelterKind).toBe('open');
    expect(observation.herds[0]?.ventilationAirflowHours).toBe(16);
    expect(observation.herds[0]?.heatIntakeFactor).toBeDefined();

    const tool = findTool('get_herd_status');
    const status = tool?.invoke(state, { detail: 'herd' }, context);
    const row = (
      status?.data as {
        readonly herds?: readonly {
          readonly thermal?: { readonly ventilationAirflowHours?: number };
        }[];
      }
    )?.herds?.[0];
    expect(row?.thermal?.ventilationAirflowHours).toBe(16);
  });

  test('F8/F10/F11: heat-dominant attrition names shelter and ventilation is charged nightly', () => {
    const state = layerState({ ventilationAirflowHours: 16 });
    const after = tickNight(state, 143);
    const attrition = after.notices.find(
      (notice) => notice.code === 'HERD_ATTRITION',
    );
    expect(attrition?.enablingTool).toBe('manage_livestock action=shelter');
    expect(attrition?.message).toContain('estimated loss');
    expect(
      after.ledger.postings.some((entry) =>
        entry.memo.startsWith('Ventilation power: H-001'),
      ),
    ).toBe(true);
    expect(after.livestock[0]?.estimatedLossCents).toBeGreaterThan(0);
  });
});
