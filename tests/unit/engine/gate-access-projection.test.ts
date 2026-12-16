/** Gate access projection: served scope, lock state and perimeter theft. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  failedPerimeterAssetIds,
  installSecurityControl,
  theftExposureFactor,
} from '../../../src/farmbench/engine/farm-security.ts';
import { addInfrastructureAsset } from '../../../src/farmbench/engine/infrastructure-assets.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { MAX_GATE_ROWS } from '../../../src/farmbench/engine/observe-views.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

// @lat: [[unit-engine#Engine unit tests#gate-access-projection]]
const catalog = await loadCatalogBundle();

function firstFieldId(state: FarmState): string {
  const fieldId = state.fields[0]?.id;
  if (fieldId === undefined) throw new Error('missing field');
  return fieldId;
}

function withGate(
  state: FarmState,
  fieldId: string | undefined,
  conditionPct = 100,
): FarmState {
  return addInfrastructureAsset(state, {
    id: 'GATE-1',
    kind: 'gate',
    ...(fieldId === undefined ? {} : { fieldId }),
    conditionPct,
    repairCostCents: 5_000,
  });
}

function failAsset(state: FarmState, assetId: string): FarmState {
  const { clock } = state;
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      infrastructure: {
        ...state.extendedSystems?.infrastructure,
        assets: (state.extendedSystems?.infrastructure?.assets ?? []).map(
          (asset) =>
            asset.id === assetId
              ? {
                  ...asset,
                  failed: true,
                  failedYearIndex: clock.yearIndex,
                  failedDay: clock.day,
                }
              : asset,
        ),
      },
    },
  };
}

describe('gate access projection', () => {
  test('a healthy field gate is open, served and unlocked', () => {
    const base = buildStartingState(catalog);
    const fieldId = firstFieldId(base);
    const state = withGate(base, fieldId, 100);
    expect(() => assertStateInvariants(state)).not.toThrow();
    const gates = buildObservation(state).infrastructure?.gates ?? [];
    const gate = gates.find((entry) => entry.id === 'GATE-1');
    expect(gate).toBeDefined();
    expect(gate?.failed).toBe(false);
    expect(gate?.servesFieldId).toBe(fieldId);
    expect(gate?.daysUntilDue).toBe((gate?.dueDay ?? 0) - state.clock.day);
    expect(gate?.overdueDays).toBe(0);
    expect(gate?.access).toEqual([
      {
        entry: fieldId,
        state: 'open',
        reason: 'gate passable; no access block is recorded',
      },
    ]);
    expect(gate?.lock).toEqual({ siteId: fieldId, installed: false });
  });

  test('a failed gate blocks access and raises the perimeter exposure', () => {
    const base = buildStartingState(catalog);
    const fieldId = firstFieldId(base);
    const failedState = failAsset(withGate(base, fieldId, 20), 'GATE-1');
    expect(() => assertStateInvariants(failedState)).not.toThrow();
    const view = buildObservation(failedState).infrastructure;
    const gate = (view?.gates ?? []).find((entry) => entry.id === 'GATE-1');
    expect(gate?.failed).toBe(true);
    expect(gate?.access[0]?.state).toBe('blocked');
    expect(gate?.access[0]?.reason).toContain('pasture assignment');
    expect(view?.perimeter.failedAssetIds).toEqual(['GATE-1']);
    expect(view?.perimeter.gateUpliftPct).toBeGreaterThan(0);
    expect(view?.perimeter.theftExposureFactor).toBe(
      theftExposureFactor(failedState),
    );
    expect(view?.perimeter.theftExposureFactor).toBeGreaterThan(1);
    expect(failedPerimeterAssetIds(failedState)).toEqual(['GATE-1']);
  });

  test('an unscoped gate serves the yard and every field', () => {
    const base = buildStartingState(catalog);
    const gates =
      buildObservation(withGate(base, undefined)).infrastructure?.gates ?? [];
    const gate = gates.find((entry) => entry.id === 'GATE-1');
    expect(gate?.servesFieldId).toBeNull();
    expect(gate?.access[0]?.entry).toBe('yard');
    expect(gate?.lock.siteId).toBe('yard');
  });

  test('an installed site lock is published on the gate row', () => {
    const base = buildStartingState(catalog);
    const fieldId = firstFieldId(base);
    const withLocks = withGate(base, fieldId);
    const installed = installSecurityControl(
      withLocks,
      fieldId,
      'lock',
      withLocks.clock,
    );
    expect(installed.ok).toBe(true);
    if (!installed.ok) return;
    const gate = (
      buildObservation(installed.state).infrastructure?.gates ?? []
    ).find((entry) => entry.id === 'GATE-1');
    expect(gate?.lock).toEqual({ siteId: fieldId, installed: true });
  });

  test('the gate list is bounded and deterministic', () => {
    const base = buildStartingState(catalog);
    const fieldId = firstFieldId(base);
    let state = base;
    for (let index = 0; index < MAX_GATE_ROWS + 6; index += 1) {
      state = addInfrastructureAsset(state, {
        id: `GATE-${String(index).padStart(3, '0')}`,
        kind: 'gate',
        fieldId,
        conditionPct: 100,
        repairCostCents: 1_000,
      });
    }
    const first = buildObservation(state).infrastructure?.gates ?? [];
    expect(first).toHaveLength(MAX_GATE_ROWS);
    expect(buildObservation(state).infrastructure?.gates).toEqual(first);
  });
});
