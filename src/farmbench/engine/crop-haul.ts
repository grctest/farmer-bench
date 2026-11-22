/** Moves harvested grain lots into elevator storage and posts handling fees. */
import type { SimClock } from './clock.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import type {
  WorkOrderEffectData,
  WorkOrderState,
} from './scheduler/work-orders.ts';
import { ELEVATOR_RECEIVING_STRUCTURE_ID } from './state/invariants.ts';
import type { FarmState } from './state/types.ts';

/** Provisional elevator handling fee (cents/bu) for hauled grain. */
const ELEVATOR_HANDLING_CENTS_PER_BU = 3;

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
  return {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
    inventory: [
      ...inventory.filter((candidate) => candidate.quantity > 1e-9),
      {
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
      },
    ],
  };
}
