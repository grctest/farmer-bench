/** Ditch, culvert, lane and field-entrance asset inventory and failure lifecycle. */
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

/** Asset kinds tracked by the infrastructure inventory. */
export const INFRASTRUCTURE_ASSET_KINDS = [
  'ditch',
  'culvert',
  'lane',
  'field_entrance',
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

/** Ownership transfer record for deeper succession. */
export interface SuccessionTransferState {
  readonly successorId: string;
  readonly planKind: 'retirement' | 'illness' | 'death';
  readonly transferredParcelIds: readonly string[];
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

/** Emits overdue/failure notices for infrastructure at Night. */
export function advanceInfrastructureNight(
  state: FarmState,
  clock: SimClock,
): FarmState {
  const assets = state.extendedSystems?.infrastructure?.assets ?? [];
  const flagged = assets.filter(
    (asset) =>
      asset.failed === true ||
      (asset.lastInspectedYearIndex !== clock.yearIndex &&
        clock.day >= asset.dueDay),
  );
  if (flagged.length === 0) return state;
  return {
    ...state,
    notices: [
      ...state.notices,
      ...flagged.map((asset, index) => ({
        id: `NOTICE-INFRA-${clock.yearIndex}-${clock.day}-${index}`,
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
