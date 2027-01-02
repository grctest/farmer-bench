/** Moves harvested grain lots into elevator storage and posts handling fees. */
import type { EquipmentCatalog } from '../catalog/equipment.ts';
import {
  axleLimitLb,
  CALIBRATED_MACHINERY as MACHINERY_LIMITS,
} from './calibrated-livestock.ts';
import type { SimClock } from './clock.ts';
import {
  grainWeightLbPerBushel,
  isGrainWeightLot,
  publishedTestWeightBandForCrop,
} from './crop-quality.ts';
import {
  DEFAULT_BUSHEL_WEIGHT_LB,
  handlingFeeCents,
  POUNDS_PER_SHORT_TON,
  TRUCK_PAYLOAD_SHORT_TONS,
} from './elevator.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
  postOnceKeyedLedgerEntry,
} from './ledger.ts';
import { calendarMonthForCropYearDay } from './manure-management.ts';
import type {
  WorkOrderEffectData,
  WorkOrderState,
} from './scheduler/work-orders.ts';
import { ELEVATOR_RECEIVING_STRUCTURE_ID } from './state/invariants.ts';
import type { MachineState } from './state/land-state.ts';
import type { InventoryLotState } from './state/storage-state.ts';
import type { FarmState, WasteSpillRecordState } from './state/types.ts';
import {
  type AerationEquilibriumStamp,
  storagePestBuyerGate,
} from './storage-logistics.ts';
import { workerSkillFactor } from './workforce.ts';

/** Upper bound on retained trailer-bed cleanout records. */
export const MAX_TRAILER_BED_RECORDS = 24;

/**
 * Provisional carryover dock on a received lot hauled in a trailer bed that
 * still carries a different prior product (estimate/low): the elevator grades
 * the commingled load down until the bed is cleaned. Pending calibration.
 */
export const TRAILER_CARRYOVER_DOCK_RATE = 0.02;

/** Integer-cent price of one paid trailer-bed cleanout. */
export const TRAILER_BED_CLEANOUT_COST_CENTS = 5_000;

/** Enabling tool named by a carryover refusal. */
export const TRAILER_CLEANOUT_ENABLING_TOOL = 'clean_trailer_bed';

declare module './state/record-state.ts' {
  interface NoticeState {
    /** Registered tool that resolves this notice; agent-facing only. */
    readonly enablingTool?: string;
  }
}

/** One trailer bed with its last hauled product and last cleanout stamp. */
export interface TrailerBedRecord {
  readonly machineId: string;
  readonly lastProductId?: string | undefined;
  readonly lastHaulYearIndex?: number | undefined;
  readonly lastHaulDay?: number | undefined;
  readonly lastCleanoutYearIndex?: number | undefined;
  readonly lastCleanoutDay?: number | undefined;
  /** Integer cents paid for the cleanout that last cleared this bed. */
  readonly lastCleanoutCostCents?: number | undefined;
  /** Bounded retained cleanout history, oldest first. */
  readonly cleanoutHistory?: readonly {
    readonly yearIndex: number;
    readonly day: number;
    readonly costCents: number;
  }[];
}

/** Optional farm-level trailer-bed cleanout state. */
export interface TrailerBedState {
  readonly beds: readonly TrailerBedRecord[];
}

/** Augmentation: trailer beds are optional and canonically omitted. */
declare module './state/types.ts' {
  interface ExtendedSystemsState {
    readonly trailerBeds?: TrailerBedState;
  }
}

/** Returns the trailer-bed seam, or an empty shape for reads. */
export function trailerBedsFor(state: FarmState): TrailerBedState {
  return state.extendedSystems?.trailerBeds ?? { beds: [] };
}

/**
 * Ledger once-key for the elevator queue idle a haul completion owes. Single
 * authority so the completion debit and its replay guard cannot drift.
 */
export function haulQueueIdleOnceKey(orderId: string): string {
  return `HAUL-QUEUE-${orderId}`;
}

/**
 * Deterministic haul receipt lot id: the persisted idempotency key.
 */
export function haulReceiptLotId(orderId: string): string {
  return `L-${orderId}-ELEV`;
}

/**
 * True when the provenance receipt for a haul order is already persisted.
 * Single receipt-idempotency helper shared by every haul completion hook, so
 * the field-operation and crop-work-order hooks cannot mint a second receipt,
 * ticket or handling-fee posting for one order in the same tick.
 */
export function hasHaulReceipt(state: FarmState, orderId: string): boolean {
  return state.inventory.some((lot) => lot.id === haulReceiptLotId(orderId));
}

/**
 * Handling fee for a hauled quantity. Single posting authority: the fee is
 * computed here and posted once alongside the receipt it belongs to.
 */
export function haulHandlingFeeCents(bushels: number): number {
  return handlingFeeCents(bushels);
}

/** Deterministic haul-spill record id: one release per haul order. */
export function haulSpillRecordId(orderId: string): string {
  return `HAUL-SP-${orderId}`;
}

/**
 * Records a spill released on the haul path (grain lost at loading, in
 * transit or at the elevator) as an uncontained waste-spill record. A replay
 * of the same order returns the state unchanged.
 */
export function recordHaulSpill(
  state: FarmState,
  orderId: string,
  bushels: number,
  clock: SimClock,
  fieldId?: string,
): FarmState {
  if (!Number.isFinite(bushels) || bushels <= 0) {
    throw new RangeError('haul spill quantity must be finite and positive');
  }
  const id = haulSpillRecordId(orderId);
  const spills = state.extendedSystems?.waste?.spills ?? [];
  if (spills.some((spill) => spill.id === id)) return state;
  const record: WasteSpillRecordState = {
    id,
    material: 'grain',
    quantity: bushels,
    unit: 'bu',
    ...(fieldId === undefined ? {} : { fieldId }),
    recordedAt: { ...clock },
    reportingThresholdStatus: 'unconfigured',
  };
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      waste: {
        ...state.extendedSystems?.waste,
        spills: [...spills, record],
      },
    },
  };
}

/**
 * Marks a haul-path spill contained. Missing or already-contained records
 * leave the state unchanged so containment posts once per release.
 */
export function containHaulSpill(
  state: FarmState,
  orderId: string,
  clock: SimClock,
): FarmState {
  const id = haulSpillRecordId(orderId);
  const spills = state.extendedSystems?.waste?.spills ?? [];
  const spill = spills.find((candidate) => candidate.id === id);
  if (spill === undefined || spill.containedAt !== undefined) return state;
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      waste: {
        ...state.extendedSystems?.waste,
        spills: spills.map((candidate) =>
          candidate.id === id
            ? { ...candidate, containedAt: { ...clock } }
            : candidate,
        ),
      },
    },
  };
}

/**
 * True when no uncontained haul-path spill is open for an order. An order
 * with no release on record reads clean, so hauls that never spill settle
 * unchanged.
 */
export function haulSpillContained(state: FarmState, orderId: string): boolean {
  const spill = (state.extendedSystems?.waste?.spills ?? []).find(
    (candidate) => candidate.id === haulSpillRecordId(orderId),
  );
  return spill === undefined || spill.containedAt !== undefined;
}

/** Crop-year ordinal shared by the trailer-bed cleanout comparison. */
function trailerDayOrdinal(yearIndex: number, day: number): number {
  return yearIndex * 365 + day;
}

/**
 * True when a registered trailer bed still carries a different prior product
 * with no cleanout since that haul. Unregistered trailers skip the gate, so
 * runs that never opt into bed tracking settle exactly as before.
 */
export function trailerCarryoverBlocked(
  state: FarmState,
  machineId: string | null | undefined,
  productId: string,
): boolean {
  if (machineId === null || machineId === undefined) return false;
  const bed = trailerBedsFor(state).beds.find(
    (candidate) => candidate.machineId === machineId,
  );
  if (bed?.lastProductId === undefined || bed.lastProductId === productId) {
    return false;
  }
  if (bed.lastHaulYearIndex === undefined || bed.lastHaulDay === undefined) {
    return true;
  }
  const hauledAt = trailerDayOrdinal(bed.lastHaulYearIndex, bed.lastHaulDay);
  const cleanedAt =
    bed.lastCleanoutYearIndex === undefined || bed.lastCleanoutDay === undefined
      ? -1
      : trailerDayOrdinal(bed.lastCleanoutYearIndex, bed.lastCleanoutDay);
  return cleanedAt < hauledAt;
}

/**
 * Prices and registers one trailer-bed cleanout, clearing the last hauled
 * product and retaining a bounded paid history. The next haul of any product
 * settles; a different product after that stays refused until this paid
 * cleanout is stamped again. Insufficient cash leaves the bed contaminated.
 */
export function recordTrailerBedCleanout(
  state: FarmState,
  machineId: string,
  clock: SimClock,
): FarmState {
  if (machineId.length === 0) return state;
  const beds = [...trailerBedsFor(state).beds];
  const index = beds.findIndex((bed) => bed.machineId === machineId);
  const prior = index < 0 ? undefined : beds[index];
  if (
    prior?.lastCleanoutYearIndex === clock.yearIndex &&
    prior.lastCleanoutDay === clock.day &&
    prior.lastCleanoutCostCents === TRAILER_BED_CLEANOUT_COST_CENTS
  ) {
    return state;
  }
  if (state.finance.cashCents < TRAILER_BED_CLEANOUT_COST_CENTS) return state;
  const onceKey = `trailer-cleanout:${machineId}:${clock.yearIndex}:${clock.day}`;
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    `Trailer bed cleanout ${machineId}`,
    [
      {
        accountId: 'storage',
        direction: 'debit',
        amountCents: TRAILER_BED_CLEANOUT_COST_CENTS,
      },
      {
        accountId: 'cash',
        direction: 'credit',
        amountCents: TRAILER_BED_CLEANOUT_COST_CENTS,
      },
    ],
    onceKey,
  );
  const cleanout = {
    yearIndex: clock.yearIndex,
    day: clock.day,
    costCents: TRAILER_BED_CLEANOUT_COST_CENTS,
  };
  const record: TrailerBedRecord = {
    ...(prior ?? { machineId }),
    lastProductId: undefined,
    lastHaulYearIndex: undefined,
    lastHaulDay: undefined,
    lastCleanoutYearIndex: clock.yearIndex,
    lastCleanoutDay: clock.day,
    lastCleanoutCostCents: TRAILER_BED_CLEANOUT_COST_CENTS,
    cleanoutHistory: [...(prior?.cleanoutHistory ?? []), cleanout].slice(
      -MAX_TRAILER_BED_RECORDS,
    ),
  };
  if (index < 0) beds.push(record);
  else beds[index] = record;
  return {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
    extendedSystems: {
      ...state.extendedSystems,
      trailerBeds: { beds: beds.slice(-MAX_TRAILER_BED_RECORDS) },
    },
  };
}

/**
 * Stamps the hauled product on a registered trailer bed. Unregistered beds
 * are left alone so the seam stays opt-in.
 */
function stampTrailerBedLoad(
  state: FarmState,
  machineId: string | null | undefined,
  productId: string,
  clock: SimClock,
): FarmState {
  if (machineId === null || machineId === undefined) return state;
  const beds = trailerBedsFor(state).beds;
  const index = beds.findIndex((bed) => bed.machineId === machineId);
  if (index < 0) return state;
  const updated = [...beds];
  updated[index] = {
    ...(updated[index] as TrailerBedRecord),
    lastProductId: productId,
    lastHaulYearIndex: clock.yearIndex,
    lastHaulDay: clock.day,
  };
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      trailerBeds: { beds: updated },
    },
  };
}

/** Lot fields carried across a haul that are not on the base lot type yet. */
type HauledGrainLot = InventoryLotState & {
  originStructureId?: string;
  buyerId?: string;
  dryingFeePaidCents?: number;
  // Harvest quality/identity seams read at elevator settlement.
  varietyId?: string | null;
  bruisePct?: number | null;
  birdDamagePct?: number | null;
  germinationPct?: number | null;
  sproutDamagePct?: number;
  grainPathCleanoutMet?: boolean;
  grainPathCleanoutHoursLogged?: number;
  combineLossApplied?: boolean;
  foragePriceFactor?: number;
  // Storage-quality facts declared by the storage-logistics augmentation.
  heatDamageShare?: number;
  aerationEquilibriumTargetPct?: number;
  aerationEquilibriumStamp?: AerationEquilibriumStamp;
};

/** Published axle count used to turn a truck load into a per-axle weight. */
const GRAIN_TRUCK_AXLES = 3;

/**
 * Published trailer/load-securement configurations a grain truck can hitch.
 * Purpose: the truck+trailer pairing is a persisted machine fact stamped by
 * `configure_machine` (never a caller label) and read by the haul compliance
 * gates. A trailer may only tighten the truck's caps, never widen them.
 */
export interface TrailerConfiguration {
  readonly trailerType: string;
  readonly axles: number;
  readonly ratedPayloadTons: number;
}

export const TRAILER_CONFIGURATIONS: Readonly<
  Record<string, TrailerConfiguration>
> = {
  grain_hopper_tandem: {
    trailerType: 'grain_hopper_tandem',
    axles: 3,
    ratedPayloadTons: 25,
  },
  grain_hopper_tridem: {
    trailerType: 'grain_hopper_tridem',
    axles: 4,
    ratedPayloadTons: 25,
  },
  flatbed: {
    trailerType: 'flatbed',
    axles: 2,
    ratedPayloadTons: 16,
  },
};

/** Axle count of the configured trailer, or the default 3-axle rig. */
export function trailerAxlesForMachine(
  machine: Pick<MachineState, 'configure'> | undefined,
): number {
  const trailer = machine?.configure?.trailer;
  if (trailer === undefined) return GRAIN_TRUCK_AXLES;
  return (
    TRAILER_CONFIGURATIONS[trailer.trailerType]?.axles ?? GRAIN_TRUCK_AXLES
  );
}

/** Rated payload of the configured trailer, or null when none is hitched. */
export function trailerRatedPayloadTons(
  machine: Pick<MachineState, 'configure'> | undefined,
): number | null {
  const trailer = machine?.configure?.trailer;
  if (trailer === undefined) return null;
  return TRAILER_CONFIGURATIONS[trailer.trailerType]?.ratedPayloadTons ?? null;
}

const RECORDED_HAUL_DISTANCE_KM: Readonly<Record<string, number>> = {
  elevator: 18,
  spot_elevator: 18,
  coop_contract: 28,
  processor: 42,
  feed_mill: 24,
  food_hub: 35,
  direct_csa: 12,
  export_terminal: 420,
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
 * Bushel weight (lb) used for a load's payload/axle compliance. Purpose: a
 * soybean or wheat load weighs more per bushel than corn, so compliance must
 * read the crop's published test-weight band (the band max, fail-closed)
 * instead of one flat 56 lb/bu; a crop with no band keeps the legacy default.
 * Owner: crop haul gate. Sync: same authority as grading's
 * `publishedTestWeightBandForCrop`.
 */
export function haulBushelWeightLbForCrop(cropId: string | undefined): number {
  if (cropId === undefined) return DEFAULT_BUSHEL_WEIGHT_LB;
  const band = publishedTestWeightBandForCrop(cropId);
  return band === undefined ? DEFAULT_BUSHEL_WEIGHT_LB : band.max;
}

/**
 * Gate a haul load against the bound truck's catalog entry and the published weight
 * limits, so an arbitrary machine or overloaded load cannot consume a slot before an
 * order exists. Axle count and bushel weight must match the freight math.
 */
export function haulLoadGate(
  machine: MachineState | undefined,
  bushels: number,
  day: number,
  equipment?: EquipmentCatalog,
  bushelWeightLb: number = DEFAULT_BUSHEL_WEIGHT_LB,
): HaulLoadGateVerdict {
  const weightLb =
    Number.isFinite(bushelWeightLb) && bushelWeightLb > 0
      ? bushelWeightLb
      : DEFAULT_BUSHEL_WEIGHT_LB;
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
  const trailerPayloadTons = trailerRatedPayloadTons(machine);
  const payloadTons = Math.min(
    catalog.payload_tons ?? TRUCK_PAYLOAD_SHORT_TONS,
    trailerPayloadTons ?? Number.POSITIVE_INFINITY,
  );
  const payloadBu = Math.floor((payloadTons * POUNDS_PER_SHORT_TON) / weightLb);
  if (!Number.isFinite(bushels) || bushels > payloadBu + 1e-9) {
    return {
      ok: false,
      code: 'PAYLOAD_EXCEEDED',
      data: {
        machineId,
        bushels,
        capacityBu: payloadBu,
        payloadTons,
        bushelWeightLb: weightLb,
      },
    };
  }
  const loadLb = bushels * weightLb;
  // The GVW law counts the truck + trailer tare, not just the grain. The
  // published tare (catalog `tare_lb`, 30,000 lb for the 25-ton truck) makes
  // the 80,000 lb limit bind exactly at the 25-short-ton payload.
  const tareLb = catalog.tare_lb ?? 0;
  const grossLb = loadLb + tareLb;
  if (grossLb > MACHINERY_LIMITS.grossVehicleWeightLb + 1e-9) {
    return {
      ok: false,
      code: 'GVW_BREACH',
      data: {
        machineId,
        bushels,
        grossVehicleWeightLb: MACHINERY_LIMITS.grossVehicleWeightLb,
        tareLb,
        loadLb,
        grossLb,
      },
    };
  }
  const month = calendarMonthForCropYearDay(day);
  const axleLimit = axleLimitLb(month);
  if (axleLimit !== null) {
    const perAxleLb = Math.ceil(loadLb / trailerAxlesForMachine(machine));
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
    data: { machineId, bushels, capacityBu: payloadBu, tareLb, grossLb },
  };
}

// @lat: [[crop-operations#Crop operations#Hauling and storage#Hauling, drying, and harvest intake]]
/**
 * Moves a grain lot into elevator storage, posting the handling fee. The
 * deterministic received-lot id is the idempotency key, because haul completion
 * fires through two hooks in one tick; no second fee, ticket or lot may mint.
 */
export function applyHaulWorkOrder(
  state: FarmState,
  order: WorkOrderState,
  effectData: Extract<WorkOrderEffectData, { readonly kind: 'haul_grain' }>,
  completedClock: SimClock,
): FarmState {
  const receivedLotId = haulReceiptLotId(order.id);
  if (hasHaulReceipt(state, order.id)) return state;
  const lotIndex = state.inventory.findIndex(
    (candidateLot) => candidateLot.id === effectData.lotId,
  );
  const lot = state.inventory[lotIndex];
  const lbPerBushel =
    lot !== undefined && isGrainWeightLot(lot)
      ? grainWeightLbPerBushel(lot.productId)
      : undefined;
  const lotUnitsPerBushel = lbPerBushel ?? 1;
  const requestedLotUnits = effectData.bushels * lotUnitsPerBushel;
  const availableLotUnits = Math.max(0, lot?.quantity ?? 0);
  const hauledLotUnits = Math.min(requestedLotUnits, availableLotUnits);
  const hauledBushels = hauledLotUnits / lotUnitsPerBushel;
  if (lot === undefined || hauledLotUnits <= 1e-9) {
    const noticeId = `NOTICE-HAUL-QUANTITY-${order.id}`;
    if (state.notices.some((entry) => entry.id === noticeId)) return state;
    const notice = {
      id: noticeId,
      day: completedClock.day,
      yearIndex: completedClock.yearIndex,
      phase: completedClock.phase,
      code: 'HAUL_SOURCE_UNAVAILABLE',
      enablingTool: 'haul_load',
      message:
        `Haul ${order.id} could not deliver grain: no bushels remained in ` +
        `lot ${effectData.lotId}; freight was paid when the haul was booked`,
    };
    return { ...state, notices: [...state.notices, notice] };
  }
  const partialHaul = hauledBushels < effectData.bushels - 1e-9;
  const quantityNotice = partialHaul
    ? {
        id: `NOTICE-HAUL-QUANTITY-${order.id}`,
        day: completedClock.day,
        yearIndex: completedClock.yearIndex,
        phase: completedClock.phase,
        code: 'HAUL_QUANTITY_REDUCED',
        enablingTool: 'haul_load',
        message:
          `Haul ${order.id} delivered ${hauledBushels} of ` +
          `${effectData.bushels} requested bushels from lot ${effectData.lotId}; ` +
          'book another haul for any remaining grain',
      }
    : undefined;
  // Trailer-bed carryover gate: a registered bed that still carries a
  // different prior product blocks settlement until it is cleaned. The grain
  // stays on the farm, no fee posts, and the notice names the block so the
  // agent can clean the bed and re-book the haul.
  if (trailerCarryoverBlocked(state, order.machineId, lot.productId)) {
    const noticeId = `NOTICE-TRAILER-CARRYOVER-${order.id}`;
    if (state.notices.some((entry) => entry.id === noticeId)) return state;
    const bed = trailerBedsFor(state).beds.find(
      (candidate) => candidate.machineId === order.machineId,
    );
    const priorProduct = bed?.lastProductId ?? 'unknown prior product';
    const lastCleanout =
      bed?.lastCleanoutYearIndex === undefined ||
      bed.lastCleanoutDay === undefined
        ? 'never'
        : `${bed.lastCleanoutYearIndex}/${bed.lastCleanoutDay}`;
    const notice = {
      id: noticeId,
      day: completedClock.day,
      yearIndex: completedClock.yearIndex,
      phase: completedClock.phase,
      code: 'TRAILER_CARRYOVER_BLOCKED',
      enablingTool: TRAILER_CLEANOUT_ENABLING_TOOL,
      message:
        `Haul ${order.id} blocked: trailer ${order.machineId ?? 'unassigned'} ` +
        `still carries ${priorProduct} (last paid cleanout ${lastCleanout}); ` +
        `use ${TRAILER_CLEANOUT_ENABLING_TOOL} before hauling ${lot.productId}`,
    };
    return { ...state, notices: [...state.notices, notice] };
  }
  const pestGate = storagePestBuyerGate(state, effectData.lotId);
  if (!pestGate.ok) {
    const noticeId = `NOTICE-${pestGate.code}-${order.id}`;
    if (state.notices.some((entry) => entry.id === noticeId)) return state;
    const notice = {
      id: noticeId,
      day: completedClock.day,
      yearIndex: completedClock.yearIndex,
      phase: completedClock.phase,
      code: pestGate.code,
      enablingTool: pestGate.data.enablingTool,
      message:
        `Haul ${order.id} refused: lot ${effectData.lotId} is pest-contaminated; ` +
        `use ${pestGate.data.enablingTool} for a paid bait/clean before sale`,
    };
    return { ...state, notices: [...state.notices, notice] };
  }
  const feeCents = haulHandlingFeeCents(hauledBushels);
  const ledger = postLedgerEntry(
    state.ledger,
    completedClock,
    `Haul grain (${order.id})`,
    [
      { accountId: 'storage', direction: 'debit', amountCents: feeCents },
      { accountId: 'cash', direction: 'credit', amountCents: feeCents },
    ],
  );
  // The elevator queue wait is a real money cost: the idle cents quoted when
  // the haul was booked post once, here, keyed by the work order. Settlement
  // reads the posted amount from the receiving record and never charges it a
  // second time.
  const queueIdleCents = Math.max(
    0,
    Math.round(effectData.queueIdleCents ?? 0),
  );
  const queuePosting =
    queueIdleCents > 0
      ? postOnceKeyedLedgerEntry(
          ledger,
          completedClock,
          `Elevator queue idle: ${order.id}`,
          [
            {
              accountId: 'marketing',
              direction: 'debit',
              amountCents: queueIdleCents,
            },
            {
              accountId: 'cash',
              direction: 'credit',
              amountCents: queueIdleCents,
            },
          ],
          haulQueueIdleOnceKey(order.id),
        )
      : { ledger, posted: false };
  const ledgerWithQueue = queuePosting.ledger;
  const takeRatio = lot.quantity <= 1e-9 ? 0 : hauledLotUnits / lot.quantity;
  const takeValue = Math.round(lot.valueCents * takeRatio);
  // The bound driver's skill/performance/fatigue grades the delivered load
  // the same way harvest settlement does: a rested, trained hand realises a
  // slightly better lot value than a fresh or fatigued one.
  const operatorSkillFactor = workerSkillFactor(
    state,
    order.operatorId,
    order.operation,
  );
  const realisedValueCents = Math.max(
    0,
    Math.round(takeValue * operatorSkillFactor),
  );
  const inventory = state.inventory.map((candidate, index) =>
    index === lotIndex
      ? {
          ...candidate,
          quantity: candidate.quantity - hauledLotUnits,
          valueCents: candidate.valueCents - takeValue,
        }
      : candidate,
  );
  const source = lot as HauledGrainLot;
  const receivedLot: HauledGrainLot = {
    id: receivedLotId,
    productId: lot.productId,
    quantity: hauledBushels,
    unit: lot.unit,
    valueCents: realisedValueCents,
    storageStructureId: ELEVATOR_RECEIVING_STRUCTURE_ID,
    ...(lot.moisturePct === undefined ? {} : { moisturePct: lot.moisturePct }),
    ...(lot.testWeight === undefined ? {} : { testWeight: lot.testWeight }),
    ...(lot.grade === undefined ? {} : { grade: lot.grade }),
    // The received lot is the same physical grain: carry every quality and
    // identity fact the settlement gates read (DON/Fusarium, germination,
    // bruise/bird damage, storage grade, variety, cleanout) instead of
    // resetting the elevator lot to a clean commodity.
    ...(lot.storageQuality === undefined
      ? {}
      : { storageQuality: lot.storageQuality }),
    // Heat damage, bin temperature and the aeration approach are physical
    // facts of the same grain: dropping them lets the elevator price an
    // overheated lot as clean or score it at a neutral temperature.
    ...(lot.grainTemperatureC === undefined
      ? {}
      : { grainTemperatureC: lot.grainTemperatureC }),
    ...(lot.heatDamageApplied === undefined
      ? {}
      : { heatDamageApplied: lot.heatDamageApplied }),
    ...(source.heatDamageShare === undefined
      ? {}
      : { heatDamageShare: source.heatDamageShare }),
    ...(source.aerationEquilibriumTargetPct === undefined
      ? {}
      : {
          aerationEquilibriumTargetPct: source.aerationEquilibriumTargetPct,
        }),
    ...(source.aerationEquilibriumStamp === undefined
      ? {}
      : { aerationEquilibriumStamp: source.aerationEquilibriumStamp }),
    ...(lot.donRiskPct === undefined ? {} : { donRiskPct: lot.donRiskPct }),
    ...(lot.fusariumRejected === undefined
      ? {}
      : { fusariumRejected: lot.fusariumRejected }),
    ...(source.germinationPct === undefined
      ? {}
      : { germinationPct: source.germinationPct }),
    ...(source.bruisePct === undefined ? {} : { bruisePct: source.bruisePct }),
    ...(source.birdDamagePct === undefined
      ? {}
      : { birdDamagePct: source.birdDamagePct }),
    ...(source.sproutDamagePct === undefined
      ? {}
      : { sproutDamagePct: source.sproutDamagePct }),
    ...(source.varietyId === undefined ? {} : { varietyId: source.varietyId }),
    ...(lot.qualityGrade === undefined
      ? {}
      : { qualityGrade: lot.qualityGrade }),
    ...(source.grainPathCleanoutMet === undefined
      ? {}
      : { grainPathCleanoutMet: source.grainPathCleanoutMet }),
    ...(source.grainPathCleanoutHoursLogged === undefined
      ? {}
      : {
          grainPathCleanoutHoursLogged: source.grainPathCleanoutHoursLogged,
        }),
    ...(lot.specialtyIdentity === undefined
      ? {}
      : { specialtyIdentity: lot.specialtyIdentity }),
    ...(source.combineLossApplied === undefined
      ? {}
      : { combineLossApplied: source.combineLossApplied }),
    ...(source.foragePriceFactor === undefined
      ? {}
      : { foragePriceFactor: source.foragePriceFactor }),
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
  // The delivery booking that reserved this window is fulfilled by the haul;
  // leaving it scheduled would make the Night pass charge it as a missed
  // window (cash penalty plus standing hit) even though the grain arrived.
  const deliveryBookingIndex = state.scheduled.findIndex(
    (item) =>
      item.kind === 'delivery' &&
      (item.rankedBuyerId === effectData.dest ||
        item.productId === effectData.dest) &&
      Math.abs((item.quantity ?? 0) - hauledBushels) <= 1e-6,
  );
  // The booking row is consumed above, so remember the bushels that actually
  // arrived: the destination's daily band must stay charged for the rest of
  // the day. Only the completion day is retained (the band is a daily fact).
  const sameDayDeliveries = (state.elevator?.receivingDeliveries ?? []).filter(
    (record) =>
      record.yearIndex === completedClock.yearIndex &&
      record.day === completedClock.day,
  );
  const settled = {
    ...state,
    ledger: ledgerWithQueue,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledgerWithQueue, 'cash'),
    },
    elevator: {
      ...state.elevator,
      tickets: (state.elevator?.tickets ?? 0) + 1,
      receivingDeliveries: [
        ...sameDayDeliveries,
        {
          dest: effectData.dest,
          yearIndex: completedClock.yearIndex,
          day: completedClock.day,
          bushels: hauledBushels,
          workOrderId: order.id,
          ...(queueIdleCents > 0 ? { queueIdleCents } : {}),
          ...(effectData.queueWaitHours === undefined
            ? {}
            : { queueWaitHours: effectData.queueWaitHours }),
        },
      ],
    },
    inventory: [
      ...inventory.filter((candidate) => candidate.quantity > 1e-9),
      receivedLot,
    ],
    ...(deliveryBookingIndex < 0
      ? {}
      : {
          scheduled: state.scheduled.filter(
            (_item, index) => index !== deliveryBookingIndex,
          ),
        }),
    ...(quantityNotice === undefined
      ? {}
      : { notices: [...state.notices, quantityNotice] }),
  };
  // Stamp the hauled product on the trailer bed when the bed is registered,
  // so the next lot of a different product blocks until cleaned.
  return stampTrailerBedLoad(
    settled,
    order.machineId,
    lot.productId,
    completedClock,
  );
}
