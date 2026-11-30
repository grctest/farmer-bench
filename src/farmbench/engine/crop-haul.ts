/** Moves harvested grain lots into elevator storage and posts handling fees. */
import type { EquipmentCatalog } from '../catalog/equipment.ts';
import {
  axleLimitLb,
  CALIBRATED_MACHINERY as MACHINERY_LIMITS,
} from './calibrated-livestock.ts';
import type { SimClock } from './clock.ts';
import {
  DEFAULT_BUSHEL_WEIGHT_LB,
  ELEVATOR_HANDLING_CENTS_PER_BU,
  POUNDS_PER_SHORT_TON,
  TRUCK_PAYLOAD_SHORT_TONS,
} from './elevator.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import { calendarMonthForCropYearDay } from './manure-management.ts';
import type {
  WorkOrderEffectData,
  WorkOrderState,
} from './scheduler/work-orders.ts';
import { ELEVATOR_RECEIVING_STRUCTURE_ID } from './state/invariants.ts';
import type { MachineState } from './state/land-state.ts';
import type { InventoryLotState } from './state/storage-state.ts';
import type { FarmState } from './state/types.ts';

/** Lot fields carried across a haul that are not on the base lot type yet. */
type HauledGrainLot = InventoryLotState & {
  originStructureId?: string;
  buyerId?: string;
  dryingFeePaidCents?: number;
};

/** Published axle count used to turn a truck load into a per-axle weight. */
const GRAIN_TRUCK_AXLES = 3;

const RECORDED_HAUL_DISTANCE_KM: Readonly<Record<string, number>> = {
  elevator: 18,
  spot_elevator: 18,
  coop_contract: 28,
  processor: 42,
  feed_mill: 24,
  food_hub: 35,
  direct_csa: 12,
};

export function recordedHaulDistanceKmBasis(destination: string): number {
  return RECORDED_HAUL_DISTANCE_KM[destination] ?? 18;
}

/** Codes returned by the truck-specific haul load gate. */
export type HaulLoadGateCode =
  | 'OK'
  | 'NO_CAPABLE_EQUIPMENT'
  | 'PAYLOAD_EXCEEDED'
  | 'GVW_BREACH'
  | 'SPRING_FROST_AXLE_LIMIT';

/** Verdict of the truck-specific haul load gate, with its measured limits. */
export interface HaulLoadGateVerdict {
  readonly ok: boolean;
  readonly code: HaulLoadGateCode;
  readonly data: Readonly<Record<string, unknown>>;
}

/**
 * Gate a haul load against the bound truck's own catalog entry and the
 * published weight limits. Purpose: stop an arbitrary machine or an overloaded
 * load from consuming a truck slot before a work order exists. Owner: the
 * haul/logistics domain; payload, GVW and spring axle figures come from the
 * equipment catalog and calibrated constants, never from caller economics.
 * Sync: the axle count and bushel weight must match the freight and payload
 * math in `engine/elevator.ts` and the activation-time axle check.
 */
export function haulLoadGate(
  machine: MachineState | undefined,
  bushels: number,
  day: number,
  equipment?: EquipmentCatalog,
): HaulLoadGateVerdict {
  const machineId = machine?.machineId ?? '';
  if (equipment === undefined) {
    return { ok: true, code: 'OK', data: { machineId, bushels } };
  }
  const catalog =
    machine?.equipmentId === undefined
      ? undefined
      : equipment?.machines.find((entry) => entry.id === machine.equipmentId);
  if (catalog === undefined || !catalog.capabilities.includes('haul')) {
    return {
      ok: false,
      code: 'NO_CAPABLE_EQUIPMENT',
      data: { machineId, operation: 'haul' },
    };
  }
  const payloadTons = catalog.payload_tons ?? TRUCK_PAYLOAD_SHORT_TONS;
  const payloadBu = Math.floor(
    (payloadTons * POUNDS_PER_SHORT_TON) / DEFAULT_BUSHEL_WEIGHT_LB,
  );
  if (!Number.isFinite(bushels) || bushels > payloadBu + 1e-9) {
    return {
      ok: false,
      code: 'PAYLOAD_EXCEEDED',
      data: { machineId, bushels, capacityBu: payloadBu, payloadTons },
    };
  }
  const loadLb = bushels * DEFAULT_BUSHEL_WEIGHT_LB;
  if (loadLb > MACHINERY_LIMITS.grossVehicleWeightLb + 1e-9) {
    return {
      ok: false,
      code: 'GVW_BREACH',
      data: {
        machineId,
        bushels,
        grossVehicleWeightLb: MACHINERY_LIMITS.grossVehicleWeightLb,
        loadLb,
      },
    };
  }
  const month = calendarMonthForCropYearDay(day);
  const axleLimit = axleLimitLb(month);
  if (axleLimit !== null) {
    const perAxleLb = Math.ceil(loadLb / GRAIN_TRUCK_AXLES);
    if (perAxleLb > axleLimit) {
      return {
        ok: false,
        code: 'SPRING_FROST_AXLE_LIMIT',
        data: {
          machineId,
          bushels,
          month,
          axleLimitLb: axleLimit,
          perAxleLb,
        },
      };
    }
  }
  return {
    ok: true,
    code: 'OK',
    data: { machineId, bushels, capacityBu: payloadBu },
  };
}

// @lat: [[crop-operations#Crop operations#Hauling and storage]]
/**
 * Moves a grain lot into elevator storage, posting the handling fee.
 * Purpose: keep a completed haul settlement single-shot. The scheduler runs
 * haul completion through both the field-operation and crop-work-order hooks,
 * so the deterministic received-lot id is the persisted idempotency key.
 * Owner: the haul/settlement domain; no second fee, ticket or lot may mint for
 * the same order even when both completion paths fire in one tick.
 * Sync: the id suffix must match the received lot built below.
 */
export function applyHaulWorkOrder(
  state: FarmState,
  order: WorkOrderState,
  effectData: Extract<WorkOrderEffectData, { readonly kind: 'haul_grain' }>,
  completedClock: SimClock,
): FarmState {
  const receivedLotId = `L-${order.id}-ELEV`;
  if (state.inventory.some((lot) => lot.id === receivedLotId)) return state;
  const lotIndex = state.inventory.findIndex(
    (candidateLot) => candidateLot.id === effectData.lotId,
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
    id: receivedLotId,
    productId: lot.productId,
    quantity: effectData.bushels,
    unit: lot.unit,
    valueCents: takeValue,
    storageStructureId: ELEVATOR_RECEIVING_STRUCTURE_ID,
    ...(lot.moisturePct === undefined ? {} : { moisturePct: lot.moisturePct }),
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
          originStructureId: source.originStructureId ?? lot.storageStructureId,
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
