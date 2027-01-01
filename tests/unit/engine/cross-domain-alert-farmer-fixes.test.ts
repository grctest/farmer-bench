/** Regressions for the cross-domain-alert-farmer extra-readiness findings. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { alertPriority } from '../../../src/farmbench/engine/observe-alerts.ts';
import {
  buildObservationContext,
  buildObservationTail,
  MAX_OBSERVED_ALERTS,
} from '../../../src/farmbench/engine/observe-views.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { EventState } from '../../../src/farmbench/engine/state/record-state.ts';
import type {
  FarmState,
  HerdState,
} from '../../../src/farmbench/engine/state/types.ts';

// @lat: [[unit-engine#Engine unit tests#p0-observation-pipeline]]
const catalog = await loadCatalogBundle();
const SEED = 'cross-domain-alert-farmer';

function starter(): FarmState {
  return buildStartingState(catalog);
}

function probeEvent(
  patch: Partial<EventState> & { readonly id: string },
): EventState {
  return {
    eventId: patch.id,
    name: patch.name ?? 'probe event',
    day: 1,
    yearIndex: 0,
    phase: 'morning',
    startTick: 0,
    expiresAtTick: 999,
    severity: 'low',
    affectedSystems: [],
    ...patch,
  };
}

function sortedByPriority(
  alerts: readonly { readonly id: string; readonly severity?: string }[],
): boolean {
  for (let index = 1; index < alerts.length; index += 1) {
    const previous = alerts[index - 1];
    const current = alerts[index];
    if (previous === undefined || current === undefined) continue;
    const delta =
      alertPriority(previous as never) - alertPriority(current as never);
    if (delta > 0) return false;
    if (delta === 0 && previous.id > current.id) return false;
  }
  return true;
}

describe('cross-domain alert fan-in fixes', () => {
  test('a starving herd surfaces its nutrition share alert in the published observation', () => {
    const base = starter();
    const existing = base.livestock[0];
    if (existing === undefined) throw new Error('starting state has no herd');
    const state = {
      ...base,
      livestock: [
        {
          ...existing,
          speciesId: 'sheep',
          head: 20,
          feedReserveKg: 0,
          feedReserveValueCents: 0,
          waterReserveL: 100_000,
          waterQuality: { qualityScore: 1, frozenFraction: 0, heated: true },
        } as HerdState,
      ],
    } as FarmState;
    const observation = buildObservation(state, { seed: SEED });
    const share = observation.alerts.find(
      (alert) => alert.id === `nutrition:feed-share:${existing.id}`,
    );
    expect(share).toBeDefined();
    expect(share?.severity).toBe('high');
    expect(share?.enablingTool).toBe('manage_livestock');
  });

  test('the published alert list is bounded with reconciling counts and keeps the critical row', () => {
    const base = starter();
    const events = Array.from({ length: 130 }, (_unused, index) =>
      probeEvent({
        id: `E-CAP-${String(index).padStart(3, '0')}`,
        severity: 'low',
      }),
    );
    events.push(probeEvent({ id: 'E-CAP-CRITICAL', severity: 'critical' }));
    const state = { ...base, events } as FarmState;
    const observation = buildObservation(state, { seed: SEED });
    expect(observation.alerts.length).toBeLessThanOrEqual(MAX_OBSERVED_ALERTS);
    expect(observation.alertCount).toBeGreaterThanOrEqual(131);
    expect(observation.alertsDropped).toBe(
      observation.alertCount - observation.alerts.length,
    );
    expect(observation.alertsDropped).toBeGreaterThan(0);
    expect(observation.alerts[0]?.id).toBe('event:E-CAP-CRITICAL');
    expect(sortedByPriority(observation.alerts)).toBe(true);
  });

  test('buildObservationTail returns a sorted, de-duplicated alert list', () => {
    const base = starter();
    const state = {
      ...base,
      events: [
        probeEvent({ id: 'DUP', severity: 'low' }),
        probeEvent({ id: 'DUP', severity: 'critical', name: 'dup critical' }),
        probeEvent({ id: 'AAA', severity: 'high' }),
      ],
    } as FarmState;
    const context = buildObservationContext(state, { seed: SEED });
    const tail = buildObservationTail(state, { seed: SEED }, context);
    const ids = tail.allAlerts.map((alert) => alert.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids[0]).toBe('event:DUP');
    expect(
      tail.allAlerts.find((alert) => alert.id === 'event:DUP')?.severity,
    ).toBe('critical');
    expect(ids.indexOf('event:DUP') < ids.indexOf('event:AAA')).toBe(true);
    expect(sortedByPriority(tail.allAlerts)).toBe(true);
  });

  test('a dead apiary colony raises a critical alert ahead of routine warnings', () => {
    const base = starter();
    const state = {
      ...base,
      apiary: [
        {
          colony: {
            id: 'C-DEAD',
            healthPct: 0,
            population: 0,
            honeyKg: 0,
            miteLevel: 0.1,
          },
          valueCents: 0,
        },
      ],
    } as unknown as FarmState;
    const observation = buildObservation(state, { seed: SEED });
    const dead = observation.alerts.find(
      (alert) => alert.id === 'apiary:dead:C-DEAD',
    );
    expect(dead?.severity).toBe('critical');
    expect(dead?.kind).toBe('event');
    const deadIndex = observation.alerts.findIndex(
      (alert) => alert.id === 'apiary:dead:C-DEAD',
    );
    const firstHigh = observation.alerts.findIndex(
      (alert) => alert.severity === 'high',
    );
    expect(deadIndex).toBeGreaterThanOrEqual(0);
    if (firstHigh >= 0) expect(deadIndex).toBeLessThan(firstHigh);
    expect(sortedByPriority(observation.alerts)).toBe(true);
  });
});
