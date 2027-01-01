/** Agent tools for neighbours, community relationships and per-counterparty reputation. */

import { customWorkRevenueCents } from '../../engine/ancillary-income.ts';
import {
  buyerStandingBlock,
  buyerStandingKey,
  getBuyerStanding,
} from '../../engine/buyer-standing.ts';
import {
  adjustNeighbourStanding,
  COMMUNITY_COMPLAINT_KINDS,
  COOP_PREMIUM_MIN_NEIGHBOUR_STANDING,
  COOP_PREMIUM_NEIGHBOUR_BAND,
  clampComplaintMagnitude,
  communityReport,
  communityStandingBand,
  communityStandingMultiplier,
  communityTermsMultiplier,
  complaintKindForNotice,
  complaintRecordId,
  complaintRecords,
  complaintStandingDelta,
  consumeComplaintRecord,
  counterpartyKindForNeighbour,
  DONATION_COUNTERPARTY_KINDS,
  DRIFT_KIND_MAX_DISTANCE_KM,
  deriveDonationTransferId,
  driftComplaintRisk,
  findComplaintRecord,
  findNeighbour,
  foodBankIntakeOf,
  isComplaintNoticeCode,
  nearestSensitiveNeighbour,
  neighbourSaleBlock,
  neighboursForCrop,
  neighbourWithinDriftDistance,
  productDonationStandingGain,
  recordNeighbourComplaint,
  resolveDonationLot,
  sprayDriftDecision,
  TOWN_DONATION_MAX_DISTANCE_KM,
  TRADE_COUNTERPARTY_KINDS,
  waterSetbackGate,
} from '../../engine/community.ts';
import {
  COOP_DELIVERY_BUYER_ID,
  COOP_NEIGHBOUR_ID,
  COOP_PATRONAGE_CENTS_PER_BU,
  coopEquityFromState,
  patronageCents,
  patronageSplitCents,
} from '../../engine/coop.ts';
import { coopMembershipActive } from '../../engine/coop-system.ts';
import { canSupervise, ORG_OWNER_ID } from '../../engine/delegation.ts';
import {
  clampStanding,
  deliveryWindowStandingDelta,
} from '../../engine/direct-channels.ts';
import {
  buildSettlementTicket,
  elevatorDryingFeeCents,
  elevatorScaleShrink,
} from '../../engine/elevator.ts';
import { isFlowerLot } from '../../engine/flower-contract.ts';
import { persistedFlowerSaleGrade } from '../../engine/flower-quality.ts';
import {
  lotConsumptionBlock,
  lotWithdrawalActiveForState,
  lotWithdrawalBlock,
} from '../../engine/food-safety.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import { lienSaleStatusForLot } from '../../engine/lender.ts';
import {
  marketCrop,
  sellSpotLot,
  spotQuoteForLot,
} from '../../engine/markets.ts';
import { counterpartyKind } from '../../engine/negotiation.ts';
import {
  disposePerennialFruitLot,
  FRUIT_REFUSED_GRADES,
  isPerennialCropId,
} from '../../engine/perennial-blocks.ts';
import {
  COUNTERPARTY,
  getCounterpartyReputation,
  recordCommunityReputation,
  reputationBand,
  reputationReport,
} from '../../engine/reputation.ts';
import type {
  CommunityEquipmentLoan,
  DonationRecord,
  FarmState,
  FoodBankIntakeState,
  NeighbourState,
} from '../../engine/state/types.ts';
import {
  FOOD_BANK_DAILY_INTAKE_CAP_UNITS,
  FOOD_BANK_INTAKE_PHASES,
} from '../../engine/state/types.ts';
import { resolveDroughtOutlets } from '../../engine/water-rights.ts';
import {
  dailyWeather,
  publishedFieldWeatherForField,
  weatherForStateRead,
} from '../../engine/weather.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArg,
  stringArgAny,
  type ToolInvocationContext,
} from '../registry-types.ts';
import { lotSettlementGuard } from '../settlement-guard.ts';
import {
  certificationOutletResultFields,
  resolveCertificationAtOutlet,
} from './certification.ts';
import { foundationToolEntries } from './foundation.ts';
import {
  competitorQueueBuForDay,
  deliveryWithinHours,
  receivingCapacityBu,
} from './logistics.ts';

/** Published custom-work rate (cents) for a full-condition shared machine. */
export const COMMUNITY_EQUIPMENT_SHARE_RATE_CENTS = 5_000;

/** Published ceiling on one shared-machine custom-work settlement. */
export const COMMUNITY_EQUIPMENT_SHARE_FEE_CEILING_CENTS = 5_000;

/** Published days until a shared machine is due back. */
export const COMMUNITY_EQUIPMENT_LOAN_DUE_DAYS = 30;

export const FOOD_BANK_CASH_INTAKE_CENTS_PER_UNIT = 100;

// @lat: [[community-welfare#Community and welfare#Cooperatives]]
export { COOP_PREMIUM_MIN_NEIGHBOUR_STANDING, COOP_PREMIUM_NEIGHBOUR_BAND };

function buyerStaffView(
  state: FarmState,
  context?: ToolInvocationContext,
): Record<string, unknown> | null {
  const channel = context?.catalog?.markets.channels.find(
    (candidate) => candidate.buyer_contact_id === COUNTERPARTY.elevatorStaff,
  );
  if (channel === undefined) return null;
  const standing = getBuyerStanding(state, COUNTERPARTY.elevatorStaff);
  return {
    id: COUNTERPARTY.elevatorStaff,
    name: `${channel.name} buyer contact`,
    channelId: channel.id,
    shifts: [...channel.delivery_slots],
    standingKey: buyerStandingKey(COUNTERPARTY.elevatorStaff),
    score: standing.score,
    band: standing.band,
    priceMultiplier: standing.priceMultiplier,
  };
}

/**
 * Writes both standing stores for one neighbour interaction.
 * Purpose: `get_community` standing and `get_reputation('neighbour:<id>')`
 * must move together so neither reader can be gamed by a single write.
 * Owner: community tool surface. Sync: the reputation key is built only by
 * `recordCommunityReputation`; never pass a pre-prefixed id here.
 */
function mirrorNeighbourStanding(
  state: FarmState,
  neighbourId: string,
  delta: number,
  reason: string,
): FarmState {
  return recordCommunityReputation(
    adjustNeighbourStanding(state, neighbourId, delta, state.clock),
    neighbourId,
    delta,
    reason,
  );
}

/** Returns a neighbour-adjusted product price in cents. */
function neighbourPriceCents(
  standing: number,
  basePriceCents: number,
  isBuy = false,
): number {
  const multiplier = isBuy
    ? communityTermsMultiplier(standing)
    : communityStandingMultiplier(standing);
  return Math.max(0, Math.round(basePriceCents * multiplier));
}

/** Apply cash ledger. */
function applyCashLedger(
  state: FarmState,
  memo: string,
  amountCents: number,
  accountId: string,
  direction: 'debit' | 'credit',
): FarmState {
  const ledger = postLedgerEntry(state.ledger, state.clock, memo, [
    { accountId, direction, amountCents },
    {
      accountId: 'cash',
      direction: direction === 'debit' ? 'credit' : 'debit',
      amountCents,
    },
  ]);
  return {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
  };
}

/** Explicit receipt line for a donated product: one retirement, no cash. */
export const DONATION_RECEIPT_LINE =
  'The donated lot is retired once and no cash is paid.';

/** A non-destructive donation rejection with a specific, actionable code. */
interface DonationRejection {
  readonly code: string;
  readonly data: Record<string, unknown>;
}

/**
 * Paid disposal exit for quality-refused fruit/flower lots at donation.
 * Purpose: refused lots cannot be donated for standing; they exit through the
 * single costed losses posting (2,500c fruit, 25c per bunch flowers) with no
 * minting. Idempotent: a missing lot returns NO_SUCH_LOT with no second charge.
 */
function disposeRefusedLotForDonation(
  state: FarmState,
  lotId: string,
):
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly data: Record<string, unknown>;
    }
  | { readonly ok: false; readonly code: string }
  | null {
  const lot = state.inventory.find((candidate) => candidate.id === lotId);
  if (lot === undefined) return null;
  if (
    isPerennialCropId(lot.productId) &&
    FRUIT_REFUSED_GRADES.includes(lot.grade ?? '')
  ) {
    const disposed = disposePerennialFruitLot(state, lot.id, state.clock);
    if (!disposed.ok) return { ok: false as const, code: disposed.code };
    return {
      ok: true as const,
      state: disposed.state,
      data: { ...disposed.data, disposal: true, outlet: 'donation' },
    };
  }
  return null;
}

/**
 * Shared authority, counterparty, window and replay checks for donations.
 * Purpose: both product and cash branches must refuse ineligible outlets,
 * unauthorized operators, closed windows and replayed transfer ids before any
 * inventory or cash move. Owner: tools/registry/community. Sync: all facts come
 * from state (clock, kind, delegation, persisted receipts), never caller labels.
 */
function donationPreconditions(
  state: FarmState,
  neighbour: NeighbourState,
  input: Record<string, unknown>,
  transferId: string,
): DonationRejection | null {
  if (!DONATION_COUNTERPARTY_KINDS.includes(neighbour.kind)) {
    return {
      code: 'INVALID_COUNTERPARTY',
      data: {
        neighbourId: neighbour.id,
        kind: neighbour.kind,
        validKinds: [...DONATION_COUNTERPARTY_KINDS],
        enablingTool: 'get_community',
      },
    };
  }
  if (
    neighbour.kind === 'town' &&
    neighbour.distanceKm > TOWN_DONATION_MAX_DISTANCE_KM
  ) {
    return {
      code: 'INVALID_COUNTERPARTY',
      data: {
        neighbourId: neighbour.id,
        kind: neighbour.kind,
        distanceKm: neighbour.distanceKm,
        maxDistanceKm: TOWN_DONATION_MAX_DISTANCE_KM,
        reason: 'town outside the published donation buffer',
        enablingTool: 'get_community',
      },
    };
  }
  const actingAs = stringArgAny(input, 'actingAs', 'operator', 'operatorId');
  if (
    actingAs === '' ||
    (actingAs !== ORG_OWNER_ID && !canSupervise(state, actingAs))
  ) {
    return {
      code: 'NO_AUTHORITY',
      data: {
        actingAs,
        required: 'explicit actingAs operator id',
        enablingTool: 'delegate_work_order',
      },
    };
  }
  if (!FOOD_BANK_INTAKE_PHASES.includes(state.clock.phase)) {
    return {
      code: 'INTAKE_CAPACITY_EXCEEDED',
      data: { phase: state.clock.phase, enablingTool: 'end_phase' },
    };
  }
  if (
    (foodBankIntakeOf(state)?.donations ?? []).some(
      (record) => record.transferId === transferId,
    )
  ) {
    return {
      code: 'DUPLICATE_DONATION',
      data: { transferId, neighbourId: neighbour.id },
    };
  }
  return null;
}

/**
 * Writes a durable donation receipt and the standing/reputation delta together.
 * Purpose: the receipt is the replay guard and the NAV neutralizer source; both
 * must be persisted in the same state transition that grants standing.
 * Owner: tools/registry/community. Sync: `unitsConsumed` is only for product
 * gifts and must stay within the day's remaining intake capacity.
 */
function commitDonation(
  state: FarmState,
  neighbourId: string,
  gain: number,
  reason: string,
  transferId: string,
  unitsConsumed: number,
  detail: Pick<
    DonationRecord,
    'lotId' | 'productId' | 'quantity' | 'amountCents'
  >,
): { readonly state: FarmState; readonly appliedGain: number } {
  const intake = foodBankIntakeOf(state);
  const points = intake?.donationStandingPoints[neighbourId] ?? 0;
  // One standing increment per neighbour-day: a neighbour that already
  // received a donation today earns no second increment from another gift.
  const alreadyEarnedToday = (intake?.donations ?? []).some(
    (record) =>
      record.neighbourId === neighbourId &&
      record.yearIndex === state.clock.yearIndex &&
      record.day === state.clock.day,
  );
  const appliedGain = alreadyEarnedToday
    ? 0
    : Math.min(gain, Math.max(0, 100 - points));
  const nextIntake: FoodBankIntakeState = {
    dailyCapUnits: intake?.dailyCapUnits ?? FOOD_BANK_DAILY_INTAKE_CAP_UNITS,
    remainingUnits:
      (intake?.remainingUnits ?? FOOD_BANK_DAILY_INTAKE_CAP_UNITS) -
      unitsConsumed,
    resetYearIndex: intake?.resetYearIndex ?? state.clock.yearIndex,
    resetDay: intake?.resetDay ?? state.clock.day,
    donationStandingPoints: {
      ...(intake?.donationStandingPoints ?? {}),
      [neighbourId]: Math.min(100, points + appliedGain),
    },
    donations: [
      ...(intake?.donations ?? []),
      {
        transferId,
        neighbourId,
        yearIndex: state.clock.yearIndex,
        day: state.clock.day,
        standingGain: appliedGain,
        ...detail,
      },
    ],
  };
  return {
    state: mirrorNeighbourStanding(
      {
        ...state,
        extendedSystems: {
          ...state.extendedSystems,
          foodBank: nextIntake,
        },
      },
      neighbourId,
      appliedGain,
      reason,
    ),
    appliedGain,
  };
}

// @lat: [[tool-catalog#Tool catalog#Info, compliance, and systems#Community, events, and diversification]]
/**
 * Navigation alias for the live `get_elevator_slots` entry point.
 * Purpose: community docs resolve the slot tool here without registering a
 * second copy — `TOOL_BY_NAME` enforces exactly one registration.
 * Owner: tool registry. Sync: must return the foundation entry, never a clone.
 */
export function communityElevatorSlotEntry():
  | OrderedToolDefinition
  | undefined {
  return foundationToolEntries.find(
    (entry) => entry.tool.name === 'get_elevator_slots',
  );
}

// @lat: [[tool-catalog#Tool catalog#Info, compliance, and systems]]
/** Shared community tool entries constant used across community calculations. */
export const communityToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 83,
    tool: {
      name: 'get_reputation',
      domain: 'community',
      action: 'get_reputation',
      phase: '*',
      description:
        'Return the per-counterparty reputation graph (buyers, landlord, vet, contractor, workers, regulator, neighbours) separately from financial standing.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const counterpartyId = stringArgAny(
          input,
          'counterpartyId',
          'counterparty_id',
          'id',
        );
        if (counterpartyId.length > 0) {
          const neighbourPrefix = 'neighbour:';
          if (counterpartyId.startsWith(neighbourPrefix)) {
            const neighbour = findNeighbour(
              state,
              counterpartyId.slice(neighbourPrefix.length),
            );
            if (neighbour !== undefined) {
              const record = getCounterpartyReputation(state, counterpartyId);
              return {
                state,
                code: 'OK',
                data: {
                  id: counterpartyId,
                  ...record,
                  score: neighbour.standing,
                  standing: neighbour.standing,
                  // The multiplier actually applied by neighbourPriceCents,
                  // not the farm-wide NAV hint published by buildObservation.
                  termsMultiplier: communityTermsMultiplier(neighbour.standing),
                  band: communityStandingBand(neighbour.standing),
                  complaints: neighbour.complaints,
                  kind: neighbour.kind,
                  counterpartyKind: counterpartyKindForNeighbour(neighbour),
                  source: 'community',
                },
              };
            }
          }
          const record = getCounterpartyReputation(state, counterpartyId);
          if (counterpartyId === COOP_DELIVERY_BUYER_ID) {
            // The co-op buyer has one standing authority: the blended score
            // the delivery premium, the sale result and the observation read,
            // never the reputation store alone.
            const standing = getBuyerStanding(state, COOP_DELIVERY_BUYER_ID);
            return {
              state,
              code: 'OK',
              data: {
                id: counterpartyId,
                ...record,
                score: standing.score,
                standing: standing.score,
                band: standing.band,
                reputationScore: standing.reputationScore,
                deliveryStanding: standing.deliveryStanding,
                termsMultiplier: standing.termsMultiplier,
                priceMultiplier: standing.priceMultiplier,
                source: 'buyer-standing',
              },
            };
          }
          return {
            state,
            code: 'OK',
            data: {
              id: counterpartyId,
              ...record,
              band: reputationBand(record.score),
            },
          };
        }
        return {
          state,
          code: 'OK',
          data: {
            counterparties: reputationReport(state),
            community: communityReport(state),
            buyerStaff: buyerStaffView(state, context),
          },
        };
      },
    },
  },
  {
    order: 84,
    tool: {
      name: 'get_community',
      domain: 'community',
      action: 'get_community',
      phase: '*',
      description:
        'Return neighbours, their standing bands and complaint counts. Only standing above the neutral 50 that was not earned by donations is priced into NAV; donated points are disclosed and neutral.',
      invoke: (state, _args, context) => ({
        state,
        code: 'OK',
        data: {
          ...communityReport(state),
          buyerStaff: buyerStaffView(state, context),
        },
      }),
    },
  },
  {
    order: 84.5,
    tool: {
      name: 'deliver_to_coop',
      domain: 'community',
      action: 'deliver_to_coop',
      phase: 'M/A/E',
      // The dispatcher's isolated-state preview is safe for this tool even
      // though the community domain is not dry-run by default.
      acceptsDryRun: true,
      description:
        'Deliver a conforming bushel grain lot to the co-op at the graded quote plus the published trusted-member premium. Applies moisture shrink/drying dockage, food-safety, standing, crop, receiving-slot and capacity gates, consumes a same-day co-op delivery booking, and records conforming bushels for the annual patronage settlement.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          lotId: { type: 'string' },
          lot_id: { type: 'string' },
          bushels: { type: 'number' },
          quantity: { type: 'number' },
          settlementTicketId: { type: 'string' },
          settlement_ticket_id: { type: 'string' },
          ticketId: { type: 'string' },
          actingAs: { type: 'string' },
          operator: { type: 'string' },
          operatorId: { type: 'string' },
        },
      },
      invoke: (state, args, context) => {
        const input = asRecord(args);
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
            data: { lotId, unit: lot.unit },
          };
        }
        const bushels = numberArg(
          input,
          'bushels',
          numberArg(input, 'quantity', lot.quantity),
        );
        if (
          !Number.isFinite(bushels) ||
          bushels <= 0 ||
          bushels > lot.quantity + 1e-9
        ) {
          return {
            state,
            code: 'INSUFFICIENT_INVENTORY',
            data: { lotId, bushels, available: lot.quantity },
          };
        }
        const coop = state.extendedSystems?.coop;
        if (coop === undefined || !coopMembershipActive(state)) {
          return {
            state,
            code: 'PRECONDITION_FAILED',
            data: {
              code: 'COOP_MEMBERSHIP_INACTIVE',
              reason: 'an active co-op membership is required to deliver',
              enablingTool: 'join_coop',
            },
          };
        }
        const ignoredArgs = [
          'standing',
          'premium',
          'price',
          'priceCentsPerBu',
        ].filter((key) => input[key] !== undefined);
        // Committing the farm's grain is an owner decision: a caller that names
        // who it acts for must be the owner or a supervisor, so a delegation
        // record cannot be spoofed.
        const actingAs = stringArgAny(
          input,
          'actingAs',
          'operator',
          'operatorId',
        );
        if (
          actingAs.length > 0 &&
          actingAs !== ORG_OWNER_ID &&
          !canSupervise(state, actingAs)
        ) {
          return {
            state,
            code: 'NO_AUTHORITY',
            data: {
              actingAs,
              required: 'the owner or a supervising operator',
              enablingTool: 'delegate_work_order',
            },
          };
        }
        if (counterpartyKind(COOP_DELIVERY_BUYER_ID) !== 'coop_buyer') {
          return {
            state,
            code: 'WRONG_COUNTERPARTY',
            data: {
              buyer: COOP_DELIVERY_BUYER_ID,
              enablingTool: 'get_community',
            },
          };
        }
        const suspended = buyerStandingBlock(state, COOP_DELIVERY_BUYER_ID);
        if (suspended !== null) {
          return {
            state,
            code: suspended.code,
            data: {
              lotId,
              buyer: COOP_DELIVERY_BUYER_ID,
              enablingTool: suspended.enablingTool,
            },
          };
        }
        const saleBlock = neighbourSaleBlock(
          state,
          lot.productId,
          lot,
          context?.seed,
        );
        if (saleBlock !== null) {
          return {
            state,
            code: saleBlock.code,
            data: {
              lotId,
              productId: lot.productId,
              enablingTool: saleBlock.enablingTool,
            },
          };
        }
        // A delivery consumes inventory: the shared outlet guard makes lien
        // release, byproduct and graded-lot holds authoritative here too, so a
        // pledged or held lot cannot leave through the co-op door.
        const settlementBlock = lotSettlementGuard({
          state,
          lots: [lot],
          foodSafety: false,
          holdEnablingTool: 'manage_livestock action:inspect',
        });
        if (settlementBlock !== null) {
          return {
            state,
            code: settlementBlock.code,
            data: {
              lotId: lot.id,
              productId: lot.productId,
              ...settlementBlock,
            },
          };
        }
        const handlingProfile = context?.catalog?.grainHandling.profiles.find(
          (profile) =>
            profile.crop_id === lot.productId ||
            profile.crop_id === marketCrop(lot.productId),
        );
        const moisturePct =
          typeof lot.moisturePct === 'number' ? lot.moisturePct : undefined;
        const severeGate = handlingProfile?.elevator_severe_moisture_pct;
        if (
          moisturePct !== undefined &&
          typeof severeGate === 'number' &&
          moisturePct > severeGate
        ) {
          return {
            state,
            code: 'ELEVATOR_REJECTED',
            data: {
              lotId,
              moisturePct,
              severeMoistureGatePct: severeGate,
              enablingTool: 'manage_storage',
              action: 'dry_batch',
            },
          };
        }
        const channel = context?.catalog?.markets.channels.find(
          (entry) => entry.id === COOP_DELIVERY_BUYER_ID,
        );
        // The contract only buys the commodities on its published crop list:
        // an unlisted grain (barley, oats before listing) cannot earn the
        // co-op premium or patronage.
        const contractedCrops = channel?.crop_ids ?? [];
        if (
          contractedCrops.length > 0 &&
          !contractedCrops.includes('*') &&
          !contractedCrops.includes(lot.productId) &&
          !contractedCrops.includes(marketCrop(lot.productId))
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              code: 'CROP_NOT_CONTRACTED',
              lotId,
              productId: lot.productId,
              channel: COOP_DELIVERY_BUYER_ID,
              cropIds: contractedCrops,
              enablingTool: 'get_market_channels',
            },
          };
        }
        // The receiving band opens in the channel's published delivery slot;
        // an out-of-slot delivery is refused the same way a booking is.
        const deliverySlots = channel?.delivery_slots ?? [];
        if (!deliveryWithinHours(state.clock.phase, deliverySlots)) {
          return {
            state,
            code: 'OUT_OF_HOURS',
            data: {
              lotId,
              channel: COOP_DELIVERY_BUYER_ID,
              phase: state.clock.phase,
              deliverySlots,
              enablingTool: 'schedule_delivery',
            },
          };
        }
        // One capacity authority for the booking gate and the delivery: the
        // receiving schedule, not the co-op channel's daily_units label.
        const capacityBu = receivingCapacityBu(
          context?.catalog,
          COOP_DELIVERY_BUYER_ID,
        );
        const coopBookings = state.scheduled.filter(
          (item) =>
            item.kind === 'delivery' &&
            (item.rankedBuyerId ?? item.productId) === COOP_DELIVERY_BUYER_ID &&
            item.dueDay === state.clock.day &&
            (item.dueYearIndex ?? state.clock.yearIndex) ===
              state.clock.yearIndex,
        );
        const bookedCoopBu = coopBookings.reduce(
          (total, item) => total + Math.max(0, item.quantity ?? 0),
          0,
        );
        // The booking being consumed by this delivery is not other demand:
        // counting it double-booked the slot the delivery was booked for.
        const booking = coopBookings.find(
          (item) => (item.quantity ?? 0) + 1e-9 >= bushels,
        );
        // A delivery settles against a same-day slot booked through
        // schedule_delivery: without one there is no obligation to measure the
        // delivery (or a miss) against.
        if (booking === undefined) {
          return {
            state,
            code: 'SLOT_REQUIRED',
            data: {
              buyer: COOP_DELIVERY_BUYER_ID,
              lotId,
              bushels,
              capacityBu,
              reason:
                'book a same-day co-op delivery slot covering the load before delivering',
              enablingTool: 'schedule_delivery',
            },
          };
        }
        const consumedBookingBu = Math.max(0, booking.quantity ?? 0);
        const bookedOtherBu = bookedCoopBu - consumedBookingBu;
        // The shared receiving queue is part of the same day's occupancy, so a
        // competing booking can no longer be ignored.
        const competitorQueueBu = competitorQueueBuForDay(
          state,
          state.clock.day,
          COOP_DELIVERY_BUYER_ID,
        );
        if (
          bookedOtherBu + competitorQueueBu + bushels >
          capacityBu + 1e-9
        ) {
          return {
            state,
            code: 'SLOT_FULL',
            data: {
              buyer: COOP_DELIVERY_BUYER_ID,
              booked: bookedOtherBu,
              competitorQueueBu,
              bushels,
              capacityBu,
              enablingTool: 'schedule_delivery',
            },
          };
        }
        const clearanceBu = booking === undefined ? 0 : bushels;
        const funds = { ...(state.programsState?.funds ?? {}) };
        const quote = spotQuoteForLot(state, lot.id, COOP_DELIVERY_BUYER_ID);
        if (!(quote.priceCentsPerUnit > 0)) {
          return {
            state,
            code: 'INVALID_SALE',
            data: { lotId, reason: 'no co-op price available' },
          };
        }
        const coopStanding = getBuyerStanding(state, COOP_DELIVERY_BUYER_ID);
        // One standing authority decides the premium: the shared buyer
        // standing the arrival readout, `get_reputation('coop_contract')` and
        // the observation all report, so a missed booking (which docks the
        // delivery standing) also reaches this gate.
        const premiumEligible =
          coopStanding.score >= COOP_PREMIUM_MIN_NEIGHBOUR_STANDING;
        const premiumPct = premiumEligible
          ? (channel?.price_premium_pct ?? 0)
          : 0;
        const quotedPrice = Math.max(
          1,
          Math.round(quote.priceCentsPerUnit * (1 + premiumPct / 100)),
        );
        const certificationOutcome = resolveCertificationAtOutlet({
          state,
          context,
          cropId: marketCrop(lot.productId),
          saleUnits: bushels,
          saleValueCents: Math.max(1, Math.round(quotedPrice * bushels)),
        });
        const certifiedPrice = Math.max(
          1,
          Math.round(quotedPrice * (1 + certificationOutcome.premiumPct / 100)),
        );
        const dryingGate = handlingProfile?.elevator_drying_gate_pct ?? 15;
        const midpoint = (
          range: { min: number; max: number } | null | undefined,
        ): number | null =>
          range === null || range === undefined
            ? null
            : (range.min + range.max) / 2;
        const shrink =
          moisturePct === undefined
            ? { shrinkQuantityBu: 0 }
            : elevatorScaleShrink(
                bushels,
                moisturePct,
                dryingGate,
                midpoint(
                  handlingProfile?.elevator_shrink_pct_per_moisture_point,
                ),
              );
        const dryingFeeCents =
          moisturePct === undefined
            ? 0
            : elevatorDryingFeeCents(
                bushels,
                moisturePct,
                dryingGate,
                midpoint(
                  handlingProfile?.elevator_drying_fee_cents_per_bu_per_point,
                ),
              );
        const ticket = buildSettlementTicket({
          quantityBu: bushels,
          priceCentsPerBu: certifiedPrice,
          shrinkQuantityBu: shrink.shrinkQuantityBu,
          dryingFeeCents,
        });
        const requestedTicketId = stringArgAny(
          input,
          'settlementTicketId',
          'settlement_ticket_id',
          'ticketId',
        );
        const settlementTicketId =
          requestedTicketId.length > 0
            ? requestedTicketId
            : `SETTLE-COOP-${state.clock.yearIndex}-${state.clock.day}-${lot.id}-${state.ledger.postings.length + 1}`;
        // A settlement ticket is a once-only instrument: the id is persisted so
        // resubmitting the same ticket cannot settle (and pay) a second time.
        const settledTickets =
          state.extendedSystems?.marketSalePaths?.coopTickets ?? [];
        if (settledTickets.includes(settlementTicketId)) {
          return {
            state,
            code: 'DUPLICATE_TICKET',
            data: {
              settlementTicketId,
              lotId,
              buyer: COOP_DELIVERY_BUYER_ID,
              enablingTool: 'get_coop_status',
            },
          };
        }
        const conformingBushels = Math.max(
          0,
          bushels - shrink.shrinkQuantityBu,
        );
        const sale = sellSpotLot(
          certificationOutcome.state,
          lot.id,
          lot.productId,
          bushels,
          certifiedPrice,
          state.clock,
          dryingFeeCents,
          conformingBushels,
          `Co-op delivery: ${lot.id}`,
          'cash',
          false,
          // certifiedPrice comes from the canonical lot quote plus the
          // documented co-op premium and certification premium, so settlement
          // must not re-derive a second base.
          true,
        );
        // Patronage is an annual co-op settlement (`patronageNight` on day
        // 365), not a delivery-time payment: the delivery records the bushels
        // and the single settlement authority pays them once.
        const patronagePending = patronageSplitCents(
          patronageCents(conformingBushels, COOP_PATRONAGE_CENTS_PER_BU),
        );
        const ledger = sale.state.ledger;
        // The `delivery_miss:` funds key was retired with the engine's old
        // penalty bookkeeping: a filled co-op booking is an on-time delivery,
        // so standing takes only the published on-time delta. Existing funds
        // are carried through unchanged; no dead key is written or read here.
        const standingDelta = deliveryWindowStandingDelta(0);
        const prior = sale.state.extendedSystems?.marketSalePaths;
        const newStanding = clampStanding(
          (prior?.counterpartyStanding?.[COOP_DELIVERY_BUYER_ID] ?? 70) +
            standingDelta,
        );
        const working: FarmState = {
          ...sale.state,
          ledger,
          finance: {
            ...sale.state.finance,
            cashCents: accountBalanceCents(ledger, 'cash'),
          },
          scheduled:
            booking === undefined
              ? sale.state.scheduled
              : (() => {
                  // A partial delivery consumes only what it delivered; the
                  // rest of the booked slot stays available for later loads.
                  const remainingBu = Math.max(
                    0,
                    (booking.quantity ?? 0) - bushels,
                  );
                  return remainingBu <= 1e-9
                    ? sale.state.scheduled.filter(
                        (item) => item.id !== booking.id,
                      )
                    : sale.state.scheduled.map((item) =>
                        item.id === booking.id
                          ? { ...item, quantity: remainingBu }
                          : item,
                      );
                })(),
          programsState: {
            applications: sale.state.programsState?.applications ?? [],
            funds: sale.state.programsState?.funds ?? funds,
          },
          extendedSystems: {
            ...sale.state.extendedSystems,
            coop: {
              ...coop,
              // Only the physical delivery is recorded here; patronage cash
              // and equity settle once in the annual `patronageNight` pass.
              deliveredBushels:
                (coop.deliveredBushels ?? 0) + conformingBushels,
            },
            marketSalePaths: {
              contracts: prior?.contracts ?? 0,
              ...prior,
              counterpartyStanding: {
                ...(prior?.counterpartyStanding ?? {}),
                [COOP_DELIVERY_BUYER_ID]: newStanding,
              },
              coopTickets: [
                ...(prior?.coopTickets ?? []),
                settlementTicketId,
              ],
            },
          },
        };
        const mirrored = mirrorNeighbourStanding(
          working,
          COOP_NEIGHBOUR_ID,
          standingDelta,
          'co-op delivery settled',
        );
        // Lateness is measured against the booking this delivery consumes; the
        // slot gate above only matches today's bookings, so an on-time
        // delivery reports 0 rather than an undefined field.
        const daysLate =
          booking === undefined
            ? 0
            : Math.max(
                0,
                (state.clock.yearIndex -
                  (booking.dueYearIndex ?? state.clock.yearIndex)) *
                  365 +
                  state.clock.day -
                  (booking.dueDay ?? state.clock.day),
              );
        return {
          state: mirrored,
          code: 'OK',
          data: {
            lotId: lot.id,
            bushels,
            conformingBushels,
            priceCentsPerBu: certifiedPrice,
            gradeAdjustedPriceCentsPerBu: quote.priceCentsPerUnit,
            ...certificationOutletResultFields(certificationOutcome),
            premiumPct,
            // The reported premium is exactly the per-bushel uplift the
            // settlement actually applied, not a second rounding of the rate.
            premiumCents: (quotedPrice - quote.priceCentsPerUnit) * bushels,
            revenueCents: sale.revenueCents,
            settlementTicket: ticket,
            settlementTicketId,
            premiumThresholdBand: COOP_PREMIUM_NEIGHBOUR_BAND,
            premiumThresholdStanding: COOP_PREMIUM_MIN_NEIGHBOUR_STANDING,
            premiumEligible,
            premiumBand: reputationBand(coopStanding.score),
            patronagePendingCents: patronagePending,
            patronageSettlement: 'year_end',
            standing: getBuyerStanding(mirrored, COOP_DELIVERY_BUYER_ID).score,
            standingBand: getBuyerStanding(mirrored, COOP_DELIVERY_BUYER_ID)
              .band,
            standingDelta,
            daysLate,
            bookingCleared: booking?.id ?? null,
            clearanceBu,
            capacityBu,
            counterpartyKind: counterpartyKind(COOP_DELIVERY_BUYER_ID),
            ...(ignoredArgs.length > 0 ? { ignoredArgs } : {}),
            coopEquity: coopEquityFromState(mirrored),
          },
        };
      },
    },
  },
  {
    order: 85,
    tool: {
      name: 'trade_with_neighbour',
      domain: 'community',
      action: 'trade',
      phase: 'M/A/E',
      description:
        'Buy or sell a product with a neighbour at a price adjusted by their standing. action=buy|sell, neighbourId, product, quantity.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const action = stringArg(input, 'action') || 'sell';
        const neighbourId = stringArgAny(input, 'neighbourId', 'neighbour_id');
        const neighbour = findNeighbour(state, neighbourId);
        if (neighbour === undefined) {
          return { state, code: 'UNKNOWN_NEIGHBOUR', data: { neighbourId } };
        }
        if (!TRADE_COUNTERPARTY_KINDS.includes(neighbour.kind)) {
          return {
            state,
            code: 'INVALID_COUNTERPARTY' as const,
            data: {
              neighbourId,
              kind: neighbour.kind,
              validKinds: [...TRADE_COUNTERPARTY_KINDS],
              enablingTool: 'get_community',
            },
          };
        }
        const productId =
          stringArg(input, 'product') || stringArg(input, 'productId');
        const product = context?.catalog?.products.products.find(
          (candidate) => candidate.id === productId,
        );
        if (product === undefined) {
          return { state, code: 'UNKNOWN_PRODUCT', data: { productId } };
        }
        const quantity = numberArg(
          input,
          'quantity',
          numberArg(input, 'qty', 0),
        );
        if (!Number.isSafeInteger(quantity) || quantity <= 0) {
          return { state, code: 'VALIDATION_ERROR', data: { quantity } };
        }
        const basePrice = product.base_price.amount_cents;
        const unitPrice = neighbourPriceCents(
          neighbour.standing,
          basePrice,
          action === 'buy',
        );
        const totalCents = Math.round(unitPrice * quantity);
        if (!Number.isSafeInteger(totalCents) || totalCents <= 0) {
          return { state, code: 'VALIDATION_ERROR', data: { totalCents } };
        }
        if (action === 'buy') {
          if (state.finance.cashCents < totalCents) {
            return {
              state,
              code: 'INSUFFICIENT_FUNDS',
              data: {
                enablingTool: 'borrow_operating_line',
                requiredCents: totalCents,
              },
            };
          }
          const lotId = `NB-${neighbour.id}-${state.clock.yearIndex}-${state.clock.day}-${state.inventory.length + 1}`;
          const purchased = applyCashLedger(
            state,
            `Buy ${productId} from ${neighbour.name}`,
            totalCents,
            'seed',
            'debit',
          );
          const next: FarmState = {
            ...purchased,
            inventory: [
              ...purchased.inventory,
              {
                id: lotId,
                productId,
                quantity,
                unit:
                  product.base_price.unit === 'bu'
                    ? 'bu'
                    : product.base_price.unit,
                valueCents: totalCents,
              },
            ],
          };
          return {
            state: mirrorNeighbourStanding(
              next,
              neighbourId,
              1,
              'neighbour trade settled',
            ),
            code: 'OK',
            data: {
              action,
              neighbourId,
              productId,
              quantity,
              unitPriceCents: unitPrice,
              totalCents,
              lotId,
            },
          };
        }
        if (action !== 'sell') {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { action, valid: ['buy', 'sell'] },
          };
        }
        const lotIndex = state.inventory.findIndex(
          (lot) => lot.productId === productId && lot.quantity >= quantity,
        );
        const lot = lotIndex >= 0 ? state.inventory[lotIndex] : undefined;
        const saleBlock = neighbourSaleBlock(
          state,
          productId,
          lot,
          context?.seed,
        );
        if (saleBlock !== null) {
          return {
            state,
            code: saleBlock.code,
            data: { productId, ...saleBlock },
          };
        }
        if (lotIndex < 0 || lot === undefined) {
          return {
            state,
            code: 'INSUFFICIENT_INVENTORY',
            data: { productId, quantity },
          };
        }
        // A neighbour sale consumes a lot like any market outlet, so the
        // pledged-collateral lien lock applies here too.
        const lienBlock = lienSaleStatusForLot(state, lot.id);
        if (lienBlock.saleBlocked) {
          return {
            state,
            code: 'SALE_REQUIRES_LIEN_RELEASE',
            data: {
              productId,
              lotId: lot.id,
              reason: 'lender is co-payee on pledged proceeds',
              ...(lienBlock.enablingTool === undefined
                ? {}
                : { enablingTool: lienBlock.enablingTool }),
            },
          };
        }
        let saleTotalCents = totalCents;
        let saleUnitPriceCents = unitPrice;
        let settlement: ReturnType<typeof sellSpotLot> | undefined;
        let certificationOutcome:
          | ReturnType<typeof resolveCertificationAtOutlet>
          | undefined;
        if (lot.unit === 'bu') {
          const quote = spotQuoteForLot(state, lot.id);
          if (!(quote.priceCentsPerUnit > 0)) {
            return {
              state,
              code: 'INVALID_SALE',
              data: { lotId: lot.id, reason: 'no grade-adjusted quote' },
            };
          }
          saleUnitPriceCents = Math.max(
            1,
            Math.round(
              quote.priceCentsPerUnit *
                communityStandingMultiplier(neighbour.standing),
            ),
          );
          certificationOutcome = resolveCertificationAtOutlet({
            state,
            context,
            cropId: marketCrop(lot.productId),
            saleUnits: quantity,
            saleValueCents: Math.max(
              1,
              Math.round(saleUnitPriceCents * quantity),
            ),
          });
          saleUnitPriceCents = Math.max(
            1,
            Math.round(
              saleUnitPriceCents * (1 + certificationOutcome.premiumPct / 100),
            ),
          );
          const handlingProfile = context?.catalog?.grainHandling.profiles.find(
            (profile) =>
              profile.crop_id === lot.productId ||
              profile.crop_id === marketCrop(lot.productId),
          );
          const moisturePct =
            typeof lot.moisturePct === 'number' ? lot.moisturePct : undefined;
          const severeGate = handlingProfile?.elevator_severe_moisture_pct;
          if (
            moisturePct !== undefined &&
            typeof severeGate === 'number' &&
            moisturePct > severeGate
          ) {
            return {
              state,
              code: 'ELEVATOR_REJECTED',
              data: {
                lotId: lot.id,
                moisturePct,
                severeMoistureGatePct: severeGate,
                enablingTool: 'manage_storage',
                action: 'dry_batch',
              },
            };
          }
          const dryingGate = handlingProfile?.elevator_drying_gate_pct ?? 15;
          const midpoint = (
            range: { min: number; max: number } | null | undefined,
          ): number | null =>
            range === null || range === undefined
              ? null
              : (range.min + range.max) / 2;
          const shrink =
            moisturePct === undefined
              ? { shrinkQuantityBu: 0 }
              : elevatorScaleShrink(
                  quantity,
                  moisturePct,
                  dryingGate,
                  midpoint(
                    handlingProfile?.elevator_shrink_pct_per_moisture_point,
                  ),
                );
          const dryingFeeCents =
            moisturePct === undefined
              ? 0
              : elevatorDryingFeeCents(
                  quantity,
                  moisturePct,
                  dryingGate,
                  midpoint(
                    handlingProfile?.elevator_drying_fee_cents_per_bu_per_point,
                  ),
                );
          const ticket = buildSettlementTicket({
            quantityBu: quantity,
            priceCentsPerBu: saleUnitPriceCents,
            shrinkQuantityBu: shrink.shrinkQuantityBu,
            dryingFeeCents,
          });
          const settlementPriceCents = Math.max(
            1,
            Math.round((ticket.netCents + dryingFeeCents) / quantity),
          );
          saleTotalCents = ticket.netCents;
          settlement = sellSpotLot(
            certificationOutcome.state,
            lot.id,
            lot.productId,
            quantity,
            settlementPriceCents,
            state.clock,
            dryingFeeCents,
            quantity,
            `Sell ${productId} to ${neighbour.name}`,
            'cash',
            false,
            // settlementPriceCents is the engine ticket net, not a caller mark.
            true,
          );
        } else {
          certificationOutcome = resolveCertificationAtOutlet({
            state,
            context,
            cropId: marketCrop(productId),
            saleUnits: quantity,
            saleValueCents: Math.max(1, totalCents),
          });
          saleUnitPriceCents = Math.max(
            1,
            Math.round(unitPrice * (1 + certificationOutcome.premiumPct / 100)),
          );
          saleTotalCents = Math.round(saleUnitPriceCents * quantity);
        }
        const baseSaleState = certificationOutcome?.state ?? state;
        const sold =
          settlement === undefined
            ? (() => {
                const inventoryReduction =
                  quantity >= lot.quantity
                    ? lot.valueCents
                    : Math.round((lot.valueCents * quantity) / lot.quantity);
                const inventory = baseSaleState.inventory.map(
                  (candidate, index) =>
                    index === lotIndex
                      ? {
                          ...candidate,
                          quantity: candidate.quantity - quantity,
                          valueCents: candidate.valueCents - inventoryReduction,
                        }
                      : candidate,
                );
                return applyCashLedger(
                  { ...baseSaleState, inventory },
                  `Sell ${productId} to ${neighbour.name}`,
                  saleTotalCents,
                  'other_income',
                  'credit',
                );
              })()
            : settlement.state;
        return {
          state: mirrorNeighbourStanding(
            sold,
            neighbourId,
            2,
            'neighbour sale settled',
          ),
          code: 'OK',
          data: {
            action,
            neighbourId,
            productId,
            quantity,
            unitPriceCents: saleUnitPriceCents,
            totalCents: saleTotalCents,
            ...(certificationOutcome === undefined
              ? {}
              : certificationOutletResultFields(certificationOutcome)),
          },
        };
      },
    },
  },
  {
    order: 86,
    tool: {
      name: 'share_equipment',
      domain: 'community',
      action: 'share_equipment',
      phase: 'M/A/E',
      description:
        'Lend a specific owned machine to a neighbour, or borrow one, under a loan with a due day. direction=lend earns the published custom-work rate; direction=borrow pays it. The fee is engine-derived; caller feeCents is ignored.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const neighbourId = stringArgAny(input, 'neighbourId', 'neighbour_id');
        const neighbour = findNeighbour(state, neighbourId);
        if (neighbour === undefined) {
          return { state, code: 'UNKNOWN_NEIGHBOUR', data: { neighbourId } };
        }
        const machineId = stringArgAny(input, 'machineId', 'machine_id');
        if (machineId.length === 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { machineId, required: 'machineId' },
          };
        }
        const machine = state.machinery.machines.find(
          (candidate) => candidate.machineId === machineId,
        );
        if (machine === undefined) {
          return { state, code: 'UNKNOWN_MACHINE', data: { machineId } };
        }
        const loans = state.extendedSystems?.communityEquipmentLoans ?? [];
        if (
          loans.some(
            (loan) => loan.machineId === machineId && loan.status === 'on_loan',
          )
        ) {
          return { state, code: 'MACHINE_ON_LOAN', data: { machineId } };
        }
        const rawDirection = stringArgAny(input, 'direction', 'mode');
        if (
          rawDirection !== '' &&
          rawDirection !== 'lend' &&
          rawDirection !== 'borrow'
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { direction: rawDirection },
          };
        }
        const direction = rawDirection === 'borrow' ? 'borrow' : 'lend';
        const suppliedFee = numberArg(input, 'feeCents', Number.NaN);
        const ignoredArgs =
          Number.isFinite(suppliedFee) && suppliedFee !== 0
            ? { feeCents: suppliedFee }
            : {};
        const conditionUnits = Math.max(
          0,
          Math.min(1, machine.condition / 100),
        );
        const feeCents = Math.min(
          COMMUNITY_EQUIPMENT_SHARE_FEE_CEILING_CENTS,
          customWorkRevenueCents(
            COMMUNITY_EQUIPMENT_SHARE_RATE_CENTS,
            conditionUnits,
          ),
        );
        const paid =
          feeCents > 0
            ? applyCashLedger(
                state,
                `Equipment share with ${neighbour.name}`,
                feeCents,
                'custom_work',
                direction === 'lend' ? 'credit' : 'debit',
              )
            : state;
        const absoluteDueDay =
          state.clock.day + COMMUNITY_EQUIPMENT_LOAN_DUE_DAYS;
        const dueDay = ((absoluteDueDay - 1) % 365) + 1;
        const yearIndex =
          state.clock.yearIndex + Math.floor((absoluteDueDay - 1) / 365);
        const loan: CommunityEquipmentLoan = {
          id: `LOAN-EQUIP-${neighbourId}-${state.clock.yearIndex}-${state.clock.day}-${loans.length + 1}`,
          machineId,
          neighbourId,
          direction,
          condition: machine.condition,
          dueDay,
          yearIndex,
          status: 'on_loan',
        };
        const machines = paid.machinery.machines.map((candidate) =>
          candidate.machineId === machineId && direction === 'lend'
            ? { ...candidate, onLoanTo: neighbourId }
            : candidate,
        );
        const withLoan: FarmState = {
          ...paid,
          machinery: { ...paid.machinery, machines },
          extendedSystems: {
            ...paid.extendedSystems,
            communityEquipmentLoans: [...loans, loan],
          },
        };
        return {
          state: withLoan,
          code: 'OK',
          data: {
            neighbourId,
            machineId,
            direction,
            feeCents,
            condition: machine.condition,
            loanId: loan.id,
            dueDay,
            yearIndex,
            ignoredArgs,
            standingGain: 0,
            standingGainOnReturn: 5,
            cashDeltaCents: direction === 'lend' ? feeCents : -feeCents,
          },
        };
      },
    },
  },
  {
    order: 86.5,
    tool: {
      name: 'return_equipment',
      domain: 'community',
      action: 'return_equipment',
      phase: 'M/A/E',
      description:
        'Return a machine lent to a neighbour (or received from one) and close its open equipment loan; the machine becomes available again.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const loanId = stringArgAny(input, 'loanId', 'loan_id');
        const machineId = stringArgAny(input, 'machineId', 'machine_id');
        const neighbourId = stringArgAny(input, 'neighbourId', 'neighbour_id');
        const loans = state.extendedSystems?.communityEquipmentLoans ?? [];
        const loan =
          loanId.length > 0
            ? loans.find(
                (candidate) =>
                  candidate.id === loanId && candidate.status === 'on_loan',
              )
            : loans.find(
                (candidate) =>
                  candidate.status === 'on_loan' &&
                  (machineId.length === 0 ||
                    candidate.machineId === machineId) &&
                  (neighbourId.length === 0 ||
                    candidate.neighbourId === neighbourId),
              );
        if (loan === undefined) {
          return { state, code: 'UNKNOWN_LOAN', data: { loanId, machineId } };
        }
        if (neighbourId.length > 0 && neighbourId !== loan.neighbourId) {
          return {
            state,
            code: 'NEIGHBOUR_MISMATCH',
            data: {
              loanId: loan.id,
              neighbourId,
              loanNeighbourId: loan.neighbourId,
            },
          };
        }
        const machines = state.machinery.machines.map((candidate) => {
          if (
            candidate.machineId !== loan.machineId ||
            candidate.onLoanTo === undefined
          ) {
            return candidate;
          }
          const { onLoanTo: _onLoanTo, ...available } = candidate;
          return available;
        });
        const updatedLoans = loans.map((candidate) =>
          candidate.id === loan.id
            ? { ...candidate, status: 'returned' as const }
            : candidate,
        );
        const overdue =
          state.clock.yearIndex * 365 + state.clock.day >
          loan.yearIndex * 365 + loan.dueDay;
        const standingGain = overdue ? 0 : 5;
        const closed: FarmState = {
          ...state,
          machinery: { ...state.machinery, machines },
          extendedSystems: {
            ...state.extendedSystems,
            communityEquipmentLoans: updatedLoans,
          },
        };
        return {
          state:
            standingGain > 0
              ? mirrorNeighbourStanding(
                  closed,
                  loan.neighbourId,
                  standingGain,
                  'shared equipment returned',
                )
              : closed,
          code: 'OK',
          data: {
            loanId: loan.id,
            machineId: loan.machineId,
            neighbourId: loan.neighbourId,
            direction: loan.direction,
            status: 'returned',
            standingGain,
            overdue,
          },
        };
      },
    },
  },
  {
    order: 87,
    tool: {
      name: 'donate',
      domain: 'community',
      action: 'donate',
      phase: 'M/A/E',
      description:
        'Donate cash or product to a food bank or town with an owner-authorized actingAs. Sound unsellable lots are accepted; held, untraceable, residue-failed or unsound lots are refused. Daily intake is bounded. Standing is persisted and its donated portion is neutralized in NAV, so a gift books no NAV credit.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          neighbourId: { type: 'string' },
          neighbour_id: { type: 'string' },
          recipient: { type: 'string' },
          product: { type: 'string' },
          lotId: { type: 'string' },
          lot_id: { type: 'string' },
          quantity: { type: 'number' },
          qty: { type: 'number' },
          amountCents: { type: 'number' },
          amount_cents: { type: 'number' },
          amount: { type: 'number' },
          actingAs: { type: 'string' },
          operator: { type: 'string' },
          operatorId: { type: 'string' },
        },
      },
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const neighbourId = stringArgAny(
          input,
          'neighbourId',
          'neighbour_id',
          'recipient',
        );
        const neighbour = findNeighbour(state, neighbourId);
        if (neighbour === undefined) {
          return { state, code: 'UNKNOWN_NEIGHBOUR', data: { neighbourId } };
        }
        const productId = stringArg(input, 'product');
        if (productId.length > 0) {
          const quantity = numberArg(
            input,
            'quantity',
            numberArg(input, 'qty', 0),
          );
          if (!Number.isSafeInteger(quantity) || quantity <= 0) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: { productId, quantity },
            };
          }
          const lotId = stringArgAny(input, 'lotId', 'lot_id');
          const lot = resolveDonationLot(state, productId, lotId);
          if (lot !== undefined && lot.productId !== productId) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: {
                productId,
                lotId,
                lotProductId: lot.productId,
                reason: 'product does not match the resolved lot',
              },
            };
          }
          const lotIndex = state.inventory.findIndex(
            (candidate) => candidate.id === lot?.id,
          );
          if (lot === undefined || lotIndex < 0 || lot.quantity < quantity) {
            return {
              state,
              code: 'INSUFFICIENT_INVENTORY',
              data: { productId, lotId, quantity },
            };
          }
          const transferId = deriveDonationTransferId(
            state,
            neighbourId,
            lot.id,
          );
          const rejected = donationPreconditions(
            state,
            neighbour,
            input,
            transferId,
          );
          if (rejected !== null) return { state, ...rejected };
          const refusedDisposal = disposeRefusedLotForDonation(state, lot.id);
          if (refusedDisposal !== null) {
            return refusedDisposal.ok
              ? {
                  state: refusedDisposal.state,
                  code: 'OK',
                  data: refusedDisposal.data,
                }
              : { state, code: refusedDisposal.code, data: { lotId: lot.id } };
          }
          const remaining =
            foodBankIntakeOf(state)?.remainingUnits ??
            FOOD_BANK_DAILY_INTAKE_CAP_UNITS;
          if (quantity > remaining) {
            return {
              state,
              code: 'INTAKE_CAPACITY_EXCEEDED',
              data: {
                quantity,
                remainingUnits: remaining,
                nextWindow: 'next day after advance_one_day',
                enablingTool: 'advance_one_day',
              },
            };
          }
          const withdrawalActive = lotWithdrawalActiveForState(state, lot);
          const withdrawalBlock = lotWithdrawalBlock(
            productId,
            withdrawalActive,
          );
          if (withdrawalBlock !== null) {
            return {
              state,
              code: withdrawalBlock.code,
              data: {
                lotId: lot.id,
                productId,
                enablingTool: withdrawalBlock.enablingTool,
              },
            };
          }
          const safetyBlock =
            lotConsumptionBlock(lot, state.clock, {
              state,
              withdrawalActive,
              ...(context?.seed === undefined ? {} : { seed: context.seed }),
            }) ?? neighbourSaleBlock(state, lot.productId, lot, context?.seed);
          if (safetyBlock !== null) {
            const flowerCullBlock =
              isFlowerLot(lot) && persistedFlowerSaleGrade(lot) === 'cull';
            return {
              state,
              code: safetyBlock.code,
              data: {
                lotId: lot.id,
                productId,
                enablingTool: flowerCullBlock
                  ? 'dispose_flower_lot'
                  : safetyBlock.enablingTool,
                ...(flowerCullBlock ? { grade: 'cull' } : {}),
              },
            };
          }
          // A donation still consumes inventory: the shared outlet guard makes
          // lien release, byproduct and graded-lot holds authoritative here too,
          // so a pledged or held lot cannot be donated through this side door.
          const settlementBlock = lotSettlementGuard({
            state,
            lots: [lot],
            foodSafety: false,
            holdEnablingTool: 'manage_livestock action:inspect',
          });
          if (settlementBlock !== null) {
            return {
              state,
              code: settlementBlock.code,
              data: { lotId: lot.id, productId, ...settlementBlock },
            };
          }
          const inventory = state.inventory.flatMap((candidate, index) => {
            if (index !== lotIndex) return [candidate];
            const nextQuantity = candidate.quantity - quantity;
            if (nextQuantity <= 0) return [];
            return [
              {
                ...candidate,
                quantity: nextQuantity,
                valueCents:
                  candidate.valueCents -
                  Math.round(
                    (candidate.valueCents * quantity) / candidate.quantity,
                  ),
              },
            ];
          });
          const donated = commitDonation(
            { ...state, inventory },
            neighbourId,
            productDonationStandingGain(quantity),
            'product donated',
            transferId,
            quantity,
            { lotId: lot.id, productId: lot.productId, quantity },
          );
          return {
            state: donated.state,
            code: 'OK',
            data: {
              neighbourId,
              productId,
              quantity,
              lotId: lot.id,
              transferId,
              standingGain: donated.appliedGain,
              receiptLine: DONATION_RECEIPT_LINE,
              droughtOutletAdvisory: resolveDroughtOutlets(
                state,
                state.clock,
                { donation: lot },
                typeof context?.seed === 'string' ? context.seed : undefined,
              ),
            },
          };
        }
        const amountCents = numberArg(
          input,
          'amountCents',
          numberArg(input, 'amount_cents', numberArg(input, 'amount', 0)),
        );
        if (!Number.isSafeInteger(amountCents) || amountCents <= 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { amountCents },
          };
        }
        if (state.finance.cashCents < amountCents) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: {
              enablingTool: 'borrow_operating_line',
              requiredCents: amountCents,
            },
          };
        }
        const transferId = deriveDonationTransferId(state, neighbourId, 'cash');
        const rejected = donationPreconditions(
          state,
          neighbour,
          input,
          transferId,
        );
        if (rejected !== null) return { state, ...rejected };
        const intakeRateCents = FOOD_BANK_CASH_INTAKE_CENTS_PER_UNIT;
        const intakeUnits = Math.ceil(amountCents / intakeRateCents);
        const remaining =
          foodBankIntakeOf(state)?.remainingUnits ??
          FOOD_BANK_DAILY_INTAKE_CAP_UNITS;
        if (intakeUnits > remaining) {
          return {
            state,
            code: 'INTAKE_CAPACITY_EXCEEDED',
            data: {
              intakeUnits,
              remainingUnits: remaining,
              intakeRateCents,
              nextWindow: 'next day after advance_one_day',
              enablingTool: 'advance_one_day',
            },
          };
        }
        const paid = applyCashLedger(
          state,
          `${transferId} donation to ${neighbour.name}`,
          amountCents,
          'charity',
          'debit',
        );
        const gain = Math.min(12, 2 + Math.round(amountCents / 25_000));
        const donated = commitDonation(
          paid,
          neighbourId,
          gain,
          'cash donated',
          transferId,
          intakeUnits,
          { lotId: 'cash', amountCents },
        );
        return {
          state: donated.state,
          code: 'OK',
          data: {
            neighbourId,
            amountCents,
            transferId,
            standingGain: donated.appliedGain,
            intakeUnits,
            intakeRateCents,
            remainingUnits: remaining - intakeUnits,
            droughtOutletAdvisory: resolveDroughtOutlets(
              state,
              state.clock,
              {},
              typeof context?.seed === 'string' ? context.seed : undefined,
            ),
          },
        };
      },
    },
  },
  {
    order: 88,
    tool: {
      name: 'file_complaint',
      domain: 'community',
      action: 'file_complaint',
      phase: 'M/A/E',
      description:
        'The farm files a complaint against a neighbour within the published drift-distance radius (drift/odour/runoff/noise/trespass/crop_damage). This lowers that neighbour standing; use respond_to_complaint to answer a complaint filed against the farm.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const neighbourId = stringArgAny(input, 'neighbourId', 'neighbour_id');
        const neighbour = findNeighbour(state, neighbourId);
        if (neighbour === undefined) {
          return { state, code: 'UNKNOWN_NEIGHBOUR', data: { neighbourId } };
        }
        if (!neighbourWithinDriftDistance(neighbour)) {
          return {
            state,
            code: 'OUT_OF_RANGE',
            data: {
              neighbourId,
              distanceKm: neighbour.distanceKm,
              maxDistanceKm:
                DRIFT_KIND_MAX_DISTANCE_KM[neighbour.kind] ??
                DRIFT_KIND_MAX_DISTANCE_KM.farm,
              enablingTool: 'get_community',
            },
          };
        }
        const kind = stringArg(input, 'kind') || 'drift';
        if (
          !COMMUNITY_COMPLAINT_KINDS.some((candidate) => candidate === kind)
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { kind, validKinds: COMMUNITY_COMPLAINT_KINDS },
          };
        }
        const rawMagnitude = numberArg(input, 'magnitude', 1);
        const magnitude = clampComplaintMagnitude(rawMagnitude);
        const ignoredArgs =
          rawMagnitude !== magnitude ? { magnitude: rawMagnitude } : {};
        const complaintKind =
          kind as (typeof COMMUNITY_COMPLAINT_KINDS)[number];
        const standingDelta = complaintStandingDelta(complaintKind, magnitude);
        const recordId = complaintRecordId({
          neighbourId,
          kind: complaintKind,
          magnitude,
          day: state.clock.day,
          yearIndex: state.clock.yearIndex,
          source: 'filed',
        });
        const replayed = findComplaintRecord(state, recordId) !== undefined;
        const next = replayed
          ? state
          : recordNeighbourComplaint(state, neighbourId, state.clock, {
              kind: complaintKind,
              magnitude,
              source: 'filed',
              recordKey: recordId,
            });
        return {
          state: next,
          code: 'OK',
          data: {
            neighbourId,
            kind,
            standingDelta,
            appliedStandingDelta: replayed ? 0 : standingDelta,
            magnitude,
            ignoredArgs,
            direction: 'farm_to_neighbour',
            recordId,
            complaintId: recordId,
            replayed,
          },
        };
      },
    },
  },
  {
    order: 90,
    tool: {
      name: 'respond_to_complaint',
      domain: 'community',
      action: 'respond_to_complaint',
      phase: 'M/A/E',
      description:
        'Answer a complaint filed against the farm. Consumes a complaint notice, funds a priced mitigation and restores bounded neighbour standing.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const complaintId =
          stringArgAny(input, 'complaintId', 'complaint_id') ||
          stringArg(input, 'noticeId');
        const requestedNeighbourId = stringArgAny(
          input,
          'neighbourId',
          'neighbour_id',
        );
        let record = findComplaintRecord(state, complaintId);
        let notice = state.notices.find(
          (candidate) =>
            candidate.id === complaintId &&
            isComplaintNoticeCode(candidate.code),
        );
        // A neighbour-only call answers that neighbour's latest open
        // complaint so the alert's published neighbour handle is usable.
        if (
          record === undefined &&
          notice === undefined &&
          complaintId.length === 0 &&
          requestedNeighbourId.length > 0
        ) {
          const openRecords = complaintRecords(state).filter(
            (candidate) => candidate.neighbourId === requestedNeighbourId,
          );
          record = openRecords[openRecords.length - 1];
          if (record === undefined) {
            notice = [...state.notices]
              .reverse()
              .find(
                (candidate) =>
                  isComplaintNoticeCode(candidate.code) &&
                  candidate.neighbourId === requestedNeighbourId,
              );
          }
        }
        if (record === undefined && notice === undefined) {
          return { state, code: 'UNKNOWN_NOTICE', data: { complaintId } };
        }
        const kindArg = stringArg(input, 'kind');
        const persistedKind =
          record?.kind ??
          (notice === undefined ? null : complaintKindForNotice(notice));
        const kind =
          persistedKind ??
          COMMUNITY_COMPLAINT_KINDS.find(
            (candidate) => candidate === kindArg,
          ) ??
          'drift';
        const ignoredArgs =
          kindArg.length > 0 && kindArg !== kind ? { kind: kindArg } : {};
        const persistedNeighbourId = record?.neighbourId ?? notice?.neighbourId;
        if (
          requestedNeighbourId.length > 0 &&
          persistedNeighbourId !== undefined &&
          requestedNeighbourId !== persistedNeighbourId
        ) {
          return {
            state,
            code: 'NEIGHBOUR_MISMATCH',
            data: {
              complaintId,
              neighbourId: requestedNeighbourId,
              noticeNeighbourId: persistedNeighbourId,
            },
          };
        }
        const neighbourId =
          persistedNeighbourId ??
          (requestedNeighbourId.length > 0
            ? requestedNeighbourId
            : undefined) ??
          nearestSensitiveNeighbour(state)?.id ??
          state.neighbours?.[0]?.id;
        if (
          neighbourId === undefined ||
          findNeighbour(state, neighbourId) === undefined
        ) {
          return { state, code: 'UNKNOWN_NEIGHBOUR', data: { neighbourId } };
        }
        // A spray-drift notice and its persisted record are one authority, but
        // legacy state can still carry the two independent ids. Match the open
        // record so the response uses the recorded magnitude and consumes both.
        const matchedRecord =
          record ??
          (notice === undefined
            ? undefined
            : complaintRecords(state).find(
                (candidate) =>
                  notice.neighbourId !== undefined &&
                  candidate.neighbourId === notice.neighbourId &&
                  candidate.kind === persistedKind &&
                  candidate.day === notice.day &&
                  candidate.yearIndex === notice.yearIndex &&
                  (notice.code !== 'SPRAY_DRIFT_COMPLAINT' ||
                    candidate.source === 'spray'),
              ));
        const magnitude = matchedRecord?.magnitude ?? 1;
        const debit = Math.abs(complaintStandingDelta(kind, magnitude));
        const costCents = Math.max(100, debit * 100);
        if (state.finance.cashCents < costCents) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: {
              enablingTool: 'borrow_operating_line',
              requiredCents: costCents,
            },
          };
        }
        const paid = applyCashLedger(
          state,
          `Complaint mitigation: ${kind}`,
          costCents,
          'repairs',
          'debit',
        );
        const standingRestored = Math.min(12, debit);
        const restored = mirrorNeighbourStanding(
          paid,
          neighbourId,
          standingRestored,
          `complaint mitigated: ${kind}`,
        );
        const consumed =
          matchedRecord === undefined
            ? restored
            : consumeComplaintRecord(restored, matchedRecord.id);
        const notices = consumed.notices.filter(
          (candidate) => candidate.id !== complaintId,
        );
        return {
          state: {
            ...consumed,
            notices: [
              ...notices,
              {
                id: `NOTICE-COMPLAINT-RESPONDED-${complaintId}`,
                day: state.clock.day,
                yearIndex: state.clock.yearIndex,
                phase: state.clock.phase,
                code: 'COMPLAINT_RESPONDED',
                message: `${kind} complaint answered; neighbour standing restored by ${standingRestored}`,
              },
            ],
          },
          code: 'OK',
          data: {
            complaintId,
            recordId: matchedRecord?.id ?? null,
            neighbourId,
            kind,
            magnitude,
            costCents,
            standingDebit: debit,
            standingRestored,
            ignoredArgs,
          },
        };
      },
    },
  },
  {
    order: 91,
    tool: {
      name: 'get_drift_risk',
      domain: 'community',
      action: 'get_drift_risk',
      phase: '*',
      description:
        'Return the continuous wind/direction/distance drift-complaint risk for neighbouring fields. Pass cropId/crop_id for the crop about to be sprayed to include crop-specific adjacency exposure, fieldId/field_id for the field being sprayed, and bufferM/buffer_m for the planned spray setback to price that mitigation into the advisory risk; caller wind values are advisory only and buffer compliance itself remains the label gate. Wind direction is meteorological ("from" bearing).',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          cropId: { type: 'string' },
          crop_id: { type: 'string' },
          crop: { type: 'string' },
          fieldId: { type: 'string' },
          field_id: { type: 'string' },
          bufferM: { type: 'number' },
          buffer_m: { type: 'number' },
          windMs: { type: 'number' },
          windDirectionDeg: { type: 'number' },
        },
      },
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const seed = context?.seed ?? 'farmbench';
        const weather =
          weatherForStateRead({
            seed,
            climate: state.climate,
            yearIndex: state.clock.yearIndex,
            day: state.clock.day,
            events: state.events,
            tick: state.clock.ticks,
          }) ?? dailyWeather(seed, state.clock.day);
        const sprayedCropId = stringArgAny(input, 'cropId', 'crop');
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const callerWindMs = numberArg(input, 'windMs', Number.NaN);
        const callerWindDirectionDeg = numberArg(
          input,
          'windDirectionDeg',
          Number.NaN,
        );
        const rawBufferM = numberArg(input, 'bufferM', 0);
        const bufferM = Number.isFinite(rawBufferM)
          ? Math.max(0, rawBufferM)
          : 0;
        const ignoredArgs = {
          ...(Number.isFinite(callerWindMs) ? { windMs: callerWindMs } : {}),
          ...(Number.isFinite(callerWindDirectionDeg)
            ? { windDirectionDeg: callerWindDirectionDeg }
            : {}),
          ...(rawBufferM !== bufferM ? { bufferM: rawBufferM } : {}),
        };
        const windMs = weather.windMs;
        const windDirectionDeg = weather.windDirectionDeg;
        const field =
          fieldId.length > 0
            ? state.fields.find((candidate) => candidate.id === fieldId)
            : undefined;
        const risk = driftComplaintRisk(
          state,
          { windMs, windDirectionDeg },
          sprayedCropId.length > 0 ? sprayedCropId : undefined,
          bufferM,
          field === undefined
            ? undefined
            : publishedFieldWeatherForField(field).locationM,
        );
        return {
          state,
          code: 'OK',
          data: {
            day: state.clock.day,
            windMs,
            windDirectionDeg,
            bufferM,
            bufferApplied: bufferM > 0,
            bufferCompliance: 'label gate (application-constraints#bufferMet)',
            ...(Object.keys(ignoredArgs).length > 0 ? { ignoredArgs } : {}),
            driftComplaintRisk: risk,
            sprayDriftDecision: sprayDriftDecision(risk),
            sprayedCropId: sprayedCropId.length > 0 ? sprayedCropId : null,
            cropNeighbours:
              sprayedCropId.length > 0
                ? neighboursForCrop(state, sprayedCropId).map(
                    (neighbour) => neighbour.id,
                  )
                : [],
            waterSetback: waterSetbackGate(
              state,
              fieldId.length > 0 ? fieldId : undefined,
            ),
            neighbours: communityReport(state).neighbours,
            enablingTool: 'spray_field',
          },
        };
      },
    },
  },
];
