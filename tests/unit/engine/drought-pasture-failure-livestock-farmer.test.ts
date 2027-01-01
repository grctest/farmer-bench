/** Regression tests for the drought-pasture-failure livestock farmer audit. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  disasterEventActiveOnDay,
  FORAGE_DISASTER_EVENTS,
} from '../../../src/farmbench/engine/disaster-aid.ts';
import {
  DROUGHT_EVENT_IDS,
  droughtActiveForState,
  droughtAidPrerequisiteHint,
  isDroughtEventActive,
  isDroughtEventId,
} from '../../../src/farmbench/engine/events.ts';
import { createLivestockSystem } from '../../../src/farmbench/engine/livestock.ts';
import {
  dailyWaterNeedLPerHead,
  reserveAlerts,
} from '../../../src/farmbench/engine/livestock-reserves.ts';
import { herdDecisionProjection } from '../../../src/farmbench/engine/observe-alerts.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type {
  EventState,
  FarmState,
  FieldState,
} from '../../../src/farmbench/engine/state/types.ts';
import { droughtSeverityForState } from '../../../src/farmbench/engine/water-rights.ts';
import {
  lensArmState,
  lensCounterfactualSpec,
} from '../../../src/farmbench/runner/lifecycle-drivers-environmental.ts';
import { DROUGHT_PASTURE_SEASON_DAYS } from '../../../src/farmbench/runner/scenario-library.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const base = buildStartingState(catalog);

function droughtEvent(eventId: string): EventState {
  return {
    id: `EV-${eventId}`,
    eventId,
    name: eventId === 'severe_drought' ? 'Severe drought' : 'Drought',
    day: base.clock.day,
    yearIndex: base.clock.yearIndex,
    phase: base.clock.phase,
    startTick: 0,
    expiresAtTick: 10_000,
    severity: 'high',
    affectedSystems: ['agronomy', 'livestock', 'apiary'],
  };
}

function withDrought(eventId: string): FarmState {
  return { ...base, events: [droughtEvent(eventId)] };
}

describe('drought-pasture-failure livestock farmer fixes', () => {
  test('severe_drought is a live drought authority across mechanics and aid', () => {
    expect(DROUGHT_EVENT_IDS).toContain('severe_drought');
    expect(isDroughtEventId('severe_drought')).toBe(true);
    expect(isDroughtEventId('drought')).toBe(true);
    expect(isDroughtEventId('frost')).toBe(false);
    expect(droughtAidPrerequisiteHint('drought')).toContain(
      'file_acreage_report',
    );
    expect(droughtAidPrerequisiteHint('drought')).toContain('enroll_insurance');
    expect(droughtAidPrerequisiteHint('frost')).toBe('');
    expect(isDroughtEventActive([droughtEvent('severe_drought')], 0)).toBe(
      true,
    );
    expect(
      (FORAGE_DISASTER_EVENTS as readonly string[]).includes('severe_drought'),
    ).toBe(true);
    const state = withDrought('severe_drought');
    expect(droughtActiveForState(state, state.clock)).toBe(true);
    expect(droughtSeverityForState(state)).toBeGreaterThan(0);
    expect(
      disasterEventActiveOnDay(state, 'severe_drought', state.clock.day),
    ).toBe(true);
  });

  test('get_herd_status publishes drought factor and 1.5x water multiplier', () => {
    const tool = findTool('get_herd_status');
    if (tool === undefined) throw new Error('missing get_herd_status');
    const result = tool.invoke(
      withDrought('severe_drought'),
      {},
      { catalog, seed: 'drought-lens' },
    );
    const herb = (result.data as { herds: Record<string, unknown>[] }).herds[0];
    expect(herb?.['droughtForageFactor']).toBe(0.1);
    expect(herb?.['droughtWaterNeedMultiplier']).toBe(1.5);
  });

  test('drought water need scales readouts and reserve alerts', () => {
    expect(dailyWaterNeedLPerHead(40, false)).toBe(40);
    expect(dailyWaterNeedLPerHead(40, true)).toBe(60);
    const source = base.livestock[0];
    if (source === undefined) throw new Error('missing herd');
    const herd = {
      ...source,
      head: 10,
      // Layer need is 0.25 L/head/day, so 10 L is ~4 days wet and ~2.7 days
      // at the 1.5x drought multiplier.
      waterReserveL: 10,
      // Heated trough so the read on the spring day is not discounted by
      // freeze share; this test isolates the drought water-need multiplier.
      waterQuality: { qualityScore: 1, frozenFraction: 0, heated: true },
    };
    const wetState: FarmState = { ...base, livestock: [herd] };
    const dryState: FarmState = {
      ...base,
      livestock: [herd],
      events: [droughtEvent('drought')],
    };
    const wet = herdDecisionProjection(herd, wetState);
    const dry = herdDecisionProjection(herd, dryState);
    expect(dry.nutrition.droughtWaterNeedMultiplier).toBe(1.5);
    expect(dry.nutrition.waterDaysRemaining).toBeLessThan(
      wet.nutrition.waterDaysRemaining,
    );
    expect(wet.nutrition.waterDaysRemaining).toBeGreaterThanOrEqual(3);
    expect(dry.nutrition.waterDaysRemaining).toBeLessThan(3);
    const alerts = reserveAlerts(dryState);
    expect(alerts.some((alert) => alert.id.startsWith('reserve:water:'))).toBe(
      true,
    );
    expect(
      reserveAlerts(wetState).some((alert) =>
        alert.id.startsWith('reserve:water:'),
      ),
    ).toBe(false);
  });

  test('field pasture stops growing outside the Mar–Oct season', () => {
    const system = createLivestockSystem(catalog.animals);
    const field = base.fields[0] as FieldState | undefined;
    if (field === undefined) throw new Error('missing field');
    const seeded: FarmState = {
      ...base,
      livestock: [],
      fields: [{ ...field, pastureAcres: 10, forageKgHa: 500 }],
    };
    const inSeason = system.run(seeded, {
      completedClock: { ...base.clock, day: 109, phase: 'night' },
      seed: 'season-test',
    }) as FarmState;
    const offSeason = system.run(seeded, {
      completedClock: { ...base.clock, day: 300, phase: 'night' },
      seed: 'season-test',
    }) as FarmState;
    expect(inSeason.fields[0]?.forageKgHa ?? 0).toBeGreaterThan(500);
    expect(offSeason.fields[0]?.forageKgHa ?? 0).toBe(500);
  });

  test('drought counterfactual lens arms a drought and varies herd/pasture', () => {
    const spec = lensCounterfactualSpec(
      'drought-pasture-failure-livestock-farmer',
    );
    expect(spec.seam).toContain('drought armed');
    expect(DROUGHT_PASTURE_SEASON_DAYS).toBe(365);
    const prepared = lensArmState(
      base,
      'drought-pasture-failure-livestock-farmer',
      'careful',
    );
    const neglected = lensArmState(
      base,
      'drought-pasture-failure-livestock-farmer',
      'control',
    );
    expect(prepared.events.some((event) => event.eventId === 'drought')).toBe(
      true,
    );
    expect(prepared.livestock[0]?.waterReserveL ?? 0).toBeGreaterThan(
      neglected.livestock[0]?.waterReserveL ?? 0,
    );
    expect(prepared.livestock[0]?.healthPct ?? 0).toBeGreaterThan(
      neglected.livestock[0]?.healthPct ?? 0,
    );
  });
});
