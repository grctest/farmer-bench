/** Moves harvested grain lots into elevator storage and posts handling fees. */
import type { SimClock } from './clock.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import type {
  WorkOrderEffectData,
  WorkOrderState,
} from './scheduler/work-orders.ts';
import { ELEVATOR_RECEIVING_STRUCTURE_ID } from './state/invariants.ts';
import type { InventoryLotState } from './state/storage-state.ts';
import type { FarmState } from './state/types.ts';

/** Provisional elevator handling fee (cents/bu) for hauled grain. */
const ELEVATOR_HANDLING_CENTS_PER_BU = 3;

/** Lot fields carried across a haul that are not on the base lot type yet. */
type HauledGrainLot = InventoryLotState & {
  originStructureId?: string;
  buyerId?: string;
  dryingFeePaidCents?: number;
};

// @lat: [[crop-operations#Crop operations#Hauling and storage]]
/** Moves a grain lot into elevator storage, posting the handling fee. */
export function applyHaulWorkOrder(
  state: FarmState,
  order: WorkOrderState,
  effectData: Extract<WorkOrderEffectData, { readonly kind: 'haul_grain' }>,
  completedClock: SimClock,
): FarmState {
  const lotIndex = state.inventory.findIndex(
    (lot) => lot.id === effectData.lotId,
  );
  const lot = state.inventory[lotIndex];
  if (lot === undefined || lot.quantity < effectData.bushels - 1e-9) {
    throw new TypeError(
      `haul work order ${order.id} references unavailable grain`,
    );
  }
  const feeCents = Math.round(
    effectData.bushels * ELEVATOR_HANDLING_CENTS_PER_BU,
  );
  const ledger = postLedgerEntry(
    state.ledger,
    completedClock,
    `Haul grain (${order.id})`,
    [
      { accountId: 'storage', direction: 'debit', amountCents: feeCents },
      { accountId: 'cash', direction: 'credit', amountCents: feeCents },
    ],
  );
  const takeRatio =
    lot.quantity <= 1e-9 ? 0 : effectData.bushels / lot.quantity;
  const takeValue = Math.round(lot.valueCents * takeRatio);
  const inventory = state.inventory.map((candidate, index) =>
    index === lotIndex
      ? {
          ...candidate,
          quantity: candidate.quantity - effectData.bushels,
          valueCents: candidate.valueCents - takeValue,
        }
      : candidate,
  );
  const source = lot as HauledGrainLot;
  const receivedLot: HauledGrainLot = {
    id: `L-${order.id}-ELEV`,
    productId: lot.productId,
    quantity: effectData.bushels,
    unit: lot.unit,
    valueCents: takeValue,
    storageStructureId: ELEVATOR_RECEIVING_STRUCTURE_ID,
    ...(lot.moisturePct === undefined
      ? {}
      : { moisturePct: lot.moisturePct }),
    ...(lot.testWeight === undefined ? {} : { testWeight: lot.testWeight }),
    ...(lot.grade === undefined ? {} : { grade: lot.grade }),
    // Provenance carried through the haul so settlement can price cracked
    // grain, bin mixing, wet holding and drying credits paid on the farm.
    ...(lot.harvestReport === undefined
      ? {}
      : { harvestReport: lot.harvestReport }),
    ...(lot.wetHoldingHours === undefined
      ? {}
      : { wetHoldingHours: lot.wetHoldingHours }),
    ...(lot.wetHoldingLimitHours === undefined
      ? {}
      : { wetHoldingLimitHours: lot.wetHoldingLimitHours }),
    ...(source.dryingFeePaidCents === undefined
      ? {}
      : { dryingFeePaidCents: source.dryingFeePaidCents }),
    ...((source.originStructureId ?? lot.storageStructureId) === undefined
      ? {}
      : {
          originStructureId:
            source.originStructureId ?? lot.storageStructureId,
        }),
    buyerId: effectData.dest,
  };
  return {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
    elevator: {
      tickets: (state.elevator?.tickets ?? 0) + 1,
    },
    inventory: [
      ...inventory.filter((candidate) => candidate.quantity > 1e-9),
      receivedLot,
    ],
  };
}
