/** Seasonal predation readiness: housing, economics, bands, draw alignment, attribution and discovery. */
import '../../../src/farmbench/runner/tool-validation.ts';
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick, PHASES } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { annualDiseaseRisk } from '../../../src/farmbench/engine/livestock-disease.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import {
  advancePredationNight,
  barnHygieneCostCents,
  checkBarnHygiene,
  installPredatorControl,
  MAX_PREDATION_EVENTS,
  PREDATION_KILL_SHARE_PER_HEAD,
  predationAlerts,
  predationFor,
  predationIntroductionMultiplier,
  predationKillHead,
  predationLossWindowCents,
  predationRisk,
  predationRiskView,
  predatorControlCostCents,
  registerPredation,
} from '../../../src/farmbench/engine/predation.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { lensCounterfactualSpec } from '../../../src/farmbench/runner/lifecycle-drivers-environmental.ts';

const SEED = 'seasonal-predation-tests';
const HERD = 'H-001';

function clockOn(day: number, phase: (typeof PHASES)[number] = 'morning') {
  return clockAtTick((day - 1) * 4 + PHASES.indexOf(phase));
}

async function base(): Promise<FarmState> {
  return buildStartingState(await loadCatalogBundle());
}

function enrolled(state: FarmState): FarmState {
  const result = registerPredation(state, HERD);
  if (!result.ok) throw new TypeError('register failed');
  return result.state;
}

function herdOf(state: FarmState): FarmState['livestock'][number] {
  const found = state.livestock.find((item) => item.id === HERD);
  if (found === undefined) throw new TypeError('no herd');
  return found;
}

describe('seasonal predation readiness', () => {
  test('F1 confined and proofed housing remove nightly predation risk', async () => {
    const state = enrolled(await base());
    const withDay = { ...state, clock: clockOn(90, 'night') };
    const rangeRisk = predationRisk(
      SEED,
      { ...herdOf(withDay), housing: 'range' },
      withDay.clock,
      withDay,
    ).probability;
    const confinedRisk = predationRisk(
      SEED,
      { ...herdOf(withDay), housing: 'confined' },
      withDay.clock,
      withDay,
    ).probability;
    const proofedRisk = predationRisk(
      SEED,
      { ...herdOf(withDay), housing: 'range', predatorProofed: true },
      withDay.clock,
      withDay,
    ).probability;
    expect(rangeRisk).toBeGreaterThan(0);
    expect(confinedRisk).toBeLessThan(rangeRisk);
    expect(confinedRisk).toBeLessThanOrEqual(rangeRisk * 0.15);
    expect(proofedRisk).toBe(0);
  });

  test('F1 move_herd propagates housing predatorProofed to the herd', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const created = await invokeTool(session, 'create_housing', {
      id: 'BARN-PROOFED',
      kind: 'confinement',
      capacityHead: 100,
      condition: 90,
      predatorProofed: true,
    });
    expect(created.code).toBe('OK');
    const moved = await invokeTool(session, 'move_herd', {
      herdId: HERD,
      housingId: 'BARN-PROOFED',
    });
    expect(moved.code).toBe('OK');
    const herd = session.run.state.livestock.find((item) => item.id === HERD);
    expect(herd?.predatorProofed).toBe(true);
  });

  test('F2 guarding pays for itself over the default flock year', async () => {
    expect(predatorControlCostCents('electric_fence', 600)).toBeGreaterThan(
      predatorControlCostCents('electric_fence', 60),
    );
    expect(barnHygieneCostCents(600)).toBeGreaterThan(barnHygieneCostCents(60));
    expect(PREDATION_KILL_SHARE_PER_HEAD).toBeGreaterThan(0);

    const catalog = await loadCatalogBundle();
    const runYear = (guarded: boolean): number => {
      let state = enrolled(buildStartingState(catalog));
      if (guarded) {
        const fence = installPredatorControl(
          state,
          HERD,
          'electric_fence',
          state.clock,
          false,
        );
        if (!fence.ok) throw new TypeError('fence failed');
        state = fence.state;
        const pen = installPredatorControl(
          state,
          HERD,
          'night_penning',
          state.clock,
          false,
        );
        if (!pen.ok) throw new TypeError('pen failed');
        state = pen.state;
      }
      for (let day = 1; day <= 365; day += 1) {
        const clock = clockOn(day, 'night');
        state = { ...state, clock };
        if (guarded && day % 14 === 0) {
          const cleaned = checkBarnHygiene(state, HERD, clock, '1');
          if (!cleaned.ok) throw new TypeError('hygiene failed');
          state = cleaned.state;
        }
        state = advancePredationNight(state, '1', clock);
      }
      const herd = herdOf(state);
      return state.finance.cashCents + (herd.valueCents ?? 0);
    };

    const unguarded = runYear(false);
    const guarded = runYear(true);
    expect(guarded).toBeGreaterThanOrEqual(unguarded);
  });

  test('F3 get_herd_status and observation share one risk band', async () => {
    const run = await createRun({ seed: '1' });
    run.state = enrolled(run.state);
    run.state = { ...run.state, clock: clockOn(177, 'morning') };
    const session = createSession(run);
    const status = await invokeTool(session, 'get_herd_status', {
      herdId: HERD,
    });
    const observation = await invokeTool(session, 'get_observation', {});
    const statusHerd = status.data as {
      herds?: { predationRiskBand?: string }[];
    };
    const obsHerd = observation.data as {
      herds?: { predationRiskBand?: string }[];
    };
    expect(statusHerd.herds?.[0]?.predationRiskBand).toBe(
      obsHerd.herds?.[0]?.predationRiskBand,
    );
    expect(statusHerd.herds?.[0]?.predationRiskBand).toBe('high');
  });

  test('F4 risk prediction is phase-independent and stamps the night day', async () => {
    const state = enrolled(await base());
    const morning = clockOn(60, 'morning');
    const evening = clockOn(60, 'evening');
    const night = clockOn(60, 'night');
    expect(predationRisk(SEED, herdOf(state), morning, state).probability).toBe(
      predationRisk(SEED, herdOf(state), night, state).probability,
    );
    expect(predationRisk(SEED, herdOf(state), evening, state).probability).toBe(
      predationRisk(SEED, herdOf(state), night, state).probability,
    );
    const afterNight = advancePredationNight(
      { ...state, clock: clockOn(61, 'morning') },
      SEED,
      night,
    );
    const events = predationFor(herdOf(afterNight))?.events ?? [];
    if (events.length > 0) {
      expect(events[events.length - 1]?.day).toBe(60);
    }
  });

  test('F5 observation and status publish attributed predation losses', async () => {
    let state = enrolled(await base());
    let sawKill = false;
    for (let day = 1; day <= 365 && !sawKill; day += 1) {
      const clock = clockOn(day, 'night');
      state = { ...state, clock };
      state = advancePredationNight(state, SEED, clock);
      sawKill = (predationFor(herdOf(state))?.events ?? []).some(
        (event) => event.kind === 'kill',
      );
    }
    expect(sawKill).toBe(true);
    const observation = buildObservation(state);
    const herdBlock = observation.herds.find((herd) => herd.id === HERD) as
      | Record<string, unknown>
      | undefined;
    expect(herdBlock?.predationLossWindow30Cents).toBeGreaterThan(0);
    expect(herdBlock).toHaveProperty('predationLossCents');
    expect(herdBlock).toHaveProperty('realizedLossCents');
    expect(
      predationLossWindowCents(herdOf(state), state.clock, 30),
    ).toBeGreaterThan(0);
  });

  test('F6 the event cap trims history instead of freezing future rolls', async () => {
    let state = enrolled(await base());
    for (let day = 1; day <= 500; day += 1) {
      const clock = clockOn(Math.min(365, day), 'night');
      state = { ...state, clock };
      state = advancePredationNight(state, SEED, clock);
    }
    const events = predationFor(herdOf(state))?.events ?? [];
    expect(events.length).toBeLessThanOrEqual(MAX_PREDATION_EVENTS);
    expect(events.length).toBeGreaterThan(0);
    expect(() => assertStateInvariants(state)).not.toThrow();
  });

  test('F7 unregistered herds are discoverable with register hints and guide entry', async () => {
    const run = await createRun({ seed: '1' });
    run.state = { ...run.state, clock: clockOn(177, 'morning') };
    const session = createSession(run);
    const status = await invokeTool(session, 'manage_predation', {
      action: 'status',
    });
    const statusData = status.data as {
      herds: { herdId: string; enrolled: boolean; enablingTool?: string }[];
    };
    expect(statusData.herds[0]?.enrolled).toBe(false);
    expect(statusData.herds[0]?.enablingTool).toBe(
      'manage_predation action=register',
    );
    const risk = await invokeTool(session, 'manage_predation', {
      action: 'risk',
    });
    const riskData = risk.data as { risk: { enrolled: boolean }[] };
    expect(riskData.risk[0]?.enrolled).toBe(false);
    const hygiene = await invokeTool(session, 'manage_predation', {
      action: 'hygiene',
      herdId: HERD,
    });
    expect(hygiene.code).toBe('NOT_FOUND');
    expect((hygiene.data as { enablingTool?: string }).enablingTool).toBe(
      'manage_predation action=register',
    );
    const guide = await invokeTool(session, 'get_livestock_guide', {
      species: 'layer',
    });
    expect((guide.data as { predation?: unknown }).predation).toBeDefined();
    const alerts = predationAlerts(run.state, '1');
    expect(
      alerts.some((alert) => alert.id.startsWith('predation:seasonal-risk:')),
    ).toBe(true);
  });

  test('F8 seasonal predation lens is a 365-day predation counterfactual', async () => {
    const spec = lensCounterfactualSpec('seasonal-predation-farmer');
    const state = await base();
    const careful = spec.transform(state, 'careful');
    const control = spec.transform(state, 'control');
    const carefulHerd = herdOf(careful);
    const controlHerd = herdOf(control);
    expect(carefulHerd.housing).toBe('range');
    expect(controlHerd.housing).toBe('range');
    expect(predationFor(carefulHerd)?.controls.length).toBeGreaterThan(0);
    expect(carefulHerd.predatorProofed).toBe(true);
    expect(controlHerd.predatorProofed).not.toBe(true);
    expect(predationFor(controlHerd)?.beddingConditionPct).toBe(40);
    // The careful arm ends at least as well off after the simulated year.
    expect(
      (careful.finance.cashCents ?? 0) + (carefulHerd.valueCents ?? 0),
    ).toBeGreaterThanOrEqual(
      (control.finance.cashCents ?? 0) + (controlHerd.valueCents ?? 0),
    );
  });

  test('F9 daysToPeak wraps to the next peak', async () => {
    const state = enrolled(await base());
    const later = { ...state, clock: clockOn(300, 'morning') };
    const view = predationRiskView(later, SEED).find(
      (entry) => entry.herdId === HERD,
    );
    expect(view?.daysToPeak).toBeGreaterThanOrEqual(0);
    expect(view?.daysToPeak).toBeLessThan(365);
  });

  test('F10 stale predation events age out of the alert feed', async () => {
    let state = enrolled(await base());
    const configPt = state.livestock.map((herd) =>
      herd.id === HERD
        ? {
            ...herd,
            predation: {
              ...(herd.predation as NonNullable<typeof herd.predation>),
              events: [
                {
                  id: 'OLD-KILL',
                  predatorId: 'fox',
                  yearIndex: 0,
                  day: 1,
                  kind: 'kill' as const,
                  head: 1,
                },
              ],
            },
          }
        : herd,
    );
    state = { ...state, livestock: configPt, clock: clockOn(60, 'morning') };
    const alerts = predationAlerts(state, SEED);
    expect(alerts.some((alert) => alert.id === 'predation:kill:OLD-KILL')).toBe(
      false,
    );
  });

  test('F11 kill head scales with herd size', () => {
    expect(predationKillHead(60)).toBe(1);
    expect(predationKillHead(500)).toBe(5);
  });

  test('F12 dirty barn raises the introduction multiplier and annual hazard', async () => {
    const state = enrolled(await base());
    const cleanHerd = {
      ...herdOf(state),
      predation: {
        ...(herdOf(state).predation as NonNullable<
          ReturnType<typeof predationFor>
        >),
        beddingConditionPct: 95,
        pestCount: 0,
      },
    };
    const dirtyHerd = {
      ...herdOf(state),
      predation: {
        ...(herdOf(state).predation as NonNullable<
          ReturnType<typeof predationFor>
        >),
        beddingConditionPct: 40,
        pestCount: 8,
      },
    };
    const cleanMultiplier = predationIntroductionMultiplier(cleanHerd);
    const dirtyMultiplier = predationIntroductionMultiplier(dirtyHerd);
    expect(dirtyMultiplier).toBeGreaterThan(cleanMultiplier * 1.4);
    const cleanRisk = annualDiseaseRisk({
      densityRatio: 0.6,
      ranging: true,
      introductionMultiplier: cleanMultiplier,
    });
    const dirtyRisk = annualDiseaseRisk({
      densityRatio: 0.6,
      ranging: true,
      introductionMultiplier: dirtyMultiplier,
    });
    expect(dirtyRisk).toBeGreaterThan(cleanRisk * 1.4);
  });
});
