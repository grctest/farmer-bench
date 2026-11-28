import {
  FLOWER_CROP_IDS,
  FLOWER_SALE_UNIT,
  type FlowerCropId,
  isFlowerCropId,
  isFlowerLot,
} from './flower-contract.ts';
import type { FarmState } from './state/types.ts';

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
}

export interface FlowerEnterpriseObservation {
  readonly byCrop: readonly FlowerEnterpriseBudget[];
  readonly revenueCents: number;
  readonly costCents: number;
  readonly marginCents: number;
  readonly cullSharePct: number;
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
      !posting.memo.startsWith('Flower cooler')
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
    enablingTools: ['hold_flowers', 'sell_direct'],
  };
}
