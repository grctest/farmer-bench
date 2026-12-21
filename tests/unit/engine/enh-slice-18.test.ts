/**
 * Batch slice 18: extreme-outlook honesty, weather geometry boundaries, and
 * climate-regime draw/suppression consistency.
 */
import { describe, expect, test } from 'bun:test';
import { loadClimateCatalog } from '../../../src/farmbench/catalog/climate.ts';
import { uniform } from '../../../src/farmbench/core/rng.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import type { ClimateRegimeState } from '../../../src/farmbench/engine/state/advanced-systems-state.ts';
import type {
  EventState,
  FarmState,
} from '../../../src/farmbench/engine/state/types.ts';
import {
  advanceClimateState,
  applyClimateRegime,
  applyClimateRegimeState,
  climateRegimeForYear,
  climateRegimeSequence,
  dailyWeather,
  driftDepositionFactor,
  HEAT_SPIKE_MAX_UPLIFT_C,
  HEAT_SPIKE_MIN_UPLIFT_C,
  HEAT_SPIKE_PROBABILITY,
  hailSwathIntensity,
} from '../../../src/farmbench/engine/weather.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { eventsToolEntries } from '../../../src/farmbench/tools/registry/events.ts';

// @lat: [[unit-engine#Engine unit tests#enh-slice-18]]
/** Invokes the outlook handler directly, independent of dispatcher schemas. */
function outlookFor(
  state: FarmState,
  args: Record<string, unknown>,
): Record<string, unknown> {
  const entry = eventsToolEntries.find(
    ({ tool }) => tool.name === 'get_extreme_outlook',
  );
  if (entry === undefined) throw new TypeError('missing get_extreme_outlook');
  return entry.tool.invoke(state, args, { seed: 'slice18-outlook' })
    .data as Record<string, unknown>;
}

function domeEvent(overrides: Partial<EventState> = {}): EventState {
  return {
    id: 'EV-DOME',
    eventId: 'heat_dome',
    name: 'Heat dome',
    day: 1,
    yearIndex: 0,
    phase: 'morning',
    startTick: 100,
    expiresAtTick: 140,
    severity: 'high',
    affectedSystems: ['agronomy'],
    ...overrides,
  };
}

function regimeRecord(
  kind: ClimateRegimeState['kind'],
  id: string,
): ClimateRegimeState {
  return {
    id,
    regimeId: `climate-${kind}`,
    kind,
    startedYearIndex: 0,
    startedDay: 1,
    endsYearIndex: 0,
    endsDay: 365,
    severity: 1,
    precipitationMultiplier: 1,
    temperatureDeltaC: 0,
    growingSeasonShiftDays: 0,
  };
}

describe('get_extreme_outlook event honesty', () => {
  test('H-07 triggered reflects the active window, not any historical dome', async () => {
    const session = createSession(await createRun({ seed: 'slice18-outlook' }));
    const clock = { ...session.run.state.clock, ticks: 200 };
    session.run = {
      ...session.run,
      state: { ...session.run.state, clock, events: [domeEvent()] },
    };
    const expired = await invokeTool(session, 'get_extreme_outlook', {});
    expect((expired.data as { triggered: boolean }).triggered).toBe(false);

    session.run = {
      ...session.run,
      state: { ...session.run.state, clock: { ...clock, ticks: 120 } },
    };
    const active = await invokeTool(session, 'get_extreme_outlook', {});
    expect((active.data as { triggered: boolean }).triggered).toBe(true);
  });

  test('NEW-02 heat-dome-only fields are omitted for another extreme id', async () => {
    const session = createSession(await createRun({ seed: 'slice18-outlook' }));
    const clock = { ...session.run.state.clock, ticks: 120 };
    const state: FarmState = {
      ...session.run.state,
      clock,
      events: [domeEvent()],
    };

    const derechoData = outlookFor(state, { eventId: 'derecho' });
    expect(derechoData['eventId']).toBe('derecho');
    expect(derechoData['triggered']).toBe(false);
    for (const heatField of [
      'armedThisYear',
      'triggerTempC',
      'requiredHotDays',
      'minDurationTicks',
      'hotDayStreak',
      'pollinationLossPerDayPct',
      'impactBandMidpoint',
      'tMaxUpliftC',
    ]) {
      expect(derechoData[heatField]).toBeUndefined();
    }

    const heatData = outlookFor(state, {});
    expect(heatData['eventId']).toBe('heat_dome');
    expect(heatData['triggered']).toBe(true);
    expect(typeof heatData['triggerTempC']).toBe('number');
    expect(typeof heatData['hotDayStreak']).toBe('number');
    expect(typeof heatData['pollinationLossPerDayPct']).toBe('number');
  });
});

describe('weather geometry boundaries', () => {
  function locationAtBearing(
    bearingDeg: number,
    distanceM: number,
  ): { xM: number; yM: number } {
    const radians = (bearingDeg * Math.PI) / 180;
    return {
      xM: Math.sin(radians) * distanceM,
      yM: Math.cos(radians) * distanceM,
    };
  }

  test('WD-08 drift deposition tapers smoothly through the 60-degree shoulder', () => {
    const base = {
      windMs: 8,
      windDirectionDeg: 90,
      sourceM: { xM: 0, yM: 0 },
      bufferM: 20,
    };
    const factorAt = (alignmentDeg: number): number =>
      driftDepositionFactor({
        ...base,
        targetM: locationAtBearing(90 - alignmentDeg, 500),
      });

    const justInside = factorAt(59);
    const justOutside = factorAt(61);
    expect(justInside).toBeGreaterThan(0);
    expect(justOutside).toBeGreaterThan(0);
    expect(justOutside).toBeLessThan(justInside);
    expect(Math.abs(factorAt(59.9) - factorAt(60.1))).toBeLessThan(0.01);
    expect(factorAt(89)).toBeGreaterThanOrEqual(0);
    expect(factorAt(91)).toBe(0);
    expect(factorAt(180)).toBe(0);
  });

  test('HS-08/W3/L2 hail swath stays inside the half-width band', () => {
    const seed = 'slice18-hail';
    const day = 200;
    const windDirectionDeg = 90;
    const width = 600;
    const direction = (windDirectionDeg * Math.PI) / 180;
    const alongX = Math.cos(direction);
    const alongY = Math.sin(direction);
    const perpendicularOffset =
      (uniform(seed, 'weather', day, 'hail-swath', 0) - 0.5) * 6_000;
    const alongOffset =
      (uniform(seed, 'weather', day, 'hail-swath', 1) - 0.5) * 20_000;
    // A target exactly `offsetM` from the band centre line, so the band
    // contract can be probed without depending on a grid resolution.
    const locationAtPerpendicular = (offsetM: number) => ({
      xM: alongOffset * alongX + (offsetM - perpendicularOffset) * -alongY,
      yM: alongOffset * alongY + (offsetM - perpendicularOffset) * alongX,
    });
    const intensityAt = (offsetM: number): number =>
      hailSwathIntensity({
        seed,
        day,
        fieldId: 'F-SLICE-18',
        windDirectionDeg,
        swathWidthM: width,
        locationM: locationAtPerpendicular(offsetM),
      });

    const centre = intensityAt(0);
    expect(centre).toBeGreaterThan(0);
    expect(centre).toBeLessThanOrEqual(1);
    expect(intensityAt(width / 4)).toBeLessThanOrEqual(centre);
    expect(intensityAt(width / 2 - 1)).toBeGreaterThan(0);
    // The deleted `perpendicular > width` guard was unreachable: anything
    // past the half-width already returns zero.
    expect(intensityAt(width / 2 + 1)).toBe(0);
    expect(intensityAt(width)).toBe(0);
  });
});

describe('climate regime draws and suppression', () => {
  test('F79-3 both regime appliers apply the same single heat-spike uplift', () => {
    expect(HEAT_SPIKE_PROBABILITY).toBe(0.05);
    let spikedDays = 0;
    let unspikedDays = 0;
    for (
      let seedIndex = 0;
      seedIndex < 16 && spikedDays === 0;
      seedIndex += 1
    ) {
      const seed = `slice18-heat-spike-${seedIndex}`;
      for (let day = 1; day <= 365; day += 1) {
        const weather = dailyWeather(seed, day);
        const legacy = applyClimateRegime(weather, 'neutral', seed);
        const persisted = applyClimateRegimeState(weather, {}, seed);
        expect(persisted.tMaxC).toBe(legacy.tMaxC);
        expect(persisted.tMinC).toBe(legacy.tMinC);

        const uplift = legacy.tMaxC - weather.tMaxC;
        if (uplift > 0) {
          spikedDays += 1;
          // The uplift is read back off two 0.1-rounded values, so allow for
          // binary floating-point representation at the band edges.
          expect(uplift).toBeGreaterThanOrEqual(HEAT_SPIKE_MIN_UPLIFT_C - 0.05);
          expect(uplift).toBeLessThanOrEqual(HEAT_SPIKE_MAX_UPLIFT_C + 0.05);
        } else {
          unspikedDays += 1;
          expect(legacy.tMaxC + 0).toBe(weather.tMaxC + 0);
        }
      }
    }
    expect(spikedDays).toBeGreaterThan(0);
    expect(unspikedDays).toBeGreaterThan(0);
  });

  test('F19-6 variable regime picks its concrete kind from an independent draw', async () => {
    const climateCatalog = await loadClimateCatalog();
    let bandStart = 0;
    let bandEnd = 0;
    let cumulative = 0;
    for (const regime of climateCatalog.regimes) {
      if (regime.kind === 'variable') {
        bandStart = cumulative;
        bandEnd = cumulative + regime.annual_probability;
      }
      cumulative += regime.annual_probability;
    }
    const concreteKinds = ['drought', 'wet', 'heat', 'cool'] as const;
    const seen = new Set<string>();
    let samples = 0;
    for (let yearIndex = 0; yearIndex < 3 && samples < 32; yearIndex += 1) {
      for (let index = 0; index < 2_048 && samples < 32; index += 1) {
        const seed = `slice18-variable-${index}`;
        const draw = uniform(seed, 'weather', yearIndex, 'climate-regime', 0);
        if (draw < bandStart || draw >= bandEnd) continue;
        const variant = uniform(
          seed,
          'weather',
          yearIndex,
          'climate-variant',
          0,
        );
        const expectedIndex = Math.min(
          concreteKinds.length - 1,
          Math.floor(variant * concreteKinds.length),
        );
        const expected = concreteKinds[expectedIndex] ?? 'drought';
        expect(
          climateRegimeForYear(seed, yearIndex, climateCatalog, true),
        ).toBe(expected);
        expect(
          climateRegimeForYear(seed, yearIndex, climateCatalog, false),
        ).toBe('neutral');
        seen.add(expected);
        samples += 1;
      }
    }
    expect(samples).toBeGreaterThan(0);
    expect(seen.size).toBeGreaterThan(1);
  });

  test('F19-5 climate advance drops the redundant sequence suppression pass', () => {
    let found: { seed: string; yearIndex: number } | undefined;
    for (let index = 0; index < 256 && found === undefined; index += 1) {
      const seed = `slice18-whiplash-${index}`;
      for (let yearIndex = 2; yearIndex < 8; yearIndex += 1) {
        const raw = climateRegimeForYear(seed, yearIndex);
        const sequenced = climateRegimeSequence(seed, yearIndex + 1)[yearIndex];
        if (sequenced !== raw) {
          found = { seed, yearIndex };
          break;
        }
      }
    }
    expect(found).toBeDefined();
    if (found === undefined) return;

    const clock = {
      yearIndex: found.yearIndex,
      day: 1,
      phase: 'morning' as const,
      ticks: found.yearIndex * 1_460,
    };
    const state = advanceClimateState(undefined, clock, found.seed);
    expect(state?.regime?.kind).toBe(
      climateRegimeForYear(found.seed, found.yearIndex),
    );
  });

  test('F19-5 persisted history still suppresses a whiplash triple', () => {
    const yearIndex = 3;
    const clock = {
      yearIndex,
      day: 1,
      phase: 'morning' as const,
      ticks: yearIndex * 1_460,
    };
    let seed: string | undefined;
    for (let index = 0; index < 256 && seed === undefined; index += 1) {
      const candidate = `slice18-history-${index}`;
      const kind = climateRegimeForYear(candidate, yearIndex);
      if (kind === 'drought' || kind === 'heat') seed = candidate;
    }
    expect(seed).toBeDefined();
    if (seed === undefined) return;

    const next = advanceClimateState(
      {
        regime: regimeRecord('wet', 'CLIMATE-WET'),
        history: [regimeRecord('drought', 'CLIMATE-DRY')],
      },
      clock,
      seed,
    );
    expect(next?.regime?.kind).toBe('neutral');
  });
});
