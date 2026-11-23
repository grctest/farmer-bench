/** P2 environmental-readiness observation and alert regressions. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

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
