/** Acceptance tests for live consumers of failed infrastructure asset condition. */
import '../../src/farmbench/runner/tool-validation.ts';
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  failedPerimeterAssetIds,
  installSecurityControl,
  securityAlerts,
  securityStatusView,
  theftDeterrenceFactor,
  theftExposureFactor,
} from '../../src/farmbench/engine/farm-security.ts';
import {
  addInfrastructureAsset,
  advanceInfrastructureNight,
  type InfrastructureAssetKind,
  infrastructureFailureCode,
  infrastructureFieldGate,
  repairInfrastructureAsset,
} from '../../src/farmbench/engine/infrastructure-assets.ts';
import {
  generatorInfrastructureFactor,
  generatorUsable,
} from '../../src/farmbench/engine/power-system.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  DEFAULT_TILE_SYSTEM,
  effectiveDrainageCoefficientMmPerDay,
  type FieldDrainage,
} from '../../src/farmbench/engine/tile-drainage.ts';
import { waterSystemStatus } from '../../src/farmbench/engine/water-operations.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

// @lat: [[unit#Unit test suite#final-assets-infrastructure]]
const catalog = await loadCatalogBundle();
const FIELD_ID = 'F-001';

/** Tiled field plus a deterministically failed asset of the requested kind. */
function withFailed(
  kind: InfrastructureAssetKind,
  id = `IF-${kind}`,
): FarmState {
  const base = buildStartingState(catalog);
  const drainage: FieldDrainage = {
    acres: 40,
    tileInstalled: true,
    tile: { ...DEFAULT_TILE_SYSTEM },
    wetSpotFraction: 0.2,
    waterwayFraction: 0.05,
  };
  const tiled: FarmState = {
    ...base,
    fields: base.fields.map((field) =>
      field.id === FIELD_ID ? { ...field, drainage } : field,
    ),
  };
  const added = addInfrastructureAsset(tiled, {
    id,
    kind,
    fieldId: FIELD_ID,
    conditionPct: 10,
    repairCostCents: 1_000,
  });
  return {
    ...added,
    extendedSystems: {
      ...added.extendedSystems,
      infrastructure: {
        assets: (added.extendedSystems?.infrastructure?.assets ?? []).map(
          (asset) =>
            asset.id === id
              ? {
                  ...asset,
                  failed: true,
                  failedYearIndex: base.clock.yearIndex,
                  failedDay: base.clock.day,
                }
              : asset,
        ),
      },
    },
  };
}

function drainageOf(state: FarmState): FieldDrainage {
  const field = state.fields.find((candidate) => candidate.id === FIELD_ID);
  if (field?.drainage === undefined) throw new TypeError('missing drainage');
  return field.drainage;
}

describe('final assets: drainage service derate', () => {
  test('a failed ditch persists a derate into the tile coefficient and repair restores it', () => {
    const state = withFailed('ditch');
    const derate = drainageOf(state).assetServiceFactor;
    expect(derate).toBe(0.45);
    expect(effectiveDrainageCoefficientMmPerDay(drainageOf(state))).toBeCloseTo(
      DEFAULT_TILE_SYSTEM.drainageCoefficientMmPerDay * 0.45,
    );
    const repaired = repairInfrastructureAsset(state, 'IF-ditch', state.clock);
    expect(drainageOf(repaired).assetServiceFactor).toBe(1);
    expect(effectiveDrainageCoefficientMmPerDay(drainageOf(repaired))).toBe(
      DEFAULT_TILE_SYSTEM.drainageCoefficientMmPerDay,
    );
  });

  test('culvert, lane and field-entrance failures also derate drainage', () => {
    for (const kind of ['culvert', 'lane', 'field_entrance'] as const) {
      const state = withFailed(kind);
      expect(drainageOf(state).assetServiceFactor).toBeLessThan(1);
      expect(
        effectiveDrainageCoefficientMmPerDay(drainageOf(state)),
      ).toBeLessThan(DEFAULT_TILE_SYSTEM.drainageCoefficientMmPerDay);
    }
  });
});

describe('final assets: security, stock water and power consumers', () => {
  test('failed fence/gate raise realized theft loss and surface a repair hint', () => {
    const base = withFailed('fence');
    const failed = withFailed('gate', 'IF-gate');
    const both: FarmState = {
      ...failed,
      extendedSystems: {
        ...failed.extendedSystems,
        infrastructure: {
          assets: [
            ...(failed.extendedSystems?.infrastructure?.assets ?? []),
            ...(base.extendedSystems?.infrastructure?.assets ?? []),
          ],
        },
      },
    };
    const protectedState = installSecurityControl(
      buildStartingState(catalog),
      'yard',
      'lock',
      buildStartingState(catalog).clock,
    );
    if (!protectedState.ok) throw new TypeError('cannot install control');
    const withAssets: FarmState = {
      ...protectedState.state,
      extendedSystems: {
        ...protectedState.state.extendedSystems,
        infrastructure: both.extendedSystems?.infrastructure ?? { assets: [] },
      },
    };
    const baseline = protectedState.state;
    expect(theftExposureFactor(both)).toBeGreaterThan(1);
    expect(theftDeterrenceFactor(withAssets)).toBeGreaterThan(
      theftDeterrenceFactor(baseline),
    );
    expect([...failedPerimeterAssetIds(both)].sort()).toEqual([
      'IF-fence',
      'IF-gate',
    ]);
    expect(securityStatusView(both).failedPerimeterAssetIds).toContain(
      'IF-fence',
    );
    expect(
      securityAlerts(both).some((alert) => alert.message.includes('IF-gate')),
    ).toBe(true);
  });

  test('a failed pump removes stock water and names the pump in the tool view', () => {
    const state = withFailed('pump', 'well_system_pump');
    const herd = state.livestock[0];
    if (herd === undefined) throw new TypeError('missing herd');
    const water = waterSystemStatus(
      state,
      herd,
      'final-assets',
      state.clock.day,
    );
    expect(water.failed).toBe(true);
    expect(water.supplyL).toBe(0);
    expect(water.failedPumpAssetIds).toEqual(['well_system_pump']);
    const status = findTool('get_infrastructure_status');
    if (status === undefined) throw new TypeError('missing status tool');
    const row = (
      status.invoke(state, {}).data as readonly Record<string, unknown>[]
    ).find((entry) => entry['id'] === 'well_system_pump');
    expect(row?.['waterServiceAvailable']).toBe(false);
    expect(row?.['serviceFactor']).toBe(0);
  });

  test('a failed well also removes stock water (FB-11-07)', () => {
    const state = withFailed('well', 'well_system_well');
    const herd = state.livestock[0];
    if (herd === undefined) throw new TypeError('missing herd');
    const water = waterSystemStatus(
      state,
      herd,
      'final-assets',
      state.clock.day,
    );
    expect(water.failed).toBe(true);
    expect(water.supplyL).toBe(0);
    expect(water.failedWellAssetIds).toEqual(['well_system_well']);
    expect(water.wellServiceFactor).toBe(0);

    const healthy = withFailed('well', 'well_system_well');
    const repaired: FarmState = {
      ...healthy,
      extendedSystems: {
        ...healthy.extendedSystems,
        infrastructure: {
          assets: (healthy.extendedSystems?.infrastructure?.assets ?? []).map(
            (asset) =>
              asset.id === 'well_system_well'
                ? { ...asset, failed: false, conditionPct: 100 }
                : asset,
          ),
        },
      },
    };
    const healthyWater = waterSystemStatus(
      repaired,
      { ...herd, waterReserveL: 500 },
      'final-assets',
      150,
    );
    expect(healthyWater.failed).toBe(false);
    expect(healthyWater.supplyL).toBeGreaterThan(0);
  });

  test('a failed generator disables backup power; repair restores it', () => {
    const state = withFailed('generator');
    const powered: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        power: {
          gridUp: false,
          generatorKw: 10,
          generatorFuelL: 50,
          autoTransfer: true,
          // The synthetic seam must carry the same source marker that
          // `installGenerator(..., { grantAutoTransfer: true })` persists, so
          // `generatorUsable` can resolve the installed transfer capability.
          autoTransferSource: 'installed_generator',
          outageDaysRemaining: 2,
        },
      },
    };
    expect(generatorInfrastructureFactor(powered)).toBe(0);
    expect(generatorUsable(powered)).toBe(false);
    const repaired = repairInfrastructureAsset(
      powered,
      'IF-generator',
      powered.clock,
    );
    expect(generatorInfrastructureFactor(repaired)).toBe(1);
    expect(generatorUsable(repaired)).toBe(true);
  });
});

describe('final assets: kind-specific failure codes', () => {
  test('the night pass emits a code with failedAssetIds and enablingTool', () => {
    const state = withFailed('ditch');
    const clock = {
      ...state.clock,
      day: 200,
      yearIndex: state.clock.yearIndex + 1,
    };
    const next = advanceInfrastructureNight(
      { ...state, clock },
      clock,
      'final-assets',
    );
    const notice = next.notices.find(
      (entry) => entry.code === infrastructureFailureCode('ditch'),
    );
    expect(notice).toBeDefined();
    expect(notice?.failedAssetIds).toEqual(['IF-ditch']);
    expect(notice?.enablingTool).toBe('repair_infrastructure_asset');
  });

  test('the shared field gate names a failed asset and its repair tool', () => {
    const state = withFailed('culvert', 'IF-culvert');
    const healthy = repairInfrastructureAsset(state, 'IF-culvert', state.clock);
    expect(infrastructureFieldGate(healthy, FIELD_ID).blocked).toBe(false);
    const gate = infrastructureFieldGate(state, FIELD_ID);
    expect(gate.blocked).toBe(true);
    if (!gate.blocked) return;
    expect(gate.code).toBe('FIELD_BLOCKED_BY_CULVERT');
    expect(gate.data.failedAssetIds).toEqual(['IF-culvert']);
    expect(gate.data.enablingTool).toBe('repair_infrastructure_asset');
  });
});
