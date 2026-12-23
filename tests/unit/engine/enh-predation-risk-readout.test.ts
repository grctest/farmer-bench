/** P-04-5: the risk band is the engine's, protection is measured before/after, and a kill leaves a paid recovery path. */
import '../../../src/farmbench/runner/tool-validation.ts';
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { grazingReserveView } from '../../../src/farmbench/engine/housing-grazing.ts';
import {
  advancePredationNight,
  installPredatorControl,
  PREDATION_RISK_BAND_HIGH_PCT,
  PREDATION_RISK_BAND_MEDIUM_PCT,
  predationFor,
  predationProtectionEffect,
  predationRecoveryPath,
  predationRisk,
  predationRiskBand,
  predationRiskView,
  registerPredation,
} from '../../../src/farmbench/engine/predation.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-engine#Engine unit tests#enh-predation-risk-readout]]
const SEED = 'enh-predation-readout';
const HERD = 'H-001';

async function base(): Promise<FarmState> {
  const catalog = await loadCatalogBundle();
  return buildStartingState(catalog);
}

function registered(state: FarmState): FarmState {
  const result = registerPredation(state, HERD);
  if (!result.ok) throw new TypeError('register failed');
  return result.state;
}

function herdOf(state: FarmState): FarmState['livestock'][number] {
  const found = state.livestock.find((item) => item.id === HERD);
  if (found === undefined) throw new TypeError('no herd');
  return found;
}

describe('predation risk readout (P-04-5)', () => {
  test('the band is a pure label of the engine probability', async () => {
    const state = registered(await base());
    const herd = herdOf(state);
    const enginePct =
      Math.round(
        predationRisk(SEED, herd, state.clock, state).probability * 1000,
      ) / 10;
    const view = predationRiskView(state, SEED).find(
      (entry) => entry.herdId === HERD,
    );
    expect(view?.nightlyRiskPct).toBe(enginePct);
    expect(view?.riskBand).toBe(predationRiskBand(enginePct));
    expect(PREDATION_RISK_BAND_MEDIUM_PCT).toBeLessThan(
      PREDATION_RISK_BAND_HIGH_PCT,
    );
    expect(predationRiskBand(PREDATION_RISK_BAND_HIGH_PCT)).toBe('high');
  });

  test('protection effect is the measured before/after engine risk', async () => {
    const state = registered(await base());
    const before = predationRiskView(state, SEED).find(
      (entry) => entry.herdId === HERD,
    );
    const installed = installPredatorControl(
      state,
      HERD,
      'electric_fence',
      state.clock,
      false,
    );
    if (!installed.ok) throw new TypeError('fence failed');
    const after = predationRiskView(installed.state, SEED).find(
      (entry) => entry.herdId === HERD,
    );
    expect(after?.protection.riskWithProtectionPct).toBe(after?.nightlyRiskPct);
    // The unprotected baseline ignores controls, so installing one cannot
    // move it: only the protected side of the comparison changes.
    expect(after?.protection.riskWithoutProtectionPct).toBe(
      before?.protection.riskWithoutProtectionPct,
    );
    expect(after?.protection.controlsEfficacyPct).toBeGreaterThan(0);
    expect(after?.protection.avoidedRiskPct).toBe(
      Math.max(
        0,
        Math.round(
          ((after?.protection.riskWithoutProtectionPct ?? 0) -
            (after?.protection.riskWithProtectionPct ?? 0)) *
            10,
        ) / 10,
      ),
    );
    const herd = herdOf(installed.state);
    const protection = predationProtectionEffect(installed.state, herd, SEED);
    const recovery = predationRecoveryPath(installed.state, herd, SEED);
    expect(after?.protection).toEqual(protection);
    expect(after?.recovery).toEqual(recovery);
  });

  test('pasture condition is the environment read, never recomputed', async () => {
    const state = registered(await base());
    const view = predationRiskView(state, SEED).find(
      (entry) => entry.herdId === HERD,
    );
    expect(view?.pasture).toEqual(grazingReserveView(state));
  });

  test('a predation event leaves a recoverable, paid-restock state', async () => {
    let state = registered(await base());
    const startHead = herdOf(state).head;
    let sawKill = false;
    for (let day = 1; day <= 365 && !sawKill; day += 1) {
      state = { ...state, clock: { ...state.clock, day } };
      state = advancePredationNight(state, SEED);
      sawKill = (predationFor(herdOf(state))?.events ?? []).some(
        (event) => event.kind === 'kill',
      );
    }
    expect(sawKill).toBe(true);
    const herd = herdOf(state);
    const killHead = (predationFor(herd)?.events ?? [])
      .filter((event) => event.kind === 'kill')
      .reduce((sum, event) => sum + event.head, 0);
    expect(killHead).toBeGreaterThan(0);
    // No free restock: the herd head is exactly the starting head minus kills.
    expect(herd.head).toBe(startHead - killHead);
    const view = predationRiskView(state, SEED).find(
      (entry) => entry.herdId === HERD,
    );
    expect(view?.recovery.recoverable).toBe(true);
    expect(view?.recovery.freeRestock).toBe(false);
    const codes = (view?.recovery.steps ?? []).map((step) => step.code);
    expect(codes).toContain('dispose-carcasses');
    expect(codes).toContain('restock');
    expect(
      (view?.recovery.steps ?? []).find((step) => step.code === 'restock')
        ?.enablingTool,
    ).toBe('buy_livestock');
    for (const step of view?.recovery.steps ?? []) {
      expect(findTool(step.enablingTool), step.code).toBeDefined();
    }
  });
});
