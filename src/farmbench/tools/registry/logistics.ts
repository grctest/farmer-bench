/** Defines agent tools for transporting, storing, and moving farm inventory. */

import receivingBands from '../../catalog/data/grain-handling/receiving.json' with {
  type: 'json',
};
import {
  buyerStandingBlock,
  getBuyerStanding,
  recordBuyerSale,
  standingKeyForBuyer,
} from '../../engine/buyer-standing.ts';
import {
  activeCertifications,
  resolveCertificationSale,
} from '../../engine/certifications.ts';
import {
  COOP_PREMIUM_MIN_NEIGHBOUR_STANDING,
  findNeighbour,
} from '../../engine/community.ts';
import {
  competitorQueueBuForAbsoluteDay,
  isSharedElevatorReceivingKey,
} from '../../engine/competitor-arena.ts';
import { recordViolation } from '../../engine/compliance.ts';
import { COOP_DELIVERY_BUYER_ID } from '../../engine/coop.ts';
import { coopMembershipActive } from '../../engine/coop-system.ts';
import {
  haulBushelWeightLbForCrop,
  haulLoadGate,
  haulReceiptLotId,
} from '../../engine/crop-haul.ts';
import {
  grainGradeAfterDrying,
  grainMoistureBandsForCrop,
  grainWeightLbPerBushel,
  isGrainWeightLot,
} from '../../engine/crop-quality.ts';
import { directCapacityRemaining } from '../../engine/direct-channels.ts';
import { claimNoticeMet } from '../../engine/non-crop-insurance.ts';
import {
  aidAcreageCeilingFor,
  aidEvidenceForKind,
  aidFilingFor,
  aidRequiredDocuments,
  DISASTER_AID_DOCUMENT_IDS,
  DISASTER_AID_KINDS,
  DISASTER_AID_NOTICE_DAYS,
  type DisasterAidKind,
  disasterEventActiveOnDay,
  farmAcreageForAid,
  REQUIRED_AID_DOCUMENTS,
  recordAidFiling,
} from '../../engine/disaster-aid.ts';
import {
  binMoistureSpreadPts,
  MYCOTOXIN_RISK_COEFFICIENT,
  mycotoxinRiskContextForLot,
  mycotoxinRiskIndex,
  SAMPLE_GRADE_MYCOTOXIN_THRESHOLD,
  settlementGradeForLot,
} from '../../engine/drying.ts';
import {
  assertLotSaleable,
  BIN_GRADE_LADDER,
  binMixingDockageCents,
  buildSettlementTicket,
  crackedGrainDockageCents,
  destinationRealizedPriceCents,
  ELEVATOR_HANDLING_CENTS_PER_BU,
  ELEVATOR_OPERATING_HOURS_PER_DAY,
  type ElevatorBuyerOffer,
  type ElevatorBuyerTerms,
  elevatorBuyerAlternatives,
  elevatorSettlementTicketId,
  freightCostCents,
  INSPECTION_DEFECT_DOCKAGE_SHARE,
  inspectionDefectReveal,
  PROVISIONAL_ELEVATOR_DISTANCE_KM,
  PROVISIONAL_FREIGHT_CENTS_PER_KM,
  persistElevatorSettlement,
  type SettlementTicketInput,
  settlementCashReconciliation,
  ticketGradeDiscountCents,
  truckLoadsForBushels,
  unifiedElevatorQueueBu,
  unifiedQueueIdleCostCents,
} from '../../engine/elevator.ts';
import { lotBinTemperatureC } from '../../engine/food-safety.ts';
import {
  POUNDS_PER_SHORT_TON,
  TRUCK_PAYLOAD_SHORT_TONS,
} from '../../engine/freight.ts';
import {
  FIELD_DRYDOWN_FORECAST_DAYS,
  moistureSettlementPreview,
} from '../../engine/harvest.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import { lienSaleStatusForLot } from '../../engine/lender.ts';
import {
  cropShareReservedQuantity,
  hasOpenBuyerContract,
  haulReservedQuantity,
  lotQualityPricingInputs,
  maltingBarleyPriceAdjustment,
  qualityAdjustedPriceCents,
  settledLotPriceCents,
  wetLotSettlementAdjustment,
  withSaleRefusalPersisted,
} from '../../engine/market-sale-paths.ts';
import {
  deliveryEnforcementEnabled,
  nextMonotonicSequence,
} from '../../engine/market-system.ts';
import {
  createMarketState,
  marketCrop,
  marketPrice,
  sellSpotLot,
} from '../../engine/markets.ts';
import {
  maltingBarleySettlementCents,
  signedSpecialtyContractsFor,
  specialtyGateEnablingTool,
  specialtyIdentityFailures,
  specialtyIdentityGates,
  specialtyProgrammeTerms,
} from '../../engine/specialty-contracts.ts';
import { deriveIdentityRecord } from '../../engine/specialty-identity.ts';
import type { MachineState } from '../../engine/state/land-state.ts';
import type { FarmState } from '../../engine/state/types.ts';
import {
  gradedLotPriceCentsPerUnit,
  gradedLotSettlementBlock,
  isGradedLotId,
} from '../../engine/value-added-processing.ts';
import {
  asRecord,
  callerAttestationIgnoredArgs,
  numberArg,
  type OrderedToolDefinition,
  stringArg,
  stringArgAny,
  type ToolInvocationContext,
  type ToolInvocationResult,
} from '../registry-types.ts';
import {
  activateOperationWorkOrder,
  createOperationWorkOrder,
} from '../registry-work-orders.ts';
import { lotSettlementGuard } from '../settlement-guard.ts';
import { certificationDefinitionsFor } from './certification.ts';

/** Midpoint of a published catalog grain-handling band (never a caller mark). */
function catalogRangeMidpoint(
  range: { readonly min: number; readonly max: number } | null | undefined,
): number | null {
  return range === null || range === undefined
    ? null
    : (range.min + range.max) / 2;
}

// @lat: [[marketing-channels#Marketing channels#Elevator and freight]]
/** Provisional daily receiving capacity (bu/day) per elevator destination. */
export const ELEVATOR_DAILY_BU_CAP = 5000;

/**
 * Published receiving capacity (bu/day) per ranked buyer. Purpose: the second
 * truck must be able to reach a receiver with free capacity instead of merely
 * re-ordering one shared elevator queue. Owner: the logistics receiving
 * domain. Sync: each key matches `canonicalDeliveryDest`; the bands are
 * provisional and are disclosed in `get_elevator_matrix` as remaining capacity.
 */
const BUYER_RECEIVING_CAPACITY_BU: Readonly<Record<string, number>> =
  Object.fromEntries(
    receivingBands.receiving.map((band) => [
      band.receiving_key,
      band.capacity_bu_per_day,
    ]),
  );

/**
 * Capacity for one receiving key, cross-checked against the grain-handling catalog:
 * an unknown destination falls back to the published elevator slot. The same value
 * feeds the booking gate and the matrix readout.
 */
export function receivingCapacityBu(
  catalog: ToolInvocationContext['catalog'] | undefined,
  dest: string,
): number {
  const catalogBand = catalog?.grainHandling.receiving?.receiving.find(
    (band) => band.receiving_key === dest,
  )?.capacity_bu_per_day;
  if (catalogBand !== undefined) return catalogBand;
  const published = BUYER_RECEIVING_CAPACITY_BU[dest];
  if (published !== undefined && catalog?.grainHandling.profiles.length) {
    return published;
  }
  return published ?? ELEVATOR_DAILY_BU_CAP;
}

/**
 * Published unloading rate for one receiving key (bu/hour). Purpose: the
 * booking gate, the ranked matrix and settlement throughput all read the same
 * per-buyer daily capacity, so a destination can never be booked above the
 * daily volume the queue throughput will actually accept.
 * Owner: logistics receiving domain. Sync: `receivingCapacityBu` divided by
 * `ELEVATOR_OPERATING_HOURS_PER_DAY`.
 */
export function receivingUnloadingRateBuPerHour(
  catalog: ToolInvocationContext['catalog'] | undefined,
  dest: string,
): number {
  return (
    receivingCapacityBu(catalog, canonicalDeliveryDest(dest)) /
    ELEVATOR_OPERATING_HOURS_PER_DAY
  );
}

/**
 * Remaining receiving capacity for a ranked buyer on the current day.
 * Purpose: lets the matrix show which buyers still have room before a truck
 * is booked, using that buyer's own key and capacity. Owner: the logistics
 * receiving domain. Sync: must read the same day/year and canonical key as
 * `bookedDeliveryBu` and the booking capacity checks.
 */
export function remainingReceivingBu(
  state: Parameters<typeof bookedDeliveryBu>[0],
  dest: string,
  catalog?: ToolInvocationContext['catalog'],
): number {
  // Same four charges as the booking gate (`schedule_delivery` /
  // `scheduleHaulBooking`): capacity - farm bookings - NPC arena queue -
  // bushels already received today.
  return Math.max(
    0,
    receivingCapacityBu(catalog, dest) -
      bookedDeliveryBu(
        state,
        canonicalDeliveryDest(dest),
        state.clock.day,
        state.clock.yearIndex,
      ) -
      competitorQueueBuForDay(state, state.clock.day, dest) -
      receivedReceivingBu(state, dest, state.clock.day, state.clock.yearIndex),
  );
}

/**
 * Per-receiver capacity readout for the elevator matrix.
 * Purpose: an agent with two trucks can see which receiving key still has room
 * instead of inferring it from a single shared queue. Owner: logistics; the
 * same keys feed `bookedDeliveryBu` and the booking capacity checks.
 */
export function receivingDestinationCapacities(
  state: Parameters<typeof bookedDeliveryBu>[0],
  catalog?: ToolInvocationContext['catalog'],
): readonly {
  readonly dest: string;
  readonly capacityBu: number;
  readonly remainingBu: number;
  /** Published provenance of the receiving bands (provisional estimate). */
  readonly provenance?: string;
}[] {
  const provenance = catalog?.grainHandling.receiving?.provenance;
  return Object.entries(BUYER_RECEIVING_CAPACITY_BU).map(([dest]) => ({
    dest,
    capacityBu: receivingCapacityBu(catalog, dest),
    remainingBu: remainingReceivingBu(state, dest, catalog),
    ...(provenance === undefined ? {} : { provenance }),
  }));
}

/** Provisional elevator handling fee (cents/bu); re-exported for the published tool surface. */
export { ELEVATOR_HANDLING_CENTS_PER_BU };

/** Provisional one-way distances for buyer destinations. */
const HAUL_DISTANCE_KM: Readonly<Record<string, number>> = {
  elevator: PROVISIONAL_ELEVATOR_DISTANCE_KM,
  spot_elevator: PROVISIONAL_ELEVATOR_DISTANCE_KM,
  coop_contract: 28,
  processor: 42,
  feed_mill: 24,
  food_hub: 35,
  direct_csa: 12,
  // Outside the 150-mile farm CDL exemption (≈261 mi), matching the engine
  // destination table so freight, fuel and the regulatory gate agree.
  export_terminal: 420,
};

/**
 * Distance used for a haul; unknown destinations get the elevator distance.
 * A co-op delivery reads the seeded neighbour's own catalog distance so the
 * 4.2 km co-op cannot silently inherit the generic buyer's 28 km leg.
 */
export function haulDistanceKm(
  dest: string,
  state?: Parameters<typeof findNeighbour>[0],
): number {
  if (dest === 'coop_contract') {
    const distance = findNeighbour(state ?? {}, 'neighbour-coop')?.distanceKm;
    if (
      typeof distance === 'number' &&
      Number.isFinite(distance) &&
      distance > 0
    ) {
      return distance;
    }
  }
  return HAUL_DISTANCE_KM[dest] ?? PROVISIONAL_ELEVATOR_DISTANCE_KM;
}

/**
 * Canonical receiving key per ranked buyer, so distinct receiving bands get their
 * own booking queue; the buyer id stays authoritative for premium at settlement.
 */
const CANONICAL_DELIVERY_DEST: Readonly<Record<string, string>> =
  Object.fromEntries(
    receivingBands.receiving.map((band) => [band.buyer_id, band.receiving_key]),
  );

/** Maps a ranked buyer id to its physical receiving key for bookings. */
export function canonicalDeliveryDest(dest: string): string {
  return CANONICAL_DELIVERY_DEST[dest] ?? dest;
}

/** Catalog receiving slots for a destination (the shared elevator by default). */
export function deliverySlotsForDest(
  catalog: ToolInvocationContext['catalog'] | undefined,
  dest: string,
): readonly string[] {
  const canonical = canonicalDeliveryDest(dest);
  const channelId =
    canonical === 'elevator' || canonical.length === 0
      ? 'spot_elevator'
      : canonical;
  const channels = catalog?.markets.channels ?? [];
  const channel =
    channels.find((candidate) => candidate.id === channelId) ??
    channels.find((candidate) => candidate.id === 'spot_elevator');
  return channel?.delivery_slots ?? [];
}

/** Maps a clock phase to the catalog delivery slot it represents. */
export function phaseDeliverySlot(phase: string): string {
  if (phase === 'M' || phase === 'morning') return 'morning';
  if (phase === 'A' || phase === 'afternoon') return 'afternoon';
  if (phase === 'E' || phase === 'evening') return 'evening';
  return 'night';
}

/** True when the current phase falls inside the destination's receiving slots. */
export function deliveryWithinHours(
  phase: string,
  slots: readonly string[],
): boolean {
  return slots.length === 0 || slots.includes(phaseDeliverySlot(phase));
}

/**
 * Escalate-only enforcement: an explicit `false` cannot silently disable a
 * run-level delivery mandate; `true` enables it everywhere it is honoured.
 */
export function effectiveDeliveryEnforcement(
  state: Parameters<typeof createOperationWorkOrder>[0],
  rawOverride?: unknown,
): boolean {
  const override = rawOverride === true ? true : undefined;
  return deliveryEnforcementEnabled(state, override);
}

/** Receiving keys served by the one shared NPC elevator arena. */

/** Competitor arena bookings occupying the shared receiving day (in bushels). */
/** Delivery destinations that have a published delivery channel. */
function deliverableDestinationIds(
  context: ToolInvocationContext | undefined,
): string[] {
  const ids = new Set<string>(['elevator']);
  for (const channel of context?.catalog?.markets.channels ?? []) {
    const slots = channel.delivery_slots ?? [];
    // Direct buyers publish their own receiving slots (florist morning,
    // flower_cull afternoon); a channel without slots has no delivery window.
    if (slots.length === 0) continue;
    ids.add(canonicalDeliveryDest(channel.id));
  }
  return [...ids].sort();
}

export function competitorQueueBuForDay(
  state: Parameters<typeof createOperationWorkOrder>[0],
  day: number,
  dest?: string,
): number {
  // The arena models one shared elevator: its queue belongs to that receiving
  // band, never to a processor/co-op/feed-mill/CSA band that has its own
  // buyer and capacity.
  if (
    dest !== undefined &&
    !isSharedElevatorReceivingKey(canonicalDeliveryDest(dest))
  ) {
    return 0;
  }
  // NPC occupancy is a calendar fact, not a property of the rolling seven-day
  // slot projection: a booking for day+10 must see the same queue as the day
  // itself, so read the competitor roster for the absolute day (NP-04).
  const roster = state.competitors?.competitors ?? [];
  if (roster.length > 0) {
    const absoluteDay = (state.clock?.yearIndex ?? 0) * 365 + (day - 1);
    return competitorQueueBuForAbsoluteDay(state.competitors, absoluteDay);
  }
  // Legacy/synthetic states without the published roster: fall back to the
  // slot projection they carry.
  return (state.competitors?.elevatorSlots ?? [])
    .filter((slot) => slot.day === day)
    .reduce((total, slot) => total + Math.max(0, slot.bookedUnits), 0);
}

/**
 * Mirrors a confirmed farm delivery onto the shared elevator slot.
 * Purpose: the slot report shows farm reservations beside NPC occupancy and
 * keeps them across the daily refresh, instead of a bookkeeping store the
 * agent cannot see. Owner: logistics booking. Sync: the slot id and capacity
 * must match `competitor-arena.ts#elevatorSlots`.
 */
function withFarmSlotReservation(
  state: FarmState,
  day: number,
  yearIndex: number,
  bushels: number,
  dest?: string,
): FarmState {
  const arena = state.competitors;
  if (arena?.elevatorSlots === undefined) return state;
  // Only the shared elevator arena carries slots: a processor, co-op or
  // direct-channel booking must not be stamped onto the elevator queue.
  if (
    dest !== undefined &&
    !isSharedElevatorReceivingKey(canonicalDeliveryDest(dest))
  ) {
    return state;
  }
  const slotId = `SLOT-${yearIndex}-${String(day).padStart(3, '0')}`;
  const slots = arena.elevatorSlots.map((slot) =>
    slot.id === slotId
      ? {
          ...slot,
          farmBookedUnits: Math.min(
            Math.max(0, slot.capacityUnits - slot.bookedUnits),
            (slot.farmBookedUnits ?? 0) + bushels,
          ),
        }
      : slot,
  );
  return { ...state, competitors: { ...arena, elevatorSlots: slots } };
}

/** Engine-owned basis/premium inputs, never supplied by a sale caller. */
export function engineBuyerTermsOverrides(
  state: Parameters<typeof createOperationWorkOrder>[0],
): Readonly<
  Record<
    string,
    {
      readonly basisCentsPerBu?: number;
      readonly premiumCentsPerBu?: number;
      readonly moistureDiscountCentsPerPoint?: number;
    }
  >
> {
  const extended = state.extendedSystems as Record<string, unknown> | undefined;
  const paths =
    extended !== undefined && typeof extended === 'object'
      ? (extended['marketSalePaths'] as Record<string, unknown> | undefined)
      : undefined;
  const terms = paths?.['buyerTermsOverrides'];
  return terms !== null && typeof terms === 'object' && terms !== undefined
    ? (terms as ReturnType<typeof engineBuyerTermsOverrides>)
    : {};
}

/**
 * Channel premium rate that is actually payable at this outlet. Purpose: the
 * co-op's trusted-member premium is gated on a live membership and the shared
 * buyer standing the delivery itself checks, so the buyer comparison a haul
 * decision is made on cannot promise a premium the sale refuses. Owner:
 * tools/registry/logistics. Sync: `deliver_to_coop` premium gate.
 */
export function buyerChannelPremiumPct(
  state: Parameters<typeof createOperationWorkOrder>[0],
  channel: { readonly id: string; readonly price_premium_pct?: number },
): number {
  const declared =
    typeof channel.price_premium_pct === 'number'
      ? channel.price_premium_pct
      : 0;
  if (channel.id !== COOP_DELIVERY_BUYER_ID) return declared;
  if (!coopMembershipActive(state)) return 0;
  return getBuyerStanding(state, COOP_DELIVERY_BUYER_ID).score >=
    COOP_PREMIUM_MIN_NEIGHBOUR_STANDING
    ? declared
    : 0;
}

/**
 * Why a channel's published premium is withheld on this farm, or undefined
 * when the channel pays it. Purpose: the buyer row explains a zero premium
 * instead of silently omitting it. Owner: tools/registry/logistics.
 */
export function premiumGateReason(
  state: Parameters<typeof createOperationWorkOrder>[0],
  channel: { readonly id: string; readonly price_premium_pct?: number },
): string | undefined {
  if (channel.id !== COOP_DELIVERY_BUYER_ID) return undefined;
  if (typeof channel.price_premium_pct !== 'number') return undefined;
  if (!coopMembershipActive(state)) {
    return 'an active co-op membership is required for the trusted-member premium';
  }
  return getBuyerStanding(state, COOP_DELIVERY_BUYER_ID).score >=
    COOP_PREMIUM_MIN_NEIGHBOUR_STANDING
    ? undefined
    : 'co-op buyer standing is below the trusted-member band (65)';
}

/** Published basis adjustment per standing point over the neutral 70 score. */
export const BUYER_BASIS_CENTS_PER_STANDING_POINT = 2;

/**
 * Derives basis and premium from engine state and the live catalog. Standing
 * moves basis; the catalog channel's headline premium moves premium. These are
 * inputs to haul ranking, never caller-supplied settlement marks.
 */
export function deriveBuyerTerms(
  state: Parameters<typeof createOperationWorkOrder>[0],
  context: ToolInvocationContext | undefined,
  priceCentsPerBu: number,
): ReturnType<typeof engineBuyerTermsOverrides> {
  const standing =
    state.extendedSystems?.marketSalePaths?.counterpartyStanding ?? {};
  const derived: Record<
    string,
    { basisCentsPerBu?: number; premiumCentsPerBu?: number }
  > = {};
  for (const channel of context?.catalog?.markets.channels ?? []) {
    const standingKey = standingKeyForBuyer(
      state as Parameters<typeof standingKeyForBuyer>[0],
      channel.id,
    );
    const rawScore = standing[standingKey] ?? standing[channel.id];
    const score =
      typeof rawScore === 'number' && Number.isFinite(rawScore)
        ? rawScore
        : undefined;
    const basis =
      (typeof channel.basis_cents_per_bu === 'number' &&
      Number.isFinite(channel.basis_cents_per_bu)
        ? Math.round(channel.basis_cents_per_bu)
        : 0) +
      (score !== undefined
        ? Math.round((score - 70) * BUYER_BASIS_CENTS_PER_STANDING_POINT)
        : 0);
    const premiumPct = buyerChannelPremiumPct(
      state as Parameters<typeof createOperationWorkOrder>[0],
      channel,
    );
    const premium = Math.round((priceCentsPerBu * premiumPct) / 100);
    if (basis === 0 && premium === 0) continue;
    derived[channel.id] = {
      ...(basis === 0 ? {} : { basisCentsPerBu: basis }),
      ...(premium === 0 ? {} : { premiumCentsPerBu: premium }),
    };
  }
  return derived;
}

/** True when a premium/direct channel's certification and daily capacity gates pass. */
function premiumChannelEligible(
  state: Parameters<typeof createOperationWorkOrder>[0],
  context: ToolInvocationContext | undefined,
  channel: NonNullable<
    ToolInvocationContext['catalog']
  >['markets']['channels'][number],
  crop: string,
  quantityBu: number,
): boolean {
  if (channel.channel_type !== 'direct') return true;
  if (channel.requires_certification !== undefined) {
    const active = activeCertifications(
      state.extendedSystems?.certifications,
      certificationDefinitionsFor(context),
      state.clock,
    );
    if (
      !active.some(
        ({ definition }) => definition.id === channel.requires_certification,
      )
    ) {
      return false;
    }
  }
  const capacity = channel.daily_capacity_units;
  if (capacity !== undefined) {
    const prior = state.extendedSystems?.marketSalePaths;
    const sameDay =
      prior?.directSalesDay === state.clock.day &&
      prior?.directSalesYearIndex === state.clock.yearIndex;
    const directSales = sameDay ? (prior?.directSales ?? {}) : {};
    // The direct-sale writer keys each bucket `${channel}:${crop}:${unit}` and
    // appends the day, so read the channel's whole day by prefix instead of a
    // legacy crop-only key that never matched.
    const channelPrefix = `${channel.id}:`;
    const soldToday = Object.entries(directSales)
      .filter(([key]) => key.startsWith(channelPrefix))
      .reduce(
        (total, [, value]) => total + (typeof value === 'number' ? value : 0),
        0,
      );
    if (directCapacityRemaining(capacity, soldToday) < quantityBu - 1e-9) {
      return false;
    }
  }
  return true;
}

/**
 * Builds comparable buyer terms from the market catalog and booking queues, then
 * ranks them, so haul destination choice is a net-revenue decision. Premiums ride
 * the catalog channel; basis and moisture discounts ride per-buyer overrides.
 */
/**
 * Maximum moisture spread (percentage points, rounded to 0.1) between a lot
 * and its co-located bin mates. Provenance is the shared origin/storage
 * structure; the spread drives both `binGradeAfterMixing` and
 * `binMixingDockageCents` on the settle and matrix paths alike. The authority
 * lives in drying so every outlet reads the same spread.
 */

export function rankHaulDestinations(
  state: Parameters<typeof createOperationWorkOrder>[0],
  context: ToolInvocationContext | undefined,
  crop: string,
  quantityBu: number,
  moisturePct = 15,
  overrides?: Readonly<
    Record<
      string,
      {
        readonly basisCentsPerBu?: number;
        readonly premiumCentsPerBu?: number;
        readonly moistureDiscountCentsPerPoint?: number;
      }
    >
  >,
  grade?: string,
  includeDirect = true,
  ignoreReceivingCapacity = false,
): readonly ElevatorBuyerOffer[] {
  const market = state.market ?? createMarketState();
  // A pounds-denominated grain/oilseed crop quotes per pound in the market
  // table; the elevator ranks on the catalog bushel basis.
  const quotedPrice = marketPrice(market, marketCrop(crop));
  const price = quotedPrice * (grainWeightLbPerBushel(crop) ?? 1);
  if (!(price > 0) || !(quantityBu > 0)) return [];
  const terms = {
    ...engineBuyerTermsOverrides(state),
    ...deriveBuyerTerms(state, context, price),
    ...(overrides ?? {}),
  };
  const handling = context?.catalog?.grainHandling.profiles.find(
    (profile) =>
      profile.crop_id === crop || profile.crop_id === marketCrop(crop),
  );
  const dryingGate = handling?.elevator_drying_gate_pct ?? 15;
  const severeGate = handling?.elevator_severe_moisture_pct ?? 22;
  const dryingRate = handling?.elevator_drying_fee_cents_per_bu_per_point;
  const dryingCents =
    dryingRate === null || dryingRate === undefined
      ? 8
      : (dryingRate.min + dryingRate.max) / 2;
  const loads = truckLoadsForBushels(
    quantityBu,
    haulBushelWeightLbForCrop(crop),
  );
  const channels = (context?.catalog?.markets.channels ?? []).filter(
    (channel) =>
      (includeDirect || channel.channel_type !== 'direct') &&
      (channel.crop_ids.includes(crop) ||
        channel.crop_ids.includes('*') ||
        channel.crop_ids.includes(marketCrop(crop))) &&
      premiumChannelEligible(state, context, channel, crop, quantityBu) &&
      (ignoreReceivingCapacity ||
        remainingReceivingBu(state, channel.id, context?.catalog) >=
          quantityBu - 1e-9),
  );
  const buyers: ElevatorBuyerTerms[] = channels.map((channel) => {
    const channelTerms = terms[channel.id];
    const distanceKm = haulDistanceKm(channel.id, state);
    // Same unified farm + NPC receiving queue the haul and settlement paths
    // charge, with this load consumed, so the ranked queue wait and idle cost
    // are byte-identical to what `haul_load`/`settle_elevator` report.
    const receiving = unifiedReceivingQueue(
      state,
      channel.id,
      quantityBu,
      quantityBu,
      context?.catalog,
    );
    return {
      buyerId: channel.id,
      priceCentsPerBu: price,
      dryingGatePct: dryingGate,
      severeGatePct: severeGate,
      moistureDiscountCentsPerPoint:
        channelTerms?.moistureDiscountCentsPerPoint ?? 0,
      dryingFeeCentsPerBuPerPoint: dryingCents,
      // Regional basis and buyer premium are engine inputs (catalog plus
      // state-backed terms), never caller-supplied settlement marks.
      premiumCentsPerBu:
        channelTerms?.premiumCentsPerBu ??
        Math.round((price * buyerChannelPremiumPct(state, channel)) / 100),
      ...(() => {
        const reason = premiumGateReason(state, channel);
        return reason === undefined ? {} : { premiumGateReason: reason };
      })(),
      basisCentsPerBu: channelTerms?.basisCentsPerBu ?? 0,
      distanceKm,
      unloadingRateBuPerHour: receivingUnloadingRateBuPerHour(
        context?.catalog,
        channel.id,
      ),
      operatingHoursPerDay: ELEVATOR_OPERATING_HOURS_PER_DAY,
      queuedBu: receiving.queuedBu,
    };
  });
  return elevatorBuyerAlternatives(
    quantityBu,
    moisturePct,
    buyers,
    PROVISIONAL_FREIGHT_CENTS_PER_KM * loads,
    grade,
  );
}

/** Booked delivery bu. */
export function bookedDeliveryBu(
  state: Parameters<typeof createOperationWorkOrder>[0],
  dest: string,
  dueDay: number,
  dueYearIndex: number,
): number {
  const canonicalDest = canonicalDeliveryDest(dest);
  return state.scheduled
    .filter(
      (item) =>
        item.kind === 'delivery' &&
        item.productId === canonicalDest &&
        item.unit !== 'bunch' &&
        item.dueDay === dueDay &&
        (item.dueYearIndex ?? state.clock.yearIndex) === dueYearIndex,
    )
    .reduce((total, item) => total + (item.quantity ?? 0), 0);
}

/**
 * Bushels already received at a destination on a crop-year day. Purpose: a
 * completed haul consumes its delivery booking row, so the day's published
 * band must stay charged for the rest of the day instead of reopening the
 * full capacity to a second booking. Owner: logistics receiving domain; Sync:
 * written by `applyHaulWorkOrder` on haul completion, read by the same
 * capacity gate as `bookedDeliveryBu`.
 */
export function receivedReceivingBu(
  state: Parameters<typeof createOperationWorkOrder>[0],
  dest: string,
  day: number,
  yearIndex: number,
): number {
  const canonicalDest = canonicalDeliveryDest(dest);
  return (state.elevator?.receivingDeliveries ?? [])
    .filter(
      (record) =>
        canonicalDeliveryDest(record.dest) === canonicalDest &&
        record.day === day &&
        record.yearIndex === yearIndex,
    )
    .reduce((total, record) => total + record.bushels, 0);
}

/** Booked bunch deliveries for a destination and day (florist slots). */
export function bookedDeliveryUnits(
  state: Parameters<typeof createOperationWorkOrder>[0],
  dest: string,
  dueDay: number,
  dueYearIndex: number,
): number {
  const canonicalDest = canonicalDeliveryDest(dest);
  return state.scheduled
    .filter(
      (item) =>
        item.kind === 'delivery' &&
        item.productId === canonicalDest &&
        item.unit === 'bunch' &&
        item.dueDay === dueDay &&
        (item.dueYearIndex ?? state.clock.yearIndex) === dueYearIndex,
    )
    .reduce((total, item) => total + (item.quantity ?? 0), 0);
}

/** One farm + NPC receiving queue, priced after the current load is consumed. */
function unifiedReceivingQueue(
  state: Parameters<typeof createOperationWorkOrder>[0],
  dest: string,
  consumedBu: number,
  offeredBu: number,
  catalog?: ToolInvocationContext['catalog'],
) {
  const canonicalDest = canonicalDeliveryDest(dest);
  const farmBookedBu = bookedDeliveryBu(
    state,
    canonicalDest,
    state.clock.day,
    state.clock.yearIndex,
  );
  const npcBookedBu = competitorQueueBuForDay(
    state,
    state.clock.day,
    canonicalDest,
  );
  const cost = unifiedQueueIdleCostCents({
    farmBookedBu,
    npcBookedBu,
    consumedBu,
    offeredBu,
    unloadingRateBuPerHour: receivingUnloadingRateBuPerHour(
      catalog,
      canonicalDest,
    ),
    operatingHoursPerDay: ELEVATOR_OPERATING_HOURS_PER_DAY,
  });
  return {
    farmBookedBu,
    npcBookedBu,
    queuedBu: unifiedElevatorQueueBu(farmBookedBu, npcBookedBu, consumedBu),
    ...cost,
  };
}

/**
 * Allocates a scheduled id that never collides after bookings are consumed.
 * The high-water scan is the engine's monotonic authority (the same helper
 * behind `nextScheduledRowId`), so a consumed booking cannot recycle its id.
 */
function nextDeliveryId(
  state: Parameters<typeof createOperationWorkOrder>[0],
): string {
  const used = new Set(state.scheduled.map((item) => item.id));
  let sequence = nextMonotonicSequence(
    'DELIVERY-',
    state.scheduled.map((item) => item.id),
  );
  let id = `DELIVERY-${sequence}`;
  while (used.has(id)) {
    sequence += 1;
    id = `DELIVERY-${sequence}`;
  }
  return id;
}

/**
 * Books a delivery window and a haul work order without settling the sale, binding
 * an explicit truck after checking its catalog capability and load limits.
 */
export function scheduleHaulBooking(
  state: Parameters<typeof createOperationWorkOrder>[0],
  input: Record<string, unknown>,
  lotId: string,
  bushels: number,
  dest: string,
  context?: ToolInvocationContext,
  allowOutOfHours = false,
): ToolInvocationResult {
  const reservedCropShareBushels = cropShareReservedQuantity(state, lotId);
  if (reservedCropShareBushels > 0) {
    return {
      state,
      code: 'PRECONDITION_FAILED',
      data: {
        lotId,
        reservedCropShareBushels,
        reason: 'the lot is reserved for a pending crop-share settlement',
        enablingTool: 'settle_crop_share',
      },
    };
  }
  const reservedHaulBushels = haulReservedQuantity(state, lotId);
  const lot = state.inventory.find((candidate) => candidate.id === lotId);
  const availableHaulBushels = Math.max(
    0,
    (lot?.quantity ?? 0) - reservedHaulBushels,
  );
  if (bushels > availableHaulBushels + 1e-9) {
    return {
      state,
      code: 'PRECONDITION_FAILED',
      data: {
        lotId,
        bushels,
        availableHaulBushels,
        reservedHaulBushels,
        reason: 'part of this lot is already committed to a pending haul',
        enablingTool: 'activate_work_order',
        alternativeTool: 'cancel_work_order',
      },
    };
  }
  const fieldId =
    stringArgAny(input, 'fieldId', 'field_id') || state.fields[0]?.id || '';
  if (fieldId.length === 0) {
    return {
      state,
      code: 'DELIVERY_REQUIRED',
      data: {
        lotId,
        enablingTool: 'haul_load',
        reason:
          'scheduling a haul requires a fieldId; haul the lot from storage instead',
      },
    };
  }
  const dueDay = numberArg(input, 'deliveryDay', state.clock.day);
  if (!Number.isInteger(dueDay) || dueDay < 1 || dueDay > 365) {
    return { state, code: 'VALIDATION_ERROR', data: { deliveryDay: dueDay } };
  }
  const dueYearIndex =
    dueDay < state.clock.day
      ? state.clock.yearIndex + 1
      : state.clock.yearIndex;
  const bookingDest = canonicalDeliveryDest(dest);
  const deliverySlots = deliverySlotsForDest(context?.catalog, dest);
  if (
    !allowOutOfHours &&
    !deliveryWithinHours(state.clock.phase, deliverySlots)
  ) {
    return {
      state,
      code: 'OUT_OF_HOURS',
      data: {
        destination: dest,
        phase: state.clock.phase,
        deliverySlots,
        enablingTool: 'schedule_delivery',
        reason: 'the elevator has no receiving slot in this phase',
      },
    };
  }
  const booked = bookedDeliveryBu(state, bookingDest, dueDay, dueYearIndex);
  const npcBooked = competitorQueueBuForDay(state, dueDay, bookingDest);
  const delivered = receivedReceivingBu(
    state,
    bookingDest,
    dueDay,
    dueYearIndex,
  );
  const capacityBu = receivingCapacityBu(context?.catalog, bookingDest);
  if (booked + npcBooked + delivered + bushels > capacityBu + 1e-9) {
    return {
      state,
      code: 'SLOT_FULL',
      data: {
        destination: dest,
        deliveryDay: dueDay,
        bushels,
        booked: booked + npcBooked + delivered,
        farmBookedBu: booked,
        npcBookedBu: npcBooked,
        deliveredBu: delivered,
        capacityBu,
      },
    };
  }
  const requestedTruckId =
    stringArgAny(input, 'truckId', 'truck_id') ||
    stringArgAny(input, 'machineId', 'machine_id');
  let boundMachine: MachineState | undefined;
  if (requestedTruckId.length > 0) {
    boundMachine = state.machinery.machines.find(
      (machine) => machine.machineId === requestedTruckId,
    );
    if (boundMachine === undefined) {
      return {
        state,
        code: 'UNKNOWN_MACHINE',
        data: { machineId: requestedTruckId },
      };
    }
    const gate = haulLoadGate(
      boundMachine,
      bushels,
      state.clock.day,
      context?.catalog?.equipment,
      haulBushelWeightLbForCrop(lot?.productId),
    );
    if (!gate.ok) return { state, code: gate.code, data: gate.data };
  }
  const booking = {
    id: nextDeliveryId(state),
    dueDay,
    dueYearIndex,
    kind: 'delivery',
    amountCents: null,
    productId: bookingDest,
    rankedBuyerId: dest,
    quantity: bushels,
    unit: 'bu',
  };
  const result = createOperationWorkOrder(
    { ...state, scheduled: [...state.scheduled, booking] },
    'haul',
    { ...input, fieldId },
    { kind: 'haul_grain', lotId, bushels, dest },
  );
  if (result.code !== 'OK') return result;
  const orderId =
    typeof result.data === 'object' &&
    result.data !== null &&
    typeof (result.data as { id?: unknown }).id === 'string'
      ? (result.data as { id: string }).id
      : '';
  const operatorId =
    stringArgAny(input, 'operatorId', 'operator', 'operator_id') || 'W-owner';
  let scheduledState: FarmState = result.state;
  if (boundMachine !== undefined) {
    const activation = activateOperationWorkOrder(
      result.state,
      {
        id: orderId,
        machineId: boundMachine.machineId,
        operatorId,
      },
      context?.capacityResources,
      context?.catalog?.equipment
        ? { equipment: context.catalog.equipment }
        : undefined,
      context?.seed,
    );
    if (activation.code !== 'OK' && activation.code !== 'QUEUED') {
      return activation;
    }
    scheduledState = activation.state;
  }
  return {
    ...result,
    state: withFarmSlotReservation(
      scheduledState,
      dueDay,
      dueYearIndex,
      bushels,
      bookingDest,
    ),
    code: 'DELIVERY_SCHEDULED',
    data: {
      ...(typeof result.data === 'object' && result.data !== null
        ? result.data
        : {}),
      lotId,
      bushels,
      destination: dest,
      deliveryDay: dueDay,
      deliveryYearIndex: dueYearIndex,
      bookingId: booking.id,
      workOrderId: orderId,
      workOrderStatus:
        scheduledState.workOrders.find((order) => order.id === orderId)
          ?.status ?? (boundMachine === undefined ? 'proposed' : 'active'),
      ...(boundMachine === undefined
        ? {
            // A proposed haul still needs an explicit machine + operator
            // activation before the scheduler will complete it.
            enablingTool: 'activate_work_order',
            activationArgs: { id: orderId, operatorId },
          }
        : { machineId: boundMachine.machineId }),
    },
  };
}

const getElevatorMatrix: OrderedToolDefinition = {
  order: 54.25,
  tool: {
    name: 'get_elevator_matrix',
    domain: 'logistics',
    action: 'preview_haul_destinations',
    phase: '*',
    description:
      'Read-only elevator matrix: rank haul destinations by net revenue for a lot or crop/quantity, then print each buyer’s own remaining receiving capacity (bu/day) plus the chosen buyer’s realized price, queue wait/idle cost and settlement dockage lines before the truck rolls.',
    readOnly: true,
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        action: { type: 'string' },
        lotId: { type: 'string' },
        lot_id: { type: 'string' },
        crop: { type: 'string' },
        cropId: { type: 'string' },
        crop_id: { type: 'string' },
        productId: { type: 'string' },
        quantity: { type: 'number' },
        bushels: { type: 'number' },
        quantityBu: { type: 'number' },
        quantity_bu: { type: 'number' },
        dest: { type: 'string' },
        destination: { type: 'string' },
        moisturePct: { type: 'number', minimum: 0, maximum: 100 },
        priceCentsPerBu: { type: 'number' },
        price_cents_per_bu: { type: 'number' },
        basisCentsPerBu: { type: 'number' },
        basis_cents_per_bu: { type: 'number' },
        premiumCentsPerBu: { type: 'number' },
        premium_cents_per_bu: { type: 'number' },
      },
    },
    invoke: (state, args, context) => {
      const input = asRecord(args);
      const pricingArgs = [
        'priceCentsPerBu',
        'price_cents_per_bu',
        'basisCentsPerBu',
        'basis_cents_per_bu',
        'premiumCentsPerBu',
        'premium_cents_per_bu',
      ].filter((key) => input[key] !== undefined);
      if (pricingArgs.length > 0) {
        const ignoredArgs = [
          ...new Set([...pricingArgs, ...callerAttestationIgnoredArgs(input)]),
        ];
        return {
          state,
          code: 'INVALID_SALE',
          data: {
            rejectionCode: 'CALLER_PRICING_IGNORED',
            ignoredArgs,
            retryWithoutArgs: ignoredArgs,
            field: pricingArgs[0],
            reason: 'elevator buyer terms are engine-controlled',
            enablingTool: 'get_elevator_matrix',
          },
        };
      }
      const lotId = stringArgAny(input, 'lotId', 'lot_id');
      const lot =
        lotId.length > 0
          ? state.inventory.find((candidate) => candidate.id === lotId)
          : undefined;
      if (lotId.length > 0 && lot === undefined) {
        return { state, code: 'UNKNOWN_LOT', data: { lotId } };
      }
      const cropId =
        lot?.productId ??
        stringArgAny(input, 'cropId', 'crop_id', 'productId', 'crop');
      if (cropId.length === 0) {
        return { state, code: 'VALIDATION_ERROR', data: { field: 'cropId' } };
      }
      const requestedBushels = numberArg(
        input,
        'bushels',
        numberArg(
          input,
          'quantityBu',
          numberArg(input, 'quantity_bu', numberArg(input, 'quantity', 0)),
        ),
      );
      const quantityBu =
        lot !== undefined && requestedBushels > 0
          ? Math.min(requestedBushels, lot.quantity)
          : (lot?.quantity ?? requestedBushels);
      if (!Number.isFinite(quantityBu) || quantityBu <= 0) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: { bushels: quantityBu },
        };
      }
      const handlingProfile = context?.catalog?.grainHandling.profiles.find(
        (profile) =>
          profile.crop_id === cropId || profile.crop_id === marketCrop(cropId),
      );
      const dryingGatePct = handlingProfile?.elevator_drying_gate_pct ?? 15;
      const callerMoisture = numberArg(input, 'moisturePct', Number.NaN);
      if (
        Number.isFinite(callerMoisture) &&
        (callerMoisture < 0 || callerMoisture > 100)
      ) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: { moisturePct: callerMoisture },
        };
      }
      const moisturePct = Number.isFinite(callerMoisture)
        ? callerMoisture
        : (lot?.moisturePct ?? dryingGatePct);
      // The lot's persisted grade drives both the destination ranking and the
      // advertised settlement, so the matrix cannot quote a gross price the
      // live `settle_elevator` ticket will later discount. A co-located bin
      // spread above 2 pts downgrades the grade the same way settlement does.
      const moistureSpreadPts =
        lot === undefined ? 0 : binMoistureSpreadPts(state, lot);
      const lotGrade =
        lot === undefined ? undefined : settlementGradeForLot(state, lot);
      const ranked = rankHaulDestinations(
        state,
        context,
        cropId,
        quantityBu,
        moisturePct,
        undefined,
        lotGrade,
        false,
      );
      const requested = stringArgAny(input, 'dest', 'destination');
      const requestedOffer =
        requested.length > 0
          ? ranked.find((offer) => offer.buyerId === requested)
          : undefined;
      if (requested.length > 0 && requestedOffer === undefined) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            field: 'dest',
            dest: requested,
            available: ranked.map((offer) => offer.buyerId),
          },
        };
      }
      const rankingBypassed =
        requestedOffer !== undefined && requested !== ranked[0]?.buyerId;
      const chosen = requestedOffer ?? ranked[0];
      const market = state.market ?? createMarketState();
      const quoteCents = marketPrice(market, marketCrop(cropId)) ?? 0;
      const realized = destinationRealizedPriceCents(
        quoteCents,
        ranked,
        chosen?.buyerId,
        quantityBu,
      );
      const receiving = unifiedReceivingQueue(
        state,
        chosen?.buyerId ?? 'elevator',
        quantityBu,
        quantityBu,
        context?.catalog,
      );
      const dryingGate = handlingProfile?.elevator_drying_gate_pct;
      const paidDryingValue = (
        lot as { dryingFeePaidCents?: unknown } | undefined
      )?.dryingFeePaidCents;
      const wet = wetLotSettlementAdjustment({
        quantity: quantityBu,
        moisturePct: lot === undefined ? null : moisturePct,
        dryingGatePct: dryingGate ?? null,
        dryingFeeCentsPerBuPerPoint: catalogRangeMidpoint(
          handlingProfile?.elevator_drying_fee_cents_per_bu_per_point,
        ),
        shrinkPctPerMoisturePoint: catalogRangeMidpoint(
          handlingProfile?.elevator_shrink_pct_per_moisture_point,
        ),
        dryingFeePaidCents:
          typeof paidDryingValue === 'number' &&
          Number.isFinite(paidDryingValue)
            ? paidDryingValue
            : null,
        hasDryingService:
          handlingProfile?.handling_class === 'grain' ||
          handlingProfile?.handling_class === 'oilseed',
      });
      const paidQuantityBu = wet.paidQuantityBu;
      let ticketLines: readonly { label: string; amountCents: number }[];
      let settlementCents: number;
      let effectiveGrade = lotGrade;
      let inspectionDockageCents = 0;
      let crackedDockageCents = 0;
      let mixingDockageCents = 0;
      if (lot !== undefined && lotGrade !== undefined) {
        const existingStanding = getBuyerStanding(
          state,
          chosen?.buyerId ?? 'elevator',
        );
        const previewSeed =
          typeof context?.seed === 'string' ? context.seed : 'farmbench';
        const previewCrackedPct =
          typeof lot.harvestReport?.crackedGrainPct === 'number'
            ? lot.harvestReport.crackedGrainPct
            : 0;
        // The same seeded receiving-inspection draw the live settle path runs,
        // so the announced preview cannot promise a grade settlement drops.
        const previewReveal = inspectionDefectReveal({
          lotId: lot.id,
          quantityBu: paidQuantityBu,
          priceCentsPerBu: realized.realizedPriceCentsPerBu,
          ...(lot.moisturePct === undefined
            ? {}
            : { moisturePct: lot.moisturePct }),
          wetHoldingHours: lot.wetHoldingHours ?? 0,
          crackedGrainPct: previewCrackedPct,
          seed: previewSeed,
          day: state.clock.day,
        });
        if (previewReveal.revealed === true) {
          const revealIndex = BIN_GRADE_LADDER.indexOf(
            effectiveGrade as (typeof BIN_GRADE_LADDER)[number],
          );
          effectiveGrade =
            revealIndex < 0
              ? 'sample'
              : (BIN_GRADE_LADDER[
                  Math.min(BIN_GRADE_LADDER.length - 1, revealIndex + 1)
                ] ?? 'sample');
        }
        inspectionDockageCents = previewReveal.dockageCents;
        const settledPricing = settledLotPriceCents({
          quantity: lot.quantity,
          ...(typeof lot.valueCents === 'number' && lot.valueCents > 0
            ? { valueCents: lot.valueCents }
            : {}),
          ...(typeof (lot as { valueCentsPerUnit?: unknown })
            .valueCentsPerUnit === 'number'
            ? {
                valueCentsPerUnit: (
                  lot as { valueCentsPerUnit?: number | null }
                ).valueCentsPerUnit,
              }
            : {}),
          ...(typeof (lot as { settledValueFactor?: unknown })
            .settledValueFactor === 'number'
            ? {
                settledValueFactor: (
                  lot as { settledValueFactor?: number | null }
                ).settledValueFactor,
              }
            : {}),
          ...(typeof (lot as { qualityIndex?: unknown }).qualityIndex ===
          'number'
            ? {
                qualityIndex: (lot as { qualityIndex?: number | null })
                  .qualityIndex,
              }
            : {}),
          basePriceCentsPerUnit: realized.realizedPriceCentsPerBu,
          marketPriceCentsPerUnit: realized.realizedPriceCentsPerBu,
          grade: effectiveGrade,
          counterpartyPriceMultiplier: existingStanding.priceMultiplier,
          includePriceBreakdown: true,
          // The ranked buyer quote (market + premium + basis) is the price
          // authority. The lot's harvest book value is a cost basis only and
          // must not cap the premium the matrix advertised.
          ...(realized.buyerId === undefined
            ? {}
            : { bookValueIsCostBasisOnly: true }),
          ...lotQualityPricingInputs(
            lot,
            hasOpenBuyerContract(state.market?.contracts, lot.productId),
          ),
        });
        effectiveGrade = settledPricing.grade;
        if (settledPricing.refusal !== undefined) {
          return {
            state: withSaleRefusalPersisted(
              state,
              lot.id,
              settledPricing.refusal,
            ),
            code: settledPricing.refusal.code,
            data: {
              lotId: lot.id,
              cropId,
              reason: settledPricing.refusal.reason,
              settlementCents: 0,
              ...(settledPricing.refusal.enablingTool === undefined
                ? {}
                : { enablingTool: settledPricing.refusal.enablingTool }),
            },
          };
        }
        const chain = settledPricing.priceBreakdown;
        const quoteTotal = (unitCents: number): number =>
          Math.round(unitCents * paidQuantityBu);
        const rawTotal = quoteTotal(
          chain?.rawMarketCentsPerUnit ?? realized.realizedPriceCentsPerBu,
        );
        const gradeAdjustedTotal = quoteTotal(
          chain?.gradeAdjustedCentsPerUnit ??
            settledPricing.gradeAdjustedMarketPriceCents,
        );
        const valueCapTotal = quoteTotal(
          chain?.afterValueCapCentsPerUnit ??
            settledPricing.gradeAdjustedMarketPriceCents,
        );
        const storageTotal = quoteTotal(
          chain?.afterStorageDockCentsPerUnit ??
            settledPricing.gradeAdjustedMarketPriceCents,
        );
        const reputationTotal = quoteTotal(
          chain?.afterReputationCentsPerUnit ??
            settledPricing.gradeAdjustedMarketPriceCents,
        );
        const deliveryTotal = quoteTotal(
          chain?.afterDeliveryPenaltyCentsPerUnit ??
            settledPricing.gradeAdjustedMarketPriceCents,
        );
        const dockTotal = quoteTotal(
          chain?.finalCentsPerUnit ?? settledPricing.priceCentsPerUnit,
        );
        crackedDockageCents = crackedGrainDockageCents(
          paidQuantityBu,
          settledPricing.priceCentsPerUnit,
          previewCrackedPct,
        );
        mixingDockageCents = binMixingDockageCents(
          paidQuantityBu,
          settledPricing.priceCentsPerUnit,
          moistureSpreadPts,
        );
        const ticket = buildSettlementTicket({
          quantityBu,
          shrinkQuantityBu: wet.shrinkQuantityBu,
          priceCentsPerBu:
            chain?.rawMarketCentsPerUnit ?? realized.realizedPriceCentsPerBu,
          dryingFeeCents: wet.dryingFeeCents,
          gradeDiscountCents: ticketGradeDiscountCents(
            rawTotal,
            0,
            gradeAdjustedTotal,
          ),
          lotValueCapCents: Math.max(0, gradeAdjustedTotal - valueCapTotal),
          storageDockCents: Math.max(0, valueCapTotal - storageTotal),
          reputationAdjustmentCents: reputationTotal - storageTotal,
          deliveryPenaltyCents: Math.max(0, reputationTotal - deliveryTotal),
          cropDockCents: Math.max(0, deliveryTotal - dockTotal),
          crackedDockageCents,
          inspectionDockageCents,
          mixingDockageCents,
          queueCostCents: receiving.idleCostCents,
        });
        ticketLines = ticket.lines;
        settlementCents = ticket.netCents;
      } else {
        const ticket = buildSettlementTicket({
          quantityBu,
          priceCentsPerBu: realized.realizedPriceCentsPerBu,
          ...(chosen === undefined
            ? {}
            : { dryingFeeCents: chosen.dryingCents }),
          queueCostCents: receiving.idleCostCents,
        });
        ticketLines = ticket.lines;
        settlementCents = ticket.netCents;
      }
      return {
        state,
        code: 'OK',
        data: {
          cropId,
          quantityBu,
          paidQuantityBu,
          shrinkQuantityBu: wet.shrinkQuantityBu,
          shrinkPct: wet.shrinkPct,
          dryingFeeCents: wet.dryingFeeCents,
          moisturePct,
          ...(lotGrade === undefined ? {} : { grade: effectiveGrade }),
          ...(input['moisturePct'] === undefined ||
          input['moisturePct'] === moisturePct
            ? {}
            : { ignoredArgs: ['moisturePct'] }),
          dest: chosen?.buyerId ?? null,
          rankingBypassed,
          rankedBuyerId: ranked[0]?.buyerId ?? null,
          marketQuoteCentsPerBu: quoteCents,
          ...realized,
          queueWaitHours: receiving.queueWaitHours,
          queueIdleCostCents: receiving.idleCostCents,
          farmBookedBu: receiving.farmBookedBu,
          npcBookedBu: receiving.npcBookedBu,
          queuedBu: receiving.queuedBu,
          remainingCapacityBu: remainingReceivingBu(
            state,
            chosen?.buyerId ?? 'elevator',
            context?.catalog,
          ),
          receivingDestinations: receivingDestinationCapacities(
            state,
            context?.catalog,
          ),
          ticketLines,
          settlementCents,
          destinations: ranked.map((offer) => ({
            buyerId: offer.buyerId,
            disposition: offer.disposition,
            netRevenueCents: offer.netRevenueCents,
            premiumCentsPerBu: Math.round(offer.premiumCents / quantityBu),
            basisCentsPerBu: Math.round(offer.basisCents / quantityBu),
            discountCents: offer.discountCents,
            dryingCents: offer.dryingCents,
            transportCostCents: offer.transportCostCents,
            queueWaitHours: offer.queueWaitHours,
            queueIdleCostCents: offer.queueIdleCostCents ?? 0,
            acceptedTodayBu: offer.acceptedTodayBu,
            deferredBu: offer.deferredBu,
            remainingCapacityBu: remainingReceivingBu(
              state,
              offer.buyerId,
              context?.catalog,
            ),
          })),
          // Every buyer that serves this crop but was dropped before ranking,
          // with the reason, so a premium channel never disappears silently.
          excludedDestinations: (context?.catalog?.markets.channels ?? [])
            .filter(
              (channel) =>
                channel.channel_type !== 'contract' &&
                (channel.crop_ids.includes(cropId) ||
                  channel.crop_ids.includes('*') ||
                  channel.crop_ids.includes(marketCrop(cropId))) &&
                !ranked.some((offer) => offer.buyerId === channel.id),
            )
            .map((channel) => ({
              buyerId: channel.id,
              reason:
                channel.channel_type === 'direct'
                  ? 'direct channels sell through direct rails, not elevator hauls'
                  : !premiumChannelEligible(
                        state,
                        context,
                        channel,
                        cropId,
                        quantityBu,
                      )
                    ? 'channel daily capacity or certification gate failed'
                    : remainingReceivingBu(
                          state,
                          channel.id,
                          context?.catalog,
                        ) <
                        quantityBu - 1e-9
                      ? 'insufficient remaining receiving capacity'
                      : 'not rankable',
              enablingTool:
                channel.channel_type === 'direct'
                  ? 'sell_spot'
                  : 'schedule_delivery',
            })),
        },
      };
    },
  },
};

// @lat: [[tool-catalog#Tool catalog#Markets and logistics]]
/** Shared logistics tool entries constant used across logistics calculations. */
export const logisticsToolEntries: readonly OrderedToolDefinition[] = [
  getElevatorMatrix,
  {
    order: 18,
    tool: {
      name: 'haul_load',
      domain: 'logistics',
      action: 'haul',
      phase: 'M/A/E',
      description:
        'Haul a grain lot to buyer storage. Requires a same-day delivery booking (schedule_delivery) covering the bushels; charges truck-load freight (185 c/km/load, a commercial transport/driver charge that applies to farm-owned and hired trucks alike — an owned truck adds throughput and burns its own fuel on top), reports the deterministic elevator queue and its idle cost, and moves grain into buyer storage for settle_elevator. Lots reserved for crop-share settlement cannot be hauled until that reservation clears.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const field = state.fields.find((item) => item.id === fieldId);
        if (field === undefined) {
          return {
            state,
            code: 'UNKNOWN_FIELD',
            data: {
              message: 'unknown field',
              enablingTool: 'get_fields',
              fieldId,
            },
          };
        }
        const lotId = stringArgAny(input, 'lotId', 'lot_id');
        const lot =
          lotId.length > 0
            ? state.inventory.find((candidate) => candidate.id === lotId)
            : state.inventory.find(
                (candidate) =>
                  candidate.unit === 'bu' && candidate.quantity > 0,
              );
        if (lot === undefined) {
          return { state, code: 'UNKNOWN_LOT', data: { lotId } };
        }
        const lotLbPerBushel = isGrainWeightLot(lot)
          ? grainWeightLbPerBushel(lot.productId)
          : undefined;
        if (lot.unit !== 'bu' && lotLbPerBushel === undefined) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              lotId: lot.id,
              unit: lot.unit,
              reason: 'elevator hauling handles bushel grain lots only',
            },
          };
        }
        const lotBushels =
          lotLbPerBushel === undefined
            ? lot.quantity
            : lot.quantity / lotLbPerBushel;
        const lien = lienSaleStatusForLot(state, lot.id);
        if (lien.saleBlocked) {
          return {
            state,
            code: lien.code,
            data: {
              lotId: lot.id,
              reason: 'lender is co-payee on pledged proceeds',
              enablingTool: lien.enablingTool,
            },
          };
        }
        const bushelsValue =
          input['bushels'] ?? input['qty'] ?? input['quantity'];
        const bushels =
          typeof bushelsValue === 'number' ? bushelsValue : lotBushels;
        if (
          !Number.isFinite(bushels) ||
          bushels <= 0 ||
          bushels > lotBushels + 1e-9
        ) {
          return {
            state,
            code: 'INSUFFICIENT_INVENTORY',
            data: { lotId: lot.id, bushels, available: lotBushels },
          };
        }
        const reservedHaulBushels = haulReservedQuantity(state, lot.id);
        const availableHaulBushels = Math.max(
          0,
          lotBushels - reservedHaulBushels,
        );
        if (bushels > availableHaulBushels + 1e-9) {
          return {
            state,
            code: 'PRECONDITION_FAILED',
            data: {
              lotId: lot.id,
              bushels,
              availableHaulBushels,
              reservedHaulBushels,
              reason: 'part of this lot is already committed to a pending haul',
              enablingTool: 'activate_work_order',
              alternativeTool: 'cancel_work_order',
            },
          };
        }
        const reservedCropShareBushels = cropShareReservedQuantity(
          state,
          lot.id,
        );
        if (reservedCropShareBushels > 0) {
          return {
            state,
            code: 'PRECONDITION_FAILED',
            data: {
              lotId: lot.id,
              reservedCropShareBushels,
              reason: 'the lot is reserved for a pending crop-share settlement',
              enablingTool: 'settle_crop_share',
            },
          };
        }
        const requestedDest = stringArgAny(input, 'dest', 'destination');
        const rankingBypassed =
          requestedDest.length > 0 && requestedDest !== 'best';
        const ranked = rankHaulDestinations(
          state,
          context,
          lot.productId,
          bushels,
          typeof lot.moisturePct === 'number' ? lot.moisturePct : 15,
          undefined,
          undefined,
          false,
        );
        // A same-day delivery booking is this load's own reservation, so name
        // the buyer it was booked with before falling back to the ranking.
        const coveringBooking = state.scheduled.find(
          (item) =>
            item.kind === 'delivery' &&
            item.dueDay === state.clock.day &&
            (item.dueYearIndex ?? state.clock.yearIndex) ===
              state.clock.yearIndex &&
            (item.quantity ?? 0) >= bushels - 1e-9,
        );
        const declaredBookingBuyer = (
          coveringBooking as { rankedBuyerId?: unknown } | undefined
        )?.rankedBuyerId;
        const bookedBuyerId =
          typeof declaredBookingBuyer === 'string' &&
          declaredBookingBuyer.length > 0
            ? declaredBookingBuyer
            : coveringBooking === undefined
              ? undefined
              : (context?.catalog?.markets.channels.find(
                  (channel) =>
                    canonicalDeliveryDest(channel.id) ===
                    coveringBooking.productId,
                )?.id ?? coveringBooking.productId);
        const dest = rankingBypassed
          ? requestedDest
          : (bookedBuyerId ?? ranked[0]?.buyerId ?? 'elevator');
        const booked = bookedDeliveryBu(
          state,
          dest,
          state.clock.day,
          state.clock.yearIndex,
        );
        if (booked < bushels - 1e-9) {
          return {
            state,
            code: 'SLOT_REQUIRED',
            data: {
              dest,
              bushels,
              booked,
              reason:
                'haul requires a same-day delivery booking covering the bushels (schedule_delivery)',
            },
          };
        }
        const requestedMachineId =
          stringArgAny(input, 'machineId', 'machine_id') ?? '';
        const equipmentCatalog = context?.catalog?.equipment;
        const boundMachine =
          requestedMachineId.length > 0
            ? state.machinery.machines.find(
                (machine) => machine.machineId === requestedMachineId,
              )
            : state.machinery.machines.find((machine) => {
                if (machine.condition <= 0 || machine.outOfService === true) {
                  return false;
                }
                if (equipmentCatalog === undefined) return true;
                return (
                  equipmentCatalog.machines
                    .find((entry) => entry.id === machine.equipmentId)
                    ?.capabilities.includes('haul') === true
                );
              });
        const catalogMachine =
          boundMachine?.equipmentId === undefined
            ? undefined
            : equipmentCatalog?.machines.find(
                (entry) => entry.id === boundMachine.equipmentId,
              );
        const payloadTons =
          catalogMachine?.payload_tons ?? TRUCK_PAYLOAD_SHORT_TONS;
        const haulBushelWeightLb = haulBushelWeightLbForCrop(lot.productId);
        const singleTruckCapacityBu = Math.max(
          1,
          Math.round((payloadTons * POUNDS_PER_SHORT_TON) / haulBushelWeightLb),
        );
        const requiredLoads = Math.max(
          1,
          Math.ceil(bushels / singleTruckCapacityBu),
        );
        const requestedLoads = numberArg(
          input,
          'truckLoads',
          numberArg(input, 'truck_loads', 0),
        );
        if (
          Number.isFinite(requestedLoads) &&
          requestedLoads > 0 &&
          Math.floor(requestedLoads) < requiredLoads
        ) {
          return {
            state,
            code: 'PAYLOAD_EXCEEDED',
            data: {
              bushels,
              capacityBu: singleTruckCapacityBu,
              requiredLoads,
              requestedLoads: Math.floor(requestedLoads),
            },
          };
        }
        const truckLoads =
          Number.isFinite(requestedLoads) && requestedLoads > requiredLoads
            ? Math.floor(requestedLoads)
            : requiredLoads;
        const perLoadBushels = Math.ceil(bushels / truckLoads);
        const distanceKm = haulDistanceKm(dest, state);
        const freightCents = freightCostCents(distanceKm, truckLoads);
        if (state.finance.cashCents < freightCents) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: {
              enablingTool: 'borrow_operating_line',
              requiredCents: freightCents,
              freightCents,
            },
          };
        }
        const receiving = unifiedReceivingQueue(
          state,
          dest,
          bushels,
          bushels,
          context?.catalog,
        );
        const queuedBu = receiving.queuedBu;
        if (receiving.throughput.deferredOfferedBu > 1e-9) {
          return {
            state,
            code: 'DELIVERY_DEFERRED',
            data: {
              dest,
              bushels,
              queuedBu,
              deferredBu: receiving.throughput.deferredOfferedBu,
              queueWaitHours: receiving.queueWaitHours,
              enablingTool: 'get_elevator_slots',
            },
          };
        }
        const queueWaitHours = receiving.queueWaitHours;
        const queueIdleCents = receiving.idleCostCents;
        const canonicalDest = canonicalDeliveryDest(dest);
        const gate = haulLoadGate(
          boundMachine,
          perLoadBushels,
          state.clock.day,
          equipmentCatalog,
          haulBushelWeightLb,
        );
        if (!gate.ok) {
          return {
            state,
            code: gate.code,
            data: { ...gate.data, bushels, truckLoads },
          };
        }
        const result = createOperationWorkOrder(
          state,
          'haul',
          { ...input, fieldId },
          {
            kind: 'haul_grain',
            lotId: lot.id,
            bushels,
            dest,
            ...(truckLoads > 1 ? { truckLoads } : {}),
            ...(queueWaitHours > 0 ? { queueWaitHours } : {}),
            ...(queueIdleCents > 0 ? { queueIdleCents } : {}),
          },
        );
        if (result.code !== 'OK') return result;
        // Consume the delivery booking only after work-order creation succeeds,
        // so a rejection returns the pre-call scheduled state unchanged.
        let remaining = bushels;
        const scheduled = result.state.scheduled
          .map((item) => {
            if (
              remaining <= 1e-9 ||
              item.kind !== 'delivery' ||
              item.productId !== canonicalDest ||
              item.dueDay !== state.clock.day ||
              (item.dueYearIndex ?? state.clock.yearIndex) !==
                state.clock.yearIndex
            ) {
              return item;
            }
            const take = Math.min(item.quantity ?? 0, remaining);
            remaining -= take;
            return { ...item, quantity: (item.quantity ?? 0) - take };
          })
          .filter(
            (item) => item.kind !== 'delivery' || (item.quantity ?? 0) > 1e-9,
          );
        const bookedState = { ...result.state, scheduled };
        const orderId =
          typeof result.data === 'object' &&
          result.data !== null &&
          typeof (result.data as { id?: unknown }).id === 'string'
            ? (result.data as { id: string }).id
            : 'haul';
        // The queue wait is a real time cost, not an advisory: carry the quoted
        // wait as pending lateness hours on the haul order so the truck spends
        // that much longer at the elevator before the order can finish.
        const queuedState: FarmState =
          queueWaitHours > 0
            ? {
                ...bookedState,
                workOrders: bookedState.workOrders.map((candidate) =>
                  candidate.id === orderId
                    ? { ...candidate, switchHoursPending: queueWaitHours }
                    : candidate,
                ),
              }
            : bookedState;
        const machineId =
          boundMachine?.machineId ??
          stringArgAny(input, 'machineId', 'machine_id') ??
          '';
        const operatorId =
          stringArgAny(input, 'operatorId', 'operator', 'operator_id') ||
          'W-owner';
        const activationArgs = { id: orderId, machineId, operatorId };
        let activatedState: FarmState = queuedState;
        let activationCode = 'PENDING_RESOURCES';
        if (machineId.length > 0) {
          const activation = activateOperationWorkOrder(
            queuedState,
            activationArgs,
            context?.capacityResources,
            context?.catalog?.equipment
              ? { equipment: context.catalog.equipment }
              : undefined,
            context?.seed,
          );
          if (activation.code === 'OK' || activation.code === 'QUEUED') {
            activatedState = activation.state;
            activationCode = activation.code;
          } else {
            // A rejected activation must never charge freight. Return before
            // the ledger post with the booking unconsumed and the gate's own
            // code/reasons plus an actionable next tool, so the agent can fix
            // the operator or the load and retry without losing the slot.
            const activationData =
              typeof activation.data === 'object' && activation.data !== null
                ? (activation.data as Record<string, unknown>)
                : {};
            const declaredEnablingTool = activationData['enablingTool'];
            const enablingTool =
              typeof declaredEnablingTool === 'string'
                ? declaredEnablingTool
                : activation.code === 'REGULATORY_BLOCK'
                  ? 'manage_workforce'
                  : activation.code === 'INSUFFICIENT_SKILL'
                    ? 'train_worker'
                    : 'activate_work_order';
            return {
              state: result.state,
              code: activation.code,
              data: {
                ...activationData,
                dest,
                workOrderId: orderId,
                activationArgs,
                activationCode: activation.code,
                enablingTool,
              },
            };
          }
        }
        const ledger = postLedgerEntry(
          activatedState.ledger,
          activatedState.clock,
          `Haul freight: ${orderId} to ${dest}`,
          [
            {
              accountId: 'marketing',
              direction: 'debit',
              amountCents: freightCents,
            },
            {
              accountId: 'cash',
              direction: 'credit',
              amountCents: freightCents,
            },
          ],
        );
        return {
          ...result,
          state: {
            ...activatedState,
            ledger,
            finance: {
              ...activatedState.finance,
              cashCents: accountBalanceCents(ledger, 'cash'),
            },
          },
          data: {
            ...(typeof result.data === 'object' && result.data !== null
              ? result.data
              : {}),
            dest,
            bookingDest: canonicalDest,
            rankingBypassed,
            requestedDest: rankingBypassed ? requestedDest : null,
            rankedBuyerId: ranked[0]?.buyerId ?? dest,
            deliveryEnforcementEnabled: effectiveDeliveryEnforcement(
              state,
              input['enforceDelivery'],
            ),
            workOrderId: orderId,
            enablingTool: 'activate_work_order',
            activationArgs,
            activationCode,
            truckCapacityBu: singleTruckCapacityBu,
            truckLoads,
            distanceKm,
            // The 185 c/km/load line is a commercial transport/driver charge:
            // it is the same whether the load rides a farm-owned truck or a
            // hired one. Ownership buys throughput and burns fuel on top; it
            // never waives this line. Published so an agent sees the basis.
            freightBasis: 'transport_driver_charge',
            machineOwned: boundMachine !== undefined,
            freightCents,
            queuedBu,
            queueWaitHours,
            queueIdleCents,
            queueIdleChargedAt: 'haul_completion',
            acceptedBu: receiving.throughput.acceptedOfferedBu,
            deferredBu: receiving.throughput.deferredOfferedBu,
            rankedDestinations: ranked.map((offer) => ({
              buyerId: offer.buyerId,
              netRevenueCents: offer.netRevenueCents,
              basisCents: offer.basisCents,
              premiumCents: offer.premiumCents,
              queueWaitHours: offer.queueWaitHours,
            })),
          },
        };
      },
    },
  },
  {
    order: 53,
    tool: {
      name: 'schedule_delivery',
      domain: 'logistics',
      action: 'schedule_delivery',
      phase: 'M/A/E',
      description:
        'Book elevator receiving capacity for a delivery day during the catalog receiving slots (morning/afternoon for spot_elevator). Overbooked days return SLOT_FULL with the next available day; an out-of-hours call returns OUT_OF_HOURS.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const requestedDest =
          stringArgAny(input, 'dest', 'destination') || 'elevator';
        const dest = canonicalDeliveryDest(requestedDest);
        const channels = context?.catalog?.markets.channels;
        if (channels !== undefined && channels.length > 0) {
          const allowedDestinations = deliverableDestinationIds(context);
          if (!allowedDestinations.includes(dest)) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: {
                field: 'dest',
                dest: requestedDest,
                available: allowedDestinations,
                reason: 'unknown delivery destination',
                enablingTool: 'get_elevator_matrix',
              },
            };
          }
        }
        const deliverySlots = deliverySlotsForDest(
          context?.catalog,
          requestedDest,
        );
        if (!deliveryWithinHours(state.clock.phase, deliverySlots)) {
          return {
            state,
            code: 'OUT_OF_HOURS',
            data: {
              dest: requestedDest,
              phase: state.clock.phase,
              deliverySlots,
              enablingTool: 'schedule_delivery',
              reason: 'the elevator has no receiving slot in this phase',
            },
          };
        }
        const dueDay = numberArg(input, 'deliveryDay', state.clock.day);
        if (!Number.isInteger(dueDay) || dueDay < 1 || dueDay > 365) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { deliveryDay: dueDay },
          };
        }
        const bushels = numberArg(input, 'bushels', numberArg(input, 'qty', 0));
        if (!Number.isFinite(bushels) || bushels <= 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { bushels },
          };
        }
        const bookingLotId = stringArgAny(input, 'lotId', 'lot_id');
        if (bookingLotId.length > 0) {
          const bookingLot = state.inventory.find(
            (candidate) => candidate.id === bookingLotId,
          );
          if (bookingLot === undefined) {
            return {
              state,
              code: 'UNKNOWN_LOT',
              data: { lotId: bookingLotId },
            };
          }
          const bookingLien = lienSaleStatusForLot(state, bookingLot.id);
          if (bookingLien.saleBlocked) {
            return {
              state,
              code: bookingLien.code,
              data: {
                lotId: bookingLot.id,
                reason: 'lender is co-payee on pledged proceeds',
                enablingTool: bookingLien.enablingTool,
              },
            };
          }
        }
        const dueYearIndex =
          dueDay < state.clock.day
            ? state.clock.yearIndex + 1
            : state.clock.yearIndex;
        const channel = (context?.catalog?.markets.channels ?? []).find(
          (candidate) => candidate.id === dest,
        );
        const bookingUnit =
          channel?.capacity_unit === 'bunch' ||
          dest === 'florist_direct' ||
          dest === 'flower_cull'
            ? 'bunch'
            : 'bu';
        const already =
          bookingUnit === 'bunch'
            ? bookedDeliveryUnits(state, dest, dueDay, dueYearIndex)
            : bookedDeliveryBu(state, dest, dueDay, dueYearIndex);
        const npcBooked = competitorQueueBuForDay(state, dueDay, dest);
        const delivered =
          bookingUnit === 'bunch'
            ? 0
            : receivedReceivingBu(state, dest, dueDay, dueYearIndex);
        const capacityBu =
          bookingUnit === 'bunch'
            ? (channel?.daily_capacity_units ?? 2_400)
            : receivingCapacityBu(context?.catalog, dest);
        if (already + npcBooked + delivered + bushels > capacityBu + 1e-9) {
          let nextAvailableDay: number | null = null;
          for (let offset = 1; offset <= 8; offset += 1) {
            const day = ((dueDay - 1 + offset) % 365) + 1;
            const year =
              dueDay - 1 + offset >= 365 ? dueYearIndex + 1 : dueYearIndex;
            if (
              (bookingUnit === 'bunch'
                ? bookedDeliveryUnits(state, dest, day, year)
                : bookedDeliveryBu(state, dest, day, year)) +
                competitorQueueBuForDay(state, day, dest) +
                (bookingUnit === 'bunch'
                  ? 0
                  : receivedReceivingBu(state, dest, day, year)) +
                bushels <=
              capacityBu + 1e-9
            ) {
              nextAvailableDay = day;
              break;
            }
          }
          return {
            state,
            code: 'SLOT_FULL',
            data: {
              dest,
              deliveryDay: dueDay,
              bushels,
              booked: already + npcBooked + delivered,
              farmBookedBu: already,
              npcBookedBu: npcBooked,
              deliveredBu: delivered,
              capacityBu,
              nextAvailableDay,
            },
          };
        }
        const deliveryUnit = bookingUnit;
        const item = {
          id: nextDeliveryId(state),
          dueDay,
          dueYearIndex,
          kind: 'delivery',
          amountCents: null,
          productId: dest,
          quantity: bushels,
          unit: deliveryUnit,
        };
        return {
          state:
            deliveryUnit === 'bunch'
              ? { ...state, scheduled: [...state.scheduled, item] }
              : withFarmSlotReservation(
                  { ...state, scheduled: [...state.scheduled, item] },
                  dueDay,
                  dueYearIndex,
                  bushels,
                  dest,
                ),
          code: 'OK',
          data: item,
        };
      },
    },
  },
  {
    order: 54,
    tool: {
      name: 'settle_elevator',
      domain: 'logistics',
      action: 'settle_elevator',
      phase: 'M/A/E',
      description:
        'Settle an elevator ticket: pass lot_id for a hauled lot (applies drying, shrink, grade and mycotoxin dockage at the market price; incoming inspection always runs and inspect=true only surfaces the seeded defect detail in the result, which can only downgrade), or quantityBu/priceCentsPerBu for the legacy calculator.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const suppliedTicketId = stringArgAny(input, 'ticketId');
        const lotId = stringArgAny(input, 'lotId', 'lot_id', 'ticketId');
        if (lotId.length === 0) {
          const amount =
            numberArg(input, 'quantityBu', 0) *
              numberArg(input, 'priceCentsPerBu', 0) -
            numberArg(input, 'discountCents', 0) -
            numberArg(input, 'dryingCents', 0);
          return {
            state,
            code: 'PREVIEW_ONLY',
            data: {
              settlementCents: amount,
              calculator: true,
              previewOnly: true,
              reason: 'no lot: no cash, ledger or inventory mutation',
            },
          };
        }
        // The replay key is state-derived, so a retry is rejected before the
        // lot lookup even when the settled lot has already been consumed.
        const workOrderId =
          lotId.startsWith('L-') && lotId.endsWith('-ELEV')
            ? lotId.slice(2, -5)
            : lotId;
        let ticketId = elevatorSettlementTicketId({
          lotId,
          yearIndex: state.clock.yearIndex,
          day: state.clock.day,
          workOrderId,
        });
        // A retry may name the lot again or echo the receipt id returned by the
        // first posting. Both forms must hit the same one-posting guard; the
        // receipt id is not a lot lookup key, so checking only the derived id
        // would let an echoed `ticketId` reach a second ledger post.
        const replayed = (state.elevator?.settlements ?? []).find(
          (settlement) =>
            settlement.ticketId === ticketId ||
            (suppliedTicketId.length > 0 &&
              settlement.ticketId === suppliedTicketId),
        );
        if (replayed !== undefined) {
          return {
            state,
            code: 'ALREADY_SETTLED',
            data: {
              ticketId: replayed.ticketId,
              lotId,
              workOrderId,
            },
          };
        }
        const lotIndex = state.inventory.findIndex(
          (candidate) => candidate.id === lotId,
        );
        const lot = state.inventory[lotIndex];
        if (lot === undefined) {
          return { state, code: 'UNKNOWN_LOT', data: { lotId } };
        }
        // Unit integrity: the elevator ticket prices every line per bushel, so
        // a root-weight or bunch lot must never settle as if its own count were
        // bushels. A pounds-denominated grain/oilseed lot converts on the
        // catalog test-weight basis; the bushel quantity drives every rate.
        const lbPerBushel = isGrainWeightLot(lot)
          ? grainWeightLbPerBushel(lot.productId)
          : undefined;
        if (lot.unit !== 'bu' && lbPerBushel === undefined) {
          return {
            state,
            code: 'UNIT_MISMATCH',
            data: {
              lotId,
              expectedUnit: 'bu',
              actualUnit: lot.unit,
              reason: 'elevator settlement accepts bushel-grain lots only',
              enablingTool: 'sell_spot',
            },
          };
        }
        const saleGate = assertLotSaleable(
          lot,
          context?.catalog?.grainHandling,
        );
        if (saleGate !== null) {
          return {
            state,
            code: 'ELEVATOR_REJECTED',
            data: { lotId, ...saleGate },
          };
        }
        const lien = lienSaleStatusForLot(state, lotId);
        if (lien.saleBlocked) {
          return {
            state,
            code: lien.code,
            data: {
              lotId,
              reason: 'lender is co-payee on pledged proceeds',
              enablingTool: lien.enablingTool,
            },
          };
        }
        if (lot.storageStructureId !== 'elevator') {
          const haulOrders = state.workOrders.filter((order) => {
            const effect = order.effectData;
            return (
              effect !== undefined &&
              effect.kind === 'haul_grain' &&
              effect.lotId === lot.id
            );
          });
          const pendingHaul = haulOrders.find(
            (order) => order.status === 'proposed' || order.status === 'queued',
          );
          return {
            state,
            code: 'NOT_AT_ELEVATOR',
            data: {
              lotId,
              reason:
                'elevator settlement requires hauled grain (haul_load first)',
              enablingTool: 'haul_load',
              nextTool: 'activate_work_order',
              ...(pendingHaul === undefined
                ? {}
                : {
                    workOrderId: pendingHaul.id,
                    workOrderStatus: pendingHaul.status,
                    queuePosition:
                      haulOrders
                        .filter(
                          (order) =>
                            order.status === 'proposed' ||
                            order.status === 'queued',
                        )
                        .indexOf(pendingHaul) + 1,
                  }),
            },
          };
        }
        // Graded lots keep their dated shelf life and withdrawal hold at the
        // elevator ticket too; refuse before pricing or consuming the lot.
        const gradedBlock = gradedLotSettlementBlock(state, lot, state.clock);
        if (gradedBlock !== null) {
          return {
            state,
            code: gradedBlock.code,
            data: {
              lotId,
              reason: gradedBlock.reason,
              enablingTool: gradedBlock.enablingTool,
            },
          };
        }
        // Secondary-outlet parity: moisture, lien and the graded shelf-life
        // hold are checked above; the shared guard adds the byproduct
        // non-sale authority so an input lot cannot settle as elevator grain.
        const settlementBlock = lotSettlementGuard({
          state,
          lots: [lot],
          foodSafety: false,
          graded: false,
          lien: false,
          consent: true,
        });
        if (settlementBlock !== null) {
          return {
            state,
            code: settlementBlock.code,
            data: { lotId, ...settlementBlock },
          };
        }
        const cropId = lot.productId;
        const market = state.market ?? createMarketState();
        const marketCrop = cropId === 'corn_early' ? 'corn' : cropId;
        const requestedDest = stringArgAny(input, 'dest', 'destination');
        const rankedBuyerId = (lot as { buyerId?: unknown }).buyerId;
        const dest =
          requestedDest.length > 0
            ? requestedDest
            : typeof rankedBuyerId === 'string' && rankedBuyerId.length > 0
              ? rankedBuyerId
              : (lot.storageStructureId ?? 'elevator');
        const block = buyerStandingBlock(state, dest);
        if (block !== null) {
          return {
            state,
            code: block.code,
            data: {
              lotId,
              dest,
              enablingTool: block.enablingTool,
              reason: 'buyer is blacklisted',
            },
          };
        }
        const standing = getBuyerStanding(state, dest);
        const lotBushels =
          lbPerBushel === undefined ? lot.quantity : lot.quantity / lbPerBushel;
        const ranked = rankHaulDestinations(
          state,
          context,
          cropId,
          lotBushels,
          typeof lot.moisturePct === 'number' ? lot.moisturePct : 15,
          undefined,
          settlementGradeForLot(state, lot),
          false,
          // The grain is already physically at the booked receiver: resolve its
          // premium/basis from the engine terms even if capacity filled up since
          // the haul, so settlement cannot silently drop the booked terms.
          true,
        );
        // A caller-supplied destination must be a receiving buyer the engine
        // actually ranks; an arbitrary string must not settle at the raw quote.
        if (requestedDest.length > 0 && ranked.length > 0) {
          const requestedCanonical = canonicalDeliveryDest(requestedDest);
          const knownDest =
            ranked.some((offer) => offer.buyerId === requestedDest) ||
            ranked.some(
              (offer) =>
                canonicalDeliveryDest(offer.buyerId) === requestedCanonical,
            );
          if (!knownDest) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: {
                field: 'dest',
                dest: requestedDest,
                reason: 'unknown delivery destination',
                available: ranked.map((offer) => offer.buyerId),
                enablingTool: 'get_elevator_matrix',
              },
            };
          }
        }
        const rawMarketQuoteCents = marketPrice(market, marketCrop) ?? 0;
        const marketQuotePerBushel = rawMarketQuoteCents * (lbPerBushel ?? 1);
        const realized = destinationRealizedPriceCents(
          marketQuotePerBushel,
          ranked.some((offer) => offer.buyerId === dest) ? ranked : [],
          dest,
          lotBushels,
        );
        const buyerOffer = ranked.find((offer) => offer.buyerId === dest);
        const buyerPremiumCentsPerBu =
          realized.premiumCentsPerBu + realized.basisCentsPerBu;
        // Lot settlement marks to the engine market price, never a caller quote (accepted
        // for compatibility only). The no-lot legacy calculator keeps it; it posts no ledger.
        const callerPrice = numberArg(input, 'priceCentsPerBu', 0);
        const callerBasis = numberArg(input, 'basisCentsPerBu', 0);
        const callerPremium = numberArg(input, 'premiumCentsPerBu', 0);
        const callerPriceArgs = [
          ...(input['priceCentsPerBu'] !== undefined
            ? ['priceCentsPerBu']
            : []),
          ...(input['basisCentsPerBu'] !== undefined
            ? ['basisCentsPerBu']
            : []),
          ...(input['premiumCentsPerBu'] !== undefined
            ? ['premiumCentsPerBu']
            : []),
        ];
        if (callerPriceArgs.length > 0) {
          const ignoredArgs = [
            ...new Set([
              ...callerPriceArgs,
              ...callerAttestationIgnoredArgs(input),
            ]),
          ];
          return {
            state,
            code: 'INVALID_SALE',
            data: {
              rejectionCode: 'CALLER_PRICING_IGNORED',
              ignoredArgs,
              retryWithoutArgs: ignoredArgs,
              field: callerPriceArgs[0],
              lotId,
              reason: 'elevator settlement price is engine-controlled',
              enablingTool: 'get_elevator_matrix',
            },
          };
        }
        const marketPriceCents =
          lbPerBushel === undefined
            ? realized.realizedPriceCentsPerBu
            : realized.realizedPriceCentsPerBu / lbPerBushel;
        // The shared standing accessor blends reputation and delivery-window
        // misses, so every crop outlet prices a missed window identically.
        const buyerScore = standing.score;
        if (!(marketPriceCents > 0)) {
          return {
            state,
            code: 'INVALID_SALE',
            data: { crop: cropId, reason: 'no elevator price available' },
          };
        }
        const requestedQuantityBu = numberArg(input, 'quantityBu', 0);
        const quantity = Math.min(
          lot.quantity,
          requestedQuantityBu > 0
            ? lbPerBushel === undefined
              ? requestedQuantityBu
              : Math.round(requestedQuantityBu * lbPerBushel)
            : lot.quantity,
        );
        const quantityBu =
          lbPerBushel === undefined ? quantity : quantity / lbPerBushel;
        // A partial settlement leaves the lot alive, so its replay key carries
        // the settled bushels. A retried partial matches its own key (rejected)
        // while a second, differently sized partial gets a fresh key. Whole-lot
        // settlements keep the base id.
        if (quantity < lot.quantity - 1e-9) {
          const settledBu = Math.round(quantity * 1000) / 1000;
          // Same-day partial settlements need distinct replay keys even when
          // the settled bushels repeat, so include the per-lot/day settlement
          // index. Replays echo the issued `ticketId`, which the early guard
          // matches verbatim.
          const priorSameDay = (state.elevator?.settlements ?? []).filter(
            (settlement) =>
              settlement.lotId === lotId &&
              settlement.yearIndex === state.clock.yearIndex &&
              settlement.day === state.clock.day,
          ).length;
          ticketId = `${elevatorSettlementTicketId({
            lotId,
            yearIndex: state.clock.yearIndex,
            day: state.clock.day,
            workOrderId,
          })}-Q${settledBu}-N${priorSameDay + 1}`;
          const partialReplay = (state.elevator?.settlements ?? []).find(
            (settlement) => settlement.ticketId === ticketId,
          );
          if (partialReplay !== undefined) {
            return {
              state,
              code: 'ALREADY_SETTLED',
              data: {
                ticketId: partialReplay.ticketId,
                lotId,
                workOrderId,
              },
            };
          }
        }
        const queueDest = lot.storageStructureId ?? 'elevator';
        const receiving = unifiedReceivingQueue(
          state,
          dest,
          quantityBu,
          quantityBu,
          context?.catalog,
        );
        const queuedBu = receiving.queuedBu;
        const queueWaitHours = receiving.queueWaitHours;
        if (receiving.throughput.deferredOfferedBu > 1e-9) {
          return {
            state,
            code: 'DELIVERY_DEFERRED',
            data: {
              lotId,
              dest,
              storageStructureId: queueDest,
              quantity,
              queuedBu,
              deferredBu: receiving.throughput.deferredOfferedBu,
              queueWaitHours,
            },
          };
        }
        const handlingProfile = context?.catalog?.grainHandling.profiles.find(
          (profile) =>
            profile.crop_id === cropId || profile.crop_id === marketCrop,
        );
        const dryingGate = handlingProfile?.elevator_drying_gate_pct;
        const moisturePct =
          typeof lot.moisturePct === 'number' ? lot.moisturePct : null;
        // A lot dried earlier with `dry_batch` already paid its drying charge
        // in cash. Credit any such recorded charge so settlement never bills
        // the same drying twice; an undried wet lot pays the elevator rate.
        const paidDryingValue = (lot as { dryingFeePaidCents?: unknown })
          .dryingFeePaidCents;
        const paidDryingCents =
          typeof paidDryingValue === 'number' &&
          Number.isFinite(paidDryingValue)
            ? paidDryingValue
            : null;
        const shrinkRate =
          handlingProfile?.elevator_shrink_pct_per_moisture_point;
        // One wet-lot authority for every outlet: fee and shrink come from the
        // published catalog profile, the already-paid credit is capped once,
        // and an outlet without a drying service posts zero (never 8c invented).
        const wet = wetLotSettlementAdjustment({
          quantity: quantityBu,
          moisturePct,
          dryingGatePct: dryingGate ?? null,
          dryingFeeCentsPerBuPerPoint: catalogRangeMidpoint(
            handlingProfile?.elevator_drying_fee_cents_per_bu_per_point,
          ),
          shrinkPctPerMoisturePoint: catalogRangeMidpoint(shrinkRate),
          dryingFeePaidCents: paidDryingCents,
        });
        const dryingFeeAlreadyPaidCents = wet.dryingFeeAlreadyPaidCents;
        const dryingFeeCents = wet.dryingFeeCents;
        const settlement = {
          grossQuantityBu: quantityBu,
          paidQuantityBu: wet.paidQuantityBu,
          shrinkQuantityBu: wet.shrinkQuantityBu,
          shrinkPct: wet.shrinkPct,
        };
        const paidQuantityLotUnits =
          lbPerBushel === undefined
            ? settlement.paidQuantityBu
            : Math.round(settlement.paidQuantityBu * lbPerBushel);
        // Bin-mixing provenance is resolved before grading: lots sharing a
        // receiving structure with a moisture spread above the limit rot
        // together and take the bin down the grade ladder at settlement.
        const moistureSpreadPts = binMoistureSpreadPts(state, lot);
        const crackedPct =
          typeof lot.harvestReport?.crackedGrainPct === 'number'
            ? lot.harvestReport.crackedGrainPct
            : 0;
        // One risk readout: the lot's recorded bin temperature and the shared
        // catalog/DON/aeration context, never a neutral 20 C re-derivation.
        const risk = mycotoxinRiskIndex(
          moisturePct ?? 14,
          lotBinTemperatureC(lot),
          lot.wetHoldingHours ?? 0,
          mycotoxinRiskContextForLot(lot),
        );
        const suspect = risk >= SAMPLE_GRADE_MYCOTOXIN_THRESHOLD;
        // Inspection-defect reveal runs before grade resolution so a revealed
        // defect can downgrade the lot the elevator actually sees.
        const seed =
          typeof context?.seed === 'string' ? context.seed : 'farmbench';
        const reveal = inspectionDefectReveal({
          lotId: lot.id,
          quantityBu: settlement.paidQuantityBu,
          priceCentsPerBu: marketPriceCents,
          ...(moisturePct === null ? {} : { moisturePct }),
          wetHoldingHours: lot.wetHoldingHours ?? 0,
          crackedGrainPct: crackedPct,
          seed,
          day: state.clock.day,
        });
        let effectiveGrade: string = settlementGradeForLot(state, lot);
        if (reveal?.revealed === true) {
          const index = BIN_GRADE_LADDER.indexOf(
            effectiveGrade as (typeof BIN_GRADE_LADDER)[number],
          );
          effectiveGrade =
            index < 0
              ? 'sample'
              : (BIN_GRADE_LADDER[
                  Math.min(BIN_GRADE_LADDER.length - 1, index + 1)
                ] ?? 'sample');
        }
        // The lot's settled value already carries harvest quality, grade and
        // IP/malting premiums; the graded market quote is the floor and the
        // fallback when a lot has no settled value. Caller marks are ignored.
        const gradedRegisterPrice = isGradedLotId(lot.id)
          ? gradedLotPriceCentsPerUnit(lot)
          : undefined;
        const settledPricing = settledLotPriceCents({
          quantity: lot.quantity,
          ...(typeof lot.valueCents === 'number' && lot.valueCents > 0
            ? { valueCents: lot.valueCents }
            : {}),
          ...(typeof (lot as { valueCentsPerUnit?: unknown })
            .valueCentsPerUnit === 'number'
            ? {
                valueCentsPerUnit: (
                  lot as { valueCentsPerUnit?: number | null }
                ).valueCentsPerUnit,
              }
            : {}),
          ...(typeof (lot as { settledValueFactor?: unknown })
            .settledValueFactor === 'number'
            ? {
                settledValueFactor: (
                  lot as { settledValueFactor?: number | null }
                ).settledValueFactor,
              }
            : {}),
          ...(typeof (lot as { qualityIndex?: unknown }).qualityIndex ===
          'number'
            ? {
                qualityIndex: (lot as { qualityIndex?: number | null })
                  .qualityIndex,
              }
            : {}),
          basePriceCentsPerUnit: marketPriceCents,
          grade: effectiveGrade,
          // A graded post-harvest lot carries an engine-owned register price
          // that includes the packhouse premium: its book value is a cost
          // basis, and the elevator must not cap it at the raw market quote.
          marketPriceCentsPerUnit:
            gradedRegisterPrice === undefined
              ? marketPriceCents
              : Math.max(marketPriceCents, gradedRegisterPrice),
          counterpartyPriceMultiplier: standing.priceMultiplier,
          includePriceBreakdown: true,
          // The ranked buyer quote (market + premium + basis) is the price
          // authority; the lot's pre-sale book value is a cost basis only, so
          // it cannot clip the premium the ranking advertised into cash.
          ...(realized.buyerId === undefined &&
          gradedRegisterPrice === undefined
            ? {}
            : { bookValueIsCostBasisOnly: true }),
          ...lotQualityPricingInputs(
            lot,
            hasOpenBuyerContract(state.market?.contracts, lot.productId),
          ),
        });
        if (settledPricing.refusal !== undefined) {
          return {
            state: withSaleRefusalPersisted(
              state,
              lot.id,
              settledPricing.refusal,
            ),
            code: settledPricing.refusal.code,
            data: {
              lotId: lot.id,
              reason: settledPricing.refusal.reason,
              payableCents: 0,
              settlementCents: 0,
              ...(settledPricing.refusal.enablingTool === undefined
                ? {}
                : { enablingTool: settledPricing.refusal.enablingTool }),
              ...(settledPricing.disposal === undefined
                ? {}
                : { disposal: settledPricing.disposal }),
            },
          };
        }
        const flooredPriceCentsPerUnit = settledPricing.priceCentsPerUnit;
        // Exactly-once authority: `settledLotPriceCents` already applied the
        // standing accessor multiplier to this floor. Re-running
        // `applyReputationTermsToSettlement` here would compound a second,
        // different terms multiplier into cash (1.05 x 1.1).
        let price = flooredPriceCentsPerUnit;
        const crackedDockage = crackedGrainDockageCents(
          paidQuantityLotUnits,
          price,
          crackedPct,
        );
        // Malting settlement wiring: in-spec barley earns the published
        // premium (with the in-band quality gradient), failed spec falls back
        // to a lower feed price. One shared helper keeps this rail and spot
        // from drifting; the adjustment rides the per-unit price handed to
        // sellSpotLot so it reaches cash. The malting increment is contract-
        // only: without a signed malting contract whose delivery window is
        // open the elevator pays the plain graded market price and points the
        // agent at the contract rail.
        let maltingApplied = false;
        let maltingRevenue: number | null = null;
        let maltingContractEnablingTool: string | null = null;
        if (cropId === 'barley') {
          const maltingContract = (
            signedSpecialtyContractsFor(state)?.contracts ?? []
          ).find(
            (contract) =>
              contract.programmeId === 'malting_barley' &&
              contract.status === 'signed',
          );
          const deliveryYearIndex =
            maltingContract?.deliveryYearIndex ?? state.clock.yearIndex;
          const daysUntilDelivery =
            maltingContract?.deliveryDay === undefined
              ? 0
              : (deliveryYearIndex - state.clock.yearIndex) * 365 +
                maltingContract.deliveryDay -
                state.clock.day;
          const maltingWindowOpen =
            maltingContract !== undefined && daysUntilDelivery <= 0;
          const maltingTerms = specialtyProgrammeTerms('malting_barley');
          const maltingDocsComplete =
            maltingContract !== undefined &&
            maltingTerms.documents.every((document) =>
              maltingContract.documents.includes(document),
            );
          const maltingGates =
            maltingContract === undefined
              ? undefined
              : specialtyIdentityGates(
                  'malting_barley',
                  deriveIdentityRecord(state, lot, 'malting_barley'),
                );
          const maltingIdentityMet = maltingGates?.allMet === true;
          const maltingContractAvailable =
            maltingWindowOpen &&
            maltingDocsComplete &&
            maltingIdentityMet &&
            !maltingContract.settledLotIds.includes(lot.id);
          const report = lot.harvestReport;
          const topLevelGermination = (
            lot as { readonly germinationPct?: number }
          ).germinationPct;
          const adjustment = maltingBarleyPriceAdjustment({
            grade: settlementGradeForLot(state, lot),
            proteinPct: lot.proteinPct ?? report?.proteinPct,
            moisturePct:
              typeof lot.moisturePct === 'number' ? lot.moisturePct : null,
            germinationPct: topLevelGermination ?? report?.germinationPct,
            donRiskPct: lot.donRiskPct,
            fusariumRejected: lot.fusariumRejected,
          });
          if (adjustment.applied && maltingContractAvailable) {
            maltingRevenue = maltingBarleySettlementCents({
              quantity: settlement.paidQuantityBu,
              contractPriceCents: price + adjustment.premiumCentsPerBu,
              feedPriceCents: Math.max(
                1,
                price - adjustment.feedDiscountCentsPerBu,
              ),
              discountCents: 0,
              specsMet: adjustment.specsMet,
            });
            price = Math.max(
              1,
              Math.round(maltingRevenue / settlement.paidQuantityBu),
            );
            maltingApplied = true;
          } else if (adjustment.applied) {
            maltingContractEnablingTool =
              maltingContract === undefined
                ? 'settle_specialty_contract'
                : !maltingWindowOpen
                  ? 'advance_one_day'
                  : !maltingDocsComplete
                    ? 'file_specialty_document'
                    : (specialtyGateEnablingTool(
                        maltingGates === undefined
                          ? []
                          : specialtyIdentityFailures(maltingGates),
                      ) ?? 'sample_lot');
          }
        }
        const certificationDefinitions = certificationDefinitionsFor(context);
        const certificationOutcome = resolveCertificationSale({
          state,
          definitions: certificationDefinitions,
          cropId: marketCrop,
          seed,
          clock: state.clock,
          saleUnits: quantity,
          saleValueCents: Math.max(1, Math.round(price * quantity)),
          recordViolation,
        });
        // The certification premium rides the paid price into cash, so it must
        // also be printed as its own ticket line. Capture the pre-certification
        // price to keep the grade haircut and the premium from double-counting.
        const priceBeforeCertification = price;
        price = Math.max(
          1,
          Math.round(price * (1 + certificationOutcome.premiumPct / 100)),
        );
        const certificationPremiumCents = Math.max(
          0,
          Math.round(paidQuantityLotUnits * price) -
            Math.round(paidQuantityLotUnits * priceBeforeCertification),
        );
        // Bin-mixing dockage is a real cash dock, not just a grade step: the
        // preview `elevatorDockagePreview` advertises this same share.
        const mixingDockage = binMixingDockageCents(
          paidQuantityLotUnits,
          price,
          moistureSpreadPts,
        );
        const inspectionDockage = reveal?.dockageCents ?? 0;
        const extraDockageCents =
          crackedDockage + mixingDockage + inspectionDockage;
        // The ticket prints the raw destination quote and derives every dock
        // from the same per-unit price chain `settledLotPriceCents` applied, so
        // the grade line reconciles to the quote and the value cap, storage,
        // reputation and crop docks stay visible instead of being folded into
        // a back-solved gross.
        const priceChain = settledPricing.priceBreakdown;
        const quoteTotal = (unitCents: number): number =>
          Math.round(unitCents * paidQuantityLotUnits);
        const rawQuoteTotalCents = quoteTotal(
          priceChain?.rawMarketCentsPerUnit ?? marketPriceCents,
        );
        const gradeAdjustedTotalCents = quoteTotal(
          priceChain?.gradeAdjustedCentsPerUnit ??
            settledPricing.gradeAdjustedMarketPriceCents,
        );
        const valueCapTotalCents = quoteTotal(
          priceChain?.afterValueCapCentsPerUnit ??
            settledPricing.gradeAdjustedMarketPriceCents,
        );
        const storageTotalCents = quoteTotal(
          priceChain?.afterStorageDockCentsPerUnit ??
            settledPricing.gradeAdjustedMarketPriceCents,
        );
        const reputationTotalCents = quoteTotal(
          priceChain?.afterReputationCentsPerUnit ??
            settledPricing.gradeAdjustedMarketPriceCents,
        );
        const deliveryTotalCents = quoteTotal(
          priceChain?.afterDeliveryPenaltyCentsPerUnit ??
            settledPricing.gradeAdjustedMarketPriceCents,
        );
        const dockTotalCents = quoteTotal(
          priceChain?.finalCentsPerUnit ?? flooredPriceCentsPerUnit,
        );
        const gradeHaircutCents = ticketGradeDiscountCents(
          rawQuoteTotalCents,
          0,
          gradeAdjustedTotalCents,
        );
        const lotValueCapCents = Math.max(
          0,
          gradeAdjustedTotalCents - valueCapTotalCents,
        );
        const storageDockCents = Math.max(
          0,
          valueCapTotalCents - storageTotalCents,
        );
        const reputationAdjustmentCents =
          reputationTotalCents - storageTotalCents;
        const deliveryPenaltyCents = Math.max(
          0,
          reputationTotalCents - deliveryTotalCents,
        );
        const cropDockCents = Math.max(0, deliveryTotalCents - dockTotalCents);
        const maltingAdjustmentCents =
          Math.round(
            settlement.paidQuantityBu *
              priceBeforeCertification *
              (lbPerBushel ?? 1),
          ) - dockTotalCents;
        const moisturePreview =
          moisturePct === null
            ? null
            : moistureSettlementPreview(
                marketPriceCents,
                moisturePct,
                dryingGate ?? 15.5,
                FIELD_DRYDOWN_FORECAST_DAYS,
                catalogRangeMidpoint(
                  handlingProfile?.field_drydown_rate_pct_per_day,
                ) ?? 0.5,
              );
        const sale = sellSpotLot(
          certificationOutcome.state,
          lot.id,
          cropId,
          quantity,
          price,
          state.clock,
          dryingFeeCents,
          paidQuantityLotUnits,
          `Elevator settlement: ${lot.id}`,
          'cash',
          false,
          // The price is the canonical lot settlement plus the documented
          // malting and certification stages, never a caller mark, so the
          // anti-mint clamp must not re-derive a second base. Passing it as the
          // authoritative price keeps the sample-grade clamp on this
          // destination-realized quote instead of the default elevator quote.
          true,
          price,
        );
        const adjustment = Math.min(extraDockageCents, sale.revenueCents);
        const finalRevenue = sale.revenueCents - adjustment;
        let ledger = sale.state.ledger;
        let cashCents = accountBalanceCents(ledger, 'cash');
        if (adjustment > 0) {
          ledger = postLedgerEntry(
            ledger,
            state.clock,
            `Grade dockage: ${lot.id}`,
            [
              {
                accountId: 'cash',
                direction: 'credit',
                amountCents: adjustment,
              },
              {
                accountId: 'marketing',
                direction: 'debit',
                amountCents: adjustment,
              },
            ],
          );
          cashCents = accountBalanceCents(ledger, 'cash');
        }
        const reputedState = recordBuyerSale(sale.state, dest, finalRevenue);
        // A haul completion already posted the elevator queue idle for this
        // lot (its receiving record carries the posted cents). Settlement must
        // not charge the same wait twice; disclose what was posted instead.
        const haulReceiptRecord = (
          state.elevator?.receivingDeliveries ?? []
        ).find((record) => haulReceiptLotId(record.workOrderId) === lot.id);
        const queueIdleAlreadyPostedCents =
          haulReceiptRecord?.queueIdleCents ?? 0;
        const queueCostCents =
          queueIdleAlreadyPostedCents > 0 ? 0 : receiving.idleCostCents;
        if (queueCostCents > 0) {
          ledger = postLedgerEntry(
            ledger,
            state.clock,
            `Elevator queue idle: ${lot.id}`,
            [
              {
                accountId: 'marketing',
                direction: 'debit',
                amountCents: queueCostCents,
              },
              {
                accountId: 'cash',
                direction: 'credit',
                amountCents: queueCostCents,
              },
            ],
          );
          cashCents = accountBalanceCents(ledger, 'cash');
        }
        // The ticket states the paid bushels at the raw destination quote with
        // the grade haircut, lot-value cap, storage dock, reputation, delivery
        // penalty, crop dock and malting premium as separate lines, then the
        // explicit fees. Its net reconciles to posted cash.
        const settlementTicketInput: SettlementTicketInput = {
          quantityBu: settlement.grossQuantityBu,
          shrinkQuantityBu: settlement.shrinkQuantityBu,
          priceCentsPerBu:
            (priceChain?.rawMarketCentsPerUnit ?? marketPriceCents) *
            (lbPerBushel ?? 1),
          certificationPremiumCents,
          dryingFeeCents,
          gradeDiscountCents: gradeHaircutCents,
          lotValueCapCents,
          storageDockCents,
          reputationAdjustmentCents,
          deliveryPenaltyCents,
          cropDockCents,
          maltingAdjustmentCents,
          crackedDockageCents: crackedDockage,
          inspectionDockageCents: inspectionDockage,
          mixingDockageCents: mixingDockage,
          queueCostCents,
        };
        const settlementTicket = buildSettlementTicket(settlementTicketInput);
        const settlementCents = settlementTicket.netCents;
        // Reconcile the advertised receipt to the cash the ledger actually
        // posted. A variance means the ticket is not authoritative, so fail
        // closed with the unchanged state instead of crediting an unverified
        // amount.
        const cashPosted =
          accountBalanceCents(ledger, 'cash') -
          accountBalanceCents(state.ledger, 'cash');
        const reconciliation = settlementCashReconciliation(
          settlementTicket,
          Math.max(0, cashPosted),
        );
        if (!reconciliation.reconciled) {
          return {
            state,
            code: 'SETTLEMENT_RECONCILIATION_FAILED',
            data: {
              ticketId,
              lotId: lot.id,
              cashPosted,
              expectedCents: settlementTicket.netCents,
              varianceCents: reconciliation.varianceCents,
            },
          };
        }
        const persisted = persistElevatorSettlement(reputedState, {
          ticketId,
          lotId: lot.id,
          yearIndex: state.clock.yearIndex,
          day: state.clock.day,
          netCents: cashPosted,
          workOrderId,
          lines: settlementTicket.lines,
          grossCents: settlementTicket.grossCents,
          deductionsCents: settlementTicket.deductionsCents,
          appliedGrade: effectiveGrade,
          ...(typeof lot.grade === 'string' && lot.grade.length > 0
            ? { harvestGrade: lot.grade }
            : {}),
        });
        // Disclose the grade a wet elevator lot would earn if dried first, so
        // the double moisture signal (grade haircut + drying fee/shrink) is
        // visible before the agent commits the next wet load.
        const dryingFirstAdvisory = (() => {
          if (
            wet.dryingFeeStatus !== 'charged' ||
            effectiveGrade !== 'high moisture'
          ) {
            return null;
          }
          const bands = grainMoistureBandsForCrop(lot.productId);
          const postDryingGrade = grainGradeAfterDrying(
            effectiveGrade,
            dryingGate ?? bands.safeMaxPct ?? 15,
            bands.safeMaxPct,
          );
          if (postDryingGrade === null || postDryingGrade === effectiveGrade) {
            return null;
          }
          const priceNow = qualityAdjustedPriceCents(
            marketPriceCents,
            effectiveGrade,
          );
          const priceAfter = qualityAdjustedPriceCents(
            marketPriceCents,
            postDryingGrade,
          );
          const gainPerUnit = Math.max(0, priceAfter - priceNow);
          return {
            postDryingGrade,
            dryingFirstPriceGainCentsPerUnit: gainPerUnit,
            dryingFirstSavesCents: Math.round(
              gainPerUnit * paidQuantityLotUnits,
            ),
            dryingFirstTool: 'manage_storage',
            dryingFirstAction: 'dry_batch',
          };
        })();
        return {
          state: {
            ...persisted.state,
            ledger,
            programsState: {
              applications: reputedState.programsState?.applications ?? [],
              // The retired `delivery_miss:` funds key is no longer written:
              // delivery windows now post a once-keyed realized cash loss, so
              // other programme funds are carried through untouched.
              funds: reputedState.programsState?.funds ?? {},
            },
            finance: { ...reputedState.finance, cashCents },
            ...(reveal?.revealed === true
              ? {
                  notices: [
                    ...reputedState.notices,
                    {
                      id: `NOTICE-INSPECTION-${lot.id}`,
                      day: state.clock.day,
                      yearIndex: state.clock.yearIndex,
                      phase: state.clock.phase,
                      code: 'INSPECTION_DEFECT',
                      message: `Receiving inspection revealed a hidden defect in ${lot.id}; dockage ${reveal.dockageCents}c`,
                    },
                  ],
                }
              : {}),
          },
          code: 'OK',
          data: {
            lotId,
            ticketId,
            workOrderId,
            quantity,
            dest,
            buyerId: realized.buyerId ?? dest,
            rankedBuyerId: rankedBuyerId ?? dest,
            buyerReputationScore: buyerScore,
            buyerStanding: standing.deliveryStanding,
            deliveryEnforcementEnabled: effectiveDeliveryEnforcement(
              state,
              input['enforceDelivery'],
            ),
            rankedBuyerPremiumCentsPerBu: buyerPremiumCentsPerBu,
            premiumCentsPerBu: realized.premiumCentsPerBu,
            basisCentsPerBu: realized.basisCentsPerBu,
            realizedPriceCentsPerBu: realized.realizedPriceCentsPerBu,
            rankedNetRevenueCents: buyerOffer?.netRevenueCents ?? 0,
            flooredPriceCentsPerUnit,
            reputationTermsMultiplier: standing.termsMultiplier,
            paidQuantity: paidQuantityLotUnits,
            priceCentsPerUnit: price,
            ...(certificationOutcome.premiumPct > 0
              ? { certificationPremiumPct: certificationOutcome.premiumPct }
              : {}),
            ...(certificationOutcome.fraudCaught
              ? { certificationFraudCaught: true }
              : {}),
            enrolledAcres: certificationOutcome.enrolledAcres,
            certificationSaleUnits: certificationOutcome.saleUnits,
            certificationProrationBasis: certificationOutcome.prorationBasis,
            certificationAnnualValueCapCents:
              certificationOutcome.annualEligibleValueCents,
            certificationEligibleSaleValueCents:
              certificationOutcome.eligibleSaleValueCents,
            ...(certificationOutcome.premiumWithheldReason === null
              ? {}
              : {
                  premiumWithheldReason:
                    certificationOutcome.premiumWithheldReason,
                  recordsIncompleteApplicationIds:
                    certificationOutcome.recordsIncompleteApplicationIds,
                  suspendedApplicationIds:
                    certificationOutcome.suspendedApplicationIds,
                  enablingTool: 'log_certification_record',
                }),
            rawQuoteCentsPerBu: marketPriceCents,
            ignoredArgs: [
              ...new Set([
                ...(callerPrice > 0 ? ['priceCentsPerBu'] : []),
                ...(callerBasis !== 0 ? ['basisCentsPerBu'] : []),
                ...(callerPremium !== 0 ? ['premiumCentsPerBu'] : []),
                ...(Object.hasOwn(input, 'inspect') ? ['inspect'] : []),
                ...callerAttestationIgnoredArgs(input),
              ]),
            ],
            dryingFeeCents,
            dryingService: wet.dryingService,
            dryingFeeStatus: wet.dryingFeeStatus,
            ...(dryingFeeAlreadyPaidCents > 0
              ? { dryingFeeAlreadyPaidCents }
              : {}),
            shrinkQuantityBu: settlement.shrinkQuantityBu,
            grade: effectiveGrade,
            ...(dryingFirstAdvisory === null ? {} : dryingFirstAdvisory),
            gradeDiscountCents: gradeHaircutCents,
            canonicalGradeHaircutCents: gradeHaircutCents,
            extraDockageCents,
            crackedGrainPct: crackedPct,
            crackedDockageCents: crackedDockage,
            mixingDockageCents: mixingDockage,
            moistureSpreadPts,
            ...(maltingApplied
              ? {
                  maltingApplied: true,
                  maltingRevenueCents: maltingRevenue,
                }
              : {}),
            ...(maltingContractEnablingTool === null
              ? {}
              : {
                  maltingApplied: false,
                  maltingContractRequired: true,
                  maltingEnablingTool: maltingContractEnablingTool,
                }),
            mycotoxinRisk: Math.round(risk),
            mycotoxinRiskCoefficient: MYCOTOXIN_RISK_COEFFICIENT,
            mycotoxinSuspect: suspect,
            ...(moisturePreview === null
              ? {}
              : {
                  advisoryMoistureDiscountPreviewCents:
                    moisturePreview.moistureDiscountCents,
                  projectedMoisturePctAfterDrydown:
                    moisturePreview.projectedMoisturePct,
                }),
            ...(reveal.revealed || input['inspect'] === true
              ? {
                  inspectionDefect: {
                    revealed: reveal.revealed,
                    defectRate: reveal.defectRate,
                    dockageCents: reveal.dockageCents,
                  },
                }
              : {}),
            queuedBu,
            farmBookedBu: receiving.farmBookedBu,
            npcBookedBu: receiving.npcBookedBu,
            queueWaitHours,
            queueCostCents,
            queueIdleChargedAt:
              queueIdleAlreadyPostedCents > 0
                ? 'haul_completion'
                : queueCostCents > 0
                  ? 'settle_elevator'
                  : 'none',
            ...(queueIdleAlreadyPostedCents > 0
              ? { queueIdleChargedCents: queueIdleAlreadyPostedCents }
              : {}),
            revenueCents: finalRevenue,
            netRevenueCents: finalRevenue - queueCostCents,
            settlementCents,
            settlementTicket,
            ticketLines: settlementTicket.lines,
            // The per-bushel handling fee is charged exactly once, when the
            // haul work order completes (storage debit / cash credit). The
            // settlement receipt therefore carries no handling line; this
            // states the split so the receipt net is not mistaken for the
            // total elevator cost.
            handlingCentsPerBu: ELEVATOR_HANDLING_CENTS_PER_BU,
            handlingFeePostedBy: 'haul_completion',
            handlingFeeNote:
              'Handling is posted once at haul completion (storage debit / cash credit); the settlement receipt net covers the sale cash only.',
          },
        };
      },
    },
  },
  {
    order: 54.5,
    tool: {
      name: 'file_disaster_aid_documents',
      domain: 'logistics',
      action: 'file_disaster_aid_documents',
      phase: 'M/A/E',
      description:
        "File state-backed loss documents for a declared disaster before claiming aid. Anchors event, loss day, acres and documents so claim_disaster_aid can verify instead of trusting caller strings. Pass kind=feed|grazing to file the kind-specific pair get_disaster_aid_status publishes; omit it to file the full union. Pass fieldId to cap acres at that field's persisted area.",
      invoke: (state, args) => {
        const input = asRecord(args);
        const eventId = stringArgAny(input, 'eventId', 'event_id');
        const lossDay = numberArg(
          input,
          'lossDay',
          numberArg(input, 'loss_day', state.clock.day),
        );
        const acres = numberArg(input, 'acres', 0);
        const rawFieldId = stringArgAny(input, 'fieldId', 'field_id');
        const fieldId = rawFieldId === '' ? undefined : rawFieldId;
        const rawKind = stringArg(input, 'kind');
        if (
          rawKind.length > 0 &&
          !(DISASTER_AID_KINDS as readonly string[]).includes(rawKind)
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { kind: rawKind, allowed: [...DISASTER_AID_KINDS] },
          };
        }
        const kind = rawKind as DisasterAidKind | '';
        const documents = Array.isArray(input['documents'])
          ? (input['documents'] as unknown[]).filter(
              (id): id is string => typeof id === 'string',
            )
          : Array.isArray(input['filedDocuments'])
            ? (input['filedDocuments'] as unknown[]).filter(
                (id): id is string => typeof id === 'string',
              )
            : [];
        if (
          eventId.length === 0 ||
          !Number.isSafeInteger(lossDay) ||
          lossDay < 1 ||
          lossDay > 365 ||
          lossDay > state.clock.day ||
          !Number.isFinite(acres) ||
          acres <= 0 ||
          documents.some(
            (id) =>
              !(DISASTER_AID_DOCUMENT_IDS as readonly string[]).includes(id),
          )
        ) {
          return { state, code: 'VALIDATION_ERROR', data: { eventId } };
        }
        if (
          fieldId !== undefined &&
          !state.fields.some((field) => field.id === fieldId)
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { fieldId, reason: 'unknown field for disaster aid filing' },
          };
        }
        const aidKind: DisasterAidKind = kind === '' ? 'feed' : kind;
        const acreCeiling = aidAcreageCeilingFor(state, fieldId, aidKind);
        if (acres > acreCeiling) {
          return {
            state,
            code: 'INVALID_ACRES',
            data: {
              eventId,
              acres,
              maxAcres: acreCeiling,
              kind: aidKind,
              ...(fieldId === undefined ? {} : { fieldId }),
            },
          };
        }
        if (!disasterEventActiveOnDay(state, eventId, lossDay)) {
          return {
            state,
            code: 'UNLINKED_EVENT',
            data: {
              eventId,
              lossDay,
              enablingTool: 'get_disaster_aid_status',
            },
          };
        }
        const requiredDocuments =
          kind === '' ? REQUIRED_AID_DOCUMENTS : aidRequiredDocuments(kind);
        const missing = requiredDocuments.filter(
          (id) => !documents.includes(id),
        );
        if (missing.length > 0) {
          return {
            state,
            code: 'MISSING_DOCUMENT',
            data: { eventId, missing, requiredDocuments },
          };
        }
        // Grazing documents are state-backed: the farm must hold persisted
        // pasture acreage and a standing-forage record, not just caller ids.
        if (aidKind === 'grazing') {
          const evidence = aidEvidenceForKind(state, 'grazing', fieldId);
          if (!evidence.pastureRecord || evidence.acres <= 0) {
            return {
              state,
              code: 'UNVERIFIED_DOCUMENT',
              data: {
                eventId,
                kind: aidKind,
                pastureAcres: evidence.acres,
                reason:
                  'grazing aid requires persisted pasture acreage and a standing-forage record',
                enablingTool: 'establish_paddock',
              },
            };
          }
        }
        // The 30-day notice window is enforced where the filing is recorded, so
        // a late filing is refused instead of surfacing only at claim time.
        if (
          !claimNoticeMet(lossDay, state.clock.day, DISASTER_AID_NOTICE_DAYS)
        ) {
          return {
            state,
            code: 'DEADLINE_PASSED',
            data: {
              eventId,
              lossDay,
              filedDay: state.clock.day,
              noticeDays: DISASTER_AID_NOTICE_DAYS,
              reason: 'the loss must be reported within 30 days',
            },
          };
        }
        const next = recordAidFiling(state, {
          eventId,
          yearIndex: state.clock.yearIndex,
          lossDay,
          filedDay: state.clock.day,
          acres,
          ...(fieldId === undefined ? {} : { fieldId }),
          documents,
        });
        if (next === state) {
          const persisted = aidFilingFor(state, eventId, state.clock.yearIndex);
          return {
            state,
            code: 'ALREADY_FILED',
            data: {
              eventId,
              requestedLossDay: lossDay,
              persistedLossDay: persisted?.lossDay ?? null,
              persistedFiledDay: persisted?.filedDay ?? null,
              persistedAcres: persisted?.acres ?? null,
              reason:
                'the existing filing is retained unchanged; re-filing cannot rewrite it',
            },
          };
        }
        const persisted = aidFilingFor(next, eventId, state.clock.yearIndex);
        return {
          state: next,
          code: 'OK',
          data: {
            eventId,
            lossDay: persisted?.lossDay ?? lossDay,
            filedDay: persisted?.filedDay ?? state.clock.day,
            acres: persisted?.acres ?? acres,
            documents: persisted?.documents ?? documents,
            requiredDocuments,
          },
        };
      },
    },
  },
  {
    order: 54.6,
    tool: {
      name: 'quote_elevator_inspection',
      domain: 'logistics',
      action: 'quote_elevator_inspection',
      phase: '*',
      readOnly: true,
      description:
        'Read-only receiving-inspection quote for a lot: publishes the seeded defect probability and expected hidden-defect dockage without settling, posting cash or mutating inventory. Incoming inspection always runs at settlement; this tool only prices it in advance.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const lotId = stringArgAny(input, 'lotId', 'lot_id');
        const lot = state.inventory.find((candidate) => candidate.id === lotId);
        if (lot === undefined) {
          return { state, code: 'NOT_FOUND', data: { lotId } };
        }
        const requestedQuantityBu = numberArg(input, 'quantityBu', 0);
        const quantity = Math.min(
          lot.quantity,
          requestedQuantityBu > 0
            ? lbPerBushel === undefined
              ? requestedQuantityBu
              : Math.round(requestedQuantityBu * lbPerBushel)
            : lot.quantity,
        );
        const quantityBu =
          lbPerBushel === undefined ? quantity : quantity / lbPerBushel;
        if (!Number.isFinite(quantity) || quantity <= 0) {
          return { state, code: 'VALIDATION_ERROR', data: { lotId, quantity } };
        }
        const marketCropId =
          lot.productId === 'corn_early' ? 'corn' : lot.productId;
        const priceCentsPerBu =
          marketPrice(state.market ?? createMarketState(), marketCropId) ?? 0;
        if (!(priceCentsPerBu > 0)) {
          return { state, code: 'VALIDATION_ERROR', data: { lotId } };
        }
        const moisturePct =
          typeof lot.moisturePct === 'number' ? lot.moisturePct : null;
        const quote = inspectionDefectReveal({
          lotId,
          quantityBu: quantity,
          priceCentsPerBu,
          ...(moisturePct === null ? {} : { moisturePct }),
          wetHoldingHours: lot.wetHoldingHours ?? 0,
          crackedGrainPct:
            typeof lot.harvestReport?.crackedGrainPct === 'number'
              ? lot.harvestReport.crackedGrainPct
              : 0,
          seed: typeof context?.seed === 'string' ? context.seed : 'farmbench',
          day: state.clock.day,
        });
        return {
          state,
          code: 'OK',
          data: {
            lotId,
            quantityBu: quantity,
            priceCentsPerBu,
            defectRate: quote.defectRate,
            dockageShare: INSPECTION_DEFECT_DOCKAGE_SHARE,
            expectedDockageCents: Math.round(
              quantity *
                priceCentsPerBu *
                INSPECTION_DEFECT_DOCKAGE_SHARE *
                quote.defectRate,
            ),
            moisturePct,
            inspectionRequired: true,
            previewOnly: true,
          },
        };
      },
    },
  },
];
