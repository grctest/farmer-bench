/** Ditch, culvert, lane and field-entrance asset inventory and failure lifecycle. */

import { uniqueNoticeId } from '../core/ids.ts';
import { uniform } from '../core/rng.ts';
import type { SimClock } from './clock.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import type { FarmState } from './state/types.ts';

declare module './state/types.ts' {
  interface ExtendedSystemsState {
    readonly infrastructure?: InfrastructureState;
    readonly successionTransfer?: SuccessionTransferState;
  }
  interface ExtendedFarmSystems {
    readonly succession?: SuccessionTransferState;
  }
}

declare module './state/land-state.ts' {
  interface MachineState {
    readonly floodSafe?: boolean;
  }
}

/** Event ids whose severity is applied to exposed structures. */
export const STRUCTURE_DAMAGE_EVENT_IDS = [
  'fire',
  'hail',
  'derecho',
  'blizzard',
  'winter_storm',
] as const;

/** Maximum structure condition lost in one weather event. */
const MAX_STORM_STRUCTURE_DAMAGE_PCT = 40;

/** Maximum condition lost by an unprotected asset on an overdue flood night. */
const MAX_FLOOD_EXPOSURE_DAMAGE_PCT = 15;

/** Asset kinds tracked by the infrastructure inventory. */
export const INFRASTRUCTURE_ASSET_KINDS = [
  'ditch',
  'culvert',
  'lane',
  'field_entrance',
  'fence',
  'gate',
  'barn',
  'silo',
  'grain_bin',
  'well',
  'pump',
  'generator',
] as const;
/** Named infrastructure asset kind variant used across infrastructure state. */
export type InfrastructureAssetKind =
  (typeof INFRASTRUCTURE_ASSET_KINDS)[number];

/** One durable field-access or water-control asset. */
export interface InfrastructureAssetState {
  readonly id: string;
  readonly kind: InfrastructureAssetKind;
  readonly fieldId?: string;
  readonly conditionPct: number;
  readonly dueDay: number;
  readonly repairCostCents: number;
  readonly lastInspectedYearIndex?: number;
  readonly lastInspectedDay?: number;
  readonly failed?: boolean;
  readonly failedYearIndex?: number;
  readonly failedDay?: number;
}

/** Bounded infrastructure inventory. */
export interface InfrastructureState {
  readonly assets: readonly InfrastructureAssetState[];
}

/** Maximum tracked infrastructure assets per farm. */
export const MAX_INFRASTRUCTURE_ASSETS = 100;

/** Ownership transfer record for deeper succession. */
export interface SuccessionTransferState {
  readonly successorId: string;
  readonly planKind: 'retirement' | 'illness' | 'death';
  readonly transferredParcelIds: readonly string[];
  readonly transferredObligationIds?: readonly string[];
  readonly transferredLeaseIds?: readonly string[];
  readonly yearIndex: number;
  readonly day: number;
  readonly estateCostCents: number;
}

/** Validates a condition percentage. */
function condition(value: number): number {
  if (!Number.isFinite(value) || value < 0 || value > 100) {
    throw new RangeError('condition must be between 0 and 100');
  }
  return value;
}

/** Returns the annual inspection due day for a new asset. */
export function infrastructureDueDay(kind: InfrastructureAssetKind): number {
  switch (kind) {
    case 'ditch':
      return 90;
    case 'culvert':
      return 120;
    case 'lane':
      return 150;
    case 'field_entrance':
      return 180;
    case 'fence':
      return 140;
    case 'gate':
      return 140;
    case 'barn':
      return 200;
    case 'silo':
      return 210;
    case 'grain_bin':
      return 160;
    case 'well':
      return 120;
    case 'pump':
      return 110;
    case 'generator':
      return 100;
  }
}

/** Adds one infrastructure asset to state. */
export function addInfrastructureAsset(
  state: FarmState,
  input: {
    readonly id: string;
    readonly kind: InfrastructureAssetKind;
    readonly fieldId?: string;
    readonly conditionPct: number;
    readonly dueDay?: number;
    readonly repairCostCents: number;
  },
): FarmState {
  if (!INFRASTRUCTURE_ASSET_KINDS.includes(input.kind)) {
    throw new RangeError(`unknown infrastructure kind ${String(input.kind)}`);
  }
  const assets = state.extendedSystems?.infrastructure?.assets ?? [];
  if (assets.some((asset) => asset.id === input.id)) {
    throw new RangeError(`duplicate infrastructure asset ${input.id}`);
  }
  if (
    !Number.isSafeInteger(input.repairCostCents) ||
    input.repairCostCents < 0
  ) {
    throw new RangeError('repair cost must be non-negative whole cents');
  }
  const asset: InfrastructureAssetState = {
    id: input.id,
    kind: input.kind,
    conditionPct: condition(input.conditionPct),
    dueDay: input.dueDay ?? infrastructureDueDay(input.kind),
    repairCostCents: input.repairCostCents,
    ...(input.fieldId === undefined ? {} : { fieldId: input.fieldId }),
  };
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      infrastructure: { assets: [...assets, asset] },
    },
  };
}

/** Inspects one asset and rolls a condition/overdue driven failure. */
export function inspectInfrastructureAsset(
  state: FarmState,
  assetId: string,
  seed: string,
): {
  readonly state: FarmState;
  readonly asset: InfrastructureAssetState;
  readonly failed: boolean;
} {
  const assets = state.extendedSystems?.infrastructure?.assets ?? [];
  const index = assets.findIndex((asset) => asset.id === assetId);
  const existing = assets[index];
  if (existing === undefined) throw new RangeError(`unknown asset ${assetId}`);
  const overdue = Math.max(
    0,
    (state.clock.yearIndex -
      (existing.lastInspectedYearIndex ?? state.clock.yearIndex - 1)) *
      365 +
      state.clock.day -
      existing.dueDay,
  );
  const risk = Math.min(
    0.95,
    ((100 - existing.conditionPct) / 100) * 0.3 + overdue * 0.002,
  );
  const draw = uniform(
    seed,
    'machinery',
    state.clock.day,
    `infrastructure:${assetId}`,
    0,
  );
  const failed = draw < risk;
  const asset: InfrastructureAssetState = {
    ...existing,
    lastInspectedYearIndex: state.clock.yearIndex,
    lastInspectedDay: state.clock.day,
    ...(failed
      ? {
          failed: true,
          failedYearIndex: state.clock.yearIndex,
          failedDay: state.clock.day,
        }
      : {}),
  };
  const updated = [...assets];
  updated[index] = asset;
  return {
    state: {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        infrastructure: { assets: updated },
      },
    },
    asset,
    failed,
  };
}

/** Repairs one asset, restoring condition and clearing its failed flag. */
export function repairInfrastructureAsset(
  state: FarmState,
  assetId: string,
  clock: SimClock,
): FarmState {
  const assets = state.extendedSystems?.infrastructure?.assets ?? [];
  const index = assets.findIndex((asset) => asset.id === assetId);
  const existing = assets[index];
  if (existing === undefined) throw new RangeError(`unknown asset ${assetId}`);
  const asset: InfrastructureAssetState = {
    ...existing,
    conditionPct: 100,
    failed: false,
    lastInspectedYearIndex: clock.yearIndex,
    lastInspectedDay: clock.day,
  };
  const updated = [...assets];
  updated[index] = asset;
  const ledger =
    existing.repairCostCents > 0
      ? postLedgerEntry(
          state.ledger,
          clock,
          `Infrastructure repair ${assetId}`,
          [
            {
              accountId: 'repairs',
              direction: 'debit',
              amountCents: existing.repairCostCents,
            },
            {
              accountId: 'cash',
              direction: 'credit',
              amountCents: existing.repairCostCents,
            },
          ],
        )
      : state.ledger;
  return {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
    extendedSystems: {
      ...state.extendedSystems,
      infrastructure: { assets: updated },
    },
  };
}

/** True when a failed asset blocks field work on the given field. */
/** Number of failed assets of a kind; drives consumer-side penalties. */
export function failedInfrastructureCount(
  state: FarmState,
  kind: InfrastructureAssetKind,
): number {
  return (state.extendedSystems?.infrastructure?.assets ?? []).filter(
    (asset) => asset.failed === true && asset.kind === kind,
  ).length;
}

/** Capacity lost per failed barn, in head. */
export const FAILED_BARN_CAPACITY_LOSS_HEAD = 20;

/** Spoilage multiplier added per failed grain bin or silo. */
export const FAILED_BIN_SPOILAGE_STEP = 0.25;

/** Extra spoilage from failed storage assets, capped at 2x. */
export function failedStorageSpoilageFactor(state: FarmState): number {
  const failed =
    failedInfrastructureCount(state, 'grain_bin') +
    failedInfrastructureCount(state, 'silo');
  return Math.min(2, 1 + failed * FAILED_BIN_SPOILAGE_STEP);
}

/** Failed asset kinds that block work on a field. */
export function failedInfrastructureKinds(
  state: FarmState,
  fieldId: string,
): readonly InfrastructureAssetKind[] {
  return (state.extendedSystems?.infrastructure?.assets ?? [])
    .filter(
      (asset) =>
        asset.failed === true &&
        (asset.fieldId === fieldId || asset.fieldId === undefined),
    )
    .map((asset) => asset.kind);
}

export function infrastructureBlocksField(
  state: FarmState,
  fieldId: string,
): boolean {
  return (state.extendedSystems?.infrastructure?.assets ?? []).some(
    (asset) =>
      asset.failed === true &&
      (asset.fieldId === fieldId || asset.fieldId === undefined),
  );
}

/**
 * Applies a calibrated weather/event severity to the structures exposed by an
 * event. Condition and resale value both fall, so damage is consequential in
 * NAV without a second pricing path; the storm record is readable downstream.
 */
export function applyStructureWeatherDamage(
  state: FarmState,
  input: {
    readonly eventId: string;
    readonly severity: number;
    readonly fieldId?: string;
    readonly structureIds?: readonly string[];
    readonly clock: SimClock;
    readonly seed?: string;
  },
): {
  readonly state: FarmState;
  readonly damagedIds: readonly string[];
  readonly writeDownCents: number;
} {
  const severity = Math.max(0, Math.min(1, input.severity));
  if (severity <= 0) {
    return { state, damagedIds: [], writeDownCents: 0 };
  }
  const damagePct = Math.round(
    Math.min(
      MAX_STORM_STRUCTURE_DAMAGE_PCT,
      severity * MAX_STORM_STRUCTURE_DAMAGE_PCT,
    ),
  );
  const targets = new Set(input.structureIds ?? []);
  const damagedIds: string[] = [];
  let writeDownCents = 0;
  const structures = state.structures.map((structure) => {
    if (targets.size > 0 && !targets.has(structure.id)) return structure;
    if (
      targets.size === 0 &&
      input.fieldId !== undefined &&
      !structure.id.includes(input.fieldId) &&
      !structure.name.includes(input.fieldId)
    ) {
      return structure;
    }
    const condition = Math.max(0, structure.condition - damagePct);
    const basis =
      structure.fullResaleValueCents ??
      (structure.condition > 0
        ? (structure.resaleValueCents * 100) / structure.condition
        : structure.resaleValueCents);
    const resaleValueCents = Math.round((basis * condition) / 100);
    writeDownCents += Math.max(
      0,
      structure.resaleValueCents - resaleValueCents,
    );
    damagedIds.push(structure.id);
    return {
      ...structure,
      condition,
      resaleValueCents,
      fullResaleValueCents: basis,
      stormDamagePct: damagePct,
      lastStormDamageDay: input.clock.day,
      cause: input.eventId,
      floodProtected: false,
    };
  });
  if (damagedIds.length === 0) {
    return { state, damagedIds, writeDownCents };
  }
  return {
    state: {
      ...state,
      structures,
      notices: [
        ...state.notices,
        {
          id: uniqueNoticeId(
            `NOTICE-STRUCTURE-DAMAGE-${input.clock.yearIndex}-${input.clock.day}-${input.eventId}`,
            state.notices,
          ),
          day: input.clock.day,
          yearIndex: input.clock.yearIndex,
          phase: input.clock.phase,
          code: 'STRUCTURE_STORM_DAMAGE',
          message: `${input.eventId} damaged ${damagedIds.length} structure(s): ${writeDownCents}c write-down; use repair_structure`,
        },
      ],
    },
    damagedIds,
    writeDownCents,
  };
}

/** Marks machines and structures protected against an approaching flood. */
export function protectAssetsFromFlood(
  state: FarmState,
  assetIds: readonly string[],
): {
  readonly state: FarmState;
  readonly protectedMachineIds: readonly string[];
  readonly protectedStructureIds: readonly string[];
} {
  const targets = new Set(assetIds);
  const protectedMachineIds: string[] = [];
  const protectedStructureIds: string[] = [];
  const machines = state.machinery.machines.map((machine) => {
    if (!targets.has(machine.machineId) || machine.floodSafe === true)
      return machine;
    protectedMachineIds.push(machine.machineId);
    return { ...machine, floodSafe: true };
  });
  const structures = state.structures.map((structure) => {
    if (!targets.has(structure.id) || structure.floodProtected === true)
      return structure;
    protectedStructureIds.push(structure.id);
    return { ...structure, floodProtected: true };
  });
  return {
    state: { ...state, machinery: { machines }, structures },
    protectedMachineIds,
    protectedStructureIds,
  };
}

/**
 * Charges an overdue flood night to still-exposed assets. Protected assets are
 * untouched; the damage is a real condition/resale debit priced in NAV.
 */
export function applyFloodAssetExposure(
  state: FarmState,
  clock: SimClock,
  severity = 1,
): { readonly state: FarmState; readonly damagedIds: readonly string[] } {
  const damagePct = Math.round(
    Math.min(
      MAX_FLOOD_EXPOSURE_DAMAGE_PCT,
      Math.max(0, severity) * MAX_FLOOD_EXPOSURE_DAMAGE_PCT,
    ),
  );
  if (damagePct <= 0) return { state, damagedIds: [] };
  const damagedIds: string[] = [];
  const machines = state.machinery.machines.map((machine) => {
    if (machine.floodSafe === true) return machine;
    damagedIds.push(machine.machineId);
    const condition = Math.max(0, machine.condition - damagePct);
    const basis =
      machine.fullConditionValueCents ??
      (machine.condition > 0
        ? (machine.resaleValueCents * 100) / machine.condition
        : machine.resaleValueCents);
    return {
      ...machine,
      condition,
      resaleValueCents: Math.round((basis * condition) / 100),
      fullConditionValueCents: basis,
    };
  });
  const structures = state.structures.map((structure) => {
    if (structure.floodProtected === true) return structure;
    damagedIds.push(structure.id);
    const condition = Math.max(0, structure.condition - damagePct);
    const basis =
      structure.fullResaleValueCents ??
      (structure.condition > 0
        ? (structure.resaleValueCents * 100) / structure.condition
        : structure.resaleValueCents);
    return {
      ...structure,
      condition,
      resaleValueCents: Math.round((basis * condition) / 100),
      fullResaleValueCents: basis,
      stormDamagePct: damagePct,
      lastStormDamageDay: clock.day,
      cause: 'flood',
    };
  });
  if (damagedIds.length === 0) return { state, damagedIds };
  return {
    state: {
      ...state,
      machinery: { machines },
      structures,
      notices: [
        ...state.notices,
        {
          id: uniqueNoticeId(
            `NOTICE-FLOOD-ASSET-EXPOSURE-${clock.yearIndex}-${clock.day}`,
            state.notices,
          ),
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'FLOOD_ASSET_DAMAGE',
          message: `Flood exposed ${damagedIds.length} unprotected asset(s); use protect_flood_assets before the next night`,
        },
      ],
    },
    damagedIds,
  };
}

/** Validates infrastructure and succession seams without changing them. */
export function assertInfrastructureState(state: FarmState): void {
  const assets = state.extendedSystems?.infrastructure?.assets;
  if (assets !== undefined) {
    if (!Array.isArray(assets) || assets.length > MAX_INFRASTRUCTURE_ASSETS) {
      throw new TypeError('infrastructure assets must be a bounded array');
    }
    const ids = new Set<string>();
    const fieldIds = new Set(state.fields.map((field) => field.id));
    for (const asset of assets) {
      if (asset.id.length === 0 || ids.has(asset.id)) {
        throw new TypeError(`infrastructure asset ${asset.id} is invalid`);
      }
      ids.add(asset.id);
      if (
        !(INFRASTRUCTURE_ASSET_KINDS as readonly string[]).includes(asset.kind)
      ) {
        throw new TypeError(
          `infrastructure asset ${asset.kind} has unknown kind`,
        );
      }
      if (asset.fieldId !== undefined && !fieldIds.has(asset.fieldId)) {
        throw new TypeError(
          `infrastructure asset ${asset.id} references an unknown field`,
        );
      }
      condition(asset.conditionPct);
      if (
        !Number.isSafeInteger(asset.dueDay) ||
        asset.dueDay < 1 ||
        asset.dueDay > 365
      ) {
        throw new TypeError(
          `infrastructure asset ${asset.id} due day is invalid`,
        );
      }
      if (
        !Number.isSafeInteger(asset.repairCostCents) ||
        asset.repairCostCents < 0
      ) {
        throw new TypeError(
          `infrastructure asset ${asset.id} repair cost is invalid`,
        );
      }
      if (
        (asset.lastInspectedYearIndex === undefined) !==
        (asset.lastInspectedDay === undefined)
      ) {
        throw new TypeError(
          `infrastructure asset ${asset.id} inspection date is incomplete`,
        );
      }
      if (
        asset.failed === true &&
        (asset.failedYearIndex === undefined || asset.failedDay === undefined)
      ) {
        throw new TypeError(
          `infrastructure asset ${asset.id} failure date is missing`,
        );
      }
    }
  }
  const succession = state.succession;
  const seam = state.extendedSystems?.successionTransfer;
  if (succession === undefined && seam === undefined) return;
  if (succession !== undefined && seam !== undefined && succession !== seam) {
    throw new TypeError('succession seams disagree');
  }
  const transfer = succession ?? seam;
  if (transfer === undefined) return;
  if (transfer.successorId.length === 0) {
    throw new TypeError('succession successor must not be blank');
  }
  if (!['retirement', 'illness', 'death'].includes(transfer.planKind)) {
    throw new TypeError('succession plan kind is invalid');
  }
  if (
    !Number.isSafeInteger(transfer.yearIndex) ||
    transfer.yearIndex < 0 ||
    !Number.isSafeInteger(transfer.day) ||
    transfer.day < 1 ||
    transfer.day > 365
  ) {
    throw new TypeError('succession transfer date is invalid');
  }
  if (
    !Number.isSafeInteger(transfer.estateCostCents) ||
    transfer.estateCostCents < 0
  ) {
    throw new TypeError('succession estate cost is invalid');
  }
  const parcelIds = new Set(
    state.land.parcels.map((parcel) => parcel.parcelId),
  );
  for (const parcelId of transfer.transferredParcelIds) {
    if (!parcelIds.has(parcelId)) {
      throw new TypeError(`succession references unknown parcel ${parcelId}`);
    }
  }
}

/** Emits overdue/failure notices for infrastructure at Night. */
export function advanceInfrastructureNight(
  state: FarmState,
  clock: SimClock,
  seed?: string,
): FarmState {
  const assets = state.extendedSystems?.infrastructure?.assets;
  if (assets === undefined || assets.length === 0) return state;
  const inspected = [...assets];
  if (seed !== undefined && seed.length > 0) {
    for (const [index, asset] of assets.entries()) {
      if (asset.failed === true) continue;
      if (asset.lastInspectedYearIndex === clock.yearIndex) continue;
      if (clock.day < asset.dueDay) continue;
      const overdueYears =
        clock.yearIndex - (asset.lastInspectedYearIndex ?? clock.yearIndex);
      const overdueDays =
        Math.max(0, overdueYears) * 365 + (clock.day - asset.dueDay);
      const risk = Math.min(
        0.9,
        ((100 - asset.conditionPct) / 100) * 0.2 + overdueDays * 0.002,
      );
      const draw = uniform(
        seed,
        'machinery',
        clock.day,
        `infrastructure-night:${clock.yearIndex}:${asset.id}`,
        0,
      );
      if (draw < risk) {
        inspected[index] = {
          ...asset,
          failed: true,
          failedYearIndex: clock.yearIndex,
          failedDay: clock.day,
          conditionPct: Math.max(0, asset.conditionPct - 15),
        };
      }
    }
  }
  const changed = inspected.some((asset, index) => asset !== assets[index]);
  const flagged = inspected.filter(
    (asset) =>
      asset.failed === true ||
      (asset.lastInspectedYearIndex !== clock.yearIndex &&
        clock.day >= asset.dueDay),
  );
  if (flagged.length === 0) {
    if (!changed) return state;
    return {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        infrastructure: { assets: inspected },
      },
    };
  }
  return {
    ...state,
    ...(changed
      ? {
          extendedSystems: {
            ...state.extendedSystems,
            infrastructure: { assets: inspected },
          },
        }
      : {}),
    notices: [
      ...state.notices,
      ...flagged.map((asset, index) => ({
        id: uniqueNoticeId(
          `NOTICE-INFRA-${clock.yearIndex}-${clock.day}-${index}`,
          state.notices,
        ),
        day: clock.day,
        yearIndex: clock.yearIndex,
        phase: clock.phase,
        code:
          asset.failed === true
            ? 'INFRASTRUCTURE_FAILED'
            : 'INFRASTRUCTURE_INSPECTION_DUE',
        message: `${asset.kind} ${asset.id} ${asset.failed === true ? 'failed' : 'inspection due'}`,
      })),
    ],
  };
}
