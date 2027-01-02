/** Agent tools for neighbours, community relationships and per-counterparty reputation. */

import { absoluteRunDay } from '../../core/calendar.ts';
import { customWorkRevenueCents } from '../../engine/ancillary-income.ts';
import {
  buyerStandingBlock,
  buyerStandingKey,
  getBuyerStanding,
} from '../../engine/buyer-standing.ts';
import { clockRunDay } from '../../engine/clock.ts';
import {
  adjustNeighbourStanding,
  COMMUNITY_COMPLAINT_KINDS,
  COOP_PREMIUM_MIN_NEIGHBOUR_STANDING,
  COOP_PREMIUM_NEIGHBOUR_BAND,
  clampComplaintMagnitude,
  communityReport,
  communityStandingBand,
  communityTermsMultiplier,
  complaintEvidenceCitation,
  complaintHistoryBand,
  complaintKindForNotice,
  complaintRecordId,
  complaintRecords,
  complaintStandingDelta,
  COMPLAINT_FILING_FEE_CENTS,
  consumeComplaintRecord,
  counterpartyKindForNeighbour,
  DONATION_COUNTERPARTY_KINDS,
  donationIntakeRemainingFor,
  DRIFT_KIND_MAX_DISTANCE_KM,
  deriveDonationTransferId,
  driftComplaintRisk,
  findComplaintRecord,
  findNeighbour,
  foodBankIntakeOf,
  isComplaintNoticeCode,
  nearestSensitiveNeighbour,
  neighbourCounterpartyKind,
  neighbourDailySupplyCapUnits,
  neighbourGiftUnitsToday,
  neighbourLenderMachines,
  neighbourLocalSaleDailyCapUnits,
  neighbourLocalSaleUsedToday,
  neighbourNotificationActive,
  neighbourRefusesTrade,
  neighbourSellMultiplier,
  neighbourSaleBlock,
  neighboursForCrop,
  neighbourSupplyUsedToday,
  neighbourTradeExpenseAccount,
  neighbourWithinDriftDistance,
  NEIGHBOUR_GIFT_DAILY_CAP_UNITS,
  NEIGHBOUR_STRAINED_BUY_UNITS_PER_ACRE,
  NEIGHBOUR_SUPPLY_CATEGORIES,
  productDonationStandingGain,
  recordNeighbourComplaint,
  resolveDonationLot,
  sprayDriftDecision,
  TOWN_DONATION_MAX_DISTANCE_KM,
  TOWN_PERMIT_BASE_FEE_CENTS,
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
import { buildSettlementTicket } from '../../engine/elevator.ts';
import { isFlowerLot } from '../../engine/flower-contract.ts';
import { persistedFlowerSaleGrade } from '../../engine/flower-quality.ts';
import {
  lotConsumptionBlock,
  lotWithdrawalActiveForState,
  lotWithdrawalBlock,
} from '../../engine/food-safety.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import { lienSaleStatusForLot } from '../../engine/lender.ts';
import { wetLotSettlementAdjustment } from '../../engine/market-sale-paths.ts';
import {
  marketCrop,
  sellSpotLot,
  spotQuoteForLot,
} from '../../engine/markets.ts';
import { counterpartyKind } from '../../engine/negotiation.ts';
import {
  disposePerennialFruitLot,
  isPerennialCropId,
  isRefusedFruitGrade,
} from '../../engine/perennial-blocks.ts';
import {
  COUNTERPARTY,
  getCounterpartyReputation,
  landlordReputationKey,
  reputationBand,
  reputationReport,
} from '../../engine/reputation.ts';
import type {
  CommunityEquipmentLoan,
  DonationRecord,
  FarmState,
  FoodBankIntakeState,
  NeighbourNotificationState,
  NeighbourState,
} from '../../engine/state/types.ts';
import {
  FOOD_BANK_DAILY_INTAKE_CAP_UNITS,
  FOOD_BANK_INTAKE_PHASES,
  FOOD_BANK_RECEIPT_WINDOW,
  NEIGHBOUR_NOTIFICATION_WINDOW_DAYS,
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
  const contactId = COUNTERPARTY.elevatorStaff;
  // The catalog names the concrete buyer person. When no contact record
  // declares this id there is no buyer entity to address: a fabricated
  // "<channel> buyer contact" label would let an agent address a person the
  // catalog never defined.
  const contact = context?.catalog?.markets.contacts?.find(
    (candidate) => candidate.id === contactId,
  );
  if (contact === undefined) return null;
  const channels =
    context?.catalog?.markets.channels.filter(
      (candidate) => candidate.buyer_contact_id === contactId,
    ) ?? [];
  const channel = channels[0];
  if (channel === undefined) return null;
  const standing = getBuyerStanding(state, contactId);
  return {
    id: contact.id,
    name: contact.name,
    role: contact.role,
    channelId: channel.id,
    channelIds: channels.map((candidate) => candidate.id),
    shifts: [...channel.delivery_slots],
    standingKey: buyerStandingKey(contactId),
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
  // `adjustNeighbourStanding` mirrors the applied delta into `neighbour:<id>`
  // itself, so both standing stores move in one transition.
  return adjustNeighbourStanding(
    state,
    neighbourId,
    delta,
    state.clock,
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
    : neighbourSellMultiplier(standing);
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
  if (isPerennialCropId(lot.productId) && isRefusedFruitGrade(lot)) {
    const disposed = disposePerennialFruitLot(state, lot.id, state.clock);
    if (!disposed.ok) return { ok: false as const, code: disposed.code };
    return {
      ok: true as const,
      state: disposed.state,
      data: {
        ...disposed.data,
        disposal: true,
        outlet: 'donation',
        standingGain: 0,
        enablingTool: 'dispose_refused_lot',
      },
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
      code: 'PHASE_NOT_ALLOWED',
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
 * Standing delta actually applied to a neighbour: the clamp at 100 (and at 0)
 * means a receipt must record the real movement, not the requested gain.
 */
function standingClampedDelta(
  standingBefore: number | undefined,
  requestedGain: number,
): number {
  if (standingBefore === undefined) return 0;
  return Math.max(
    0,
    clampStanding(standingBefore + requestedGain) -
      clampStanding(standingBefore),
  );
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
  consumeIntakePool = true,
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
    : standingClampedDelta(
        state.neighbours?.find((entry) => entry.id === neighbourId)?.standing,
        Math.min(gain, Math.max(0, 100 - points)),
      );
  const intakeCap = intake?.dailyCapUnits ?? FOOD_BANK_DAILY_INTAKE_CAP_UNITS;
  const bucketRemaining = donationIntakeRemainingFor(state, neighbourId);
  const nextBucketRemaining = consumeIntakePool
    ? Math.max(0, bucketRemaining - unitsConsumed)
    : bucketRemaining;
  const nextRemainingUnits = consumeIntakePool
    ? Math.min(intake?.remainingUnits ?? intakeCap, nextBucketRemaining)
    : (intake?.remainingUnits ?? intakeCap);
  const nextBuckets =
    consumeIntakePool || intake?.remainingUnitsByNeighbour !== undefined
      ? {
          ...(intake?.remainingUnitsByNeighbour ?? {}),
          ...(consumeIntakePool ? { [neighbourId]: nextBucketRemaining } : {}),
        }
      : undefined;
  const nextIntake: FoodBankIntakeState = {
    dailyCapUnits: intakeCap,
    remainingUnits: nextRemainingUnits,
    ...(nextBuckets === undefined
      ? {}
      : { remainingUnitsByNeighbour: nextBuckets }),
    resetYearIndex: intake?.resetYearIndex ?? state.clock.yearIndex,
    resetDay: intake?.resetDay ?? state.clock.day,
    donationStandingPoints: {
      ...(intake?.donationStandingPoints ?? {}),
      [neighbourId]: Math.min(100, points + appliedGain),
    },
    donationCount: (intake?.donationCount ?? intake?.donations.length ?? 0) + 1,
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
    ].slice(-FOOD_BANK_RECEIPT_WINDOW),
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
          const prefixed = counterpartyId.startsWith(neighbourPrefix);
          // A bare neighbor id (e.g. `neighbour-creek`) resolves to the same
          // standing row as `neighbour:neighbour-creek` instead of fabricating
          // a neutral default from an unseeded reputation key.
          const neighbour = prefixed
            ? findNeighbour(state, counterpartyId.slice(neighbourPrefix.length))
            : findNeighbour(state, counterpartyId);
          if (neighbour !== undefined) {
            const resolvedId = prefixed
              ? counterpartyId
              : `${neighbourPrefix}${neighbour.id}`;
            const record = getCounterpartyReputation(state, resolvedId);
            return {
              state,
              code: 'OK',
              data: {
                id: counterpartyId,
                ...(resolvedId === counterpartyId ? {} : { resolvedId }),
                ...record,
                score: neighbour.standing,
                standing: neighbour.standing,
                // The multiplier actually applied by neighbourPriceCents,
                // not the farm-wide NAV hint published by buildObservation.
                termsMultiplier: communityTermsMultiplier(neighbour.standing),
                band: communityStandingBand(neighbour.standing),
                complaints: neighbour.complaints,
                kind: neighbour.kind,
                counterpartyKind: neighbourCounterpartyKind(neighbour),
                donationClass: counterpartyKindForNeighbour(neighbour),
                source: 'community',
              },
            };
          }
          // An unknown id must not fabricate a neutral 50 record: only a key
          // that has been seeded or written is readable, so a mistyped id
          // cannot look like a real neutral counterparty.
          if (
            state.reputation?.counterparties[counterpartyId] === undefined
          ) {
            return {
              state,
              code: 'UNKNOWN_COUNTERPARTY',
              data: {
                counterpartyId,
                knownCounterparties: Object.keys(
                  state.reputation?.counterparties ?? {},
                ).sort(),
              },
            };
          }
          const record = getCounterpartyReputation(state, counterpartyId);
          if (
            counterpartyId === COUNTERPARTY.processor ||
            counterpartyId.startsWith(`${COUNTERPARTY.processor}:`)
          ) {
            // The processor standing authority blends reputation with delivery
            // standing, so a per-id read must answer with the same numbers the
            // sale outlets price from rather than the raw reputation alone.
            const standing = getBuyerStanding(state, counterpartyId);
            return {
              state,
              code: 'OK',
              data: {
                id: counterpartyId,
                ...record,
                score: standing.score,
                band: standing.band,
                reputationScore: standing.reputationScore,
                deliveryStanding: standing.deliveryStanding,
                termsMultiplier: standing.termsMultiplier,
                priceMultiplier: standing.priceMultiplier,
                source: 'buyer-standing',
              },
            };
          }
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
              // The abstract `landlord` key is a redirect: publish the lessor
              // key whose standing actually answered the read.
              ...(counterpartyId === COUNTERPARTY.landlord
                ? { resolvedId: landlordReputationKey(state) }
                : {}),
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
        if (bookedOtherBu + competitorQueueBu + bushels > capacityBu + 1e-9) {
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
        // One wet-lot authority shared with spot, elevator and direct: the
        // catalog fee and shrink rates are the only inputs and the drying fee
        // already paid by `dry_batch` is credited once, capped at the gross
        // charge, so a co-op delivery never bills the same drying twice.
        const paidDryingValue = (lot as { dryingFeePaidCents?: unknown })
          .dryingFeePaidCents;
        const wet = wetLotSettlementAdjustment({
          quantity: bushels,
          moisturePct: moisturePct ?? null,
          dryingGatePct: dryingGate,
          dryingFeeCentsPerBuPerPoint: midpoint(
            handlingProfile?.elevator_drying_fee_cents_per_bu_per_point,
          ),
          shrinkPctPerMoisturePoint: midpoint(
            handlingProfile?.elevator_shrink_pct_per_moisture_point,
          ),
          dryingFeePaidCents:
            typeof paidDryingValue === 'number' &&
            Number.isFinite(paidDryingValue)
              ? paidDryingValue
              : null,
        });
        const shrink = { shrinkQuantityBu: wet.shrinkQuantityBu };
        const dryingFeeCents = wet.dryingFeeCents;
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
              coopTickets: [...(prior?.coopTickets ?? []), settlementTicketId],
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
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          action: { type: 'string', enum: ['buy', 'sell'] },
          neighbourId: { type: 'string' },
          neighbour_id: { type: 'string' },
          counterparty_id: { type: 'string' },
          product: { type: 'string' },
          productId: { type: 'string' },
          product_id: { type: 'string' },
          quantity: { type: 'number' },
          qty: { type: 'number' },
        },
      },
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const action = stringArg(input, 'action') || 'sell';
        const neighbourId = stringArgAny(
          input,
          'neighbourId',
          'neighbour_id',
          'counterparty_id',
        );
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
        // A hostile relationship is a real refusal, not a 5% price tweak: the
        // band table is the single authority for the gate.
        const standingBand = communityStandingBand(neighbour.standing);
        if (neighbourRefusesTrade(standingBand)) {
          return {
            state,
            code: 'NEIGHBOUR_HOSTILE',
            data: {
              neighbourId,
              standing: neighbour.standing,
              band: standingBand,
              enablingTool: 'respond_to_complaint',
              alternativeTools: ['donate', 'get_community'],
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
        // A strained neighbour will still trade a small local quantity but
        // will not be an unlimited input market; the ceiling is the neighbour's
        // own published acreage, not a caller-supplied number.
        if (action === 'buy' && standingBand === 'strained') {
          const maxQuantity = Math.max(
            1,
            Math.round(neighbour.acres * NEIGHBOUR_STRAINED_BUY_UNITS_PER_ACRE),
          );
          if (quantity > maxQuantity) {
            return {
              state,
              code: 'NEIGHBOUR_TERMS_RESTRICTED',
              data: {
                neighbourId,
                band: standingBand,
                requestedQuantity: quantity,
                maxQuantity,
                enablingTool: 'respond_to_complaint',
              },
            };
          }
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
          if (!NEIGHBOUR_SUPPLY_CATEGORIES.includes(product.category)) {
            return {
              state,
              code: 'NEIGHBOUR_PRODUCT_NOT_SUPPLIED',
              data: {
                neighbourId,
                productId,
                category: product.category,
                suppliedCategories: [...NEIGHBOUR_SUPPLY_CATEGORIES],
                enablingTool: 'order_input',
              },
            };
          }
          const dailyCap = neighbourDailySupplyCapUnits(neighbour);
          const usedToday = neighbourSupplyUsedToday(state, neighbourId);
          const remainingToday = Math.max(0, dailyCap - usedToday);
          if (quantity > remainingToday) {
            return {
              state,
              code: 'NEIGHBOUR_SUPPLY_EXCEEDED',
              data: {
                neighbourId,
                requestedQuantity: quantity,
                remainingToday,
                dailyCapUnits: dailyCap,
                nextWindow: 'next day after advance_one_day',
                enablingTool: 'advance_one_day',
              },
            };
          }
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
            neighbourTradeExpenseAccount(product.category),
            'debit',
          );
          const priorSupply = state.extendedSystems?.neighbourSupply;
          const sameSupplyDay =
            priorSupply?.yearIndex === state.clock.yearIndex &&
            priorSupply?.day === state.clock.day;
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
            extendedSystems: {
              ...purchased.extendedSystems,
              neighbourSupply: {
                yearIndex: state.clock.yearIndex,
                day: state.clock.day,
                usedByNeighbour: {
                  ...(sameSupplyDay
                    ? (priorSupply?.usedByNeighbour ?? {})
                    : {}),
                  [neighbourId]: usedToday + quantity,
                },
                // Keep the day's sale tally: a buy must not reset it or the
                // daily local-sale cap could be farmed repeatedly.
                ...(sameSupplyDay && priorSupply?.soldByNeighbour !== undefined
                  ? { soldByNeighbour: priorSupply.soldByNeighbour }
                  : {}),
              },
            },
          };
          return {
            state:
              usedToday === 0
                ? mirrorNeighbourStanding(
                    next,
                    neighbourId,
                    1,
                    'neighbour trade settled',
                  )
                : next,
            code: 'OK',
            data: {
              action,
              neighbourId,
              productId,
              quantity,
              unitPriceCents: unitPrice,
              totalCents,
              lotId,
              remainingSupplyToday: remainingToday - quantity,
              standingDelta: usedToday === 0 ? 1 : 0,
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
        // A neighbour sale is a local farm-gate outlet, not an unlimited
        // elevator bypass: it is bounded to the neighbour's daily local
        // receiving cap (derived from its acreage) so the shared elevator
        // capacity authority stays the only route for unlimited volume.
        const dailySaleCap = neighbourLocalSaleDailyCapUnits(neighbour);
        const soldToday = neighbourLocalSaleUsedToday(state, neighbourId);
        const remainingSaleCap = Math.max(0, dailySaleCap - soldToday);
        if (quantity > remainingSaleCap) {
          return {
            state,
            code: 'NEIGHBOUR_LOCAL_SALE_CAP',
            data: {
              neighbourId,
              requestedQuantity: quantity,
              remainingToday: remainingSaleCap,
              dailyCapUnits: dailySaleCap,
              nextWindow: 'next day after advance_one_day',
              enablingTool: 'advance_one_day',
            },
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
                neighbourSellMultiplier(neighbour.standing),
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
          // The neighbour outlet charges the same catalog drying fee as the
          // elevator, so it must credit the same already-paid drying charge
          // instead of charging a dried lot a second time.
          const paidDryingValue = (lot as { dryingFeePaidCents?: unknown })
            .dryingFeePaidCents;
          const wet = wetLotSettlementAdjustment({
            quantity,
            moisturePct: moisturePct ?? null,
            dryingGatePct: dryingGate,
            dryingFeeCentsPerBuPerPoint: midpoint(
              handlingProfile?.elevator_drying_fee_cents_per_bu_per_point,
            ),
            shrinkPctPerMoisturePoint: midpoint(
              handlingProfile?.elevator_shrink_pct_per_moisture_point,
            ),
            dryingFeePaidCents:
              typeof paidDryingValue === 'number' &&
              Number.isFinite(paidDryingValue)
                ? paidDryingValue
                : null,
          });
          const shrink = { shrinkQuantityBu: wet.shrinkQuantityBu };
          const dryingFeeCents = wet.dryingFeeCents;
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
        const priorSaleSupply = state.extendedSystems?.neighbourSupply;
        const sameSaleDay =
          priorSaleSupply?.yearIndex === state.clock.yearIndex &&
          priorSaleSupply?.day === state.clock.day;
        const soldWithUsage: FarmState = {
          ...sold,
          extendedSystems: {
            ...sold.extendedSystems,
            neighbourSupply: {
              yearIndex: state.clock.yearIndex,
              day: state.clock.day,
              usedByNeighbour: sameSaleDay
                ? (priorSaleSupply?.usedByNeighbour ?? {})
                : {},
              soldByNeighbour: {
                ...(sameSaleDay
                  ? (priorSaleSupply?.soldByNeighbour ?? {})
                  : {}),
                [neighbourId]: soldToday + quantity,
              },
            },
          },
        };
        return {
          state:
            soldToday === 0
              ? mirrorNeighbourStanding(
                  soldWithUsage,
                  neighbourId,
                  2,
                  'neighbour sale settled',
                )
              : soldWithUsage,
          code: 'OK',
          data: {
            action,
            neighbourId,
            productId,
            quantity,
            unitPriceCents: saleUnitPriceCents,
            totalCents: saleTotalCents,
            remainingLocalSaleToday: remainingSaleCap - quantity,
            standingDelta: soldToday === 0 ? 2 : 0,
            ...(certificationOutcome === undefined
              ? {}
              : certificationOutletResultFields(certificationOutcome)),
          },
        };
      },
    },
  },
  {
    order: 85.5,
    tool: {
      name: 'notify_neighbour',
      domain: 'community',
      action: 'notify_neighbour',
      phase: 'M/A/E',
      description:
        'Record a pre-spray advance notice to a neighbour. A live notice discounts the drift-complaint odds for any spray completed within the published window (NEIGHBOUR_NOTIFICATION_WINDOW_DAYS) and is surfaced by get_community. Optional fieldId/cropId narrow the notice to a planned pass.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          neighbourId: { type: 'string' },
          neighbour_id: { type: 'string' },
          fieldId: { type: 'string' },
          field_id: { type: 'string' },
          cropId: { type: 'string' },
          crop_id: { type: 'string' },
        },
      },
      invoke: (state, args) => {
        const input = asRecord(args);
        const neighbourId = stringArgAny(
          input,
          'neighbourId',
          'neighbour_id',
          'counterparty_id',
        );
        const neighbour = findNeighbour(state, neighbourId);
        if (neighbour === undefined) {
          return { state, code: 'UNKNOWN_NEIGHBOUR', data: { neighbourId } };
        }
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        if (
          fieldId.length > 0 &&
          !state.fields.some((field) => field.id === fieldId)
        ) {
          return { state, code: 'UNKNOWN_FIELD', data: { fieldId } };
        }
        const cropId = stringArgAny(input, 'cropId', 'crop_id');
        const notifications =
          state.extendedSystems?.neighbourNotifications ?? [];
        const id = `NOTICE-NEIGHBOUR-${neighbourId}-${state.clock.yearIndex}-${state.clock.day}`;
        const notification: NeighbourNotificationState = {
          id,
          neighbourId,
          ...(fieldId.length > 0 ? { fieldId } : {}),
          ...(cropId.length > 0 ? { cropId } : {}),
          yearIndex: state.clock.yearIndex,
          day: state.clock.day,
        };
        const next: FarmState = {
          ...state,
          extendedSystems: {
            ...state.extendedSystems,
            neighbourNotifications: [
              ...notifications.filter(
                (candidate) => candidate.id !== notification.id,
              ),
              notification,
            ],
          },
        };
        return {
          state: next,
          code: 'OK',
          data: {
            notification,
            neighbourId,
            windowDays: NEIGHBOUR_NOTIFICATION_WINDOW_DAYS,
            validThroughDay:
              ((notification.day - 1 + NEIGHBOUR_NOTIFICATION_WINDOW_DAYS) %
                365) +
              1,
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
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          neighbourId: { type: 'string' },
          neighbour_id: { type: 'string' },
          counterparty_id: { type: 'string' },
          managerId: { type: 'string' },
          manager_id: { type: 'string' },
          direction: { type: 'string', enum: ['lend', 'borrow'] },
          mode: { type: 'string', enum: ['lend', 'borrow'] },
          machineId: { type: 'string' },
          machine_id: { type: 'string' },
          neighbourMachineId: { type: 'string' },
          neighbour_machine_id: { type: 'string' },
          feeCents: { type: 'number' },
        },
      },
      invoke: (state, args) => {
        const input = asRecord(args);
        const neighbourId = stringArgAny(
          input,
          'neighbourId',
          'neighbour_id',
          'counterparty_id',
        );
        const neighbour = findNeighbour(state, neighbourId);
        if (neighbour === undefined) {
          return { state, code: 'UNKNOWN_NEIGHBOUR', data: { neighbourId } };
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
        const loans = state.extendedSystems?.communityEquipmentLoans ?? [];
        let machineId = stringArgAny(input, 'machineId', 'machine_id');
        let machine = state.machinery.machines.find(
          (candidate) => candidate.machineId === machineId,
        );
        let borrowedEquipmentId: string | undefined;
        if (direction === 'borrow') {
          // A borrowed machine must come from the neighbour's own lender
          // roster: a caller cannot name an arbitrary machine id.
          const lenderId = stringArgAny(
            input,
            'neighbourMachineId',
            'neighbour_machine_id',
            'machineId',
            'machine_id',
          );
          if (lenderId.length === 0) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: {
                neighbourMachineId: lenderId,
                required: 'neighbourMachineId',
              },
            };
          }
          const roster = neighbourLenderMachines(neighbour);
          const lender = roster.find(
            (candidate) => candidate.machineId === lenderId,
          );
          if (lender === undefined) {
            return {
              state,
              code: 'UNKNOWN_NEIGHBOUR_MACHINE',
              data: {
                neighbourId,
                neighbourMachineId: lenderId,
                available: roster.map((candidate) => candidate.machineId),
              },
            };
          }
          machineId = lender.machineId;
          borrowedEquipmentId = lender.equipmentId;
          machine = undefined;
        } else {
          if (machineId.length === 0) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: { machineId, required: 'machineId' },
            };
          }
          if (machine === undefined) {
            return { state, code: 'UNKNOWN_MACHINE', data: { machineId } };
          }
        }
        if (
          loans.some(
            (loan) => loan.machineId === machineId && loan.status === 'on_loan',
          )
        ) {
          return { state, code: 'MACHINE_ON_LOAN', data: { machineId } };
        }
        // A machine that came back today cannot be lent out again the same
        // day: this closes the lend->return->lend fee and standing loop.
        const todayOrdinal = clockRunDay(state.clock);
        const cooling = loans.find(
          (candidate) =>
            candidate.machineId === machineId &&
            candidate.status === 'returned' &&
            candidate.returnedDay !== undefined &&
            candidate.returnedYearIndex !== undefined &&
            absoluteRunDay(
              candidate.returnedYearIndex,
              candidate.returnedDay,
            ) === todayOrdinal,
        );
        if (cooling !== undefined) {
          return {
            state,
            code: 'LOAN_COOLDOWN',
            data: {
              machineId,
              loanId: cooling.id,
              nextWindow: 'next day after advance_one_day',
              enablingTool: 'advance_one_day',
            },
          };
        }
        const suppliedFee = numberArg(input, 'feeCents', Number.NaN);
        const ignoredArgs =
          Number.isFinite(suppliedFee) && suppliedFee !== 0
            ? { feeCents: suppliedFee }
            : {};
        const sourceCondition =
          direction === 'borrow' ? 100 : (machine?.condition ?? 100);
        const conditionUnits = Math.max(
          0,
          Math.min(1, sourceCondition / 100),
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
          condition: sourceCondition,
          dueDay,
          yearIndex,
          status: 'on_loan',
          startDay: state.clock.day,
          startYearIndex: state.clock.yearIndex,
        };
        const machines =
          direction === 'borrow'
            ? [
                ...paid.machinery.machines,
                {
                  machineId,
                  ...(borrowedEquipmentId === undefined
                    ? {}
                    : { equipmentId: borrowedEquipmentId }),
                  condition: sourceCondition,
                  engineHours: 0,
                  resaleValueCents: 0,
                  fullConditionValueCents: 0,
                  purchaseCostCents: 0,
                },
              ]
            : paid.machinery.machines.map((candidate) =>
                candidate.machineId === machineId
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
            condition: sourceCondition,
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
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          loanId: { type: 'string' },
          loan_id: { type: 'string' },
          machineId: { type: 'string' },
          machine_id: { type: 'string' },
          neighbourId: { type: 'string' },
          neighbour_id: { type: 'string' },
          counterparty_id: { type: 'string' },
        },
      },
      invoke: (state, args) => {
        const input = asRecord(args);
        const loanId = stringArgAny(input, 'loanId', 'loan_id');
        const machineId = stringArgAny(input, 'machineId', 'machine_id');
        const neighbourId = stringArgAny(
          input,
          'neighbourId',
          'neighbour_id',
          'counterparty_id',
        );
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
        const machines =
          loan.direction === 'borrow'
            ? // A borrowed machine was added to the fleet for the term of the
              // loan and leaves the fleet when it is returned.
              state.machinery.machines.filter(
                (candidate) => candidate.machineId !== loan.machineId,
              )
            : state.machinery.machines.map((candidate) => {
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
            ? {
                ...candidate,
                status: 'returned' as const,
                returnedDay: state.clock.day,
                returnedYearIndex: state.clock.yearIndex,
              }
            : candidate,
        );
        // Returning the machine clears its overdue alert; the standing dock
        // already charged stays charged.
        const overdueEventKey = `equipment-loan-overdue:${loan.id}`;
        const notices = state.notices.filter(
          (notice) => notice.eventKey !== overdueEventKey,
        );
        const overdue =
          state.clock.yearIndex * 365 + state.clock.day >
          loan.yearIndex * 365 + loan.dueDay;
        // The return standing gain is one-shot per loan and only for a loan
        // actually held at least one full day: a same-day lend/return round
        // trip earns nothing.
        const heldFullDay =
          loan.startDay !== undefined &&
          loan.startYearIndex !== undefined &&
          clockRunDay(state.clock) >
            absoluteRunDay(loan.startYearIndex, loan.startDay);
        const standingGain = overdue || !heldFullDay ? 0 : 5;
        const closed: FarmState = {
          ...state,
          notices,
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
        const productId = stringArgAny(
          input,
          'product',
          'productId',
          'product_id',
        );
        const lotId = stringArgAny(input, 'lotId', 'lot_id');
        if (productId.length > 0 || lotId.length > 0) {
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
          const lot = resolveDonationLot(state, productId, lotId);
          if (
            lot !== undefined &&
            productId.length > 0 &&
            lot.productId !== productId
          ) {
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
          const resolvedProductId = lot?.productId ?? productId;
          const lotIndex = state.inventory.findIndex(
            (candidate) => candidate.id === lot?.id,
          );
          if (lot === undefined || lotIndex < 0 || lot.quantity < quantity) {
            return {
              state,
              code: 'INSUFFICIENT_INVENTORY',
              data: { productId: resolvedProductId, lotId, quantity },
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
                  code: 'CROP_QUALITY_REFUSED',
                  data: refusedDisposal.data,
                }
              : { state, code: refusedDisposal.code, data: { lotId: lot.id } };
          }
          const isFarmGift = neighbour.kind === 'farm';
          const remaining = isFarmGift
            ? Math.max(
                0,
                NEIGHBOUR_GIFT_DAILY_CAP_UNITS -
                  neighbourGiftUnitsToday(state, neighbourId),
              )
            : donationIntakeRemainingFor(state, neighbourId);
          if (quantity > remaining) {
            return {
              state,
              code: 'INTAKE_CAPACITY_EXCEEDED',
              data: {
                quantity,
                remainingUnits: remaining,
                ...(isFarmGift
                  ? { dailyGiftCapUnits: NEIGHBOUR_GIFT_DAILY_CAP_UNITS }
                  : {}),
                nextWindow: 'next day after advance_one_day',
                enablingTool: 'advance_one_day',
              },
            };
          }
          const withdrawalActive = lotWithdrawalActiveForState(state, lot);
          const withdrawalBlock = lotWithdrawalBlock(
            resolvedProductId,
            withdrawalActive,
          );
          if (withdrawalBlock !== null) {
            return {
              state,
              code: withdrawalBlock.code,
              data: {
                lotId: lot.id,
                productId: resolvedProductId,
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
                productId: resolvedProductId,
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
            requestedQuantity: quantity,
          });
          if (settlementBlock !== null) {
            return {
              state,
              code: settlementBlock.code,
              data: {
                lotId: lot.id,
                productId: resolvedProductId,
                ...settlementBlock,
              },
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
            isFarmGift ? 0 : quantity,
            { lotId: lot.id, productId: lot.productId, quantity },
            !isFarmGift,
          );
          return {
            state: donated.state,
            code: 'OK',
            data: {
              neighbourId,
              productId: resolvedProductId,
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
        if (neighbour.kind === 'farm') {
          return {
            state,
            code: 'INVALID_COUNTERPARTY',
            data: {
              neighbourId: neighbour.id,
              kind: neighbour.kind,
              reason: 'a farm neighbour accepts a product gift only',
              enablingTool: 'get_community',
            },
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
        const remaining = donationIntakeRemainingFor(state, neighbourId);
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
    order: 87.5,
    tool: {
      name: 'pay_town_permit',
      domain: 'community',
      action: 'pay_town_permit',
      phase: 'M/A/E',
      description:
        'Pay a municipal permit fee to a town neighbour. The fee is the published base fee times the town standing terms multiplier, so a friendlier town charges less and a hostile town more; the payment is an expense with no cash return.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          neighbourId: { type: 'string' },
          neighbour_id: { type: 'string' },
          counterparty_id: { type: 'string' },
          permitType: { type: 'string' },
          permit_type: { type: 'string' },
          actingAs: { type: 'string' },
          operator: { type: 'string' },
          operatorId: { type: 'string' },
        },
      },
      invoke: (state, args) => {
        const input = asRecord(args);
        const neighbourId = stringArgAny(
          input,
          'neighbourId',
          'neighbour_id',
          'counterparty_id',
        );
        const neighbour = findNeighbour(state, neighbourId);
        if (neighbour === undefined) {
          return { state, code: 'UNKNOWN_NEIGHBOUR', data: { neighbourId } };
        }
        if (neighbour.kind !== 'town') {
          return {
            state,
            code: 'INVALID_COUNTERPARTY',
            data: {
              neighbourId: neighbour.id,
              kind: neighbour.kind,
              validKinds: ['town'],
              enablingTool: 'get_community',
            },
          };
        }
        const actingAs = stringArgAny(
          input,
          'actingAs',
          'operator',
          'operatorId',
        );
        if (
          actingAs === '' ||
          (actingAs !== ORG_OWNER_ID && !canSupervise(state, actingAs))
        ) {
          return {
            state,
            code: 'NO_AUTHORITY',
            data: {
              actingAs,
              required: 'explicit actingAs operator id',
              enablingTool: 'delegate_work_order',
            },
          };
        }
        const permitType = stringArgAny(input, 'permitType', 'permit_type');
        const termsMultiplier = communityTermsMultiplier(neighbour.standing);
        const feeCents = Math.max(
          0,
          Math.round(TOWN_PERMIT_BASE_FEE_CENTS * termsMultiplier),
        );
        if (state.finance.cashCents < feeCents) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: {
              feeCents,
              requiredCents: feeCents,
              enablingTool: 'borrow_operating_line',
            },
          };
        }
        const paid = applyCashLedger(
          state,
          `Town permit fee (${permitType.length > 0 ? permitType : 'general'}) to ${neighbour.name}`,
          feeCents,
          'professional_fees',
          'debit',
        );
        return {
          state: paid,
          code: 'OK',
          data: {
            neighbourId: neighbour.id,
            permitType: permitType.length > 0 ? permitType : 'general',
            standing: neighbour.standing,
            baseFeeCents: TOWN_PERMIT_BASE_FEE_CENTS,
            termsMultiplier,
            feeCents,
            cashDeltaCents: -feeCents,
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
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          neighbourId: { type: 'string' },
          neighbour_id: { type: 'string' },
          counterparty_id: { type: 'string' },
          kind: { type: 'string' },
          magnitude: { type: 'number' },
          evidence: { type: 'string' },
          evidenceId: { type: 'string' },
          evidence_id: { type: 'string' },
          citation: { type: 'string' },
        },
      },
      invoke: (state, args) => {
        const input = asRecord(args);
        const neighbourId = stringArgAny(
          input,
          'neighbourId',
          'neighbour_id',
          'counterparty_id',
        );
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
        const evidenceArg = stringArgAny(
          input,
          'evidence',
          'evidenceId',
          'evidence_id',
          'citation',
        );
        const citation = complaintEvidenceCitation(
          state,
          neighbour,
          complaintKind,
          evidenceArg,
        );
        if (!citation.ok) {
          return {
            state,
            code: citation.code ?? 'EVIDENCE_REQUIRED',
            data: {
              neighbourId,
              kind,
              evidence: evidenceArg.length > 0 ? evidenceArg : null,
              required:
                'a state-record id (notice, event, work order, field) or a provable exposure',
              enablingTool: 'get_drift_risk',
            },
          };
        }
        const priorFiledThisSeason = complaintRecords(state).filter(
          (record) =>
            record.neighbourId === neighbourId &&
            record.yearIndex === state.clock.yearIndex &&
            record.source === 'filed',
        ).length;
        const escalationBand = complaintHistoryBand(priorFiledThisSeason);
        const escalationFactor = escalationBand === 'escalated' ? 1.5 : 1;
        const standingDelta = Math.round(
          complaintStandingDelta(complaintKind, magnitude) * escalationFactor,
        );
        const recordId = complaintRecordId({
          neighbourId,
          kind: complaintKind,
          magnitude,
          day: state.clock.day,
          yearIndex: state.clock.yearIndex,
          source: 'filed',
        });
        const replayed = findComplaintRecord(state, recordId) !== undefined;
        let filingFeeCents = 0;
        let paidState = state;
        if (!replayed) {
          if (state.finance.cashCents < COMPLAINT_FILING_FEE_CENTS) {
            return {
              state,
              code: 'INSUFFICIENT_FUNDS',
              data: {
                enablingTool: 'borrow_operating_line',
                requiredCents: COMPLAINT_FILING_FEE_CENTS,
              },
            };
          }
          filingFeeCents = COMPLAINT_FILING_FEE_CENTS;
          paidState = applyCashLedger(
            state,
            `Complaint filing fee: ${complaintKind} against ${neighbourId}`,
            filingFeeCents,
            'professional_fees',
            'debit',
          );
        }
        const next = replayed
          ? state
          : recordNeighbourComplaint(paidState, neighbourId, state.clock, {
              kind: complaintKind,
              magnitude,
              source: 'filed',
              recordKey: recordId,
              standingDelta,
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
            evidenceSource: citation.source ?? null,
            escalationBand,
            filingFeeCents,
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
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          complaintId: { type: 'string' },
          complaint_id: { type: 'string' },
          noticeId: { type: 'string' },
          notice_id: { type: 'string' },
          neighbourId: { type: 'string' },
          neighbour_id: { type: 'string' },
          counterparty_id: { type: 'string' },
          kind: { type: 'string' },
        },
      },
      invoke: (state, args) => {
        const input = asRecord(args);
        const complaintId =
          stringArgAny(input, 'complaintId', 'complaint_id') ||
          stringArg(input, 'noticeId');
        const requestedNeighbourId = stringArgAny(
          input,
          'neighbourId',
          'neighbour_id',
          'counterparty_id',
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
            neighbourNotifications:
              state.extendedSystems?.neighbourNotifications ?? [],
            notifiedNeighbours: (state.neighbours ?? [])
              .filter((neighbour) =>
                neighbourNotificationActive(state, neighbour.id, state.clock),
              )
              .map((neighbour) => neighbour.id),
            enablingTool: 'spray_field',
          },
        };
      },
    },
  },
];
