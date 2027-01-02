/**
 * Infrastructure service, inspection and failure-gate helpers.
 */
import { CALIBRATED_MACHINERY } from './calibrated-livestock.ts';
import {
  FLOWER_COOLER_CAPITAL_CENTS,
  type InfrastructureAssetKind,
  type InfrastructureAssetState,
} from './infrastructure-assets.ts';
import { infrastructureAssetNavValueCents } from './scoring-nav-helpers.ts';
import type { FarmState } from './state/types.ts';

// @lat: [[land-water#Land, leases, and water#Drainage]]
declare module './state/field-state.ts' {
  interface FieldState {
    readonly infrastructureServiceFactor?: number;
  }
}

/**
 * Structure condition at or below which its advertised service is unavailable.
 * Purpose: the opening barn/shed are `state.structures`, not infrastructure
 * assets, so a storm must be able to remove their service directly. Owner:
 * infrastructure/fixed-asset domain. Sync: housing and lay-up gates read the
 * same threshold; a value of 20 leaves a badly damaged but non-zero asset.
 */
export const STRUCTURE_FAILED_CONDITION_PCT = 20;

export const FLOWER_COOLER_DUE_DAY = 150;
export { FLOWER_COOLER_CAPITAL_CENTS };

/** Validates a condition percentage. */
export function condition(value: number): number {
  if (!Number.isFinite(value) || value < 0 || value > 100) {
    throw new RangeError('condition must be between 0 and 100');
  }
  return value;
}

/** Annual inspection due day by asset kind; a new kind must declare one. */
const INSPECTION_DUE_DAY: Record<InfrastructureAssetKind, number> = {
  ditch: 90,
  culvert: 120,
  lane: 150,
  field_entrance: 180,
  fence: 140,
  gate: 140,
  barn: 200,
  silo: 210,
  grain_bin: 160,
  well: 120,
  pump: 110,
  generator: 100,
  flower_cooler: FLOWER_COOLER_DUE_DAY,
};

/** Returns the annual inspection due day for a new asset. */
export function infrastructureDueDay(kind: InfrastructureAssetKind): number {
  return INSPECTION_DUE_DAY[kind];
}

/**
 * Engine-quoted purchase price for an infrastructure asset. Purpose: asset
 * registration is a paid capital acquisition, so the price never comes from the
 * caller; owner: infrastructure; sync: bins/silos use the calibrated bin-capital
 * band midpoint for a 1,000 bu unit, other kinds use a published provisional
 * estimate (estimate/low) until a catalog row is calibrated.
 */
export function infrastructureRegistrationCostCents(
  kind: InfrastructureAssetKind,
): number {
  if (kind === 'grain_bin' || kind === 'silo') {
    const band = CALIBRATED_MACHINERY.binCapitalCostCentsPerBu;
    return Math.round(((band.min + band.max) / 2) * 1_000);
  }
  if (kind === 'flower_cooler') return FLOWER_COOLER_CAPITAL_CENTS;
  return 100_000;
}

/**
 * Whole overdue days for an asset at the supplied clock. Purpose: inspection
 * and the Night failure pass must share one clock, otherwise a never-inspected
 * asset resets its overdue days at every year boundary. Owner: infrastructure.
 * Sync: an inspection satisfies the whole crop year it happens in, so the next
 * annual deadline is the due day of the following year; a never-inspected asset
 * is overdue from its persisted registration year; legacy assets without that
 * stamp fall back to the previous year.
 */
function infrastructureDueOrigin(
  state: FarmState,
  asset: InfrastructureAssetState,
): number {
  if (asset.lastInspectedYearIndex !== undefined) {
    return asset.lastInspectedYearIndex + 1;
  }
  return asset.registeredYearIndex ?? state.clock.yearIndex - 1;
}

export function infrastructureOverdueDays(
  state: FarmState,
  asset: InfrastructureAssetState,
): number {
  const origin = infrastructureDueOrigin(state, asset);
  return Math.max(
    0,
    (state.clock.yearIndex - origin) * 365 + state.clock.day - asset.dueDay,
  );
}

/**
 * Year-aware whole days until the asset's inspection deadline (negative when
 * overdue). Purpose: a desk countdown must not subtract day-of-year from
 * day-of-year across a New Year boundary. Owner: infrastructure.
 */
export function infrastructureDaysUntilDue(
  state: FarmState,
  asset: InfrastructureAssetState,
): number {
  const origin = infrastructureDueOrigin(state, asset);
  const overdue =
    (state.clock.yearIndex - origin) * 365 + state.clock.day - asset.dueDay;
  return overdue === 0 ? 0 : -overdue;
}

/**
 * Condition-derived service factor for an advertised infrastructure service.
 * Purpose: a failed or worn asset must derate the dependent service read from
 * persisted state rather than only emitting a notice. Owner: infrastructure.
 * Sync: zero at or below the fixed-structure failure threshold, linear to 1 at
 * full condition; consumers gate on `failed` as well so one authority wins.
 */
export function infrastructureServiceFactor(
  state: FarmState,
  kind: InfrastructureAssetKind,
  fieldId?: string,
): number {
  const assets = state.extendedSystems?.infrastructure?.assets ?? [];
  const matching = assets.filter(
    (asset) =>
      asset.kind === kind &&
      (fieldId === undefined ||
        asset.fieldId === undefined ||
        asset.fieldId === fieldId),
  );
  if (matching.length === 0) return 1;
  return matching.reduce((factor, asset) => {
    if (asset.failed === true) return Math.min(factor, 0);
    if (asset.conditionPct <= STRUCTURE_FAILED_CONDITION_PCT) {
      return Math.min(factor, 0);
    }
    return Math.min(
      factor,
      Math.round(
        ((asset.conditionPct - STRUCTURE_FAILED_CONDITION_PCT) /
          (100 - STRUCTURE_FAILED_CONDITION_PCT)) *
          1000,
      ) / 1000,
    );
  }, 1);
}

/**
 * Published floor service retained by a failed asset of each kind. Purpose:
 * consumers must derate the service they advertise from persisted condition
 * instead of only emitting a notice. Owner: infrastructure. Sync: 1 means the
 * kind has no service derate; every derate is in [0,1] and a healthy asset
 * always resolves to 1 through `infrastructureKindFactor`.
 */
export const INFRASTRUCTURE_SERVICE_DERATES: Readonly<
  Record<InfrastructureAssetKind, number>
> = {
  ditch: 0.45,
  culvert: 0.55,
  lane: 0.75,
  field_entrance: 0.8,
  fence: 0.6,
  gate: 0.7,
  barn: 1,
  silo: 1,
  grain_bin: 1,
  well: 0,
  pump: 0,
  generator: 0,
  flower_cooler: 0,
};

/** Asset kinds whose failure degrades field drainage service. */
export const DRAINAGE_ASSET_KINDS = [
  'ditch',
  'culvert',
  'lane',
  'field_entrance',
] as const;

/**
 * Bounded service uplift a working drainage asset confers over the no-asset
 * baseline on its field. Purpose: a healthy culvert/ditch must be worth its
 * registration rather than being a pure liability; owner: infrastructure; sync:
 * provisional `estimate/low`, consumed by the agronomy physical-quality fold
 * through the persisted `field.infrastructureServiceFactor`.
 */
export const FIELD_INFRASTRUCTURE_SERVICE_UPLIFT = 0.05;

/**
 * Condition-derived service factor for one kind including its published
 * failure floor. Purpose: a failed asset degrades rather than disappears for
 * services that still trickle; owner: infrastructure. Sync: no matching asset
 * yields 1 so legacy farms are bit-identical.
 */
export function infrastructureKindFactor(
  state: FarmState,
  kind: InfrastructureAssetKind,
  fieldId?: string,
): number {
  const service = infrastructureServiceFactor(state, kind, fieldId);
  const derate = INFRASTRUCTURE_SERVICE_DERATES[kind];
  const factor = derate + (1 - derate) * service;
  return Math.round(Math.max(0, Math.min(1, factor)) * 1000) / 1000;
}

/**
 * Combined drainage service factor for a field from failed access/water
 * assets. Purpose: persistent derate that tile drainage and status reads share
 * so a failed ditch or culvert changes the effective coefficient everywhere.
 * Owner: infrastructure. Sync: all four drainage kinds multiply; no matching
 * asset leaves the factor at 1.
 */
export function drainageAssetServiceFactor(
  state: FarmState,
  fieldId: string,
): number {
  return (
    Math.round(
      DRAINAGE_ASSET_KINDS.reduce(
        (factor, kind) =>
          factor * infrastructureKindFactor(state, kind, fieldId),
        1,
      ) * 1000,
    ) / 1000
  );
}

export function fieldInfrastructureServiceFactor(
  state: FarmState,
  fieldId: string,
): number {
  const assets = state.extendedSystems?.infrastructure?.assets ?? [];
  const kinds = [
    ...new Set(
      assets
        .filter(
          (asset) => asset.fieldId === undefined || asset.fieldId === fieldId,
        )
        .map((asset) => asset.kind),
    ),
  ];
  const base =
    Math.round(
      kinds.reduce(
        (factor, kind) =>
          factor * infrastructureKindFactor(state, kind, fieldId),
        1,
      ) * 1000,
    ) / 1000;
  // A working drainage asset is a positive service over the no-asset baseline:
  // the crossing/waterway sheds surface water the absent asset cannot. A
  // healthy pump is the same kind of paid service uplift: it delivers the
  // water that a dry/absent pumping path cannot, so owning one is not a pure
  // liability. The published cap keeps the two uplifts from stacking.
  const healthyDrainage = DRAINAGE_ASSET_KINDS.some(
    (kind) =>
      kinds.includes(kind) &&
      infrastructureKindFactor(state, kind, fieldId) >= 1,
  );
  const healthyPump =
    kinds.includes('pump') &&
    infrastructureKindFactor(state, 'pump', fieldId) >= 1;
  const uplift =
    healthyDrainage || healthyPump
      ? Math.round(base * (1 + FIELD_INFRASTRUCTURE_SERVICE_UPLIFT) * 1000) /
        1000
      : base;
  return Math.min(1 + FIELD_INFRASTRUCTURE_SERVICE_UPLIFT, uplift);
}

/**
 * Persists each field's drainage derate from the infrastructure inventory.
 * Purpose: agronomy reads the field's drainage seam directly, so the derate
 * must live there rather than in an uncalled helper. Owner: infrastructure.
 * Sync: called by every inventory mutation; a field without tile drainage is
 * untouched and a recovered asset restores factor 1.
 */
export function applyInfrastructureServiceDerates(state: FarmState): FarmState {
  const assets = state.extendedSystems?.infrastructure?.assets ?? [];
  // A farm that never held an asset stays bit-identical; a disposed last asset
  // must still clear the derate it persisted on its field.
  if (
    assets.length === 0 &&
    !state.fields.some(
      (field) =>
        (field.infrastructureServiceFactor ?? 1) !== 1 ||
        (field.drainage?.assetServiceFactor ?? 1) !== 1,
    )
  ) {
    return state;
  }
  let changed = false;
  const fields = state.fields.map((field) => {
    const generalFactor = fieldInfrastructureServiceFactor(state, field.id);
    const drainageFactor =
      field.drainage === undefined
        ? undefined
        : drainageAssetServiceFactor(state, field.id);
    const drainageChanged =
      drainageFactor !== undefined &&
      (field.drainage?.assetServiceFactor ?? 1) !== drainageFactor;
    const generalChanged =
      (field.infrastructureServiceFactor ?? 1) !== generalFactor;
    if (!drainageChanged && !generalChanged) return field;
    changed = true;
    return {
      ...field,
      ...(generalChanged ? { infrastructureServiceFactor: generalFactor } : {}),
      ...(drainageChanged && field.drainage !== undefined
        ? {
            drainage: { ...field.drainage, assetServiceFactor: drainageFactor },
          }
        : {}),
    };
  });
  return changed ? { ...state, fields } : state;
}

/** Registered code carried by a failed-asset notice of a given kind. */
export function infrastructureFailureCode(
  kind: InfrastructureAssetKind,
): string {
  return `INFRASTRUCTURE_FAILED_${kind.toUpperCase()}`;
}

/** Structured field-access gate shared by work-order and status callers. */
export type InfrastructureFieldGate =
  | { readonly blocked: false }
  | {
      readonly blocked: true;
      readonly code: string;
      readonly data: {
        readonly fieldId: string;
        readonly failedAssetIds: readonly string[];
        readonly failedKinds: readonly InfrastructureAssetKind[];
        readonly scope: 'field' | 'unscoped';
        readonly enablingTool: 'repair_infrastructure_asset';
      };
    };

/**
 * Explains a field block with the failed access-asset ids, kinds and repair tool.
 * Purpose: a generic weather pause hides the cause; callers need one authority
 * that names the failed assets even when the asset is farm-wide. Owner:
 * infrastructure. Sync: mirrors `infrastructureBlocksField` so unrelated
 * failures such as a barn, pump or generator cannot block field work. A
 * field-scoped `gate` is this field's controllable entry point and blocks its
 * crop work; an unscoped gate stays a pasture/perimeter asset and does not
 * pause crop work on every field.
 */
export function infrastructureFieldGate(
  state: FarmState,
  fieldId: string,
): InfrastructureFieldGate {
  const failed = (state.extendedSystems?.infrastructure?.assets ?? []).filter(
    (asset) =>
      asset.failed === true &&
      ((DRAINAGE_ASSET_KINDS.some((kind) => kind === asset.kind) &&
        (asset.fieldId === fieldId || asset.fieldId === undefined)) ||
        (asset.kind === 'gate' && asset.fieldId === fieldId)),
  );
  if (failed.length === 0) return { blocked: false };
  const kinds = [...new Set(failed.map((asset) => asset.kind))];
  return {
    blocked: true,
    code: `FIELD_BLOCKED_BY_${kinds[0]?.toUpperCase() ?? 'INFRASTRUCTURE'}`,
    data: {
      fieldId,
      failedAssetIds: failed.map((asset) => asset.id),
      failedKinds: kinds,
      scope: failed.every((asset) => asset.fieldId === fieldId)
        ? 'field'
        : 'unscoped',
      enablingTool: 'repair_infrastructure_asset',
    },
  };
}

/**
 * NAV basis of one infrastructure asset. Purpose: registration is a paid
 * capital acquisition, so NAV must carry an offset for it and must write that
 * offset down with condition; owner: infrastructure. Sync: the published
 * registration quote is the full-condition basis and `failed` applies one
 * published write-down step; scoring is the single NAV aggregator.
 */
export function infrastructureAssetNavCents(
  asset: InfrastructureAssetState,
): number {
  return infrastructureAssetNavValueCents({
    extendedSystems: { infrastructure: { assets: [asset] } },
  } as unknown as FarmState);
}
