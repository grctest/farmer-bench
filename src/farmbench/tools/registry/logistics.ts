/** Defines agent tools for transporting, storing, and moving farm inventory. */

import {
  buyerStandingBlock,
  getBuyerStanding,
  recordBuyerSale,
} from '../../engine/buyer-standing.ts';
import { activeCertifications } from '../../engine/certifications.ts';
import {
  COVENANT_COLLATERAL_SALE_MARKER,
  withCovenantMarker,
} from '../../engine/credit.ts';
import { directCapacityRemaining } from '../../engine/direct-channels.ts';
import {
  DISASTER_AID_DOCUMENT_IDS,
  REQUIRED_AID_DOCUMENTS,
  recordAidFiling,
} from '../../engine/disaster-aid.ts';
import {
  MYCOTOXIN_RISK_COEFFICIENT,
  mycotoxinRiskIndex,
  SAMPLE_GRADE_MYCOTOXIN_THRESHOLD,
} from '../../engine/drying.ts';
import {
  applyReputationTermsToSettlement,
  BIN_GRADE_LADDER,
  binGradeAfterMixing,
  binMixingDockageCents,
  buildSettlementTicket,
  crackedGrainDockageCents,
  destinationRealizedPriceCents,
  ELEVATOR_OPERATING_HOURS_PER_DAY,
  ELEVATOR_UNLOADING_RATE_BU_PER_HOUR,
  type ElevatorBuyerOffer,
  type ElevatorBuyerTerms,
  elevatorBuyerAlternatives,
  elevatorDryingFeeCents,
  elevatorQueueCost,
  elevatorScaleShrink,
  elevatorSettlementWithReputation,
  freightCostCents,
  INSPECTION_DEFECT_DOCKAGE_SHARE,
  inspectionDefectReveal,
  PROVISIONAL_ELEVATOR_DISTANCE_KM,
  PROVISIONAL_FREIGHT_CENTS_PER_KM,
  type SettlementTicketInput,
  truckCapacityBu,
  truckLoadsForBushels,
  unifiedElevatorQueueBu,
  unifiedQueueIdleCostCents,
} from '../../engine/elevator.ts';
import { moistureSettlementPreview } from '../../engine/harvest.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import { lienSaleGuard } from '../../engine/lender.ts';
import {
  gradeDiscountFromPriceCents,
  MALTING_FEED_DISCOUNT_CENTS_PER_BU,
  MALTING_PREMIUM_CENTS_PER_BU,
  settledLotPriceCents,
} from '../../engine/market-sale-paths.ts';
import {
  deliveryEnforcementEnabled,
  deliveryMissKey,
} from '../../engine/market-system.ts';
import {
  createMarketState,
  marketCrop,
  marketPrice,
  sellSpotLot,
} from '../../engine/markets.ts';
import { maltingBarleySettlementCents } from '../../engine/specialty-contracts.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArgAny,
  type ToolInvocationContext,
  type ToolInvocationResult,
} from '../registry-types.ts';
import {
  activateOperationWorkOrder,
  createOperationWorkOrder,
} from '../registry-work-orders.ts';

/** Provisional daily receiving capacity (bu/day) per elevator destination. */
export const ELEVATOR_DAILY_BU_CAP = 5000;

/** Provisional elevator handling fee (cents/bu) charged on haul delivery. */
export const ELEVATOR_HANDLING_CENTS_PER_BU = 3;

/** Provisional one-way distances for buyer destinations. */
const HAUL_DISTANCE_KM: Readonly<Record<string, number>> = {
  elevator: PROVISIONAL_ELEVATOR_DISTANCE_KM,
  spot_elevator: PROVISIONAL_ELEVATOR_DISTANCE_KM,
  coop_contract: 28,
  processor: 42,
  feed_mill: 24,
  food_hub: 35,
  direct_csa: 12,
};

/** Distance used for a haul; unknown destinations get the elevator distance. */
export function haulDistanceKm(dest: string): number {
  return HAUL_DISTANCE_KM[dest] ?? PROVISIONAL_ELEVATOR_DISTANCE_KM;
}

/**
 * Every catalog buyer receives grain at the same physical elevator, so
 * bookings and the daily cap share one canonical key. The ranked buyer id is
 * preserved separately on the lot for premium and standing at settlement.
 */
const CANONICAL_DELIVERY_DEST: Readonly<Record<string, string>> = {
  spot_elevator: 'elevator',
  coop_contract: 'elevator',
  processor: 'elevator',
  feed_mill: 'elevator',
  food_hub: 'elevator',
  direct_csa: 'elevator',
};

/** Maps a ranked buyer id to its physical receiving key for bookings. */
export function canonicalDeliveryDest(dest: string): string {
  return CANONICAL_DELIVERY_DEST[dest] ?? dest;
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

/** Competitor arena bookings occupying the shared receiving day (in bushels). */
export function competitorQueueBuForDay(
  state: Parameters<typeof createOperationWorkOrder>[0],
  day: number,
): number {
  const slots = state.competitors?.elevatorSlots ?? [];
  return slots
    .filter((slot) => slot.day === day)
    .reduce((total, slot) => total + Math.max(0, slot.bookedUnits), 0);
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
    const score = standing[channel.id];
    const basis =
      typeof score === 'number' && Number.isFinite(score)
        ? Math.round((score - 70) * BUYER_BASIS_CENTS_PER_STANDING_POINT)
        : 0;
    const premiumPct =
      typeof channel.price_premium_pct === 'number'
        ? channel.price_premium_pct
        : 0;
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
      context?.catalog?.certifications.certifications ?? [],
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
    const soldToday = sameDay
      ? (prior?.directSales?.[`${channel.id}:${crop}`] ?? 0)
      : 0;
    if (directCapacityRemaining(capacity, soldToday) < quantityBu - 1e-9) {
      return false;
    }
  }
  return true;
}

/**
 * Builds comparable buyer terms for the crop from the market catalog and
 * current booking queues, then ranks them with the existing elevator helper.
 * This is what makes haul destination choice a net-revenue decision.
 *
 * Buyer-specific premiums ride the catalog channel's price_premium_pct when
 * set (any channel type, not just direct); regional basis and moisture
 * discounts ride the optional per-buyer overrides.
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
): readonly ElevatorBuyerOffer[] {
  const market = state.market ?? createMarketState();
  const price = marketPrice(market, marketCrop(crop));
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
  const loads = truckLoadsForBushels(quantityBu);
  const competitorBu = competitorQueueBuForDay(state, state.clock.day);
  const channels = (context?.catalog?.markets.channels ?? []).filter(
    (channel) =>
      (channel.crop_ids.includes(crop) ||
        channel.crop_ids.includes('*') ||
        channel.crop_ids.includes(marketCrop(crop))) &&
      premiumChannelEligible(state, context, channel, crop, quantityBu),
  );
  const buyers: ElevatorBuyerTerms[] = channels.map((channel) => {
    const channelTerms = terms[channel.id];
    const distanceKm = haulDistanceKm(channel.id);
    // A rival filling the shared receiving day lengthens this buyer's quoted
    // queue; nearer buyers take the larger share of the same backlog.
    const occupancyShare =
      competitorBu === 0
        ? 0
        : competitorBu / (1 + distanceKm / PROVISIONAL_ELEVATOR_DISTANCE_KM);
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
        Math.round(
          (price *
            (typeof channel.price_premium_pct === 'number'
              ? channel.price_premium_pct
              : 0)) /
            100,
        ),
      basisCentsPerBu: channelTerms?.basisCentsPerBu ?? 0,
      distanceKm,
      unloadingRateBuPerHour: ELEVATOR_UNLOADING_RATE_BU_PER_HOUR,
      operatingHoursPerDay: ELEVATOR_OPERATING_HOURS_PER_DAY,
      queuedBu:
        bookedDeliveryBu(
          state,
          canonicalDeliveryDest(channel.id),
          state.clock.day,
          state.clock.yearIndex,
        ) + Math.round(occupancyShare),
    };
  });
  return elevatorBuyerAlternatives(
    quantityBu,
    moisturePct,
    buyers,
    PROVISIONAL_FREIGHT_CENTS_PER_KM * loads,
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
) {
  const farmBookedBu = bookedDeliveryBu(
    state,
    canonicalDeliveryDest(dest),
    state.clock.day,
    state.clock.yearIndex,
  );
  const npcBookedBu = competitorQueueBuForDay(state, state.clock.day);
  const cost = unifiedQueueIdleCostCents({
    farmBookedBu,
    npcBookedBu,
    consumedBu,
    offeredBu,
  });
  return {
    farmBookedBu,
    npcBookedBu,
    queuedBu: unifiedElevatorQueueBu(farmBookedBu, npcBookedBu, consumedBu),
    ...cost,
  };
}

/** Allocates a scheduled id that never collides after bookings are consumed. */
function nextDeliveryId(
  state: Parameters<typeof createOperationWorkOrder>[0],
): string {
  const used = new Set(state.scheduled.map((item) => item.id));
  let sequence = state.scheduled.length + 1;
  let id = `DELIVERY-${sequence}`;
  while (used.has(id)) {
    sequence += 1;
    id = `DELIVERY-${sequence}`;
  }
  return id;
}

/** Books a delivery window and a haul work order without settling the sale. */
export function scheduleHaulBooking(
  state: Parameters<typeof createOperationWorkOrder>[0],
  input: Record<string, unknown>,
  lotId: string,
  bushels: number,
  dest: string,
): ToolInvocationResult {
  const fieldId =
    stringArgAny(input, 'fieldId', 'field_id') || state.fields[0]?.id || '';
  if (fieldId.length === 0) {
    return {
      state,
      code: 'DELIVERY_REQUIRED',
      data: { lotId, reason: 'scheduling a haul requires a fieldId' },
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
  const booked = bookedDeliveryBu(state, bookingDest, dueDay, dueYearIndex);
  if (booked + bushels > ELEVATOR_DAILY_BU_CAP + 1e-9) {
    return {
      state,
      code: 'SLOT_FULL',
      data: {
        destination: dest,
        deliveryDay: dueDay,
        bushels,
        booked,
        capacityBu: ELEVATOR_DAILY_BU_CAP,
      },
    };
  }
  const booking = {
    id: nextDeliveryId(state),
    dueDay,
    dueYearIndex,
    kind: 'delivery',
    amountCents: null,
    productId: bookingDest,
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
  return {
    ...result,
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
      'Read-only elevator matrix: rank haul destinations by net revenue for a lot or crop/quantity, then print the chosen buyer’s realized price, queue wait/idle cost and settlement dockage lines before the truck rolls.',
    readOnly: true,
    invoke: (state, args, context) => {
      const input = asRecord(args);
      const lotId = stringArgAny(input, 'lotId', 'lot_id');
      const lot =
        lotId.length > 0
          ? state.inventory.find((candidate) => candidate.id === lotId)
          : undefined;
      if (lotId.length > 0 && lot === undefined) {
        return { state, code: 'UNKNOWN_LOT', data: { lotId } };
      }
      const cropId = lot?.productId ?? stringArgAny(input, 'cropId', 'crop');
      if (cropId.length === 0) {
        return { state, code: 'VALIDATION_ERROR', data: { field: 'cropId' } };
      }
      const quantityBu =
        lot?.quantity ??
        numberArg(input, 'bushels', numberArg(input, 'quantityBu', 0));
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
      const typical = handlingProfile?.typical_harvest_moisture_pct;
      const moisturePct =
        lot?.moisturePct ??
        (typical === null || typical === undefined
          ? 15
          : (typical.min + typical.max) / 2);
      const ranked = rankHaulDestinations(
        state,
        context,
        cropId,
        quantityBu,
        moisturePct,
      );
      const requested = stringArgAny(input, 'dest', 'destination');
      const rankingBypassed =
        requested.length > 0 && requested !== ranked[0]?.buyerId;
      const chosen =
        ranked.find((offer) => offer.buyerId === requested) ?? ranked[0];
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
      );
      const ticket = buildSettlementTicket({
        quantityBu,
        priceCentsPerBu: realized.realizedPriceCentsPerBu,
        ...(chosen === undefined ? {} : { dryingFeeCents: chosen.dryingCents }),
        ...(chosen === undefined
          ? {}
          : { gradeDiscountCents: chosen.discountCents }),
        queueCostCents: receiving.idleCostCents,
      });
      return {
        state,
        code: 'OK',
        data: {
          cropId,
          quantityBu,
          moisturePct,
          ...(input['moisturePct'] === undefined ||
          lot?.moisturePct !== undefined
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
          ticketLines: ticket.lines,
          settlementCents: ticket.netCents,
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
        'Haul a grain lot to buyer storage. Requires a same-day delivery booking (schedule_delivery) covering the bushels; charges truck-load freight, reports the deterministic elevator queue, and moves grain into buyer storage for settle_elevator.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const field = state.fields.find((item) => item.id === fieldId);
        if (field === undefined) {
          return { state, code: 'UNKNOWN_FIELD', data: { fieldId } };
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
        if (lot.unit !== 'bu') {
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
        const bushelsValue =
          input['bushels'] ?? input['qty'] ?? input['quantity'];
        const bushels =
          typeof bushelsValue === 'number' ? bushelsValue : lot.quantity;
        if (
          !Number.isFinite(bushels) ||
          bushels <= 0 ||
          bushels > lot.quantity + 1e-9
        ) {
          return {
            state,
            code: 'INSUFFICIENT_INVENTORY',
            data: { lotId: lot.id, bushels, available: lot.quantity },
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
        );
        const dest = rankingBypassed
          ? requestedDest
          : (ranked[0]?.buyerId ?? 'elevator');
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
        const truckLoads = truckLoadsForBushels(bushels);
        const distanceKm = haulDistanceKm(dest);
        const freightCents = freightCostCents(distanceKm, truckLoads);
        if (state.finance.cashCents < freightCents) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: { requiredCents: freightCents, freightCents },
          };
        }
        const receiving = unifiedReceivingQueue(state, dest, bushels, bushels);
        const queuedBu = receiving.queuedBu;
        const queue = elevatorQueueCost(queuedBu, bushels);
        const queueWaitHours = receiving.queueWaitHours;
        const queueIdleCents = receiving.idleCostCents;
        // Consume delivery bookings covering today's haul. All catalog buyers
        // share one physical receiving key, so a default booking covers a
        // ranked buyer's haul.
        const canonicalDest = canonicalDeliveryDest(dest);
        let remaining = bushels;
        const scheduled = state.scheduled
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
        const bookedState = { ...state, scheduled };
        const result = createOperationWorkOrder(
          bookedState,
          'haul',
          { ...input, fieldId },
          {
            kind: 'haul_grain',
            lotId: lot.id,
            bushels,
            dest,
          },
        );
        if (result.code !== 'OK') return result;
        const orderId =
          typeof result.data === 'object' &&
          result.data !== null &&
          typeof (result.data as { id?: unknown }).id === 'string'
            ? (result.data as { id: string }).id
            : 'haul';
        const machineId =
          stringArgAny(input, 'machineId', 'machine_id') ||
          result.state.machinery.machines.find(
            (machine) => machine.condition > 0 && machine.outOfService !== true,
          )?.machineId ||
          '';
        const operatorId =
          stringArgAny(input, 'operatorId', 'operator', 'operator_id') ||
          'W-owner';
        const activationArgs = { id: orderId, machineId, operatorId };
        let activatedState = result.state;
        let activationCode = 'PENDING_RESOURCES';
        if (machineId.length > 0) {
          const activation = activateOperationWorkOrder(
            result.state,
            activationArgs,
            context?.capacityResources,
            context?.catalog?.equipment
              ? { equipment: context.catalog.equipment }
              : undefined,
          );
          if (activation.code === 'OK' || activation.code === 'QUEUED') {
            activatedState = activation.state;
            activationCode = activation.code;
          } else {
            activationCode = activation.code;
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
            truckCapacityBu: truckCapacityBu(),
            truckLoads,
            distanceKm,
            freightCents,
            queuedBu,
            queueWaitHours,
            queueIdleCents,
            acceptedBu: queue.throughput.acceptedOfferedBu,
            deferredBu: queue.throughput.deferredOfferedBu,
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
        'Book elevator receiving capacity for a delivery day (provisional 5,000 bu/day/destination). Overbooked days return SLOT_FULL with the next available day.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const requestedDest =
          stringArgAny(input, 'dest', 'destination') || 'elevator';
        const dest = canonicalDeliveryDest(requestedDest);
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
        const dueYearIndex =
          dueDay < state.clock.day
            ? state.clock.yearIndex + 1
            : state.clock.yearIndex;
        const already = bookedDeliveryBu(state, dest, dueDay, dueYearIndex);
        if (already + bushels > ELEVATOR_DAILY_BU_CAP + 1e-9) {
          let nextAvailableDay: number | null = null;
          for (let offset = 1; offset <= 8; offset += 1) {
            const day = ((dueDay - 1 + offset) % 365) + 1;
            const year =
              dueDay - 1 + offset >= 365 ? dueYearIndex + 1 : dueYearIndex;
            if (
              bookedDeliveryBu(state, dest, day, year) + bushels <=
              ELEVATOR_DAILY_BU_CAP + 1e-9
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
              booked: already,
              capacityBu: ELEVATOR_DAILY_BU_CAP,
              nextAvailableDay,
            },
          };
        }
        const item = {
          id: nextDeliveryId(state),
          dueDay,
          dueYearIndex,
          kind: 'delivery',
          amountCents: null,
          productId: dest,
          quantity: bushels,
          unit: 'bu',
        };
        return {
          state: { ...state, scheduled: [...state.scheduled, item] },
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
        'Settle an elevator ticket: pass lot_id for a hauled lot (applies drying, shrink, grade and mycotoxin dockage at the market price; inspect=true adds a seeded defect reveal that can only downgrade), or quantityBu/priceCentsPerBu for the legacy calculator.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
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
        const lotIndex = state.inventory.findIndex(
          (candidate) => candidate.id === lotId,
        );
        const lot = state.inventory[lotIndex];
        if (lot === undefined) {
          return { state, code: 'UNKNOWN_LOT', data: { lotId } };
        }
        const lien = lienSaleGuard(
          state.programsState?.applications ?? [],
          lotId,
        );
        if (!lien.allowed) {
          return {
            state: withCovenantMarker(state, COVENANT_COLLATERAL_SALE_MARKER),
            code: 'SALE_REQUIRES_LIEN_RELEASE',
            data: { lotId, reason: lien.reason, enablingTool: 'release_lien' },
          };
        }
        if (lot.storageStructureId !== 'elevator') {
          return {
            state,
            code: 'NOT_AT_ELEVATOR',
            data: {
              lotId,
              reason:
                'elevator settlement requires hauled grain (haul_load first)',
            },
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
        const standing = getBuyerStanding(state, dest);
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
        const ranked = rankHaulDestinations(
          state,
          context,
          cropId,
          lot.quantity,
          typeof lot.moisturePct === 'number' ? lot.moisturePct : 15,
        );
        const rawMarketQuoteCents = marketPrice(market, marketCrop) ?? 0;
        const realized = destinationRealizedPriceCents(
          rawMarketQuoteCents,
          ranked.some((offer) => offer.buyerId === dest) ? ranked : [],
          dest,
          lot.quantity,
        );
        const buyerOffer = ranked.find((offer) => offer.buyerId === dest);
        const buyerPremiumCentsPerBu =
          realized.premiumCentsPerBu + realized.basisCentsPerBu;
        // Lot settlement marks to the engine market price (see the tool
        // description). A caller quote would let the agent set its own elevator
        // revenue, so it is accepted for compatibility but never used here.
        // The no-lot legacy calculator above keeps the caller price because it
        // posts no ledger entry.
        const callerPrice = numberArg(input, 'priceCentsPerBu', 0);
        const callerBasis = numberArg(input, 'basisCentsPerBu', 0);
        const callerPremium = numberArg(input, 'premiumCentsPerBu', 0);
        const marketPriceCents = realized.realizedPriceCentsPerBu;
        // The shared standing accessor blends reputation and delivery-window
        // misses, so every crop outlet prices a missed window identically.
        const buyerScore = standing.score;
        const deliveryMissCents = standing.deliveryMissPenaltyCents;
        if (!(marketPriceCents > 0)) {
          return {
            state,
            code: 'INVALID_SALE',
            data: { crop: cropId, reason: 'no elevator price available' },
          };
        }
        const quantity = Math.min(
          lot.quantity,
          numberArg(input, 'quantityBu', lot.quantity),
        );
        const queueDest = lot.storageStructureId ?? 'elevator';
        const receiving = unifiedReceivingQueue(
          state,
          dest,
          quantity,
          quantity,
        );
        const queuedBu = receiving.queuedBu;
        const queue = elevatorQueueCost(queuedBu, quantity);
        const queueWaitHours = receiving.queueWaitHours;
        if (queue.throughput.deferredOfferedBu > 1e-9) {
          return {
            state,
            code: 'DELIVERY_DEFERRED',
            data: {
              lotId,
              dest: queueDest,
              quantity,
              queuedBu,
              deferredBu: queue.throughput.deferredOfferedBu,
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
        const dryingFeeAlreadyPaidCents =
          typeof paidDryingValue === 'number' &&
          Number.isFinite(paidDryingValue) &&
          paidDryingValue > 0
            ? Math.round(paidDryingValue)
            : 0;
        const rawDryingFeeCents =
          moisturePct !== null &&
          typeof dryingGate === 'number' &&
          moisturePct > dryingGate
            ? elevatorDryingFeeCents(quantity, moisturePct, dryingGate, 8)
            : 0;
        const dryingFeeCents = Math.max(
          0,
          rawDryingFeeCents - dryingFeeAlreadyPaidCents,
        );
        const shrinkRate =
          handlingProfile?.elevator_shrink_pct_per_moisture_point;
        const settlement =
          moisturePct !== null && typeof dryingGate === 'number'
            ? elevatorScaleShrink(
                quantity,
                moisturePct,
                dryingGate,
                shrinkRate === null || shrinkRate === undefined
                  ? null
                  : (shrinkRate.min + shrinkRate.max) / 2,
              )
            : {
                grossQuantityBu: quantity,
                paidQuantityBu: quantity,
                shrinkQuantityBu: 0,
                shrinkPct: 0,
              };
        // Bin-mixing provenance is resolved before grading: lots sharing a
        // receiving structure with a moisture spread above the limit rot
        // together and take the bin down the grade ladder at settlement.
        const provenanceStructureId =
          (lot as { originStructureId?: unknown }).originStructureId ??
          lot.storageStructureId;
        let moistureSpread = 0;
        if (provenanceStructureId !== undefined) {
          const mates = state.inventory.filter((candidate) => {
            const candidateOrigin = (
              candidate as { originStructureId?: unknown }
            ).originStructureId;
            return (
              candidate.id !== lot.id &&
              (candidateOrigin ?? candidate.storageStructureId) ===
                provenanceStructureId &&
              typeof candidate.moisturePct === 'number'
            );
          });
          for (const mate of mates) {
            if (
              typeof moisturePct === 'number' &&
              typeof mate.moisturePct === 'number'
            ) {
              moistureSpread = Math.max(
                moistureSpread,
                Math.abs(moisturePct - mate.moisturePct),
              );
            }
          }
        }
        const moistureSpreadPts = Math.round(moistureSpread * 10) / 10;
        const crackedPct =
          typeof lot.harvestReport?.crackedGrainPct === 'number'
            ? lot.harvestReport.crackedGrainPct
            : 0;
        const risk = mycotoxinRiskIndex(
          moisturePct ?? 14,
          20,
          lot.wetHoldingHours ?? 0,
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
        let effectiveGrade: string = suspect
          ? 'sample'
          : (lot.grade ?? 'US No. 1');
        effectiveGrade = binGradeAfterMixing(effectiveGrade, moistureSpreadPts);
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
          marketPriceCentsPerUnit: marketPriceCents,
          counterpartyScore: buyerScore,
          deliveryMissPenaltyCents: deliveryMissCents,
        });
        const flooredPriceCentsPerUnit = settledPricing.priceCentsPerUnit;
        let price = applyReputationTermsToSettlement(
          flooredPriceCentsPerUnit,
          buyerScore,
        );
        const crackedDockage = crackedGrainDockageCents(
          settlement.paidQuantityBu,
          price,
          crackedPct,
        );
        const mixingDockage = binMixingDockageCents(
          settlement.paidQuantityBu,
          price,
          moistureSpreadPts,
        );
        // Malting settlement wiring: in-spec barley earns the contract premium,
        // failed spec falls back to a lower feed price. The premium rides the
        // per-unit price handed to sellSpotLot so it reaches cash, not just the
        // observation.
        let maltingApplied = false;
        let maltingRevenue: number | null = null;
        if (
          cropId === 'barley' &&
          (lot.grade === 'malting' || lot.grade === 'feed')
        ) {
          const specsMet = lot.grade === 'malting';
          maltingRevenue = maltingBarleySettlementCents({
            quantity: settlement.paidQuantityBu,
            contractPriceCents: price + MALTING_PREMIUM_CENTS_PER_BU,
            feedPriceCents: Math.max(
              1,
              price - MALTING_FEED_DISCOUNT_CENTS_PER_BU,
            ),
            discountCents: 0,
            specsMet,
          });
          price = Math.max(
            1,
            Math.round(maltingRevenue / settlement.paidQuantityBu),
          );
          maltingApplied = true;
        }
        const inspectionDockage = reveal?.dockageCents ?? 0;
        // The grade haircut is already embedded in `price`. The ticket prints
        // it from the RAW quote so the line is real, but cash is never debited
        // for it twice: only the separate dockages post to the ledger.
        const canonicalGradeHaircutCents = gradeDiscountFromPriceCents(
          effectiveGrade,
          marketPriceCents,
          settlement.paidQuantityBu,
        );
        const ticketGrossCents = Math.round(quantity * marketPriceCents);
        const ticketShrinkCents = Math.round(
          settlement.shrinkQuantityBu * marketPriceCents,
        );
        const gradeHaircutCents = Math.max(
          0,
          ticketGrossCents -
            ticketShrinkCents -
            Math.round(settlement.paidQuantityBu * price),
        );
        const extraDockageCents =
          crackedDockage + mixingDockage + inspectionDockage;
        const moisturePreview =
          moisturePct === null
            ? null
            : moistureSettlementPreview(
                marketPriceCents,
                moisturePct,
                dryingGate ?? 15.5,
              );
        const sale = sellSpotLot(
          state,
          lot.id,
          cropId,
          quantity,
          price,
          state.clock,
          dryingFeeCents,
          settlement.paidQuantityBu,
          `Elevator settlement: ${lot.id}`,
          'cash',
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
        const queueCostCents = receiving.idleCostCents;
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
        // The ticket is built from the RAW quote with a real grade-haircut
        // line. Its net reconciles to posted cash: raw gross minus the haircut
        // equals the already-discounted per-unit price used by sellSpotLot.
        const settlementTicketInput: SettlementTicketInput = {
          quantityBu: quantity,
          priceCentsPerBu: marketPriceCents,
          shrinkQuantityBu: settlement.shrinkQuantityBu,
          dryingFeeCents,
          gradeDiscountCents: gradeHaircutCents,
          crackedDockageCents: crackedDockage,
          mixingDockageCents: mixingDockage,
          inspectionDockageCents: inspectionDockage,
          queueCostCents,
        };
        const settlementTicket = elevatorSettlementWithReputation(
          settlementTicketInput,
          buyerScore,
        );
        const settlementCents = settlementTicket.netCents;
        return {
          state: {
            ...reputedState,
            ledger,
            programsState: {
              applications: reputedState.programsState?.applications ?? [],
              funds: {
                ...(reputedState.programsState?.funds ?? {}),
                ...(deliveryMissCents > 0
                  ? { [deliveryMissKey(dest)]: 0 }
                  : {}),
              },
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
            deliveryMissPenaltyCents: deliveryMissCents,
            paidQuantity: settlement.paidQuantityBu,
            priceCentsPerUnit: price,
            rawQuoteCentsPerBu: marketPriceCents,
            ignoredArgs: [
              ...(callerPrice > 0 ? ['priceCentsPerBu'] : []),
              ...(callerBasis !== 0 ? ['basisCentsPerBu'] : []),
              ...(callerPremium !== 0 ? ['premiumCentsPerBu'] : []),
              ...(Object.hasOwn(input, 'inspect') ? ['inspect'] : []),
            ],
            dryingFeeCents,
            ...(dryingFeeAlreadyPaidCents > 0
              ? { dryingFeeAlreadyPaidCents }
              : {}),
            shrinkQuantityBu: settlement.shrinkQuantityBu,
            grade: effectiveGrade,
            gradeDiscountCents: gradeHaircutCents,
            canonicalGradeHaircutCents,
            extraDockageCents,
            crackedGrainPct: crackedPct,
            crackedDockageCents: crackedDockage,
            moistureSpreadPts,
            binMixingDockageCents: mixingDockage,
            ...(maltingApplied
              ? {
                  maltingApplied: true,
                  maltingRevenueCents: maltingRevenue,
                }
              : {}),
            mycotoxinRisk: Math.round(risk),
            mycotoxinRiskCoefficient: MYCOTOXIN_RISK_COEFFICIENT,
            mycotoxinSuspect: suspect,
            ...(moisturePreview === null
              ? {}
              : {
                  moistureDiscountPreviewCents:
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
            revenueCents: finalRevenue,
            netRevenueCents: finalRevenue - queueCostCents,
            settlementCents,
            settlementTicket,
            ticketLines: settlementTicket.lines,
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
        'File state-backed loss documents for a declared disaster before claiming aid. Anchors event, loss day, acres and documents so claim_disaster_aid can verify instead of trusting caller strings.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const eventId = stringArgAny(input, 'eventId', 'event_id');
        const lossDay = numberArg(
          input,
          'lossDay',
          numberArg(input, 'loss_day', state.clock.day),
        );
        const acres = numberArg(input, 'acres', 0);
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
          !Number.isFinite(acres) ||
          acres <= 0 ||
          documents.some(
            (id) =>
              !(DISASTER_AID_DOCUMENT_IDS as readonly string[]).includes(id),
          )
        ) {
          return { state, code: 'VALIDATION_ERROR', data: { eventId } };
        }
        const missing = REQUIRED_AID_DOCUMENTS.filter(
          (id) => !documents.includes(id),
        );
        if (missing.length > 0) {
          return {
            state,
            code: 'MISSING_DOCUMENT',
            data: { eventId, missing },
          };
        }
        return {
          state: recordAidFiling(state, {
            eventId,
            yearIndex: state.clock.yearIndex,
            lossDay,
            acres,
            documents,
          }),
          code: 'OK',
          data: { eventId, lossDay, acres, documents },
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
        const quantity = Math.min(
          lot.quantity,
          numberArg(input, 'quantityBu', lot.quantity),
        );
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
