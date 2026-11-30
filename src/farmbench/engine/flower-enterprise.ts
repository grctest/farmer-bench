import { canonicalHash } from '../core/canonical.ts';
import { uniform } from '../core/rng.ts';
import {
  FLOWER_CROP_IDS,
  FLOWER_SALE_UNIT,
  type FlowerCropId,
  isFlowerCropId,
  isFlowerLot,
} from './flower-contract.ts';
import {
  accountBalanceCents,
  FLOWER_COOLER_OPERATING_MEMO_PREFIX,
  postLedgerEntry,
} from './ledger.ts';
import { marketPriceForLot } from './markets.ts';
import type { FarmState } from './state/types.ts';

export const FLORIST_DEMAND_MIN_BUNCHES = 120;
export const FLORIST_DEMAND_MAX_BUNCHES = 480;

declare module './state/advanced-systems-state.ts' {
  interface RunConfigState {
    readonly weatherSeed?: string;
  }
}

export interface FlowerDemandSettlement {
  readonly key: string;
  readonly cropId: FlowerCropId;
  readonly yearIndex: number;
  readonly day: number;
  readonly soldBunches: number;
  readonly culledBunches: number;
  readonly revenueCents: number;
}

export interface FlowerDemandState {
  readonly settlements: readonly FlowerDemandSettlement[];
}

declare module './state/types.ts' {
  interface ExtendedSystemsState {
    readonly flowerDemand?: FlowerDemandState;
  }
}

export interface FlowerDemandHeadroom {
  readonly cropId: FlowerCropId;
  readonly yearIndex: number;
  readonly demandCapBunches: number;
  readonly settledBunches: number;
  readonly headroomBunches: number;
}

export type FloristSettlementCode =
  | 'OK'
  | 'UNKNOWN_ID'
  | 'VALIDATION_ERROR'
  | 'CAPACITY_EXCEEDED'
  | 'ALREADY_SETTLED'
  | 'NO_INVENTORY';

export interface FloristSettlementData {
  readonly cropId: string;
  readonly yearIndex: number;
  readonly requestedBunches: number;
  readonly soldBunches: number;
  readonly culledBunches: number;
  readonly revenueCents: number;
  readonly demandCapBunches: number;
  readonly settledBunches: number;
  readonly headroomBunches: number;
}

export interface FloristSettlementResult {
  readonly ok: boolean;
  readonly code: FloristSettlementCode;
  readonly state: FarmState;
  readonly data: FloristSettlementData;
}

function flowerDemandSeed(state: FarmState): string {
  const published = state.runConfig?.weatherSeed;
  if (typeof published === 'string' && published.length > 0) return published;
  return canonicalHash({
    regime: state.climate?.regime?.kind ?? 'neutral',
    fields: state.fields.map((field) => field.id),
  }).slice(0, 16);
}

export interface FlowerEnterpriseBudget {
  readonly cropId: FlowerCropId;
  readonly yearIndex: number;
  readonly revenueCents: number;
  readonly labourCents: number;
  readonly coolerCents: number;
  readonly costCents: number;
  readonly marginCents: number;
  readonly cutCount: number;
  readonly bunchesOnHand: number;
  readonly cullBunches: number;
  readonly cullSharePct: number;
  readonly demandCapBunches: number;
  readonly settledBunches: number;
  readonly headroomBunches: number;
}

export interface FlowerEnterpriseObservation {
  readonly byCrop: readonly FlowerEnterpriseBudget[];
  readonly revenueCents: number;
  readonly costCents: number;
  readonly marginCents: number;
  readonly cullSharePct: number;
  readonly demandCapBunches: number;
  readonly settledBunches: number;
  readonly headroomBunches: number;
  readonly enablingTools: readonly string[];
}

function cropRevenueCents(state: FarmState, cropId: FlowerCropId): number {
  return state.ledger.postings.reduce((total, posting) => {
    if (!posting.memo.endsWith(`: ${cropId}`)) return total;
    return (
      total +
      posting.entries.reduce(
        (sum, entry) =>
          sum +
          (entry.accountId === 'crop_sales' && entry.direction === 'credit'
            ? entry.amountCents
            : 0),
        0,
      )
    );
  }, 0);
}

function coolerCostCents(state: FarmState): number {
  return state.ledger.postings.reduce((total, posting) => {
    if (
      !posting.memo.startsWith('Build flower cooler') &&
      !posting.memo.startsWith(FLOWER_COOLER_OPERATING_MEMO_PREFIX)
    ) {
      return total;
    }
    return (
      total +
      posting.entries.reduce(
        (sum, entry) =>
          sum +
          (entry.accountId === 'cash' && entry.direction === 'credit'
            ? entry.amountCents
            : 0),
        0,
      )
    );
  }, 0);
}

export function floristDemandCapBunches(
  state: FarmState,
  cropId: FlowerCropId | string,
  yearIndex: number = state.clock.yearIndex,
): number {
  if (!isFlowerCropId(cropId)) return 0;
  const draw = uniform(
    flowerDemandSeed(state),
    'marketing',
    yearIndex,
    `florist-demand:${cropId}`,
    0,
  );
  const span = FLORIST_DEMAND_MAX_BUNCHES - FLORIST_DEMAND_MIN_BUNCHES + 1;
  return FLORIST_DEMAND_MIN_BUNCHES + Math.floor(draw * span);
}

export function flowerDemandHeadroom(
  state: FarmState,
  cropId: FlowerCropId | string,
  yearIndex: number = state.clock.yearIndex,
): FlowerDemandHeadroom | null {
  if (!isFlowerCropId(cropId)) return null;
  const demandCapBunches = floristDemandCapBunches(state, cropId, yearIndex);
  const settledBunches = (
    state.extendedSystems?.flowerDemand?.settlements ?? []
  )
    .filter(
      (record) => record.cropId === cropId && record.yearIndex === yearIndex,
    )
    .reduce((total, record) => total + record.soldBunches, 0);
  return {
    cropId,
    yearIndex,
    demandCapBunches,
    settledBunches,
    headroomBunches: Math.max(0, demandCapBunches - settledBunches),
  };
}

export function settleFloristDemand(
  state: FarmState,
  cropId: FlowerCropId | string,
  requestedBunches: number,
  yearIndex: number = state.clock.yearIndex,
): FloristSettlementResult {
  const headroom = flowerDemandHeadroom(state, cropId, yearIndex);
  const data = (
    patch: Partial<FloristSettlementData>,
  ): FloristSettlementData => ({
    cropId,
    yearIndex,
    requestedBunches,
    soldBunches: 0,
    culledBunches: 0,
    revenueCents: 0,
    demandCapBunches: headroom?.demandCapBunches ?? 0,
    settledBunches: headroom?.settledBunches ?? 0,
    headroomBunches: headroom?.headroomBunches ?? 0,
    ...patch,
  });
  const fail = (
    code: Exclude<FloristSettlementCode, 'OK'>,
    patch: Partial<FloristSettlementData> = {},
  ): FloristSettlementResult => ({ ok: false, code, state, data: data(patch) });
  if (headroom === null) return fail('UNKNOWN_ID');
  const onceKey = `${yearIndex}:${headroom.cropId}:${state.clock.day}`;
  const settlements = state.extendedSystems?.flowerDemand?.settlements ?? [];
  if (settlements.some((record) => record.key === onceKey)) {
    return fail('ALREADY_SETTLED');
  }
  if (
    !Number.isFinite(requestedBunches) ||
    requestedBunches <= 0 ||
    Math.floor(requestedBunches) !== requestedBunches
  ) {
    return fail('VALIDATION_ERROR');
  }
  if (requestedBunches > headroom.headroomBunches) {
    return fail('CAPACITY_EXCEEDED');
  }
  const flowerLots = state.inventory.filter(
    (lot) =>
      lot.productId === headroom.cropId &&
      lot.unit === FLOWER_SALE_UNIT &&
      isFlowerLot(lot) &&
      lot.quantity > 0,
  );
  const isCull = (lot: (typeof flowerLots)[number]): boolean =>
    (lot.grade ?? lot.storageQuality?.flowerQuality?.grade) === 'cull';
  const saleableLots = flowerLots.filter((lot) => !isCull(lot));
  const onHandBunches = saleableLots.reduce(
    (total, lot) => total + lot.quantity,
    0,
  );
  if (flowerLots.length === 0) return fail('NO_INVENTORY');
  const soldBunches = Math.min(requestedBunches, onHandBunches);
  const unitPriceCents =
    state.market === undefined
      ? 0
      : marketPriceForLot(state.market, {
          productId: headroom.cropId,
          unit: FLOWER_SALE_UNIT,
        });
  const revenueCents = Math.round(soldBunches * unitPriceCents);
  let remaining = soldBunches;
  let culledBunches = 0;
  const inventory = state.inventory.flatMap((lot) => {
    if (!flowerLots.includes(lot)) return [lot];
    if (isCull(lot)) return [lot];
    const taken = Math.min(remaining, lot.quantity);
    remaining -= taken;
    const leftover = lot.quantity - taken;
    if (leftover <= 1e-9) return [];
    culledBunches += leftover;
    return [
      {
        ...lot,
        quantity: leftover,
        grade: 'cull',
        storageQuality: {
          ...lot.storageQuality,
          flowerQuality: {
            ...(lot.storageQuality?.flowerQuality ?? {
              grade: 'florist_c',
              turgorPct: 0,
              stemLengthCm: 0,
              bloomCount: 0,
              damagePct: 100,
              initialVaseLifeDays: 0,
              remainingVaseLifeDays: 0,
            }),
            grade: 'cull' as const,
          },
        },
      },
    ];
  });
  const ledger =
    revenueCents > 0
      ? postLedgerEntry(
          state.ledger,
          state.clock,
          `Florist sale ${yearIndex}/${state.clock.day}: ${headroom.cropId}`,
          [
            {
              accountId: 'cash',
              direction: 'debit',
              amountCents: revenueCents,
            },
            {
              accountId: 'crop_sales',
              direction: 'credit',
              amountCents: revenueCents,
            },
          ],
        )
      : state.ledger;
  const next: FarmState = {
    ...state,
    inventory,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
    extendedSystems: {
      ...state.extendedSystems,
      flowerDemand: {
        settlements: [
          ...settlements,
          {
            key: onceKey,
            cropId: headroom.cropId,
            yearIndex,
            day: state.clock.day,
            soldBunches,
            culledBunches: Math.round(culledBunches),
            revenueCents,
          },
        ],
      },
    },
  };
  return {
    ok: true,
    code: 'OK',
    state: next,
    data: data({
      soldBunches,
      culledBunches: Math.round(culledBunches),
      revenueCents,
      headroomBunches: headroom.headroomBunches - soldBunches,
    }),
  };
}

export function flowerEnterpriseBudget(
  state: FarmState,
  cropId: FlowerCropId | string,
  yearIndex: number = state.clock.yearIndex,
): FlowerEnterpriseBudget | null {
  if (!isFlowerCropId(cropId)) return null;
  const lots = state.inventory.filter(
    (lot) =>
      lot.productId === cropId &&
      lot.unit === FLOWER_SALE_UNIT &&
      isFlowerLot(lot),
  );
  const bunchesOnHand = lots.reduce(
    (total, lot) => total + Math.max(0, lot.quantity),
    0,
  );
  const cullBunches = lots.reduce(
    (total, lot) =>
      total +
      ((lot.grade ?? lot.storageQuality?.flowerQuality?.grade) === 'cull'
        ? Math.max(0, lot.quantity)
        : 0),
    0,
  );
  const labourCents = (
    state.extendedSystems?.flowerCutLabour?.postings ?? []
  ).reduce(
    (total, posting) =>
      total +
      (posting.cropId === cropId && posting.yearIndex === yearIndex
        ? posting.payCents
        : 0),
    0,
  );
  const labourPostings = (
    state.extendedSystems?.flowerCutLabour?.postings ?? []
  ).filter(
    (posting) => posting.cropId === cropId && posting.yearIndex === yearIndex,
  );
  const fieldCuts = state.fields.filter(
    (field) =>
      field.cropStand?.cropId === cropId &&
      field.cropStand.flowerCutting?.cycleStartYearIndex === yearIndex,
  ).length;
  const postedCuts = new Set(labourPostings.map((posting) => posting.cut)).size;
  const coolerCents = coolerCostCents(state);
  const revenueCents = cropRevenueCents(state, cropId);
  const costCents = labourCents + coolerCents;
  const headroom = flowerDemandHeadroom(state, cropId, yearIndex);
  return {
    cropId,
    yearIndex,
    revenueCents,
    labourCents,
    coolerCents,
    costCents,
    marginCents: revenueCents - costCents,
    cutCount: Math.max(fieldCuts, postedCuts),
    bunchesOnHand,
    cullBunches,
    cullSharePct:
      bunchesOnHand > 0
        ? Math.round((cullBunches / bunchesOnHand) * 1000) / 10
        : 0,
    demandCapBunches: headroom?.demandCapBunches ?? 0,
    settledBunches: headroom?.settledBunches ?? 0,
    headroomBunches: headroom?.headroomBunches ?? 0,
  };
}

export function flowerEnterpriseObservation(
  state: FarmState,
  yearIndex: number = state.clock.yearIndex,
): FlowerEnterpriseObservation {
  const byCrop: FlowerEnterpriseBudget[] = [];
  for (const cropId of FLOWER_CROP_IDS) {
    const budget = flowerEnterpriseBudget(state, cropId, yearIndex);
    if (budget !== null) byCrop.push(budget);
  }
  const revenueCents = byCrop.reduce(
    (total, budget) => total + budget.revenueCents,
    0,
  );
  const costCents =
    byCrop.reduce((total, budget) => total + budget.labourCents, 0) +
    (byCrop[0]?.coolerCents ?? 0);
  const bunchesOnHand = byCrop.reduce(
    (total, budget) => total + budget.bunchesOnHand,
    0,
  );
  const cullBunches = byCrop.reduce(
    (total, budget) => total + budget.cullBunches,
    0,
  );
  return {
    byCrop,
    revenueCents,
    costCents,
    marginCents: revenueCents - costCents,
    cullSharePct:
      bunchesOnHand > 0
        ? Math.round((cullBunches / bunchesOnHand) * 1000) / 10
        : 0,
    demandCapBunches: byCrop.reduce(
      (total, budget) => total + budget.demandCapBunches,
      0,
    ),
    settledBunches: byCrop.reduce(
      (total, budget) => total + budget.settledBunches,
      0,
    ),
    headroomBunches: byCrop.reduce(
      (total, budget) => total + budget.headroomBunches,
      0,
    ),
    enablingTools: ['hold_flowers', 'sell_direct'],
  };
}
