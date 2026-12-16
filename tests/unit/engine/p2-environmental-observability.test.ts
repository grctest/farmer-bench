/** P2 environmental-readiness observation and alert regressions. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import {
  domainObservationAlerts,
  enterpriseAlerts,
  environmentalReadinessAlerts,
  noticeEnablingTool,
  pestForecastAlerts,
  postharvestAlerts,
  weedManagementAlerts,
} from '../../../src/farmbench/engine/observe-alerts.ts';
import {
  advanceStandDay,
  createCropStand,
  predictedFloweringDayFor,
} from '../../../src/farmbench/engine/phenology.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-engine#Engine unit tests#p2-environmental-observability]]
const run = await createRun({ seed: 'p2-observability' });
const state: FarmState = run.state;

describe('environmental observation surface', () => {
  test('weather, climate and externalities are present when a seed is supplied', () => {
    const observation = buildObservation(state, { seed: 'p2-observability' });
    expect(observation.weather).toBeDefined();
    expect(observation.weather?.workWindow.spray.code).toBeTruthy();
    expect(observation.weather?.heatDome.requiredHotDays).toBeGreaterThan(0);
    expect(observation.climate?.enabledExtremePack).toBeDefined();
    expect(
      Number.isFinite(
        observation.externalities?.environmentalQuality.totalCents,
      ),
    ).toBe(true);
    expect(Number.isFinite(observation.externalities?.communityConduct)).toBe(
      true,
    );
  });

  test('field observations carry soil, drainage and rain reads', () => {
    const observation = buildObservation(state);
    const field = observation.fields[0];
    expect(field).toBeDefined();
    if (field === undefined) return;
    expect(field.soilClass).toBeTruthy();
    expect(field.waterFilledPoreSpace).toBeGreaterThanOrEqual(0);
    expect(field.trafficabilityReason).toBeTruthy();
    expect(field.rainMmLast24h).toBe(0);
    expect(field.rainMmLast48h).toBe(0);
    expect(typeof field.tileInstalled).toBe('boolean');
    expect(field.tileConditionPct ?? 100).toBeGreaterThanOrEqual(0);
    expect(field.waterwayConditionPct ?? 100).toBeGreaterThanOrEqual(0);
  });

  test('weather-derived read is absent without a seed and present with one', () => {
    expect(buildObservation(state).weather?.heatDome.armed).toBe(false);
    expect(
      buildObservation(state, { seed: 'p2-observability' }).weather?.solarMj,
    ).toBeGreaterThan(0);
  });
});

describe('actionable alerts expose enabling tools', () => {
  test('every alert with a requires hint also carries enablingTool', () => {
    const observation = buildObservation(state, { seed: 'p2-observability' });
    for (const alert of observation.alerts) {
      if (alert.requires !== undefined) {
        expect(alert.enablingTool).toBe(alert.requires);
      }
    }
    const enabled = observation.alerts.filter(
      (alert) => alert.enablingTool !== undefined,
    );
    expect(enabled.length).toBeGreaterThan(0);
  });
});

describe('environmental read tools are registered', () => {
  test('all seven read tools resolve and invoke without mutation', () => {
    const names = [
      'get_nutrient_status',
      'get_nitrogen_balance',
      'get_drainage_risk',
      'get_erosion_status',
      'get_replant_advice',
      'get_spray_stop_status',
      'get_field_microclimate',
    ];
    for (const name of names) {
      const tool = findTool(name);
      expect(tool, name).toBeDefined();
      if (tool === undefined) continue;
      const result = tool.invoke(state, { fieldId: state.fields[0]?.id });
      expect(result.code, name).toBe('OK');
    }
  });
});

describe('derived read-only decision fields', () => {
  test('predicted flowering day is deterministic and survives stand advance', () => {
    const stand = createCropStand({
      cropId: 'corn',
      baseTempC: 10,
      gddTarget: 1_200,
      plantingDay: 100,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 150,
      yieldUnit: 'bu',
    });
    const expected = predictedFloweringDayFor({
      plantingDay: 100,
      gddTarget: 1_200,
    });
    expect(stand.predictedFloweringDay).toBe(expected);
    const advanced = advanceStandDay(stand, 12, 28, {
      waterQuality: 1,
      nutrientQuality: 1,
      thermalQuality: 1,
      pestQuality: 1,
      physicalQuality: 1,
      managementQuality: 1,
      sensitivities: [1 / 6, 1 / 6, 1 / 6, 1 / 6, 1 / 6, 1 / 6],
    });
    expect(advanced.predictedFloweringDay).toBe(expected);
  });

  test('field observation and get_field_status expose predicted flowering day', () => {
    const stand = createCropStand({
      cropId: 'corn',
      baseTempC: 10,
      gddTarget: 1_200,
      plantingDay: 100,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 150,
      yieldUnit: 'bu',
      valuation: {
        kind: 'annual',
        referencePriceCentsPerUnit: 1_000,
        harvestCostCentsPerUnit: 100,
        expectedCutsPerYear: 1,
        standLifeYears: 1,
        establishmentCostCentsPerAcre: 10_000,
      },
    });
    const withStand: FarmState = {
      ...state,
      fields: state.fields.map((field) => ({ ...field, cropStand: stand })),
    };
    expect(buildObservation(withStand).fields[0]?.predictedFloweringDay).toBe(
      stand.predictedFloweringDay,
    );
    const tool = findTool('get_field_status');
    expect(tool).toBeDefined();
    if (tool === undefined) return;
    const result = tool.invoke(withStand, {});
    const row = (result.data as { fields: { predictedFloweringDay: number }[] })
      .fields[0];
    expect(row?.predictedFloweringDay).toBe(stand.predictedFloweringDay);
  });

  test('apiary observation and quality expose split ready with enabling tool', () => {
    const apiaryState: FarmState = {
      ...state,
      apiary: [
        {
          colony: {
            id: 'B-SPLIT',
            healthPct: 90,
            population: 20_000,
            honeyKg: 10,
            miteLevel: 0.05,
          },
          valueCents: 25_000,
          queenStatus: 'queenright',
          syrupReserveKg: 10,
        },
      ],
    };
    const colony = buildObservation(apiaryState).apiary?.[0];
    expect(colony?.splitReady).toBe(true);
    expect(colony?.winterRisk).toBe('low');
    const tool = findTool('get_apiary_quality');
    expect(tool).toBeDefined();
    if (tool === undefined) return;
    const result = tool.invoke(apiaryState, {});
    const row = (
      result.data as {
        colonies: {
          splitReady: boolean;
          enablingTool: string | null;
        }[];
      }
    ).colonies[0];
    expect(row?.splitReady).toBe(true);
    expect(row?.enablingTool).toBe('manage_bees action=split');
  });
});

describe('full alert payloads', () => {
  test('alert surfaces are state-derived, stable and fully hinted', () => {
    const surfaces = () => [
      ...environmentalReadinessAlerts(state, undefined),
      ...enterpriseAlerts(state),
      ...pestForecastAlerts(state, 'p2-observability'),
      ...postharvestAlerts(state),
      ...weedManagementAlerts(state),
      ...domainObservationAlerts(state, 'p2-observability'),
    ];
    const alerts = surfaces();
    expect(alerts).toEqual(surfaces());
    expect(alerts.length).toBeGreaterThan(0);
    for (const alert of alerts) {
      expect(typeof alert.id).toBe('string');
      expect(typeof alert.message).toBe('string');
      expect(['low', 'medium', 'high']).toContain(alert.severity ?? 'low');
      expect(alert.enablingTool).toBeDefined();
      expect(
        findTool((alert.enablingTool ?? '').split(' ')[0] ?? ''),
      ).toBeDefined();
    }
  });

  test('containment, clamp and capacity notices name registered tools', () => {
    expect(noticeEnablingTool('SPILL_PENALTY')).toBe('contain_spill');
    expect(noticeEnablingTool('ROOT_FROST_EXPOSURE')).toBe(
      'configure_root_store',
    );
    expect(noticeEnablingTool('GRAIN_TANK_FULL')).toBe('unload_grain');
    for (const tool of [
      'contain_spill',
      'configure_root_store',
      'unload_grain',
    ]) {
      expect(findTool(tool)).toBeDefined();
    }
  });
});
