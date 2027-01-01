/** Wind-drift readiness: one tolerance, one direction convention, continuous setback, public schema. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  bearingAlignmentDeg,
  DRIFT_MIN_WIND_MS,
  DRIFT_RISK_TOLERANCE,
  downwindBearingDeg,
  windTowardSensitiveFromBearing,
} from '../../../src/farmbench/engine/application-constraints.ts';
import {
  driftComplaintRisk,
  SPRAY_DRIFT_RISK_TOLERANCE,
} from '../../../src/farmbench/engine/community.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { sprayDecisionWeather } from '../../../src/farmbench/engine/crop-operations.ts';
import { publishedForecastBand } from '../../../src/farmbench/engine/observe-alerts.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  NeighbourState,
} from '../../../src/farmbench/engine/state/types.ts';
import {
  driftDepositionFactor,
  driftSetbackDistanceM,
  forecastWeatherWithConfidence,
} from '../../../src/farmbench/engine/weather.ts';
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../../src/farmbench/tools/registry-types.ts';

const catalog = await loadCatalogBundle();
const SEED = 'wind-drift';

function starter(): FarmState {
  return buildStartingState(catalog);
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown> = {},
): ToolInvocationResult {
  const found = findTool(name);
  if (found === undefined) throw new Error(`missing tool ${name}`);
  return found.invoke(state, args, { catalog, seed: SEED });
}

function dataOf(result: ToolInvocationResult): Record<string, unknown> {
  return (result as { data: unknown }).data as Record<string, unknown>;
}

function waterNeighbour(bearing: NeighbourState['bearing']): NeighbourState {
  const base = starter().neighbours?.[0];
  if (base === undefined) throw new Error('starter has no neighbours');
  return {
    ...base,
    id: 'neighbour-test-water',
    kind: 'water_body',
    waterBody: true,
    sensitiveCrop: false,
    bearing,
    distanceKm: 0.5,
  };
}

describe('wind-drift environmental readiness', () => {
  test('drift decisions share one tolerance authority', () => {
    expect(SPRAY_DRIFT_RISK_TOLERANCE).toBe(DRIFT_RISK_TOLERANCE);
    const state = starter();
    const observation = buildObservation(state, { seed: SEED });
    const band = observation.fields[0]?.sprayStop?.driftBand;
    expect(band?.tolerance).toBe(DRIFT_RISK_TOLERANCE);
    const risk = invoke('get_drift_risk', state, { cropId: 'corn' });
    const decision = dataOf(risk)['sprayDriftDecision'] as {
      tolerance: number;
    };
    expect(decision.tolerance).toBe(DRIFT_RISK_TOLERANCE);
  });

  test('all authorities agree the same side is downwind', () => {
    const windDirectionDeg = 0; // meteorological from north, blowing south
    expect(downwindBearingDeg(windDirectionDeg)).toBe(180);
    expect(
      windTowardSensitiveFromBearing({
        windDirectionDeg,
        targetBearingDeg: 180,
      }),
    ).toBe(true);
    expect(
      windTowardSensitiveFromBearing({
        windDirectionDeg,
        targetBearingDeg: 0,
      }),
    ).toBe(false);
    expect(bearingAlignmentDeg(windDirectionDeg, 180)).toBe(0);
    const south = driftComplaintRisk(
      { neighbours: [waterNeighbour('south')] },
      { windMs: 8, windDirectionDeg },
    );
    const north = driftComplaintRisk(
      { neighbours: [waterNeighbour('north')] },
      { windMs: 8, windDirectionDeg },
    );
    expect(south).toBeGreaterThan(north);
    const deposition = driftDepositionFactor({
      windMs: 8,
      windDirectionDeg,
      sourceM: { xM: 0, yM: 0 },
      targetM: { xM: 0, yM: -1000 },
      bufferM: 0,
    });
    expect(deposition).toBeGreaterThan(0);
  });

  test('setback knee tracks the drift threshold and responds to alignment', () => {
    const base = 30;
    expect(
      driftSetbackDistanceM({ baseBufferM: base, windMs: DRIFT_MIN_WIND_MS }),
    ).toBe(base);
    const downwind = driftSetbackDistanceM({
      baseBufferM: base,
      windMs: 10,
      alignmentDeg: 0,
    });
    const crosswind = driftSetbackDistanceM({
      baseBufferM: base,
      windMs: 10,
      alignmentDeg: 90,
    });
    expect(downwind).toBeGreaterThan(base);
    expect(crosswind).toBe(base);
  });

  test('forecast publishes a wind-direction band', () => {
    const forecast = forecastWeatherWithConfidence(SEED, 2, 1, 1);
    const band = publishedForecastBand(forecast);
    expect(band.windDirectionDeg.p50).toBe(forecast.point.windDirectionDeg);
    expect(band.windDirectionDeg.p10).toBeLessThanOrEqual(
      band.windDirectionDeg.p50,
    );
    expect(band.windDirectionDeg.p50).toBeLessThanOrEqual(
      band.windDirectionDeg.p90,
    );
    const observation = buildObservation(starter(), { seed: SEED });
    expect(
      observation.fields[0]?.sprayStop?.forecastBand?.windDirectionDeg,
    ).toBeDefined();
  });

  test('get_drift_risk provider schema admits bufferM and rejects unrelated keys', () => {
    const tool = findTool('get_drift_risk');
    if (tool === undefined) throw new Error('missing get_drift_risk');
    const ok = validateToolArgs(tool, { cropId: 'corn', bufferM: 60 });
    expect(ok.ok).toBe(true);
    const unrelated = validateToolArgs(tool, { complaint_id: 'x' });
    expect(unrelated.ok).toBe(false);
  });

  test('driftGeometry reports metres and points at get_drift_risk', () => {
    const status = invoke('get_field_status', starter(), {});
    const fields = dataOf(status)['fields'] as {
      driftGeometry?: {
        nearestTargetDistanceM: number | null;
        enablingTool: string;
      };
    }[];
    const geometry = fields[0]?.driftGeometry;
    expect(geometry?.enablingTool).toBe('get_drift_risk');
    if (geometry?.nearestTargetDistanceM !== null) {
      expect(geometry?.nearestTargetDistanceM).toBeGreaterThan(1);
    }
  });

  test('spray_field prices drift risk in standard mode and holds in strict mode', () => {
    const state = starter();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    let highDay = state.clock.day;
    let highRisk = -1;
    for (let day = 1; day <= 365; day += 1) {
      const weather = sprayDecisionWeather(field, SEED, day);
      const risk = driftComplaintRisk(
        state,
        {
          windMs: weather.windMs,
          windDirectionDeg: weather.windDirectionDeg,
        },
        'corn',
      );
      if (risk > highRisk) {
        highRisk = risk;
        highDay = day;
      }
    }
    expect(highRisk).toBeGreaterThan(DRIFT_RISK_TOLERANCE);
    const highState = {
      ...state,
      clock: { ...state.clock, day: highDay },
    };
    // Standard picks the documented priced path; strict refuses with the
    // policy's LABEL_VIOLATION and names the enabling tool.
    const standard = invoke('spray_field', highState, {
      fieldId: 'F-001',
      productId: 'herbicide-broadleaf',
      rateLPerAcre: 1.5,
    });
    expect(standard.code).not.toBe('PRECONDITION_FAILED');
    const strict = invoke('spray_field', highState, {
      fieldId: 'F-001',
      productId: 'herbicide-broadleaf',
      rateLPerAcre: 1.5,
      strict: true,
    });
    expect(strict.code).toBe('LABEL_VIOLATION');
    expect(dataOf(strict)['enablingTool']).toBe('get_drift_risk');
    expect(dataOf(strict)['tolerance']).toBe(DRIFT_RISK_TOLERANCE);
  });
});
