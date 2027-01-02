/** Advanced-systems tool entries: negotiation, options, ecosystem markets and supply shocks. */
import { absoluteRunDay, daylightHoursForRunDay } from '../../core/calendar.ts';
import { errorMessage } from '../../core/errors.ts';
import {
  buyerStandingBlock,
  getBuyerStanding,
  recordBuyerSale,
} from '../../engine/buyer-standing.ts';
import {
  AMES_ANCHOR,
  amesAnchorGapForSeason,
  amesPrecipitationAnchorGapForSeason,
  amesPrecipitationAnchorGapMm,
  DEFAULT_ENABLED_EXTREME_PACK,
  extremeAnnualProbability,
  extremeSeverityMidpoint,
  LIVE_NORMAL_ANNUAL_PRECIP_MM,
  meteorologicalSeasonForMonth,
  weatherRegimeForClimateKind,
} from '../../engine/calibrated-weather.ts';
import {
  competitorArenaSummary,
  NPC_ANNUAL_NAV_RETURN_BAND_BPS,
  NPC_MARKET_RETURN_BAND_BPS,
  npcMarketPressureBps,
  publicCompetitorRows,
} from '../../engine/competitor-arena.ts';
import { contractReviewFor } from '../../engine/consultation.ts';
import {
  type ContractorService,
  contractorAdjustedRemainingPct,
  contractorPriceRateCents,
  contractorWeekQuote,
} from '../../engine/contractor-capacity.ts';
import { describeManagementZoneSeam } from '../../engine/crop-zones.ts';
import {
  allocateEcosystemRecordId,
  ecosystemCreditsSettled,
  ecosystemEnrollmentGuards,
  ecosystemEnrollmentRecord,
  ecosystemEvidenceSummaryForState,
  ecosystemFieldPracticeEligible,
  ecosystemNavCents,
  ecosystemPendingClawbackCents,
  ecosystemPracticeEligible,
  ecosystemProgramCatalogueRows,
  ecosystemSettlementCents,
  ecosystemSettlementMarker,
  ecosystemSettlementOnceKey,
  verifyEcosystemCreditsFromState,
} from '../../engine/ecosystem-markets.ts';
import { assertLotSaleable } from '../../engine/elevator.ts';
import {
  activeHazardCount,
  compoundEventFactor,
  DISASTER_CAMPAIGN_ARMING_COST_CENTS,
  isEventActive,
} from '../../engine/events.ts';
import {
  createFieldZones,
  describeFieldZones,
  FIELD_ZONES_MAX,
  FIELD_ZONES_MIN,
  ZONE_ACRES_TOLERANCE,
  type ZonePlanSpec,
  type ZoneSample,
} from '../../engine/field-zones.ts';
import { placeInputOrder } from '../../engine/input-market.ts';
import {
  ROLE_WAGE_BAND,
  type WorkerRole,
} from '../../engine/labour-management.ts';
import {
  accountBalanceCents,
  hasLedgerOnceKey,
  postLedgerEntry,
} from '../../engine/ledger.ts';
import { supplyShockReadContext } from '../../engine/market-rhythm.ts';
import { wetLotSettlementAdjustment } from '../../engine/market-sale-paths.ts';
import {
  futuresSettlementEntries,
  nextFuturesPositionId,
  nextMonotonicSequence,
} from '../../engine/market-system.ts';
import {
  contractCancelOutcome,
  contractFeeBandMenu,
  contractRollOutcome,
  forceMajeureClaimStatus,
  forceMajeureReconciliationCents,
  forceMajeureScopeEligible,
} from '../../engine/marketing-contracts.ts';
import {
  cancelledForwardTerms,
  forwardReliefNotice,
  isExcusedContractStatus,
  relievedForwardTerms,
} from '../../engine/marketing-plan.ts';
import {
  contractPricingType,
  createMarketState,
  exchangeFeeCents,
  FUTURES_INITIAL_MARGIN_RATE,
  FUTURES_MAINTENANCE_MARGIN_RATE,
  futuresMarkPriceCents,
  futuresQuoteCents,
  IGNORED_SALE_PRICE_ARGS,
  marketCrop,
  marketPrice,
  negotiationMarkCentsForLot,
  postExchangeFee,
  sellSpotLot,
} from '../../engine/markets.ts';
import {
  createNegotiationSession,
  expireNegotiationSession,
  negotiatedSalePriceWithinBand,
  negotiationAcceptedOffer,
  negotiationAgreedPriceCents,
  type PersistedNegotiationSession,
  submitNegotiationOffer,
  withdrawNegotiationSession,
} from '../../engine/negotiation.ts';
import { seasonToDatePrecipMm } from '../../engine/observe-views.ts';
import {
  type OptionExpirySeries,
  openOptionPosition,
  optionCatalogPremiumCentsPerUnit,
  optionContractExpirySeries,
  optionExpired,
  optionHedgeCoverage,
  optionHedgeExposure,
  optionInTheMoney,
  optionIntrinsicValueCents,
  optionMaintenanceFloorCents,
  optionMaintenanceMarginPct,
  optionMarginCallCents,
  optionMarkValueCents,
  optionSettlementCashFlowCents,
  optionSettlementUnderlyingCents,
  settleOptionPosition,
  structuredMarketingPayoffCents,
} from '../../engine/options.ts';
import { crpConservationConflict } from '../../engine/programs.ts';
import {
  COUNTERPARTY,
  getReputationScore,
  landlordReputationKey,
} from '../../engine/reputation.ts';
import { variableRegimeEnabledFor } from '../../engine/run-config.ts';
import { computeNav } from '../../engine/scoring.ts';
import { soilTestResultAvailable } from '../../engine/soil-test.ts';
import type {
  EcosystemMarketRecordState,
  FarmState,
  OptionsPositionState,
} from '../../engine/state/types.ts';
import {
  activeCompoundDisasters,
  advanceClimateState,
  COMPOUND_DISASTER_CAMPAIGNS,
  climateRegimeForYear,
  compoundDisasterSchedule,
  HEAT_SPIKE_MAX_UPLIFT_C,
  HEAT_SPIKE_MIN_UPLIFT_C,
  HEAT_SPIKE_PROBABILITY,
  heatSpikeProbabilityForRegime,
  heatSpikeUpliftForDay,
  REGIME_ET0_MULTIPLIER,
  REGIME_SOLAR_WIND,
  weatherForStateRead,
  weatherMonthForRunDay,
  wetStateForDay,
} from '../../engine/weather.ts';
import { readHumanBaselineRecordsSync } from '../../persistence/human-baseline-store.ts';
import {
  type CompetitorArena,
  type CompetitorFarm,
  clearSharedMarket,
  relativeNavRanking,
  shareArenaCapacity,
} from '../../runner/competitors.ts';
import { loadSettings } from '../../settings.ts';
import { getGeneticsStatus } from '../livestock/registry-livestock.ts';
import type {
  OrderedToolDefinition,
  ToolInvocationContext,
} from '../registry-types.ts';
import {
  asRecord,
  numberArg,
  stringArg,
  stringArgAny,
} from '../registry-types.ts';
import { lotSettlementGuard } from '../settlement-guard.ts';
import { publicNegotiationSessions } from './advanced-systems-negotiation.ts';
import {
  certificationOutletResultFields,
  resolveCertificationAtOutlet,
} from './certification.ts';
import {
  catalogLeaseRentPerAcreCents,
  leasesToolEntries,
  resolveLeaseNegotiationLandlordId,
} from './leases.ts';
import { contractorContext } from './machinery/hire-contractor.ts';
import { schemaWithExtraArgs } from './schema-extras.ts';

/** Deterministic catalog/lot mark used when no market quote exists for a subject. */
function catalogSubjectMarkCents(
  state: FarmState,
  context: ToolInvocationContext | undefined,
  subjectId: string,
  subjectKind: string,
): number {
  const lot = state.inventory.find((candidate) => candidate.id === subjectId);
  if (lot !== undefined && lot.quantity > 0 && lot.valueCents > 0) {
    const perUnit = Math.round(lot.valueCents / lot.quantity);
    if (perUnit > 0) return perUnit;
  }
  const catalog = context?.catalog;
  if (catalog === undefined) return 0;
  const crop = catalog.crops.crops.find(
    (candidate) => candidate.id === subjectId,
  );
  if (crop?.base_price?.amount_cents) return crop.base_price.amount_cents;
  const product = catalog.products.products.find(
    (candidate) => candidate.id === subjectId,
  );
  if (product?.base_price?.amount_cents) return product.base_price.amount_cents;
  if (subjectKind === 'lease') {
    const parcel = catalog.parcels.parcels.find(
      (candidate) => candidate.id === subjectId,
    );
    if (parcel !== undefined) {
      // Lease negotiation prices are per acre: the catalog rent band and the
      // per-acre rent `settle_negotiated_lease` binds use the same unit, so
      // the agreed number is never re-scaled by parcel acreage twice.
      return Math.max(
        1,
        Math.round(catalogLeaseRentPerAcreCents(state, parcel)),
      );
    }
  }
  if (subjectKind === 'wage') {
    // A wage subject names a worker role, not necessarily a catalogue band:
    // the operator role is paid from the machinery band. Keep direct band
    // names working too so existing callers keep their published mark.
    const bandKey = ROLE_WAGE_BAND[subjectId as WorkerRole] ?? subjectId;
    const band = catalog.labour.wage_bands.find(
      (candidate) => candidate.skill === bandKey,
    );
    return band?.min_cents_per_hour ?? 0;
  }
  return 0;
}

/** Services used to describe the seeded regional contractor market. */
export const PUBLISHED_CONTRACTOR_SERVICES: readonly ContractorService[] = [
  'till',
  'plant',
  'drill',
  'combine_harvest',
  'potato_harvest',
  'spraying',
  'hauling',
  'trucking',
  'tiling',
  'baling',
  'irrigation',
  'construct',
];

const negotiationTool: OrderedToolDefinition = {
  order: 109,
  tool: {
    name: 'get_negotiation_status',
    domain: 'negotiation',
    action: 'get_status',
    phase: '*',
    readOnly: true,
    description:
      'Report multi-round negotiation sessions, offers and agreed prices. Reservation prices stay hidden.',
    invoke: (state, args) => {
      const input = asRecord(args);
      const sessionId = stringArg(input, 'sessionId') || undefined;
      return {
        state,
        code: 'OK',
        data: {
          sessions: publicNegotiationSessions(state, sessionId),
          contractFeeBands: contractFeeBandMenu(),
          lastNegotiationYearIndex: state.negotiation?.lastNegotiationYearIndex,
          lastNegotiationDay: state.negotiation?.lastNegotiationDay,
        },
      };
    },
  },
};

const optionsTool: OrderedToolDefinition = {
  order: 111,
  tool: {
    name: 'get_options',
    domain: 'options',
    action: 'get_positions',
    phase: '*',
    readOnly: true,
    description:
      'Report option and structured-marketing positions with intrinsic and mark value.',
    invoke: (state, _args, context) => {
      const market = state.market ?? createMarketState();
      const contracts = context?.catalog?.options?.contracts ?? [];
      const positions = (state.options?.positions ?? []).map((position) => {
        const underlyingPriceCents = marketPrice(
          market,
          position.underlyingCropId,
        );
        const contract = contracts.find(
          (candidate) => candidate.id === position.contractId,
        );
        const isOpen = position.status === 'open';
        // Same maintenance rate the Night margin passes use, so the published
        // call matches what will actually be charged.
        const maintenanceMarginPct = Math.max(
          optionMaintenanceMarginPct(),
          FUTURES_MAINTENANCE_MARGIN_RATE * 100,
        );
        const shortOpen = isOpen && position.side === 'short';
        return {
          ...position,
          underlyingPriceCents,
          intrinsicValueCents: optionIntrinsicValueCents(
            position,
            underlyingPriceCents,
          ),
          markValueCents: isOpen
            ? (position.markValueCents ??
              optionMarkValueCents(
                position,
                underlyingPriceCents,
                state.clock.yearIndex,
                state.clock.day,
              ))
            : 0,
          markPriceCents: position.markPriceCents ?? underlyingPriceCents,
          markDay: position.markDay,
          markSource:
            position.markDay === undefined ? 'live' : 'persisted_nightly',
          catalogPremiumCentsPerUnit:
            contract === undefined
              ? 0
              : optionCatalogPremiumCentsPerUnit(
                  contract,
                  position.strikeCentsPerUnit,
                ),
          contractSize: contract?.contract_size,
          hedgeExposure: optionHedgeExposure(state, position.underlyingCropId),
          maintenanceMarginPct,
          maintenanceRequiredCents: shortOpen
            ? optionMaintenanceFloorCents(
                state,
                position,
                underlyingPriceCents,
                maintenanceMarginPct,
              )
            : 0,
          marginCallCents: shortOpen
            ? optionMarginCallCents({
                position,
                underlyingPriceCents,
                maintenancePct: maintenanceMarginPct,
                standingScore: getReputationScore(
                  state,
                  COUNTERPARTY.processor,
                ),
              })
            : 0,
          enablingTool: 'settle_option',
        };
      });
      return {
        state,
        code: 'OK',
        data: {
          positions,
          openPositions: positions.filter(
            (position) => position.status === 'open',
          ).length,
          lastTradeYearIndex: state.options?.lastTradeYearIndex,
          lastTradeDay: state.options?.lastTradeDay,
        },
      };
    },
  },
};

const ecosystemTool: OrderedToolDefinition = {
  order: 117,
  tool: {
    name: 'get_ecosystem_markets',
    domain: 'ecosystem_markets',
    action: 'get_status',
    phase: '*',
    readOnly: true,
    description:
      'Report carbon, water-quality and biodiversity enrolment, verification, credits and NAV.',
    invoke: (state, _args, context) => {
      const programs = context?.catalog?.ecosystemMarkets?.programs ?? [];
      const records = (state.ecosystemMarkets?.records ?? []).map((record) => {
        const program = programs.find(
          (candidate) => candidate.id === record.programId,
        );
        const evidenceSummary = ecosystemEvidenceSummaryForState(state, record);
        return {
          ...record,
          evidenceLogged: evidenceSummary.evidenceLogged,
          requiredActions: evidenceSummary.requiredActions,
          navCents:
            program === undefined
              ? 0
              : hasLedgerOnceKey(
                    state.ledger,
                    ecosystemSettlementOnceKey(record),
                  )
                ? // A ledger settlement without the record marker is already
                  // cash, so the read tool must not report it as NAV.
                  0
                : ecosystemNavCents(record, program),
          pendingClawbackCents:
            program === undefined
              ? 0
              : ecosystemPendingClawbackCents(
                  record,
                  program,
                  state.clock,
                  ecosystemCreditsSettled(record) ||
                    hasLedgerOnceKey(
                      state.ledger,
                      ecosystemSettlementOnceKey(record),
                    ),
                ),
        };
      });
      return {
        state,
        code: 'OK',
        data: {
          records,
          availablePrograms: ecosystemProgramCatalogueRows(programs),
          totalNavCents: records.reduce(
            (total, record) => total + record.navCents,
            0,
          ),
          totalPendingClawbackCents: records.reduce(
            (total, record) => total + record.pendingClawbackCents,
            0,
          ),
        },
      };
    },
  },
};

const supplyShocksTool: OrderedToolDefinition = {
  order: 118,
  tool: {
    name: 'get_supply_shocks',
    domain: 'supply_shocks',
    action: 'get_status',
    phase: '*',
    readOnly: true,
    description:
      'Report active supply-chain and infrastructure shocks as input-cost and contractor-capacity context: rationing and price multipliers apply to input orders, fuel burn and contractor rates, not to crop sale prices.',
    invoke: (state, args) => {
      const input = asRecord(args);
      return {
        state,
        code: 'OK',
        data: supplyShockReadContext(
          state.supplyShocks?.records,
          { yearIndex: state.clock.yearIndex, day: state.clock.day },
          stringArg(input, 'category'),
          stringArg(input, 'productId'),
        ),
      };
    },
  },
};

const openNegotiationTool: OrderedToolDefinition = {
  order: 119,
  tool: {
    name: 'open_negotiation',
    domain: 'negotiation',
    action: 'open',
    phase: '*',
    description:
      'Open a seeded multi-round negotiation with a supplier, buyer, landlord or worker. The fair-price base is derived only from engine state and the catalog (market mark, persisted lot value or catalog base price); a caller fairPriceCents is ignored and reported in ignoredArgs. The reservation price stays hidden.',
    inputSchema: schemaWithExtraArgs('open_negotiation', 'negotiation', {
      reserve: { type: 'number' },
    }),
    invoke: (state, args, context) => {
      const input = asRecord(args);
      const profiles = context?.catalog?.negotiation?.profiles ?? [];
      const profileId = stringArg(input, 'profileId');
      const kind = stringArg(input, 'counterpartyKind');
      const subjectKind = stringArg(input, 'subjectKind') || 'input';
      if (!['input', 'output', 'lease', 'wage'].includes(subjectKind)) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: { subjectKind },
        };
      }
      const requestedProfile =
        profileId.length > 0
          ? profiles.find((candidate) => candidate.id === profileId)
          : profiles.find((candidate) => candidate.counterparty_kind === kind);
      if (requestedProfile === undefined) {
        return { state, code: 'UNKNOWN_PROFILE', data: { profileId, kind } };
      }
      const leaseProfile = profiles.find(
        (candidate) => candidate.counterparty_kind === 'landlord',
      );
      if (
        subjectKind === 'lease' &&
        profileId.length > 0 &&
        requestedProfile.counterparty_kind !== 'landlord'
      ) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            subjectKind,
            profileId,
            expectedProfileId: leaseProfile?.id ?? 'neg-landlord-standard',
            reason:
              'a lease negotiation must use the landlord profile; the requested profile is for another counterparty kind',
            enablingTool: 'open_negotiation',
          },
        };
      }
      // A lease subject always prices with the landlord profile regardless of
      // a caller kind, so the session cannot mix supplier terms and landlord
      // standing.
      const profile =
        subjectKind === 'lease' && leaseProfile !== undefined
          ? leaseProfile
          : requestedProfile;
      const market = state.market ?? createMarketState();
      const subjectId = stringArg(input, 'subjectId');
      let fairPriceCents =
        subjectKind === 'output' && subjectId.length > 0
          ? negotiationMarkCentsForLot(state, subjectId)
          : 0;
      if (!(fairPriceCents > 0)) {
        const markedCrop =
          subjectId.length > 0 && marketPrice(market, marketCrop(subjectId)) > 0
            ? marketCrop(subjectId)
            : state.inventory.find((lot) => lot.id === subjectId)?.productId;
        fairPriceCents =
          markedCrop === undefined
            ? 0
            : marketPrice(market, marketCrop(markedCrop));
      }
      if (!(fairPriceCents > 0)) {
        fairPriceCents = catalogSubjectMarkCents(
          state,
          context,
          subjectId,
          subjectKind,
        );
      }
      if (!(fairPriceCents > 0)) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            fairPriceCents,
            reason: 'no engine mark for negotiation subject',
          },
        };
      }
      const sessions = state.negotiation?.sessions ?? [];
      const callerSessionId = stringArg(input, 'sessionId');
      if (
        callerSessionId.length > 0 &&
        sessions.some((candidate) => candidate.id === callerSessionId)
      ) {
        return {
          state,
          code: 'ALREADY_EXISTS',
          data: {
            code: 'ALREADY_EXISTS',
            sessionId: callerSessionId,
            reason: 'a negotiation session with this id already exists',
            enablingTool: 'get_negotiation_status',
          },
        };
      }
      const sessionId =
        callerSessionId ||
        `NEG-${state.clock.yearIndex}-${state.clock.day}-${sessions.length + 1}`;
      const callerCounterpartyId = stringArg(input, 'counterpartyId');
      const leaseSubject = subjectKind === 'lease';
      const namedLandlords = context?.catalog?.community.landlords ?? [];
      const leaseLandlord = leaseSubject
        ? resolveLeaseNegotiationLandlordId({
            state,
            namedLandlords,
            subjectId,
            ...(callerCounterpartyId.length > 0
              ? { requestedLandlordId: callerCounterpartyId }
              : {}),
          })
        : undefined;
      if (leaseLandlord !== undefined && 'unknownLandlordId' in leaseLandlord) {
        return {
          state,
          code: 'UNKNOWN_LANDLORD',
          data: {
            counterpartyId: leaseLandlord.unknownLandlordId,
            reason: 'named landlord is not in the catalogue',
            enablingTool: 'get_reputation',
          },
        };
      }
      // A buyer profile addresses the named elevator-staff contact so its
      // standing is the same reputation the elevator sale outlet prices; a
      // caller-supplied abstract id is ignored rather than creating a neutral
      // second key. A lease subject binds the resolved named lessor so the
      // standing priced at open is the party the settlement lease binds.
      const buyerProfile = profile.counterparty_kind === 'buyer';
      const counterpartyId = buyerProfile
        ? COUNTERPARTY.elevatorStaff
        : leaseLandlord !== undefined && 'landlordId' in leaseLandlord
          ? leaseLandlord.landlordId
          : callerCounterpartyId.length > 0
            ? callerCounterpartyId
            : profile.counterparty_kind;
      const isLandlord =
        profile.counterparty_kind === 'landlord' || kind === 'landlord';
      const standingSource = isLandlord
        ? 'landlord_reputation'
        : 'buyer_standing';
      const resolvedReputationKey = isLandlord
        ? leaseLandlord !== undefined && 'landlordId' in leaseLandlord
          ? leaseLandlord.landlordId
          : landlordReputationKey(state, subjectId)
        : counterpartyId;
      const relationshipScore = isLandlord
        ? getReputationScore(state, resolvedReputationKey)
        : getBuyerStanding(state, resolvedReputationKey).score;
      const ignoredArgs = [
        ...(buyerProfile &&
        callerCounterpartyId.length > 0 &&
        callerCounterpartyId !== COUNTERPARTY.elevatorStaff
          ? ['counterpartyId']
          : []),
        ...(input['fairPriceCents'] !== undefined ? ['fairPriceCents'] : []),
        ...(input['relationshipScore'] !== undefined
          ? ['relationshipScore']
          : []),
        ...(input['bidSpreadFraction'] !== undefined
          ? ['bidSpreadFraction']
          : []),
        ...(input['reserve'] !== undefined ? ['reserve'] : []),
      ];
      const session = createNegotiationSession({
        seed: context?.seed ?? 'farmbench',
        sessionId,
        profile,
        counterpartyId,
        subjectKind: subjectKind as 'input' | 'output' | 'lease' | 'wage',
        ...(stringArg(input, 'subjectId').length === 0
          ? {}
          : { subjectId: stringArg(input, 'subjectId') }),
        fairPriceCents,
        relationshipScore,
        openedYearIndex: state.clock.yearIndex,
        openedDay: state.clock.day,
      });
      return {
        state: {
          ...state,
          negotiation: {
            ...state.negotiation,
            sessions: [...sessions, session],
            lastNegotiationYearIndex: state.clock.yearIndex,
            lastNegotiationDay: state.clock.day,
          },
        },
        code: 'OK',
        data: {
          session: publicNegotiationSessions({
            ...state,
            negotiation: { sessions: [session] },
          })[0],
          fairPriceCents,
          standingSource,
          relationshipScore,
          resolvedReputationKey,
          ignoredArgs,
        },
      };
    },
  },
};

const makeNegotiationOfferTool: OrderedToolDefinition = {
  order: 120,
  tool: {
    name: 'make_negotiation_offer',
    domain: 'negotiation',
    action: 'offer',
    phase: '*',
    description:
      'Submit one farmer offer to an open negotiation; the counterparty counters, accepts or refuses. The fair-price base is the one resolved at session open, so a caller fairPriceCents is ignored and reported in ignoredArgs.',
    invoke: (state, args, context) => {
      const input = asRecord(args);
      const sessionId = stringArg(input, 'sessionId');
      const sessions = state.negotiation?.sessions ?? [];
      const session = sessions.find((candidate) => candidate.id === sessionId);
      if (session === undefined) {
        return { state, code: 'UNKNOWN_SESSION', data: { sessionId } };
      }
      const profiles = context?.catalog?.negotiation?.profiles ?? [];
      const profile = profiles.find(
        (candidate) => candidate.counterparty_kind === session.counterpartyKind,
      );
      if (profile === undefined) {
        return { state, code: 'UNKNOWN_PROFILE', data: {} };
      }
      const lastCounter = [...session.offers]
        .reverse()
        .find((offer) => offer.by === 'counterparty');
      const persisted = session as PersistedNegotiationSession;
      const callerFairPriceCents = numberArg(
        input,
        'fairPriceCents',
        Number.NaN,
      );
      const fairPriceCents =
        persisted.fairPriceCents ?? lastCounter?.priceCents ?? 0;
      const priceCents = numberArg(input, 'priceCents', 0);
      if (fairPriceCents <= 0 || priceCents <= 0) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: { fairPriceCents, priceCents },
        };
      }
      const quantity = numberArg(input, 'quantity', 0);
      const unit = stringArg(input, 'unit');
      const review = contractReviewFor(state);
      const legalReviewClear =
        review !== undefined && !review.stale && review.verdict === 'clear';
      const result = submitNegotiationOffer({
        session,
        profile,
        fairPriceCents,
        priceCents,
        ...(quantity > 0 ? { quantity } : {}),
        ...(unit.length > 0 ? { unit } : {}),
        yearIndex: state.clock.yearIndex,
        day: state.clock.day,
        legalReviewClear,
      });
      return {
        state: {
          ...state,
          negotiation: {
            ...state.negotiation,
            sessions: sessions.map((candidate) =>
              candidate.id === session.id ? result.session : candidate,
            ),
            lastNegotiationYearIndex: state.clock.yearIndex,
            lastNegotiationDay: state.clock.day,
          },
        },
        code: result.code,
        data: {
          counterOfferCents: result.counterOfferCents,
          legalReviewApplied: legalReviewClear,
          contractReview:
            review === undefined
              ? null
              : { id: review.id, verdict: review.verdict, stale: review.stale },
          ...(result.code === 'ACCEPTED'
            ? {
                acceptExpiresYearIndex: result.session.expiresYearIndex,
                acceptExpiresDay: result.session.expiresDay,
                acceptExpiryNote:
                  result.session.subjectKind === 'input'
                    ? 'settle_negotiated_input before this window closes; the Night sweep expires accepted sessions'
                    : 'settle_negotiated_sale before this window closes; the Night sweep expires accepted sessions',
              }
            : {}),
          ignoredArgs: Number.isFinite(callerFairPriceCents)
            ? ['fairPriceCents']
            : [],
          session: publicNegotiationSessions(
            {
              ...state,
              negotiation: { sessions: [result.session] },
            },
            session.id,
          )[0],
        },
      };
    },
  },
};

const settleNegotiatedSaleTool: OrderedToolDefinition = {
  order: 120.5,
  tool: {
    name: 'settle_negotiated_sale',
    domain: 'negotiation',
    action: 'settle',
    phase: '*',
    description:
      'Settle an accepted output negotiation into a real sale: consumes the agreed lot, posts a balanced cash/crop-sales ledger entry, refreshes cash from the ledger and records buyer reputation. The price is always the agreed price from the accepted session; caller priceCents is ignored, and an agreed price outside the published engine-mark band is rejected before any sale posts.',
    inputSchema: schemaWithExtraArgs('settle_negotiated_sale', 'negotiation', {
      sessionId: { type: 'string' },
      lotId: { type: 'string' },
      priceCents: { type: 'number' },
    }),
    invoke: (state, args, context) => {
      const input = asRecord(args);
      const sessionId = stringArg(input, 'sessionId');
      const sessions = state.negotiation?.sessions ?? [];
      const session = sessions.find((candidate) => candidate.id === sessionId);
      if (session === undefined) {
        return { state, code: 'UNKNOWN_SESSION', data: { sessionId } };
      }
      const liveSession = expireNegotiationSession(
        session,
        state.clock.yearIndex,
        state.clock.day,
      );
      if (liveSession.status !== session.status) {
        return {
          state: {
            ...state,
            negotiation: {
              ...state.negotiation,
              sessions: sessions.map((candidate) =>
                candidate.id === session.id ? liveSession : candidate,
              ),
            },
          },
          code: 'EXPIRED',
          data: {
            sessionId,
            expiresYearIndex: session.expiresYearIndex,
            expiresDay: session.expiresDay,
            enablingTool: 'reopen_negotiation',
          },
        };
      }
      if (session.subjectKind !== 'output') {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            sessionId,
            reason: 'only output negotiations settle as sales',
          },
        };
      }
      const acceptedOffer = negotiationAcceptedOffer(session);
      const agreedPriceCents = negotiationAgreedPriceCents(session);
      if (acceptedOffer === null || agreedPriceCents === null) {
        return {
          state,
          code: 'PRECONDITION_FAILED',
          data: { sessionId, status: session.status },
        };
      }
      if (session.note === 'settled') {
        return {
          state,
          code: 'ALREADY_SETTLED',
          data: { sessionId },
        };
      }
      const requestedLotId = stringArg(input, 'lotId');
      const lotId = requestedLotId || session.subjectId || '';
      const lot = state.inventory.find((candidate) => candidate.id === lotId);
      if (lotId.length === 0 || lot === undefined || lot.quantity <= 0) {
        return { state, code: 'UNKNOWN_LOT', data: { lotId } };
      }
      // The negotiated subject is the deal's identity: when it names a real
      // inventory lot, a caller cannot swap in another lot at settlement.
      const subjectLotId =
        session.subjectId !== undefined &&
        state.inventory.some((candidate) => candidate.id === session.subjectId)
          ? session.subjectId
          : undefined;
      if (
        requestedLotId.length > 0 &&
        subjectLotId !== undefined &&
        requestedLotId !== subjectLotId
      ) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            sessionId,
            lotId: requestedLotId,
            expectedLotId: subjectLotId,
            reason: 'settled lot must match the negotiated subject lot',
          },
        };
      }
      // The shared severe-moisture/bushel-only gate runs before the lot
      // settlement guard: a negotiated output sale must refuse a wet or
      // non-bushel lot with the same `ELEVATOR_REJECTED` shape every other
      // elevator outlet returns, and never reach sellSpotLot.
      const saleGate = assertLotSaleable(lot, context?.catalog?.grainHandling);
      if (saleGate !== null) {
        return {
          state,
          code: 'ELEVATOR_REJECTED',
          data: { sessionId, lotId: lot.id, ...saleGate },
        };
      }
      // A negotiated output sale consumes the subject lot through sellSpotLot,
      // so it must clear the same shared settlement guard as every spot and
      // channel outlet: food-safety quarantine, pest hold, graded-lot hold,
      // byproduct non-sale, pledged-collateral lien release and paid
      // contract-review consent. A refusal never mutates state.
      const settlementBlock = lotSettlementGuard({
        state,
        lots: [lot],
        foodSafety: true,
        pest: true,
        graded: true,
        byproduct: true,
        lien: true,
        consent: true,
        denyDowngraded: true,
      });
      if (settlementBlock !== null) {
        return {
          state,
          code: settlementBlock.code,
          data: {
            sessionId,
            lotId: lot.id,
            ...settlementBlock,
          },
        };
      }
      // A unit named in the accepted offer must agree with the lot consumed.
      const offerUnit = acceptedOffer.unit;
      if (offerUnit !== undefined && offerUnit !== lot.unit) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            sessionId,
            lotId,
            offerUnit,
            lotUnit: lot.unit,
            reason: 'offer unit must match the settled lot unit',
          },
        };
      }
      // The accepted offer is the quantity authority; the subject lot is the
      // default when it names none. A caller number is never the fallback: it
      // used to let an agent settle any quantity up to the lot at the agreed
      // price, and a caller asking for more than the lot is refused here.
      // The accepted offer is the sole quantity authority for an output
      // settlement. An accepted offer without a positive quantity cannot be
      // settled against the whole lot (F21-03 / L-01); the caller may not fill
      // the gap either.
      const offerQuantity =
        acceptedOffer.quantity !== undefined && acceptedOffer.quantity > 0
          ? acceptedOffer.quantity
          : undefined;
      const callerQuantity =
        input['quantity'] !== undefined
          ? numberArg(input, 'quantity', 0)
          : undefined;
      if (offerQuantity === undefined) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            sessionId,
            lotId,
            reason:
              'accepted output offer must record a positive quantity before settlement',
            enablingTool: 'open_negotiation',
          },
        };
      }
      const quantity = offerQuantity;
      if (
        !Number.isFinite(quantity) ||
        quantity <= 0 ||
        quantity > lot.quantity
      ) {
        return {
          state,
          code: 'INVENTORY_SHORT',
          data: { lotId, quantity, available: lot.quantity },
        };
      }
      // The session persists the resolved engine mark at open so a later
      // grade change or a re-quote cannot drift the settlement band away from
      // the price basis the parties negotiated against.
      const persistedSession = session as PersistedNegotiationSession;
      const sessionMark =
        persistedSession.markCents ?? persistedSession.fairPriceCents;
      const markCents =
        sessionMark !== undefined && sessionMark > 0
          ? sessionMark
          : negotiationMarkCentsForLot(state, lot.id) ||
            (lot.quantity > 0 ? lot.valueCents / lot.quantity : 0);
      if (!negotiatedSalePriceWithinBand(markCents, agreedPriceCents)) {
        return {
          // An accepted session would otherwise be stranded: accepted
          // sessions cannot reopen and the band only runs here. Return it to
          // refused so `reopen_negotiation` can recover the deal.
          state: {
            ...state,
            negotiation: {
              ...state.negotiation,
              sessions: sessions.map((candidate) =>
                candidate.id === session.id
                  ? { ...candidate, status: 'refused', note: 'out_of_band' }
                  : candidate,
              ),
            },
          },
          code: 'PRICE_OUT_OF_BAND',
          data: {
            sessionId,
            agreedPriceCents,
            marketMarkCents: markCents,
            reason: 'agreed price is outside the published engine-mark band',
            enablingTool: 'reopen_negotiation',
          },
        };
      }
      const callerPriceCents = numberArg(input, 'priceCents', Number.NaN);
      const standingBlock = buyerStandingBlock(state, session.counterpartyId);
      if (standingBlock !== null) {
        return {
          state,
          code: standingBlock.code,
          data: {
            sessionId,
            lotId,
            buyer: session.counterpartyId,
            enablingTool: standingBlock.enablingTool,
          },
        };
      }
      const certificationOutcome = resolveCertificationAtOutlet({
        state,
        context,
        cropId: marketCrop(lot.productId),
        saleUnits: quantity,
        saleValueCents: Math.max(1, Math.round(agreedPriceCents * quantity)),
      });
      const certifiedPriceCents = Math.max(
        1,
        Math.round(
          agreedPriceCents * (1 + certificationOutcome.premiumPct / 100),
        ),
      );
      const sale = sellSpotLot(
        certificationOutcome.state,
        lot.id,
        lot.productId,
        quantity,
        certifiedPriceCents,
        state.clock,
        0,
        quantity,
        `Negotiated sale: ${session.id}`,
        'cash',
        false,
        // The agreed price is a persisted session term already bounded by the
        // engine-mark band above; it is a contract stage, not a raw caller mark.
        true,
        // Hand that same mark to sellSpotLot as the authoritative reference so
        // its anti-mint clamp cannot silently haircut an in-band price.
        markCents,
      );
      const settled = recordBuyerSale(
        sale.state,
        session.counterpartyId,
        sale.revenueCents,
      );
      return {
        state: {
          ...settled,
          negotiation: {
            ...settled.negotiation,
            sessions: sessions.map((candidate) =>
              candidate.id === session.id
                ? { ...candidate, note: 'settled' }
                : candidate,
            ),
          },
        },
        code: 'OK',
        data: {
          sessionId,
          lotId: lot.id,
          crop: lot.productId,
          quantity,
          unit: acceptedOffer.unit ?? lot.unit,
          priceCents: agreedPriceCents,
          settledPriceCents: certifiedPriceCents,
          ...certificationOutletResultFields(certificationOutcome),
          // A negotiated session has no drying leg: the shared wet-lot
          // authority reports flag/zero, never a fabricated drying charge.
          dryingService: wetLotSettlementAdjustment({
            quantity,
            moisturePct: null,
            hasDryingService: false,
          }).dryingService,
          dryingFeeCents: 0,
          ignoredPriceCents: Number.isFinite(callerPriceCents)
            ? callerPriceCents
            : null,
          ignoredQuantity: callerQuantity ?? null,
          revenueCents: sale.revenueCents,
          counterpartyId: session.counterpartyId,
        },
      };
    },
  },
};

const settleNegotiatedInputTool: OrderedToolDefinition = {
  order: 120.6,
  tool: {
    name: 'settle_negotiated_input',
    domain: 'negotiation',
    action: 'settle',
    phase: 'M/A/E',
    description:
      'Settle an accepted supplier input negotiation into a prepaid input order: the agreed unit price (inside the published engine-mark band) is applied to the order, the ledger posts the prepaid debit, delivery is scheduled and supplier standing is credited when the order delivers. The accepted session price is the only price authority; caller priceCents is ignored, and an out-of-band price is refused before any order posts.',
    inputSchema: schemaWithExtraArgs('settle_negotiated_input', 'negotiation', {
      sessionId: { type: 'string' },
      productId: { type: 'string' },
      quantity: { type: 'number' },
      priceCents: { type: 'number' },
    }),
    invoke: (state, args, context) => {
      const input = asRecord(args);
      const sessionId = stringArg(input, 'sessionId');
      const sessions = state.negotiation?.sessions ?? [];
      const session = sessions.find((candidate) => candidate.id === sessionId);
      if (session === undefined) {
        return { state, code: 'UNKNOWN_SESSION', data: { sessionId } };
      }
      const liveSession = expireNegotiationSession(
        session,
        state.clock.yearIndex,
        state.clock.day,
      );
      if (liveSession.status !== session.status) {
        return {
          state: {
            ...state,
            negotiation: {
              ...state.negotiation,
              sessions: sessions.map((candidate) =>
                candidate.id === session.id ? liveSession : candidate,
              ),
            },
          },
          code: 'EXPIRED',
          data: {
            sessionId,
            expiresYearIndex: session.expiresYearIndex,
            expiresDay: session.expiresDay,
            enablingTool: 'reopen_negotiation',
          },
        };
      }
      if (session.subjectKind !== 'input') {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            sessionId,
            reason: 'only input negotiations settle as input orders',
          },
        };
      }
      if (session.counterpartyKind !== 'supplier') {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            sessionId,
            counterpartyKind: session.counterpartyKind,
            reason: 'only a supplier negotiation settles into an input order',
          },
        };
      }
      const acceptedOffer = negotiationAcceptedOffer(session);
      const agreedPriceCents = negotiationAgreedPriceCents(session);
      if (acceptedOffer === null || agreedPriceCents === null) {
        return {
          state,
          code: 'PRECONDITION_FAILED',
          data: { sessionId, status: session.status },
        };
      }
      if (session.note === 'settled') {
        return { state, code: 'ALREADY_SETTLED', data: { sessionId } };
      }
      const products = context?.catalog?.products.products ?? [];
      const suppliers = context?.catalog?.products.supplier_policies ?? [];
      const subjectProductId =
        stringArg(input, 'productId') ||
        stringArg(input, 'product_id') ||
        session.subjectId ||
        '';
      const product = products.find(
        (candidate) => candidate.id === subjectProductId,
      );
      if (product === undefined) {
        return {
          state,
          code: 'UNKNOWN_ID',
          data: { sessionId, productId: subjectProductId },
        };
      }
      const supplier =
        suppliers.find(
          (candidate) => candidate.id === session.counterpartyId,
        ) ??
        suppliers.find((candidate) => candidate.id === product.supplier_id);
      if (supplier === undefined) {
        return {
          state,
          code: 'UNKNOWN_ID',
          data: { sessionId, supplierId: product.supplier_id },
        };
      }
      const offerQuantity =
        acceptedOffer.quantity !== undefined && acceptedOffer.quantity > 0
          ? acceptedOffer.quantity
          : undefined;
      const callerQuantity =
        input['quantity'] !== undefined
          ? numberArg(input, 'quantity', 0)
          : undefined;
      const quantity = offerQuantity ?? callerQuantity ?? 0;
      if (!Number.isInteger(quantity) || quantity <= 0) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            sessionId,
            reason:
              'accepted input offer must record a positive quantity before settlement',
            enablingTool: 'make_negotiation_offer',
          },
        };
      }
      const offerUnit = acceptedOffer.unit;
      if (offerUnit !== undefined && offerUnit !== product.base_price.unit) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            sessionId,
            productId: product.id,
            offerUnit,
            productUnit: product.base_price.unit,
            reason: 'offer unit must match the input product unit',
          },
        };
      }
      // The session persists the catalogue mark resolved at open; the agreed
      // price must sit inside the published band around that mark.
      const persistedSession = session as PersistedNegotiationSession;
      const markCents =
        persistedSession.markCents ?? persistedSession.fairPriceCents ?? 0;
      if (!negotiatedSalePriceWithinBand(markCents, agreedPriceCents)) {
        return {
          // Return the session to refused so `reopen_negotiation` can recover.
          state: {
            ...state,
            negotiation: {
              ...state.negotiation,
              sessions: sessions.map((candidate) =>
                candidate.id === session.id
                  ? { ...candidate, status: 'refused', note: 'out_of_band' }
                  : candidate,
              ),
            },
          },
          code: 'PRICE_OUT_OF_BAND',
          data: {
            sessionId,
            agreedPriceCents,
            marketMarkCents: markCents,
            reason: 'agreed price is outside the published engine-mark band',
            enablingTool: 'reopen_negotiation',
          },
        };
      }
      const callerPriceCents = numberArg(input, 'priceCents', Number.NaN);
      const seed = typeof context?.seed === 'string' ? context.seed : undefined;
      // Price the order through the one input-market order path: a trial at
      // list terms gives the gross/discount basis, then the agreed total is
      // expressed as the order-value premium that path already honours.
      const trial = placeInputOrder(state, product, supplier, quantity, {
        ...(seed === undefined ? {} : { seed }),
      });
      const trialData = asRecord(trial.data);
      if (trial.code !== 'OK' && trial.code !== 'PARTIAL_FILL') {
        return trial;
      }
      const trialGrossCents = numberArg(trialData, 'grossCostCents', 0);
      const trialDiscountCents = numberArg(trialData, 'discountCents', 0);
      const trialFulfilled = numberArg(
        trialData,
        'fulfilledQuantity',
        quantity,
      );
      if (
        trialGrossCents <= 0 ||
        trialFulfilled <= 0 ||
        !Number.isSafeInteger(agreedPriceCents * trialFulfilled)
      ) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            sessionId,
            agreedPriceCents,
            quantity: trialFulfilled,
            reason: 'agreed input price cannot be priced into an order',
          },
        };
      }
      const agreedTotalCents = Math.max(1, agreedPriceCents * trialFulfilled);
      const premiumPct =
        ((agreedTotalCents + trialDiscountCents) / trialGrossCents - 1) * 100;
      const placed = placeInputOrder(state, product, supplier, quantity, {
        orderValuePremiumPct: premiumPct,
        ...(seed === undefined ? {} : { seed }),
      });
      if (placed.code !== 'OK' && placed.code !== 'PARTIAL_FILL') {
        return placed;
      }
      const orderData = asRecord(placed.data);
      return {
        state: {
          ...placed.state,
          negotiation: {
            ...placed.state.negotiation,
            sessions: sessions.map((candidate) =>
              candidate.id === session.id
                ? { ...candidate, note: 'settled' }
                : candidate,
            ),
          },
        },
        code: placed.code,
        data: {
          ...orderData,
          sessionId,
          supplierId: supplier.id,
          productId: product.id,
          negotiatedPriceCents: agreedPriceCents,
          negotiatedQuantity: trialFulfilled,
          agreedTotalCents,
          ignoredPriceCents: Number.isFinite(callerPriceCents)
            ? callerPriceCents
            : null,
          ignoredQuantity: callerQuantity ?? null,
        },
      };
    },
  },
};

const withdrawNegotiationTool: OrderedToolDefinition = {
  order: 120.2,
  tool: {
    name: 'withdraw_negotiation',
    domain: 'negotiation',
    action: 'withdraw',
    phase: 'M/A/E',
    description:
      'Walk away from an open negotiation without settling. The session closes as withdrawn, keeps its relationship score and offer history, and stays available to reopen_negotiation later. A session that is already accepted, refused, expired or withdrawn is left unchanged.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        sessionId: { type: 'string' },
        session_id: { type: 'string' },
      },
      anyOf: [
        {
          required: ['sessionId'],
          properties: { sessionId: { type: 'string' } },
        },
        {
          required: ['session_id'],
          properties: { session_id: { type: 'string' } },
        },
      ],
    },
    invoke: (state, args) => {
      const input = asRecord(args);
      const sessionId =
        stringArg(input, 'sessionId') || stringArg(input, 'session_id');
      const sessions = state.negotiation?.sessions ?? [];
      const session = sessions.find((candidate) => candidate.id === sessionId);
      if (session === undefined) {
        return { state, code: 'UNKNOWN_SESSION', data: { sessionId } };
      }
      const withdrawn = withdrawNegotiationSession(session);
      if (withdrawn.status === session.status) {
        return {
          state,
          code: 'SESSION_NOT_OPEN',
          data: { sessionId, status: session.status },
        };
      }
      return {
        state: {
          ...state,
          negotiation: {
            ...state.negotiation,
            sessions: sessions.map((candidate) =>
              candidate.id === sessionId ? withdrawn : candidate,
            ),
            lastNegotiationYearIndex: state.clock.yearIndex,
            lastNegotiationDay: state.clock.day,
          },
        },
        code: 'OK',
        data: {
          sessionId,
          status: withdrawn.status,
          relationshipScore: withdrawn.relationshipScore,
          note: 'The buyer remains available for a future lot; reopen_negotiation restores this session.',
          session: publicNegotiationSessions(
            {
              ...state,
              negotiation: { sessions: [withdrawn] },
            },
            sessionId,
          )[0],
        },
      };
    },
  },
};

/** Longest caller-supplied position id accepted, matching the state id bound. */
const POSITION_ID_MAX_LENGTH = 64;

/** A position id must be visible, bounded and free of control characters. */
function wellFormedPositionId(value: string): boolean {
  return (
    value.length > 0 &&
    value.length <= POSITION_ID_MAX_LENGTH &&
    value.trim() === value &&
    ![...value].some((character) => {
      const code = character.codePointAt(0) ?? 0;
      return code <= 0x1f || code === 0x7f;
    })
  );
}

/** One position id already held by a position store in state. */
interface TakenPositionId {
  readonly id: string;
  readonly store: 'options' | 'futures';
  readonly status?: string;
}

/** Every position id in state: option positions (open or settled) and futures positions. */
function takenPositionIds(state: FarmState): readonly TakenPositionId[] {
  return [
    ...(state.options?.positions ?? []).map((position) => ({
      id: position.id,
      store: 'options' as const,
      status: position.status,
    })),
    ...(state.market?.positions ?? []).map((position) => ({
      id: position.id,
      store: 'futures' as const,
      status: 'open',
    })),
  ];
}

/**
 * Next free option id sequence. Options state keeps no sequence counter, so the
 * high-water is read from retained position ids: settled positions keep their
 * id, and a caller-supplied numeric id also advances the sequence. The
 * monotonic scan is the engine's authority (`nextMonotonicSequence`), shared
 * with futures and scheduled-row ids, so no outlet can invent a count-based
 * sequence that reuses a retired id.
 */
function nextOptionPositionSequence(taken: readonly TakenPositionId[]): number {
  return nextMonotonicSequence(
    'OPT-',
    taken.map((position) => position.id),
  );
}

const openOptionTool: OrderedToolDefinition = {
  order: 121,
  tool: {
    name: 'open_option',
    domain: 'options',
    action: 'open',
    phase: '*',
    description:
      'Open a long or short call/put position with catalog premium and short-option margin; premium and margin post to the ledger.',
    inputSchema: schemaWithExtraArgs('open_option', 'options', {
      // Quantity is whole bushels and the strike is whole cents: state the
      // integer contract at the boundary instead of rejecting a fraction only
      // inside the handler.
      quantity: { type: 'integer', minimum: 1 },
      strikeCentsPerUnit: { type: 'integer', minimum: 1 },
    }),
    invoke: (state, args, context) => {
      const input = asRecord(args);
      const contractId = stringArg(input, 'contractId');
      const contracts = context?.catalog?.options?.contracts ?? [];
      const contract = contracts.find(
        (candidate) => candidate.id === contractId,
      );
      if (contract === undefined) {
        return { state, code: 'UNKNOWN_CONTRACT', data: { contractId } };
      }
      const side = stringArg(input, 'side') || 'long';
      if (side !== 'long' && side !== 'short') {
        return { state, code: 'VALIDATION_ERROR', data: { side } };
      }
      const quantity = numberArg(input, 'quantity', 0);
      const contractSize = contract.contract_size;
      if (!Number.isSafeInteger(contractSize) || contractSize <= 0) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            contractId,
            reason: 'option contract_size is not a positive integer',
          },
        };
      }
      if (
        !Number.isSafeInteger(quantity) ||
        quantity <= 0 ||
        quantity % contractSize !== 0
      ) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            contractId,
            quantity,
            contractSize,
            reason: `option quantity must be a positive whole multiple of contract_size ${contractSize}`,
          },
        };
      }
      const strikeCentsPerUnit = numberArg(input, 'strikeCentsPerUnit', 0);
      const suppliedPositionId = stringArg(input, 'positionId');
      if (
        suppliedPositionId !== '' &&
        !wellFormedPositionId(suppliedPositionId)
      ) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            positionId: suppliedPositionId,
            reason: 'position id must be 1-64 visible characters',
            enablingTool: 'open_option',
          },
        };
      }
      const positionsInState = takenPositionIds(state);
      const existingPosition =
        suppliedPositionId === ''
          ? undefined
          : positionsInState.find(
              (position) => position.id === suppliedPositionId,
            );
      if (existingPosition !== undefined) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            positionId: suppliedPositionId,
            reason: 'position id is already in use',
            existingPosition,
            enablingTool: 'open_option',
          },
        };
      }
      let positionId = suppliedPositionId;
      if (positionId === '') {
        let sequence = nextOptionPositionSequence(positionsInState);
        positionId = `OPT-${state.clock.yearIndex}-${state.clock.day}-${sequence}`;
        while (
          positionsInState.some((position) => position.id === positionId)
        ) {
          sequence += 1;
          positionId = `OPT-${state.clock.yearIndex}-${state.clock.day}-${sequence}`;
        }
      }
      const market = state.market ?? createMarketState();
      const underlyingPriceCents = marketPrice(
        market,
        contract.underlying_crop_id,
      );
      // The contract's catalog expiry is the only listed series. A caller may
      // shorten the term, but never name a crop year beyond the series: the
      // premium must be priced from engine terms, not a caller-chosen date.
      let series: OptionExpirySeries;
      try {
        series = optionContractExpirySeries(
          contract,
          state.clock.yearIndex,
          state.clock.day,
        );
      } catch (error) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            contractId,
            message: errorMessage(error),
            enablingTool: 'open_option',
          },
        };
      }
      const suppliedExpiresYearIndex = input['expiresYearIndex'] !== undefined;
      const suppliedExpiresDay = input['expiresDay'] !== undefined;
      const expiresYearIndex = numberArg(
        input,
        'expiresYearIndex',
        series.expiresYearIndex,
      );
      const expiresDay = numberArg(input, 'expiresDay', series.expiresDay);
      if (suppliedExpiresYearIndex || suppliedExpiresDay) {
        const yearIsListed =
          Number.isSafeInteger(expiresYearIndex) &&
          expiresYearIndex >= state.clock.yearIndex &&
          expiresYearIndex <= series.expiresYearIndex;
        const dayIsValid =
          Number.isSafeInteger(expiresDay) &&
          expiresDay >= 1 &&
          expiresDay <= 365;
        if (!yearIsListed || !dayIsValid) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              contractId,
              reason: 'expiry is not a listed option series',
              allowedSeries: [series],
              suppliedSeries: { expiresYearIndex, expiresDay },
              enablingTool: 'open_option',
            },
          };
        }
      }
      // A price floor only prices structured marketing products (the
      // min-price contract path); a plain call/put has no floor settlement, so
      // a caller value is echoed, never stored on the position.
      const ignoredArgs = [
        ...IGNORED_SALE_PRICE_ARGS,
        'floorPriceCentsPerUnit',
        // Volatility would let a caller inflate the premium, and exercise is a
        // settlement term, so both are echoed rather than silently dropped.
        'volatilityPct',
        'exercise',
      ].filter((key) => input[key] !== undefined);
      const standingScore = getReputationScore(state, COUNTERPARTY.processor);
      let position: OptionsPositionState;
      try {
        position = openOptionPosition({
          id: positionId,
          contract,
          side,
          quantity,
          strikeCentsPerUnit,
          openedYearIndex: state.clock.yearIndex,
          openedDay: state.clock.day,
          expiresYearIndex,
          expiresDay,
          underlyingPriceCents,
          standingScore,
        });
      } catch (error) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: { message: errorMessage(error) },
        };
      }
      // Requested dates that the engine capped to the listed series are
      // reported, never silently applied.
      const coverage = optionHedgeCoverage(state, contract, side, quantity);
      if (!coverage.covered) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            rejectionCode: 'HEDGE_COVERAGE_EXCEEDED',
            contractId,
            side,
            kind: contract.kind,
            requestedQuantity: quantity,
            eligibleExposure: coverage.eligibleQuantity,
            inventoryQuantity: coverage.inventoryQuantity,
            openContractQuantity: coverage.openContractQuantity,
            longCallCoverageQuantity: coverage.longCallCoverageQuantity,
            reason: `hedge-side ${contract.kind} of ${quantity} ${contract.unit} exceeds the ${coverage.eligibleQuantity} ${contract.unit} physical grain and open contract exposure`,
            enablingTool: 'sign_marketing_contract',
          },
        };
      }
      // Requested dates that the engine capped to the listed series are
      // reported, never silently applied.
      if (
        position.expiresYearIndex !== expiresYearIndex &&
        input['expiresYearIndex'] !== undefined
      ) {
        ignoredArgs.push('expiresYearIndex');
      }
      if (
        position.expiresDay !== expiresDay &&
        input['expiresDay'] !== undefined
      ) {
        ignoredArgs.push('expiresDay');
      }
      const daysRemaining = Math.max(
        0,
        (position.expiresYearIndex - state.clock.yearIndex) * 365 +
          (position.expiresDay - state.clock.day),
      );
      const premiumCents = position.premiumCentsPerUnit * quantity;
      const marginCents = position.marginCents ?? 0;
      const cashDeltaCents =
        side === 'long' ? -premiumCents : premiumCents - marginCents;
      const feeNotionalCents = Math.round(underlyingPriceCents * quantity);
      const feeCents = exchangeFeeCents(feeNotionalCents);
      if (state.finance.cashCents + cashDeltaCents - feeCents < 0) {
        return {
          state,
          code: 'INSUFFICIENT_FUNDS',
          data: {
            enablingTool: 'borrow_operating_line',
            requiredCents: -cashDeltaCents + feeCents,
          },
        };
      }
      let ledger = state.ledger;
      if (premiumCents > 0) {
        ledger =
          side === 'long'
            ? postLedgerEntry(
                ledger,
                state.clock,
                `Open option ${positionId}`,
                [
                  {
                    accountId: 'marketing',
                    direction: 'debit',
                    amountCents: premiumCents,
                  },
                  {
                    accountId: 'cash',
                    direction: 'credit',
                    amountCents: premiumCents,
                  },
                ],
              )
            : postLedgerEntry(
                ledger,
                state.clock,
                `Open option ${positionId}`,
                [
                  {
                    accountId: 'cash',
                    direction: 'debit',
                    amountCents: premiumCents,
                  },
                  {
                    accountId: 'marketing',
                    direction: 'credit',
                    amountCents: premiumCents,
                  },
                ],
              );
      }
      if (side === 'short' && marginCents > 0) {
        ledger = postLedgerEntry(
          ledger,
          state.clock,
          `Option margin ${positionId}`,
          [
            {
              accountId: 'margin',
              direction: 'debit',
              amountCents: marginCents,
            },
            {
              accountId: 'cash',
              direction: 'credit',
              amountCents: marginCents,
            },
          ],
        );
      }
      const fee = postExchangeFee(
        ledger,
        state.clock,
        `Option exchange fee: ${positionId}`,
        `option-exchange-fee:${positionId}:open`,
        feeNotionalCents,
      );
      ledger = fee.ledger;
      return {
        state: {
          ...state,
          finance: {
            ...state.finance,
            cashCents: accountBalanceCents(ledger, 'cash'),
          },
          ledger,
          options: {
            positions: [...(state.options?.positions ?? []), position],
            lastTradeYearIndex: state.clock.yearIndex,
            lastTradeDay: state.clock.day,
          },
        },
        code: 'OK',
        data: {
          position,
          premiumCents,
          marginCents,
          feeCents: fee.feeCents,
          underlyingPriceCents,
          premiumCentsPerUnit: position.premiumCentsPerUnit,
          daysRemaining,
          listedSeries: series,
          contractSize: contract.contract_size,
          underlyingUnits: position.quantity,
          hedgeCoverage: coverage,
          priceSource: 'engine_close',
          ignoredArgs,
        },
      };
    },
  },
};

const settleOptionTool: OrderedToolDefinition = {
  order: 122,
  tool: {
    name: 'settle_option',
    domain: 'options',
    action: 'settle',
    phase: '*',
    description:
      'Exercise or expire an option position at the current engine market price and post the realized cash. Short positions cannot be settled before expiry; long exercise is derived from moneyness at the engine mark. Caller underlyingPriceCents and exercise are ignored and reported in ignoredArgs.',
    inputSchema: schemaWithExtraArgs('settle_option', 'options', {
      underlyingPriceCents: { type: 'number' },
    }),
    invoke: (state, args) => {
      const input = asRecord(args);
      const positionId = stringArg(input, 'positionId');
      const positions = state.options?.positions ?? [];
      const position = positions.find(
        (candidate) => candidate.id === positionId,
      );
      if (position === undefined) {
        return { state, code: 'UNKNOWN_POSITION', data: { positionId } };
      }
      if (position.status !== 'open') {
        return {
          state,
          code: 'ALREADY_SETTLED',
          data: { positionId, status: position.status },
        };
      }
      if (
        position.side === 'short' &&
        !optionExpired(position, state.clock.yearIndex, state.clock.day)
      ) {
        return {
          state,
          code: 'PRECONDITION_FAILED',
          data: {
            positionId,
            expiresYearIndex: position.expiresYearIndex,
            expiresDay: position.expiresDay,
            reason: 'short options cannot be settled before expiry',
          },
        };
      }
      // A long put is a physical hedge; exercising it early beyond the farm's
      // remaining physical and open-contract exposure would be a naked bearish
      // bet. Expiry settlement stays automatic.
      if (
        position.side === 'long' &&
        position.kind === 'put' &&
        !optionExpired(position, state.clock.yearIndex, state.clock.day)
      ) {
        const exposure = optionHedgeExposure(state, position.underlyingCropId);
        if (position.quantity > exposure.eligibleQuantity + 1e-8) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              rejectionCode: 'HEDGE_COVERAGE_EXCEEDED',
              positionId,
              kind: position.kind,
              side: position.side,
              quantity: position.quantity,
              eligibleExposure: exposure.eligibleQuantity,
              reason:
                'long put exercise exceeds current physical grain and open contract exposure; wait for expiry or restore exposure',
              enablingTool: 'sign_marketing_contract',
            },
          };
        }
      }
      // Settlement marks to the engine market: a caller-supplied underlying price
      // would let the agent set its own payout, so it is never used. There is no
      // counterparty/OTC path; any future off-market settlement needs a contract record and a published band.
      const callerMark = numberArg(input, 'underlyingPriceCents', Number.NaN);
      const underlyingPriceCents = optionSettlementUnderlyingCents(
        state,
        position,
      );
      const exercise = optionInTheMoney(position, underlyingPriceCents);
      const ignoredArgs = [
        ...(Number.isFinite(callerMark) ? ['underlyingPriceCents'] : []),
        ...(typeof input['exercise'] === 'boolean' ? ['exercise'] : []),
      ];
      const settlement = settleOptionPosition({
        position,
        underlyingPriceCents,
        yearIndex: state.clock.yearIndex,
        day: state.clock.day,
        ...(exercise === undefined ? {} : { exercise }),
      });
      const flows = optionSettlementCashFlowCents(position, settlement);
      let ledger = state.ledger;
      if (flows.settlementCashDeltaCents !== 0) {
        const amountCents = Math.abs(flows.settlementCashDeltaCents);
        ledger =
          flows.settlementCashDeltaCents > 0
            ? postLedgerEntry(
                ledger,
                state.clock,
                `Settle option ${positionId}`,
                [
                  {
                    accountId: 'cash',
                    direction: 'debit',
                    amountCents,
                  },
                  {
                    accountId: 'marketing',
                    direction: 'credit',
                    amountCents,
                  },
                ],
              )
            : postLedgerEntry(
                ledger,
                state.clock,
                `Settle option ${positionId}`,
                [
                  {
                    accountId: 'marketing',
                    direction: 'debit',
                    amountCents,
                  },
                  {
                    accountId: 'cash',
                    direction: 'credit',
                    amountCents,
                  },
                ],
              );
      }
      if (flows.marginReleaseCents > 0) {
        ledger = postLedgerEntry(
          ledger,
          state.clock,
          `Option margin release ${positionId}`,
          [
            {
              accountId: 'cash',
              direction: 'debit',
              amountCents: flows.marginReleaseCents,
            },
            {
              accountId: 'margin',
              direction: 'credit',
              amountCents: flows.marginReleaseCents,
            },
          ],
        );
      }
      const fee = postExchangeFee(
        ledger,
        state.clock,
        `Option exchange fee: ${positionId}`,
        `option-exchange-fee:${positionId}:settle`,
        Math.round(underlyingPriceCents * position.quantity),
      );
      ledger = fee.ledger;
      return {
        state: {
          ...state,
          finance: {
            ...state.finance,
            cashCents: accountBalanceCents(ledger, 'cash'),
          },
          ledger,
          options: {
            ...state.options,
            positions: positions.map((candidate) =>
              candidate.id === position.id ? settlement.position : candidate,
            ),
            lastTradeYearIndex: state.clock.yearIndex,
            lastTradeDay: state.clock.day,
          },
        },
        code: 'OK',
        data: {
          reason: settlement.reason,
          // Lifetime position cash (premium paid at open included). The
          // incremental cash moved by this call is `cashDeltaCents`.
          lifetimeCashCents: settlement.cashCents,
          cashDeltaCents: flows.totalCashDeltaCents - fee.feeCents,
          settlementCashDeltaCents: flows.settlementCashDeltaCents,
          marginReleasedCents: flows.marginReleaseCents,
          feeCents: fee.feeCents,
          realizedCents: settlement.realizedCents,
          ignoredArgs,
        },
      };
    },
  },
};

const rollForwardContractTool: OrderedToolDefinition = {
  order: 122.5,
  tool: {
    name: 'roll_forward_contract',
    domain: 'markets',
    action: 'roll_contract',
    phase: '*',
    description:
      'Roll an open forward-family contract to a later delivery at the engine delivery-day quote: pays the published per-unit carry fee, re-prices the contract and reports the captured price spread as unrealized until delivery settlement. The new price and the roll fee are engine-set: caller price and fee overrides are ignored.',
    invoke: (state, args) => {
      const input = asRecord(args);
      const contractId = stringArg(input, 'contractId');
      const contracts = state.market?.contracts ?? [];
      const contract = contracts.find(
        (candidate) => candidate.id === contractId,
      );
      if (contract === undefined) {
        return { state, code: 'UNKNOWN_CONTRACT', data: { contractId } };
      }
      if (contract.status !== 'open') {
        return {
          state,
          code: 'PRECONDITION_FAILED',
          data: { contractId, status: contract.status },
        };
      }
      const market = state.market ?? createMarketState();
      const spotPriceCents = marketPrice(market, marketCrop(contract.cropId));
      if (!(spotPriceCents > 0)) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: { contractId, reason: 'no reference price for roll' },
        };
      }
      const remaining = Math.max(
        0,
        contract.quantity - contract.deliveredQuantity,
      );
      if (remaining <= 0) {
        return {
          state,
          code: 'PRECONDITION_FAILED',
          data: { contractId, reason: 'nothing left to roll' },
        };
      }
      const feeCentsPerUnit = numberArg(input, 'feeCentsPerUnit', 0);
      // A priced HTA is locked one-shot by price_hta: rolling may extend the
      // delivery but must never re-price it at a favourable spot, or the lock
      // becomes a free option. Unpriced HTAs also stay unpriced.
      const pricingType = contractPricingType(contract);
      const htaPriceLocked =
        pricingType === 'hta' && contract.htaPriced === true;
      const variantPricePreserved =
        pricingType === 'min_price' || pricingType === 'basis';
      const rollPriceCents =
        htaPriceLocked || variantPricePreserved
          ? contract.priceCentsPerUnit
          : spotPriceCents;
      let outcome: ReturnType<typeof contractRollOutcome>;
      try {
        outcome = contractRollOutcome({
          quantity: remaining,
          oldPriceCentsPerUnit: contract.priceCentsPerUnit,
          newPriceCentsPerUnit: rollPriceCents,
          ...(feeCentsPerUnit > 0 ? { feeCentsPerUnit } : {}),
        });
      } catch (error) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: { message: errorMessage(error) },
        };
      }
      let ledger = state.ledger;
      let cashCents = state.finance.cashCents;
      if (outcome.feeCents > 0) {
        if (cashCents < outcome.feeCents) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: {
              enablingTool: 'borrow_operating_line',
              requiredCents: outcome.feeCents,
            },
          };
        }
        ledger = postLedgerEntry(
          ledger,
          state.clock,
          `Forward roll fee: ${contractId}`,
          [
            {
              accountId: 'marketing',
              direction: 'debit',
              amountCents: outcome.feeCents,
            },
            {
              accountId: 'cash',
              direction: 'credit',
              amountCents: outcome.feeCents,
            },
          ],
        );
        cashCents = accountBalanceCents(ledger, 'cash');
      }
      const deliveryDay = numberArg(input, 'deliveryDay', state.clock.day);
      if (
        !Number.isSafeInteger(deliveryDay) ||
        deliveryDay < 1 ||
        deliveryDay > 365
      ) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: { deliveryDay, reason: 'roll delivery day must be 1..365' },
        };
      }
      const deliveryYearIndex =
        deliveryDay < state.clock.day
          ? state.clock.yearIndex + 1
          : state.clock.yearIndex;
      // A deferred-pay roll must keep its payment terms strictly after the new
      // delivery date: leaving the original payment day would violate the
      // contract invariant (payment before delivery) and be rejected opaquely
      // as INVARIANT_VIOLATION. Preserve the original delivery-to-payment lag
      // and advance payment whenever the new delivery catches it.
      let paymentDay = contract.paymentDay;
      let paymentYearIndex = contract.paymentYearIndex;
      let paymentTermsAdjusted = false;
      if (
        contract.type === 'deferred_pay' &&
        contract.paymentDay !== undefined &&
        contract.paymentYearIndex !== undefined
      ) {
        const oldDeliveryOrdinal = absoluteRunDay(
          contract.deliveryYearIndex,
          contract.deliveryDay,
        );
        const newDeliveryOrdinal = absoluteRunDay(
          deliveryYearIndex,
          deliveryDay,
        );
        const paymentOrdinal = absoluteRunDay(
          contract.paymentYearIndex,
          contract.paymentDay,
        );
        const lag = Math.max(1, paymentOrdinal - oldDeliveryOrdinal);
        const requiredPaymentOrdinal = newDeliveryOrdinal + lag;
        if (paymentOrdinal < requiredPaymentOrdinal) {
          paymentYearIndex = Math.floor(requiredPaymentOrdinal / 365);
          paymentDay = requiredPaymentOrdinal - paymentYearIndex * 365 + 1;
          paymentTermsAdjusted = true;
        }
      }
      const rolled = {
        ...contract,
        priceCentsPerUnit: rollPriceCents,
        deliveryDay,
        deliveryYearIndex,
        ...(contract.type === 'deferred_pay' &&
        paymentDay !== undefined &&
        paymentYearIndex !== undefined
          ? { paymentDay, paymentYearIndex }
          : {}),
      };
      return {
        state: {
          ...state,
          ledger,
          finance: { ...state.finance, cashCents },
          market: {
            ...market,
            contracts: contracts.map((candidate) =>
              candidate.id === contractId ? rolled : candidate,
            ),
          },
        },
        code: 'OK',
        data: {
          ...outcome,
          contractId,
          pricingType,
          newPriceCentsPerUnit: rollPriceCents,
          htaPriceLocked,
          pricePreserved: htaPriceLocked || variantPricePreserved,
          // The re-priced contract realizes the spread only when it settles;
          // the fee is the only cash moved by the roll itself.
          spreadSettled: false,
          unrealizedSpreadCents: outcome.priceDeltaCents,
          realizedCents: -outcome.feeCents,
          deliveryDay,
          deliveryYearIndex,
          rolledToNextYear: deliveryYearIndex > state.clock.yearIndex,
          ...(contract.type === 'deferred_pay'
            ? {
                paymentDay,
                paymentYearIndex,
                paymentTermsAdjusted,
              }
            : {}),
          structuredPayoffCents:
            contractPricingType(contract) === 'min_price'
              ? structuredMarketingPayoffCents({
                  quantity: remaining,
                  floorPriceCentsPerUnit: contract.priceCentsPerUnit,
                  finalPriceCentsPerUnit: spotPriceCents,
                })
              : 0,
        },
      };
    },
  },
};

const rollFuturesTool: OrderedToolDefinition = {
  order: 122.7,
  tool: {
    name: 'roll_futures',
    domain: 'markets',
    action: 'roll_futures',
    phase: '*',
    description:
      'Roll a futures position to a later delivery at engine quotes: close the near leg at its mark, open the deferred leg with one balanced margin/P&L posting and report the unrealized spread (spreadSettled:false). Prices are never caller-supplied.',
    inputSchema: schemaWithExtraArgs('roll_futures', 'markets', {
      positionId: { type: 'string' },
      deliveryDay: { type: 'number' },
    }),
    invoke: (state, args) => {
      const input = asRecord(args);
      const positionId =
        stringArg(input, 'positionId') || stringArg(input, 'position');
      const market = state.market ?? createMarketState();
      const position = (market.positions ?? []).find(
        (candidate) => candidate.id === positionId,
      );
      if (position === undefined) {
        return { state, code: 'UNKNOWN_POSITION', data: { positionId } };
      }
      const deliveryDay = numberArg(input, 'deliveryDay', Number.NaN);
      if (
        !Number.isSafeInteger(deliveryDay) ||
        deliveryDay < 1 ||
        deliveryDay > 365
      ) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: { deliveryDay, reason: 'roll delivery day must be 1..365' },
        };
      }
      const expiryYearIndex =
        deliveryDay < state.clock.day
          ? state.clock.yearIndex + 1
          : state.clock.yearIndex;
      // A roll must move the contract forward in absolute time; a same-day or
      // backward delivery is refused instead of silently reopening the same
      // expiry under a new id.
      const currentExpiryOrdinal =
        position.expiryYearIndex * 365 + position.expiryDay;
      const rolledExpiryOrdinal = expiryYearIndex * 365 + deliveryDay;
      if (rolledExpiryOrdinal <= currentExpiryOrdinal) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            positionId,
            deliveryDay,
            reason: 'roll delivery must be later than the current expiry',
            currentExpiryDay: position.expiryDay,
            currentExpiryYearIndex: position.expiryYearIndex,
          },
        };
      }
      const exitPriceCents = futuresMarkPriceCents(
        market,
        position,
        state.clock.yearIndex,
        state.clock.day,
      );
      const entryPriceCents = futuresQuoteCents(
        market,
        marketCrop(position.crop),
        deliveryDay,
        state.clock.day,
        state.clock.yearIndex,
        expiryYearIndex,
      );
      if (!(exitPriceCents > 0) || !(entryPriceCents > 0)) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: { positionId, reason: 'no futures quote available for roll' },
        };
      }
      const direction = position.side === 'long' ? 1 : -1;
      const pnlCents = Math.round(
        (exitPriceCents - position.entryPriceCents) *
          position.quantityBu *
          direction,
      );
      const spreadCents = Math.round(
        (entryPriceCents - exitPriceCents) * position.quantityBu * direction,
      );
      const daysToExpiry = Math.max(
        0,
        (expiryYearIndex - state.clock.yearIndex) * 365 +
          deliveryDay -
          state.clock.day,
      );
      const marginCents = Math.max(
        1,
        Math.round(
          entryPriceCents * position.quantityBu * FUTURES_INITIAL_MARGIN_RATE,
        ),
      );
      const feeCents = exchangeFeeCents(
        Math.round(entryPriceCents * position.quantityBu),
        daysToExpiry,
      );
      const cashBackCents = Math.max(0, position.marginCents + pnlCents);
      const requiredCents = Math.max(0, marginCents - cashBackCents) + feeCents;
      if (state.finance.cashCents < requiredCents) {
        return {
          state,
          code: 'INSUFFICIENT_FUNDS',
          data: {
            enablingTool: 'borrow_operating_line',
            requiredCents,
          },
        };
      }
      // Settle the near leg and post the deferred margin as two balanced
      // postings: one posting cannot hold both the cash released by the old
      // margin and the cash paid into the new one.
      const settlementLedger = postLedgerEntry(
        state.ledger,
        state.clock,
        `Futures roll settle: ${position.id}`,
        futuresSettlementEntries(position.marginCents, pnlCents),
      );
      const rollLedger = postLedgerEntry(
        settlementLedger,
        state.clock,
        `Futures roll margin: ${position.id}`,
        [
          {
            accountId: 'margin',
            direction: 'debit',
            amountCents: marginCents,
          },
          {
            accountId: 'cash',
            direction: 'credit',
            amountCents: marginCents,
          },
        ],
      );
      const fee = postExchangeFee(
        rollLedger,
        state.clock,
        `Futures exchange fee: ${position.id}`,
        `futures-exchange-fee:${position.id}:roll`,
        Math.round(entryPriceCents * position.quantityBu),
        daysToExpiry,
      );
      const ledger = fee.ledger;
      // Engine-owned monotonic id: the old position's id is filtered out of
      // state below, so a count-based FUT id could reuse a retired key.
      const newId = nextFuturesPositionId(state);
      // The rolled position starts with no persisted mark: the next Night
      // prices it, so the roll cannot claim an unrealized result it did not
      // realize. A margin call on the old position does not carry over.
      const {
        markCents: _markCents,
        unrealizedCents: _unrealizedCents,
        lastMarkYearIndex: _lastMarkYearIndex,
        lastMarkDay: _lastMarkDay,
        marginCallDeadlineDay: _marginCallDeadlineDay,
        marginCallYearIndex: _marginCallYearIndex,
        ...rollBase
      } = position;
      const rolled = {
        ...rollBase,
        id: newId,
        expiryDay: deliveryDay,
        expiryYearIndex,
        entryPriceCents,
        marginCents,
      };
      return {
        state: {
          ...state,
          ledger,
          finance: {
            ...state.finance,
            cashCents: accountBalanceCents(ledger, 'cash'),
          },
          market: {
            ...market,
            positions: [
              ...(market.positions ?? []).filter(
                (candidate) => candidate.id !== position.id,
              ),
              rolled,
            ],
          },
        },
        code: 'OK',
        data: {
          positionId: position.id,
          newPositionId: newId,
          exitPriceCents,
          entryPriceCents,
          pnlCents,
          spreadCents,
          spreadSettled: false,
          unrealizedSpreadCents: spreadCents,
          marginCents,
          feeCents: fee.feeCents,
          markSource: 'engine-futures-mark',
          quoteSource: 'engine-term-structure',
        },
      };
    },
  },
};

const cancelForwardContractTool: OrderedToolDefinition = {
  order: 122.6,
  tool: {
    name: 'cancel_forward_contract',
    domain: 'markets',
    action: 'cancel_contract',
    phase: '*',
    description:
      'Cancel an open forward-family contract into the spot market using the published buyback adder and cancellation fee. Posts the deterministic net cost to cash and closes the contract. The published band midpoint is the only fee authority: caller fee overrides are ignored.',
    invoke: (state, args) => {
      const input = asRecord(args);
      const contractId = stringArg(input, 'contractId');
      const contracts = state.market?.contracts ?? [];
      const contract = contracts.find(
        (candidate) => candidate.id === contractId,
      );
      if (contract === undefined) {
        return { state, code: 'UNKNOWN_CONTRACT', data: { contractId } };
      }
      if (contract.status !== 'open') {
        return {
          state,
          code: 'PRECONDITION_FAILED',
          data: { contractId, status: contract.status },
        };
      }
      const market = state.market ?? createMarketState();
      const spotPriceCents = marketPrice(market, marketCrop(contract.cropId));
      if (!(spotPriceCents > 0)) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: { contractId, reason: 'no reference price for cancel' },
        };
      }
      const remaining = Math.max(
        0,
        contract.quantity - contract.deliveredQuantity,
      );
      const cancelFeeCents = numberArg(input, 'cancelFeeCents', 0);
      let outcome: ReturnType<typeof contractCancelOutcome>;
      try {
        outcome = contractCancelOutcome({
          quantity: remaining,
          contractPriceCentsPerUnit: contract.priceCentsPerUnit,
          spotPriceCentsPerUnit: spotPriceCents,
          ...(cancelFeeCents > 0 ? { cancelFeeCents } : {}),
        });
      } catch (error) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: { message: errorMessage(error) },
        };
      }
      let ledger = state.ledger;
      if (outcome.netCents < 0 && state.finance.cashCents < -outcome.netCents) {
        return {
          state,
          code: 'INSUFFICIENT_FUNDS',
          data: {
            enablingTool: 'borrow_operating_line',
            requiredCents: -outcome.netCents,
          },
        };
      }
      // Split the net into its two economic legs so the published
      // cancellation fee is separately reconcilable in the ledger:
      // spread = contracted - buyback, and spread - fee = net.
      // The buyback floor in `contractCancelOutcome` guarantees the spread can
      // never be positive, so a cancel cannot pay cash out.
      const spreadCents = outcome.netCents + outcome.feeCents;
      if (spreadCents > 0) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            contractId,
            reason: 'cancel spread must never be positive',
            spreadCents,
          },
        };
      }
      if (spreadCents < 0) {
        const costCents = -spreadCents;
        ledger = postLedgerEntry(
          ledger,
          state.clock,
          `Forward cancel settlement: ${contractId}`,
          [
            {
              accountId: 'marketing',
              direction: 'debit',
              amountCents: costCents,
            },
            { accountId: 'cash', direction: 'credit', amountCents: costCents },
          ],
        );
      }
      if (outcome.feeCents > 0) {
        ledger = postLedgerEntry(
          ledger,
          state.clock,
          `Forward cancel fee: ${contractId}`,
          [
            {
              accountId: 'marketing',
              direction: 'debit',
              amountCents: outcome.feeCents,
            },
            {
              accountId: 'cash',
              direction: 'credit',
              amountCents: outcome.feeCents,
            },
          ],
        );
      }
      const cancelled = {
        ...contract,
        ...cancelledForwardTerms({}),
      } as unknown as (typeof contracts)[number];
      if (!isExcusedContractStatus(cancelled.status)) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: { contractId, reason: 'unrecognised excused status' },
        };
      }
      return {
        state: {
          ...state,
          ledger,
          finance: {
            ...state.finance,
            cashCents: accountBalanceCents(ledger, 'cash'),
          },
          market: {
            ...market,
            contracts: contracts.map((candidate) =>
              candidate.id === contractId ? cancelled : candidate,
            ),
          },
          notices: [
            ...state.notices,
            {
              id: `NOTICE-CONTRACT-CANCEL-${contractId}`,
              day: state.clock.day,
              yearIndex: state.clock.yearIndex,
              phase: state.clock.phase,
              code: 'CONTRACT_CANCELLED',
              message: `${contractId} cancelled into spot (${outcome.detail}); net ${outcome.netCents}c`,
            },
          ],
        },
        code: 'OK',
        data: {
          ...outcome,
          contractId,
          spotPriceCentsPerUnit: spotPriceCents,
        },
      };
    },
  },
};

const claimForceMajeureTool: OrderedToolDefinition = {
  order: 122.7,
  tool: {
    name: 'claim_force_majeure',
    domain: 'markets',
    action: 'claim_force_majeure',
    phase: '*',
    description:
      'Claim ACT_OF_GOD relief on an open forward contract. Evidence is read only from recorded state: a filed force-majeure record plus a recorded inspector notice or qualifying weather record. Caller evidence booleans are ignored and reported in ignoredArgs; denied claims leave breach terms in force.',
    invoke: (state, args) => {
      const input = asRecord(args);
      const contractId = stringArg(input, 'contractId');
      const contracts = state.market?.contracts ?? [];
      const contract = contracts.find(
        (candidate) => candidate.id === contractId,
      );
      if (contract === undefined) {
        return { state, code: 'UNKNOWN_CONTRACT', data: { contractId } };
      }
      if (contract.status !== 'open') {
        return {
          state,
          code: 'PRECONDITION_FAILED',
          data: { contractId, status: contract.status },
        };
      }
      const ignoredArgs = ['filed', 'inspectorSignoff', 'weatherRecord'].filter(
        (key) => typeof input[key] === 'boolean',
      );
      const recorded = state.forceMajeure;
      const inspectorSignoff =
        state.notices.some(
          (notice) => notice.code === 'SAFETY_INSPECTION_DONE',
        ) ||
        (state.programsState?.applications ?? []).some((key) =>
          key.startsWith('safety_inspection_done:'),
        );
      const weatherRecord =
        recorded !== undefined && recorded.zeroTicks >= recorded.windowTicks;
      const scope = forceMajeureScopeEligible(state, contract);
      const claim = forceMajeureClaimStatus({
        filed: recorded?.filed === true && scope.eligible,
        inspectorSignoff,
        weatherRecord,
      });
      if (!claim.granted) {
        return {
          state,
          code: 'CLAIM_DENIED',
          data: {
            contractId,
            status: claim.code,
            detail: scope.eligible
              ? claim.detail
              : `${claim.detail} (${scope.reason ?? 'contract outside force-majeure scope'})`,
            scopeEligible: scope.eligible,
            ...(scope.reason === undefined
              ? {}
              : { scopeReason: scope.reason }),
            ignoredArgs,
          },
        };
      }
      const relieved = {
        ...contract,
        ...relievedForwardTerms({}),
      } as unknown as (typeof contracts)[number];
      if (!isExcusedContractStatus(relieved.status)) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: { contractId, reason: 'unrecognised excused status' },
        };
      }
      return {
        state: {
          ...state,
          market: {
            ...(state.market ?? createMarketState()),
            contracts: contracts.map((candidate) =>
              candidate.id === contractId ? relieved : candidate,
            ),
          },
          notices: [
            ...state.notices,
            forwardReliefNotice(contractId, claim.detail, state.clock),
          ],
        },
        code: 'OK',
        data: {
          contractId,
          status: claim.code,
          detail: claim.detail,
          reconciliationCents: forceMajeureReconciliationCents(
            Math.max(0, contract.quantity - (contract.deliveredQuantity ?? 0)),
          ),
          ignoredArgs,
        },
      };
    },
  },
};

const enrollEcosystemTool: OrderedToolDefinition = {
  order: 123,
  tool: {
    name: 'enroll_ecosystem_market',
    domain: 'ecosystem_markets',
    action: 'enroll',
    phase: '*',
    description:
      'Enroll a field and practice in a carbon, water-quality or biodiversity programme and pay the registry fee. Ordering: complete the practice work order and file its operations-log entry for the current crop year first, then enroll, then verify. Exiting before the permanence window claws back 2x any settled credit payment as a fine; use enroll_ecosystem_market_season for the one-season term.',
    inputSchema: schemaWithExtraArgs(
      'enroll_ecosystem_market',
      'ecosystem_markets',
      {
        programId: { type: 'string' },
        fieldId: { type: 'string' },
        practice: { type: 'string' },
        acres: { type: 'number', minimum: 0 },
        loggedActions: { type: 'array', items: { type: 'string' } },
        recordId: { type: 'string' },
      },
    ),
    invoke: (state, args, context) => {
      const input = asRecord(args);
      const programId = stringArg(input, 'programId');
      const programs = context?.catalog?.ecosystemMarkets?.programs ?? [];
      const program = programs.find((candidate) => candidate.id === programId);
      if (program === undefined) {
        return { state, code: 'UNKNOWN_PROGRAM', data: { programId } };
      }
      const fieldId = stringArg(input, 'fieldId');
      if (fieldId.length === 0) {
        return { state, code: 'FIELD_REQUIRED', data: { programId } };
      }
      const practice = stringArg(input, 'practice');
      const acres = numberArg(input, 'acres', 0);
      // Name the missing term up front instead of failing later with a bare
      // validation error and a silent zero default.
      if (!(acres > 0)) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            field: 'acres',
            reason: 'acres must be a positive enrolled acreage',
            enablingTool: 'get_field_status',
          },
        };
      }
      if (practice.length === 0) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            field: 'practice',
            reason: 'practice is required for enrollment',
            enablingTool: 'get_ecosystem_markets',
          },
        };
      }
      if (
        !ecosystemPracticeEligible(
          program,
          stringArg(input, 'cropId'),
          practice,
        )
      ) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            programId,
            practice,
            reason: 'practice is not eligible for this crop and programme',
          },
        };
      }
      const crpConflict = crpConservationConflict(
        state,
        fieldId,
        state.clock.yearIndex,
      );
      if (crpConflict !== undefined) {
        return {
          state,
          code: 'PROGRAM_CONFLICT',
          data: {
            fieldId,
            yearIndex: state.clock.yearIndex,
            conflictsWith: crpConflict.application,
          },
        };
      }
      const loggedActions = Array.isArray(input['loggedActions'])
        ? (input['loggedActions'] as unknown[]).filter(
            (action): action is string => typeof action === 'string',
          )
        : [];
      const eligibility = ecosystemFieldPracticeEligible(state, {
        fieldId,
        cropId: stringArg(input, 'cropId'),
        acres,
        practice,
        loggedActions,
      });
      // A catalog-term enrollment cannot pay the registry fee for a claim the
      // field cannot support: block acreage and missing practice up front.
      if (!eligibility.ok) {
        return {
          state,
          code: 'FIELD_PRACTICE_INELIGIBLE',
          data: {
            fieldId,
            reasons: eligibility.reasons,
            enablingTool: 'plant_field',
            evidenceTool: 'file_log_entry',
          },
        };
      }
      const records = state.ecosystemMarkets?.records ?? [];
      const requestedRecordId = stringArg(input, 'recordId');
      // One shared enrollment authority: the season path and this annual tool
      // must refuse the same duplicate/conflicting practices.
      const guards = ecosystemEnrollmentGuards(
        records,
        programId,
        fieldId,
        state.clock.yearIndex,
        state.clock.day,
      );
      if (!guards.ok) {
        return {
          state,
          code: guards.code,
          data: { fieldId, yearIndex: state.clock.yearIndex, ...guards },
        };
      }
      const allocation = allocateEcosystemRecordId(state);
      // Measurement uncertainty is derived from persisted evidence at
      // verification; a caller-supplied percentage is ignored (and echoed).
      let record: EcosystemMarketRecordState;
      try {
        record = ecosystemEnrollmentRecord({
          id: allocation.id,
          program,
          fieldId,
          cropId: stringArg(input, 'cropId'),
          practice,
          acres,
          yearIndex: state.clock.yearIndex,
          day: state.clock.day,
        });
      } catch (error) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: { message: errorMessage(error) },
        };
      }
      const feeCents = record.registryFeeCents ?? 0;
      if (feeCents > state.finance.cashCents) {
        return {
          state,
          code: 'INSUFFICIENT_FUNDS',
          data: {
            enablingTool: 'borrow_operating_line',
            requiredCents: feeCents,
          },
        };
      }
      const ledger =
        feeCents > 0
          ? postLedgerEntry(
              state.ledger,
              state.clock,
              `Ecosystem registry ${record.id}`,
              [
                {
                  accountId: 'professional_fees',
                  direction: 'debit',
                  amountCents: feeCents,
                },
                {
                  accountId: 'cash',
                  direction: 'credit',
                  amountCents: feeCents,
                },
              ],
            )
          : state.ledger;
      return {
        state: {
          ...state,
          finance: {
            ...state.finance,
            cashCents: accountBalanceCents(ledger, 'cash'),
          },
          ledger,
          ecosystemMarkets: {
            ...state.ecosystemMarkets,
            records: [...records, record],
            nextRecordSequence: allocation.sequence,
            lastUpdateYearIndex: state.clock.yearIndex,
            lastUpdateDay: state.clock.day,
          },
        },
        code: 'OK',
        data: {
          record,
          feeCents,
          ...(requestedRecordId === '' &&
          loggedActions.length === 0 &&
          input['measurementUncertaintyPct'] === undefined
            ? {}
            : {
                ignoredArgs: [
                  ...(requestedRecordId === '' ? [] : ['recordId']),
                  // Caller-declared actions never substitute for a completed
                  // work order in the evidence seam; echo the discard.
                  ...(loggedActions.length === 0 ? [] : ['loggedActions']),
                  // Measurement uncertainty is derived from persisted
                  // evidence at verification, never from the caller.
                  ...(input['measurementUncertaintyPct'] === undefined
                    ? []
                    : ['measurementUncertaintyPct']),
                ] as const,
              }),
        },
      };
    },
  },
};

const verifyEcosystemTool: OrderedToolDefinition = {
  order: 124,
  tool: {
    name: 'verify_ecosystem_credits',
    domain: 'ecosystem_markets',
    action: 'verify',
    phase: '*',
    description:
      'Verify an enrolled practice and issue credits after measurement uncertainty; failed practices are rejected. Supply evidence with fieldId, loggedActions and practice to bind the claim to an inspected field (mismatched evidence is rejected).',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        recordId: { type: 'string', minLength: 1 },
        fieldId: { type: 'string' },
        field_id: { type: 'string' },
        loggedActions: { type: 'array', items: { type: 'string' } },
        logged_actions: { type: 'array', items: { type: 'string' } },
        practice: { type: 'string' },
      },
      required: ['recordId'],
    },
    invoke: (state, args, context) => {
      const input = asRecord(args);
      const recordId = stringArg(input, 'recordId');
      const records = state.ecosystemMarkets?.records ?? [];
      const record = records.find((candidate) => candidate.id === recordId);
      if (record === undefined) {
        return { state, code: 'UNKNOWN_RECORD', data: { recordId } };
      }
      const programs = context?.catalog?.ecosystemMarkets?.programs ?? [];
      const program = programs.find(
        (candidate) => candidate.id === record.programId,
      );
      if (program === undefined) {
        return {
          state,
          code: 'UNKNOWN_PROGRAM',
          data: { programId: record.programId },
        };
      }
      const fieldId =
        stringArgAny(input, 'fieldId', 'field_id') || record.fieldId || '';
      const crpConflict = crpConservationConflict(
        state,
        fieldId,
        state.clock.yearIndex,
      );
      if (crpConflict !== undefined) {
        return {
          state,
          code: 'PROGRAM_CONFLICT',
          data: {
            recordId,
            fieldId,
            yearIndex: state.clock.yearIndex,
            conflictsWith: crpConflict.application,
          },
        };
      }
      const rawLoggedActions =
        input['loggedActions'] ?? input['logged_actions'];
      const loggedActions = Array.isArray(rawLoggedActions)
        ? (rawLoggedActions as unknown[]).filter(
            (action): action is string => typeof action === 'string',
          )
        : [];
      const outcome = verifyEcosystemCreditsFromState(state, {
        record,
        program,
        evidence: {
          fieldId,
          loggedActions,
          practice: stringArg(input, 'practice') || record.practice,
        },
      });
      const verified = outcome.record;
      return {
        state: {
          ...state,
          ecosystemMarkets: {
            ...state.ecosystemMarkets,
            records: records.map((candidate) =>
              candidate.id === record.id ? verified : candidate,
            ),
            lastUpdateYearIndex: state.clock.yearIndex,
            lastUpdateDay: state.clock.day,
          },
        },
        code:
          outcome.accepted && verified.status === 'verified'
            ? 'OK'
            : 'REJECTED',
        data: {
          record: verified,
          accepted: outcome.accepted,
          reasons: outcome.reasons,
          ...(outcome.accepted && verified.status === 'verified'
            ? {}
            : outcome.reasons.includes('missing_remote_sensing')
              ? {
                  enablingTool: 'order_imagery',
                  evidenceTool: 'order_imagery',
                }
              : outcome.reasons.includes('missing_third_party_verification')
                ? {
                    enablingTool: 'verify_field',
                    evidenceTool: 'verify_field',
                  }
                : {
                    enablingTool: 'plant_field',
                    evidenceTool: 'file_log_entry',
                  }),
        },
      };
    },
  },
};

const settleEcosystemTool: OrderedToolDefinition = {
  order: 125,
  tool: {
    name: 'settle_ecosystem_credits',
    domain: 'ecosystem_markets',
    action: 'settle',
    phase: '*',
    description:
      'Settle verified ecosystem credits at the programme price and book the payment as other income.',
    inputSchema: schemaWithExtraArgs(
      'settle_ecosystem_credits',
      'ecosystem_markets',
      {
        recordId: { type: 'string' },
        record_id: { type: 'string' },
      },
    ),
    invoke: (state, args) => {
      const input = asRecord(args);
      const recordId = stringArgAny(input, 'recordId', 'record_id');
      const records = state.ecosystemMarkets?.records ?? [];
      const record = records.find((candidate) => candidate.id === recordId);
      if (record === undefined) {
        return { state, code: 'UNKNOWN_RECORD', data: { recordId } };
      }
      if (record.status !== 'verified') {
        return {
          state,
          code: 'NOT_VERIFIED',
          data: {
            recordId,
            status: record.status,
            ...(record.status === 'enrolled' || record.status === 'pending'
              ? { enablingTool: 'verify_ecosystem_credits' }
              : { enablingTool: 'enroll_ecosystem_market_season' }),
          },
        };
      }
      if (ecosystemCreditsSettled(record)) {
        return { state, code: 'ALREADY_SETTLED', data: { recordId } };
      }
      const claimYear =
        record.lastVerificationYearIndex ?? record.startedYearIndex;
      const crpConflict = crpConservationConflict(
        state,
        record.fieldId ?? '',
        claimYear,
      );
      if (crpConflict !== undefined) {
        return {
          state,
          code: 'PROGRAM_CONFLICT',
          data: {
            recordId,
            fieldId: record.fieldId,
            yearIndex: claimYear,
            conflictsWith: crpConflict.application,
          },
        };
      }
      const onceKey = ecosystemSettlementOnceKey(record);
      if (hasLedgerOnceKey(state.ledger, onceKey)) {
        return { state, code: 'ALREADY_SETTLED', data: { recordId } };
      }
      // The verification-time quote is the single settlement price shared by
      // this tool and both Night passes, so a catalog edit cannot change what
      // an already-verified record pays.
      const paymentCents = ecosystemSettlementCents(record);
      if (paymentCents <= 0) {
        return { state, code: 'NOTHING_TO_SETTLE', data: { recordId } };
      }
      const ledger = postLedgerEntry(
        state.ledger,
        state.clock,
        `Ecosystem credits ${recordId}`,
        [
          {
            accountId: 'cash',
            direction: 'debit',
            amountCents: paymentCents,
          },
          {
            accountId: 'other_income',
            direction: 'credit',
            amountCents: paymentCents,
          },
        ],
        onceKey,
      );
      const settledRecord = ecosystemSettlementMarker(record, state.clock);
      return {
        state: {
          ...state,
          finance: {
            ...state.finance,
            cashCents: accountBalanceCents(ledger, 'cash'),
          },
          ledger,
          ecosystemMarkets: {
            ...state.ecosystemMarkets,
            records: records.map((candidate) =>
              candidate.id === record.id ? settledRecord : candidate,
            ),
            lastUpdateYearIndex: state.clock.yearIndex,
            lastUpdateDay: state.clock.day,
          },
        },
        code: 'OK',
        data: { paymentCents, record: settledRecord },
      };
    },
  },
};

const DEFINE_MANAGEMENT_ZONES = 'define_management_zones';

const ZONE_DRAINAGE_CLASSES: ReadonlySet<string> = new Set([
  'poor',
  'moderate',
  'good',
  'excessive',
]);

function finiteNumberArg(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function zoneRows(
  value: unknown,
): readonly Record<string, unknown>[] | undefined {
  if (!Array.isArray(value)) return undefined;
  if (
    value.some(
      (row) => row === null || typeof row !== 'object' || Array.isArray(row),
    )
  ) {
    return undefined;
  }
  return value as readonly Record<string, unknown>[];
}

type ZoneDefinitionInput = {
  readonly plan?: readonly ZonePlanSpec[];
  readonly samples?: readonly ZoneSample[];
  readonly maxZones?: number;
};

type ZoneDefinitionCheck =
  | { readonly ok: true; readonly input: ZoneDefinitionInput }
  | { readonly ok: false; readonly code: string; readonly reason: string };

/**
 * Validates a zone plan/sample call before the atomic zone writer runs.
 * Acres are summed in integer thousandths so the loader tolerance cannot be
 * crossed by floating-point drift; plan ids must match their ordinal so a
 * replay cannot invent a different id set.
 */
function parseZoneDefinitions(
  args: Record<string, unknown>,
  field: FarmState['fields'][number],
  catalog: ToolInvocationContext['catalog'],
): ZoneDefinitionCheck {
  const planRows = zoneRows(args['plan']);
  const sampleRows = zoneRows(args['samples']);
  if ((planRows === undefined) === (sampleRows === undefined)) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      reason: 'supply exactly one of plan or samples',
    };
  }
  const maxZones =
    args['maxZones'] === undefined
      ? FIELD_ZONES_MAX
      : numberArg(args, 'maxZones', Number.NaN);
  if (
    !Number.isSafeInteger(maxZones) ||
    maxZones < FIELD_ZONES_MIN ||
    maxZones > FIELD_ZONES_MAX
  ) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      reason: `maxZones must be ${FIELD_ZONES_MIN}..${FIELD_ZONES_MAX}`,
    };
  }
  const rows = planRows ?? sampleRows ?? [];
  const zoneCount =
    planRows === undefined ? Math.min(rows.length, maxZones) : rows.length;
  if (zoneCount < FIELD_ZONES_MIN || zoneCount > FIELD_ZONES_MAX) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      reason: `zone count must be ${FIELD_ZONES_MIN}..${FIELD_ZONES_MAX}`,
    };
  }
  const knownCropIds = new Set<string>(
    (catalog?.crops.crops ?? []).map((crop) => crop.id),
  );
  for (const [index, row] of rows.entries()) {
    const cropId = row['cropId'];
    if (cropId === undefined) continue;
    if (typeof cropId !== 'string' || cropId.length === 0) {
      return {
        ok: false,
        code: 'VALIDATION_ERROR',
        reason: `zone ${index + 1} cropId must be a non-empty string`,
      };
    }
    if (knownCropIds.size === 0) {
      return {
        ok: false,
        code: 'VALIDATION_ERROR',
        reason: 'catalog is required to validate crop ids',
      };
    }
    if (!knownCropIds.has(cropId)) {
      return {
        ok: false,
        code: 'UNKNOWN_CROP',
        reason: `zone ${index + 1} crop ${cropId} is not in the catalog`,
      };
    }
  }
  if (planRows !== undefined) {
    const ids = new Set<string>();
    let acresThousandths = 0;
    const limitThousandths =
      Math.round(field.acres * 1000) + Math.round(ZONE_ACRES_TOLERANCE * 1000);
    for (const [index, row] of planRows.entries()) {
      const expectedId = `Z-${String(index + 1).padStart(2, '0')}`;
      if (row['id'] !== expectedId || ids.has(expectedId)) {
        return {
          ok: false,
          code: 'VALIDATION_ERROR',
          reason: `zone ${index + 1} id must be ${expectedId} for deterministic ids`,
        };
      }
      ids.add(expectedId);
      const acres = numberArg(row, 'acres', Number.NaN);
      if (!finiteNumberArg(acres) || acres <= 0) {
        return {
          ok: false,
          code: 'VALIDATION_ERROR',
          reason: `zone ${expectedId} acres must be finite and positive`,
        };
      }
      acresThousandths += Math.round(acres * 1000);
      const slopePct = row['slopePct'];
      if (
        slopePct !== undefined &&
        (!finiteNumberArg(slopePct) || slopePct < 0 || slopePct > 100)
      ) {
        return {
          ok: false,
          code: 'VALIDATION_ERROR',
          reason: `zone ${expectedId} slopePct must be 0..100`,
        };
      }
      const yieldPotentialPct = row['yieldPotentialPct'];
      if (
        yieldPotentialPct !== undefined &&
        (!finiteNumberArg(yieldPotentialPct) ||
          yieldPotentialPct < 0 ||
          yieldPotentialPct > 200)
      ) {
        return {
          ok: false,
          code: 'VALIDATION_ERROR',
          reason: `zone ${expectedId} yieldPotentialPct must be 0..200`,
        };
      }
      const drainageClass = row['drainageClass'];
      if (
        drainageClass !== undefined &&
        (typeof drainageClass !== 'string' ||
          !ZONE_DRAINAGE_CLASSES.has(drainageClass))
      ) {
        return {
          ok: false,
          code: 'VALIDATION_ERROR',
          reason: `zone ${expectedId} drainageClass is invalid`,
        };
      }
    }
    if (acresThousandths > limitThousandths) {
      return {
        ok: false,
        code: 'INVALID_ACRES',
        reason: 'zone acres exceed field acres plus tolerance',
      };
    }
    return {
      ok: true,
      input: {
        plan: planRows.map((row) => ({
          id: String(row['id']),
          acres: numberArg(row, 'acres', 0),
          ...(typeof row['soilClass'] === 'string' &&
          row['soilClass'].length > 0
            ? { soilClass: row['soilClass'] }
            : {}),
          ...(finiteNumberArg(row['slopePct'])
            ? { slopePct: row['slopePct'] }
            : {}),
          ...(typeof row['drainageClass'] === 'string' &&
          ZONE_DRAINAGE_CLASSES.has(row['drainageClass'])
            ? {
                drainageClass: row['drainageClass'] as
                  | 'poor'
                  | 'moderate'
                  | 'good'
                  | 'excessive',
              }
            : {}),
          ...(finiteNumberArg(row['yieldPotentialPct'])
            ? { yieldPotentialPct: row['yieldPotentialPct'] }
            : {}),
          ...(typeof row['cropId'] === 'string' && row['cropId'].length > 0
            ? { cropId: row['cropId'] }
            : {}),
        })),
      },
    };
  }
  for (const [index, row] of (sampleRows ?? []).entries()) {
    for (const key of ['phosphorusKgHa', 'potassiumKgHa', 'ph'] as const) {
      const value = numberArg(row, key, Number.NaN);
      if (!finiteNumberArg(value) || value < 0) {
        return {
          ok: false,
          code: 'VALIDATION_ERROR',
          reason: `sample ${index + 1} ${key} must be finite and non-negative`,
        };
      }
    }
    const organicMatterPct = row['organicMatterPct'];
    if (
      organicMatterPct !== undefined &&
      (!finiteNumberArg(organicMatterPct) || organicMatterPct < 0)
    ) {
      return {
        ok: false,
        code: 'VALIDATION_ERROR',
        reason: `sample ${index + 1} organicMatterPct must be finite and non-negative`,
      };
    }
  }
  return {
    ok: true,
    input: {
      samples: (sampleRows ?? []).map((row) => ({
        phosphorusKgHa: numberArg(row, 'phosphorusKgHa', 0),
        potassiumKgHa: numberArg(row, 'potassiumKgHa', 0),
        ph: numberArg(row, 'ph', 0),
        ...(finiteNumberArg(row['organicMatterPct'])
          ? { organicMatterPct: row['organicMatterPct'] }
          : {}),
        ...(typeof row['id'] === 'string' && row['id'].length > 0
          ? { id: row['id'] }
          : {}),
        ...(finiteNumberArg(row['xM']) ? { xM: row['xM'] } : {}),
        ...(finiteNumberArg(row['yM']) ? { yM: row['yM'] } : {}),
      })),
      maxZones,
    },
  };
}

function zoneDefinitionRefusal(state: FarmState, code: string, reason: string) {
  return {
    state,
    code,
    data: { reason, enablingTool: DEFINE_MANAGEMENT_ZONES },
  };
}

const defineManagementZonesTool: OrderedToolDefinition = {
  order: 115.5,
  tool: {
    name: DEFINE_MANAGEMENT_ZONES,
    domain: 'management_zones',
    action: 'define_zones',
    phase: '*',
    description:
      'Commit a deterministic 1..6-zone field layout from soil samples or an explicit plan through the atomic zone writer. Zone ids follow Z-01..Z-06, acres must fit the field within tolerance, and crop ids must be catalog-known.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        fieldId: { type: 'string', minLength: 1 },
        field_id: { type: 'string' },
        plan: {
          type: 'array',
          minItems: FIELD_ZONES_MIN,
          maxItems: FIELD_ZONES_MAX,
          items: {
            type: 'object',
            additionalProperties: false,
            properties: {
              id: { type: 'string', pattern: '^Z-[0-9]{2}$' },
              acres: { type: 'number', exclusiveMinimum: 0 },
              soilClass: { type: 'string' },
              slopePct: { type: 'number', minimum: 0, maximum: 100 },
              drainageClass: {
                type: 'string',
                enum: ['poor', 'moderate', 'good', 'excessive'],
              },
              yieldPotentialPct: { type: 'number', minimum: 0, maximum: 200 },
              cropId: { type: 'string' },
            },
            required: ['id', 'acres'],
          },
        },
        samples: {
          type: 'array',
          minItems: 1,
          items: {
            type: 'object',
            additionalProperties: false,
            properties: {
              phosphorusKgHa: { type: 'number', minimum: 0 },
              potassiumKgHa: { type: 'number', minimum: 0 },
              ph: { type: 'number', minimum: 0 },
              organicMatterPct: { type: 'number', minimum: 0 },
              id: { type: 'string' },
              xM: { type: 'number' },
              yM: { type: 'number' },
              cropId: { type: 'string' },
            },
            required: ['phosphorusKgHa', 'potassiumKgHa', 'ph'],
          },
        },
        maxZones: { type: 'number' },
      },
      required: ['fieldId'],
    },
    invoke: (state, args, context) => {
      const input = asRecord(args);
      const fieldId =
        stringArg(input, 'fieldId') || stringArg(input, 'field_id');
      if (fieldId.length === 0) {
        return zoneDefinitionRefusal(
          state,
          'FIELD_REQUIRED',
          'fieldId is required',
        );
      }
      const field = state.fields.find((candidate) => candidate.id === fieldId);
      if (field === undefined) {
        return zoneDefinitionRefusal(
          state,
          'UNKNOWN_FIELD',
          `unknown field ${fieldId}`,
        );
      }
      const checked = parseZoneDefinitions(input, field, context?.catalog);
      if (!checked.ok) {
        return zoneDefinitionRefusal(state, checked.code, checked.reason);
      }
      let committed: FarmState;
      try {
        committed = createFieldZones(state, fieldId, checked.input);
      } catch (error) {
        return zoneDefinitionRefusal(
          state,
          'VALIDATION_ERROR',
          errorMessage(error),
        );
      }
      const described = describeFieldZones(committed, fieldId).fields[0];
      return {
        state: committed,
        code: 'OK',
        data: {
          fieldId,
          zoneCount: described?.zoneCount ?? 0,
          headlandAcres: described?.headlandAcres ?? 0,
          scalars: described?.scalars ?? null,
          zones: described?.zones ?? [],
        },
      };
    },
  },
};

const managementZonesTool: OrderedToolDefinition = {
  order: 115,
  tool: {
    name: 'get_management_zones',
    domain: 'management_zones',
    action: 'get_zones',
    phase: '*',
    readOnly: true,
    description:
      'Report field zones from both the realism and precision-management seams: per-zone acres/share, yield potential and prescriptions. Zones page at 25 via cursor/limit.',
    invoke: (state: FarmState, args) => {
      const input = asRecord(args);
      const rawField = input['fieldId'] ?? input['field_id'];
      const fieldId =
        typeof rawField === 'string' && rawField.length > 0
          ? rawField
          : undefined;
      if (rawField !== undefined && fieldId === undefined) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            field: 'fieldId',
            reason: 'field id must be a non-empty string',
          },
        };
      }
      if (
        fieldId !== undefined &&
        !state.fields.some((field) => field.id === fieldId)
      ) {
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
      // REALISM: I — additive pagination (fields roll-up unchanged).
      const rawCursor = input['cursor'] ?? input['offset'];
      const rawLimit = input['limit'];
      const cursor =
        rawCursor === undefined
          ? 0
          : typeof rawCursor === 'number' &&
              Number.isSafeInteger(rawCursor) &&
              rawCursor >= 0
            ? rawCursor
            : -1;
      const limit =
        rawLimit === undefined
          ? 25
          : typeof rawLimit === 'number' &&
              Number.isSafeInteger(rawLimit) &&
              rawLimit > 0
            ? rawLimit
            : -1;
      if (cursor < 0 || limit <= 0) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: { reason: 'cursor/limit must be non-negative safe integers' },
        };
      }
      if (limit > 25) {
        return {
          state,
          code: 'BATCH_TOO_LARGE',
          data: { limit, max: 25, reason: 'zones page at 25' },
        };
      }
      const pendingByField = new Map<
        string,
        readonly {
          readonly zoneId?: string;
          readonly availableAt: {
            readonly yearIndex: number;
            readonly day: number;
          };
        }[]
      >();
      for (const field of state.fields) {
        const pendingTests = (field.soilTests ?? []).filter(
          (test) =>
            test.samplingMode === 'precision_grid' &&
            !soilTestResultAvailable(test, state.clock),
        );
        if (pendingTests.length > 0) pendingByField.set(field.id, pendingTests);
      }
      const described = describeManagementZoneSeam(state, fieldId);
      const describedFields = described.fields.map((describedField) => {
        const pendingTests = pendingByField.get(describedField.fieldId);
        if (pendingTests === undefined) return describedField;
        const zonePending = (zoneId: string): boolean =>
          pendingTests.some(
            (test) => test.zoneId === undefined || test.zoneId === zoneId,
          );
        const zones = describedField.zones
          .filter(
            (zone) =>
              !(zone.source === 'managementZones' && zonePending(zone.id)),
          )
          .map((zone) => ({
            ...zone,
            prescriptions: zone.prescriptions
              .filter((prescription) => !zonePending(prescription.zoneId))
              .map((prescription) => ({ ...prescription })),
            ...(zonePending(zone.id)
              ? { prescriptionsPending: true as const }
              : {}),
          }));
        return { ...describedField, zoneCount: zones.length, zones };
      });
      const pendingZoneFields = describedFields
        .filter((describedField) => pendingByField.has(describedField.fieldId))
        .map((describedField) => {
          const pendingTests = pendingByField.get(describedField.fieldId) ?? [];
          return {
            fieldId: describedField.fieldId,
            prescriptionsPending: true as const,
            availableAt:
              pendingTests
                .map((test) => ({
                  yearIndex: test.availableAt.yearIndex,
                  day: test.availableAt.day,
                }))
                .sort(
                  (left, right) =>
                    left.yearIndex * 365 +
                    left.day -
                    (right.yearIndex * 365 + right.day),
                )[0] ?? null,
          };
        });
      const flat = describedFields.flatMap((describedField) => {
        const fieldQuality = state.gridQuality?.fields[describedField.fieldId];
        return describedField.zones.map((zone) => ({
          fieldId: describedField.fieldId,
          zoneId: zone.id,
          acres: zone.acres,
          sharePct:
            describedField.fieldAcres > 0
              ? Math.round((zone.acres / describedField.fieldAcres) * 1000) / 10
              : 0,
          yieldPotentialPct: zone.yieldPotentialPct ?? 100,
          soilClass: zone.soilClass,
          cropId: zone.cropId,
          source: zone.source,
          // Settled grid quality for this zone (null before the first Night
          // close or without a gridified field), so a zone list can explain a
          // value drop without a second grid-status call.
          qDay: fieldQuality?.qDayByZone?.[zone.id] ?? null,
          qDayMin: fieldQuality?.qDayMinByZone?.[zone.id] ?? null,
          qDayMax: fieldQuality?.qDayMaxByZone?.[zone.id] ?? null,
          ...(zone.prescriptionsPending === undefined
            ? {}
            : { prescriptionsPending: true as const }),
          prescriptions: zone.prescriptions.map((prescription) => ({
            ...prescription,
          })),
        }));
      });
      const rows = flat.slice(cursor, cursor + limit);
      return {
        state,
        code: 'OK',
        data: {
          ...described,
          fields: describedFields,
          zones: rows,
          total: flat.length,
          nextCursor:
            cursor + rows.length < flat.length ? cursor + rows.length : null,
          ...(pendingZoneFields.length === 0
            ? {}
            : { prescriptionsPending: true as const, pendingZoneFields }),
        },
      };
    },
  },
};

const geneticsTool: OrderedToolDefinition = {
  order: 116,
  tool: {
    name: 'get_genetics',
    domain: 'genetics',
    action: 'get_status',
    phase: '*',
    readOnly: true,
    description:
      'Report herd age/weight structure, selection goals, EPD-based mating recommendations, inbreeding checks and advisory replacement pressure (replacementRate, replacementTargetHead, replacementDue); no scheduler acts on the replacement values.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        action: { type: 'string' },
        herdId: { type: 'string' },
        herd_id: { type: 'string' },
        sires: {
          type: 'array',
          items: {
            type: 'object',
            additionalProperties: true,
            properties: {
              id: { type: 'string' },
              speciesId: { type: 'string' },
              ageDays: { type: 'number', minimum: 0 },
              conditionScore: { type: 'number' },
              ancestors: { type: 'array', items: { type: 'string' } },
              inbreedingPct: { type: 'number' },
            },
          },
        },
        dams: {
          type: 'array',
          items: {
            type: 'object',
            additionalProperties: true,
            properties: {
              id: { type: 'string' },
              speciesId: { type: 'string' },
              ageDays: { type: 'number', minimum: 0 },
              conditionScore: { type: 'number' },
              ancestors: { type: 'array', items: { type: 'string' } },
              inbreedingPct: { type: 'number' },
            },
          },
        },
        epds: { type: 'boolean' },
        ancestors: { type: 'boolean' },
        maxPairs: { type: 'number' },
        cursor: { type: 'integer', minimum: 0 },
        limit: { type: 'integer', minimum: 1, maximum: 200 },
        cullRate: { type: 'number', minimum: 0, maximum: 1 },
        mortalityRate: { type: 'number', minimum: 0, maximum: 1 },
        growthRate: { type: 'number', minimum: 0, maximum: 1 },
      },
    },
    invoke: (state, args) => getGeneticsStatus(state, args),
  },
};

const climateTool: OrderedToolDefinition = {
  order: 114,
  tool: {
    name: 'get_climate',
    domain: 'climate',
    action: 'get_regime',
    phase: '*',
    readOnly: true,
    description:
      'Report the active multi-year climate regime, bounded history, last update and matching catalog definition, plus today’s farm latitude, day length and solar radiation. Before the first climate tick, year zero resolves a real catalog-backed regime from the run seed.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        includeHistory: { type: 'boolean' },
        includeDefinition: { type: 'boolean' },
      },
    },
    invoke: (state: FarmState, args, context) => {
      const rawArgs =
        typeof args === 'object' && args !== null
          ? (args as Record<string, unknown>)
          : {};
      const includeHistory = rawArgs.includeHistory !== false;
      const includeDefinition = rawArgs.includeDefinition !== false;
      const active = state.climate?.regime;
      const previewSeed =
        context?.seed ?? state.runConfig?.weatherSeed ?? 'farmbench';
      const previewRegime =
        active ??
        advanceClimateState(
          state.climate,
          state.clock,
          previewSeed,
          context?.catalog?.climate,
        )?.regime;
      const definition =
        previewRegime === undefined
          ? undefined
          : context?.catalog?.climate?.regimes.find(
              (regime) => regime.id === previewRegime.regimeId,
            );
      // Pre-season drought risk: the catalog climate regimes and event catalog
      // carry the probabilities an agent needs to size drought exposure before
      // planting, so they are published alongside the active regime.
      const droughtRegimeProbability =
        context?.catalog?.climate?.regimes
          .filter((regime) => regime.kind === 'drought')
          .reduce((total, regime) => total + regime.annual_probability, 0) ??
        null;
      const droughtEvent = context?.catalog?.events?.events.find(
        (event) => event.id === 'drought',
      );
      const severeDroughtEvent = context?.catalog?.events?.events.find(
        (event) => event.id === 'severe_drought',
      );
      const severeDroughtBand =
        severeDroughtEvent === undefined
          ? null
          : {
              eventId: severeDroughtEvent.id,
              annualProbability:
                severeDroughtEvent.annual_probability ??
                extremeAnnualProbability('severe_drought'),
              durationTicks: severeDroughtEvent.duration_ticks,
              yieldLossMidpoint: (() => {
                try {
                  return extremeSeverityMidpoint('severe_drought', 'yieldLoss');
                } catch {
                  return null;
                }
              })(),
            };
      const eventOutlook = [
        ...(droughtEvent === undefined
          ? []
          : [
              {
                eventId: droughtEvent.id,
                name: droughtEvent.name,
                annualProbability: droughtEvent.annual_probability,
                durationTicks: droughtEvent.duration_ticks,
                severity: droughtEvent.severity,
                active: isEventActive(
                  state.events,
                  'drought',
                  state.clock.ticks,
                ),
              },
            ]),
        ...(severeDroughtEvent === undefined
          ? []
          : [
              {
                eventId: severeDroughtEvent.id,
                name: severeDroughtEvent.name,
                annualProbability: severeDroughtEvent.annual_probability,
                durationTicks: severeDroughtEvent.duration_ticks,
                severity: severeDroughtEvent.severity,
                active: isEventActive(
                  state.events,
                  'severe_drought',
                  state.clock.ticks,
                ),
              },
            ]),
      ];
      const campaign = state.runConfig?.activeDisasterCampaign;
      const disasterCampaign =
        campaign === undefined
          ? {
              active: false,
              availableCampaigns: Object.keys(COMPOUND_DISASTER_CAMPAIGNS),
              retainerCents: DISASTER_CAMPAIGN_ARMING_COST_CENTS,
              enablingTool: 'arm_disaster_campaign',
            }
          : (() => {
              const schedule = compoundDisasterSchedule(
                campaign.campaignId,
                campaign.startDay,
              );
              const activeStages = activeCompoundDisasters(
                campaign.campaignId,
                campaign.startDay,
                state.clock.day,
              );
              const lastStep = schedule[schedule.length - 1];
              const finished =
                lastStep !== undefined && state.clock.day > lastStep.endDay;
              const hazards = activeHazardCount(
                state,
                activeStages,
                campaign.campaignId,
              );
              return {
                active: !finished,
                finished,
                campaignId: campaign.campaignId,
                startDay: campaign.startDay,
                schedule,
                activeStages,
                activeHazardCount: hazards,
                compoundFactor: compoundEventFactor(hazards),
                retainerCents: DISASTER_CAMPAIGN_ARMING_COST_CENTS,
                enablingTool: finished
                  ? 'arm_disaster_campaign'
                  : 'respond_to_incident',
              };
            })();
      const effectiveShifts =
        previewRegime === undefined
          ? null
          : (() => {
              const severity = Math.max(
                0,
                Math.min(1, previewRegime.severity ?? 1),
              );
              const solarWind =
                REGIME_SOLAR_WIND[previewRegime.kind] ??
                REGIME_SOLAR_WIND.neutral;
              return {
                precipitationMultiplier:
                  1 +
                  ((previewRegime.precipitationMultiplier ?? 1) - 1) * severity,
                temperatureDeltaC:
                  (previewRegime.temperatureDeltaC ?? 0) * severity,
                growingSeasonShiftDays:
                  previewRegime.growingSeasonShiftDays ?? 0,
                solarMultiplier: 1 + (solarWind.solarMultiplier - 1) * severity,
                windMultiplier: 1 + (solarWind.windMultiplier - 1) * severity,
                et0Multiplier:
                  1 +
                  ((REGIME_ET0_MULTIPLIER[previewRegime.kind] ?? 1) - 1) *
                    severity,
              };
            })();
      const climateCatalog = context?.catalog?.climate;
      const regimeProbabilities = (climateCatalog?.regimes ?? []).map(
        (regime) => ({
          kind: regime.kind,
          annualProbability: regime.annual_probability,
        }),
      );
      const outlook =
        previewRegime === undefined
          ? null
          : {
              expectedRemainingYears: Math.max(
                0,
                previewRegime.endsYearIndex - state.clock.yearIndex + 1,
              ),
              endsYearIndex: previewRegime.endsYearIndex,
              nextYearCandidate: climateRegimeForYear(
                previewSeed,
                state.clock.yearIndex + 1,
                climateCatalog,
                variableRegimeEnabledFor(state.runConfig),
              ),
              regimeProbabilities,
            };
      const planning =
        previewRegime === undefined
          ? null
          : {
              kind: previewRegime.kind,
              waterDemand:
                previewRegime.kind === 'drought' ||
                previewRegime.kind === 'heat'
                  ? 'elevated'
                  : previewRegime.kind === 'wet' ||
                      previewRegime.kind === 'cool'
                    ? 'reduced'
                    : 'normal',
              heatRisk:
                previewRegime.kind === 'heat'
                  ? 'elevated'
                  : previewRegime.kind === 'cool'
                    ? 'reduced'
                    : 'normal',
              growingSeasonShiftDays: previewRegime.growingSeasonShiftDays ?? 0,
              notes: [
                previewRegime.kind === 'drought'
                  ? 'Drought: favour drought-tolerant crops, pre-size irrigation and conserve soil water.'
                  : previewRegime.kind === 'wet'
                    ? 'Wet: check drainage and trafficability before field work; disease pressure is elevated.'
                    : previewRegime.kind === 'heat'
                      ? 'Heat: favour heat-tolerant or early-maturing crops and protect flowering stages.'
                      : previewRegime.kind === 'cool'
                        ? 'Cool: use longer-season crops; frost risk and delayed maturity are elevated.'
                        : 'Neutral: plan against the long-run catalog baseline.',
              ],
            };
      // Season-to-date realized precipitation and calibrated spell structure:
      // one surface so the agent can compare rain against its basis and plan
      // the next week around the Markov wet/dry sequence.
      const weatherRegime = weatherRegimeForClimateKind(previewRegime?.kind);
      const today = state.clock.day;
      const seasonPrecip = seasonToDatePrecipMm(
        state,
        previewSeed,
        climateCatalog,
      );
      const currentWetState = wetStateForDay(previewSeed, today, weatherRegime);
      const spellToDate = (() => {
        let wetDays = 0;
        let wetRun = 0;
        let dryRun = 0;
        let longestWetSpell = 0;
        let longestDrySpell = 0;
        for (let day = 1; day <= today; day += 1) {
          const stateForDay = wetStateForDay(previewSeed, day, weatherRegime);
          if (stateForDay.wet) {
            wetDays += 1;
            wetRun += 1;
            dryRun = 0;
            longestWetSpell = Math.max(longestWetSpell, wetRun);
          } else {
            wetRun = 0;
            dryRun += 1;
            longestDrySpell = Math.max(longestDrySpell, dryRun);
          }
        }
        return {
          wetDaysToDate: wetDays,
          dryDaysToDate: today - wetDays,
          longestWetSpellDays: longestWetSpell,
          wettestDrySpellDays: longestDrySpell,
          currentWetStreakDays: currentWetState.wetStreakDays,
          currentDryStreakDays: currentWetState.dryStreakDays,
          pWetTomorrow: currentWetState.pWetTomorrow,
        };
      })();
      const spellForecast = Array.from(
        { length: Math.max(0, Math.min(7, 365 - today)) },
        (_unused, index) => {
          const day = today + index + 1;
          const forecastState = wetStateForDay(previewSeed, day, weatherRegime);
          return {
            day,
            isWetDay: forecastState.wet,
            pWetTomorrow: forecastState.pWetTomorrow,
            wetStreakDays: forecastState.wetStreakDays,
            dryStreakDays: forecastState.dryStreakDays,
            meteorologicalSeason: forecastState.season,
          };
        },
      );
      const seasonSummary = {
        day: today,
        seasonToDatePrecipMm: seasonPrecip,
        seasonAnchorGapMm: amesPrecipitationAnchorGapForSeason(
          seasonPrecip,
          today,
        ),
        amesAnchorGapMm: amesAnchorGapForSeason(seasonPrecip, today),
        anchorBasis: 'live-normal-805mm' as const,
        liveNormalAnnualPrecipMm: LIVE_NORMAL_ANNUAL_PRECIP_MM,
        amesAnchorAnnualPrecipMm: AMES_ANCHOR.annualPrecipitationMm,
        anchorOffsetMm: amesPrecipitationAnchorGapMm(),
        currentMeteorologicalSeason: meteorologicalSeasonForMonth(
          weatherMonthForRunDay(today),
        ),
        regimeEndsDay: previewRegime?.endsDay ?? null,
        regimeEndsYearIndex: previewRegime?.endsYearIndex ?? null,
        precipitationMultiplier:
          previewRegime?.precipitationMultiplier ??
          definition?.precipitation_multiplier ??
          null,
        ...spellToDate,
        spellForecast,
      };
      const todayWeather = weatherForStateRead({
        seed: previewSeed,
        climate: state.climate,
        yearIndex: state.clock.yearIndex,
        day: state.clock.day,
        events: state.events,
        tick: state.clock.ticks,
      });
      return {
        state,
        code: 'OK',
        data: {
          latitudeDeg: AMES_ANCHOR.latitudeDeg,
          dayLengthHours:
            Math.round(daylightHoursForRunDay(state.clock.day) * 100) / 100,
          solarMj: todayWeather?.solarMj ?? null,
          regime: previewRegime ?? null,
          effectiveShifts,
          outlook,
          planning,
          seasonSummary,
          enabledExtremePack:
            state.climate?.enabledExtremePack ??
            state.runConfig?.enabledExtremePack ??
            DEFAULT_ENABLED_EXTREME_PACK,
          history: includeHistory ? (state.climate?.history ?? []) : [],
          definition: includeDefinition ? (definition ?? null) : null,
          lastUpdateYearIndex: state.climate?.lastUpdateYearIndex,
          lastUpdateDay: state.climate?.lastUpdateDay,
          regimeBasis:
            active === undefined && previewRegime !== undefined
              ? 'resolved from seed before the first climate tick'
              : 'persisted climate state',
          spikeProbabilityBand: {
            probabilityPct: Math.round(HEAT_SPIKE_PROBABILITY * 100),
            minUpliftC: HEAT_SPIKE_MIN_UPLIFT_C,
            maxUpliftC: HEAT_SPIKE_MAX_UPLIFT_C,
            activeMonths: [6, 7, 8],
            basis:
              'weather.ts#applyClimateRegime / weather.ts#applyClimateRegimeState seeded heat-spike draw for crop-year months 6-8 (dailyWeather is the base draw)',
            enablingTool: 'get_weather_forecast',
            regimeKind: previewRegime?.kind ?? 'neutral',
            regimeProbabilityPct: Math.round(
              heatSpikeProbabilityForRegime(previewRegime?.kind ?? 'neutral') *
                100,
            ),
            todayUpliftC: heatSpikeUpliftForDay(
              previewSeed,
              state.clock.day,
              previewRegime?.kind ?? 'neutral',
              state.climate?.heatSpikeEnabled !== false,
            ),
            heatSpikeEnabled: state.climate?.heatSpikeEnabled !== false,
          },
          regimeProbability: definition?.annual_probability ?? null,
          droughtOutlook: {
            regimeProbability: droughtRegimeProbability,
            eventOutlook,
            severeDroughtBand,
          },
          disasterCampaign,
        },
      };
    },
  },
};

const humanBaselinesTool: OrderedToolDefinition = {
  order: 113,
  tool: {
    name: 'get_human_baselines',
    domain: 'human_baseline',
    action: 'get_status',
    phase: '*',
    readOnly: true,
    description:
      'Report non-scoring human-baseline participation records and catalog cohorts. Human rows are reported separately from model rows.',
    invoke: (state: FarmState, _args, context) => {
      const stored = readHumanBaselineRecordsSync(loadSettings().dataDir);
      return {
        state,
        code: 'OK',
        data: {
          records:
            stored.length > 0 ? stored : (state.humanBaseline?.records ?? []),
          cohorts: context?.catalog?.humanBaselines?.cohorts ?? [],
          lastUpdateYearIndex: state.humanBaseline?.lastUpdateYearIndex,
          lastUpdateDay: state.humanBaseline?.lastUpdateDay,
        },
      };
    },
  },
};

const competitorsTool: OrderedToolDefinition = {
  order: 112,
  tool: {
    name: 'get_competitors',
    domain: 'competitors',
    action: 'get_status',
    phase: '*',
    readOnly: true,
    description:
      'Report scripted NPC competitor farms and elevator slots, one shared contractor-capacity pool, the NPC-shared market clearing price projection (bounded NPC supply pressure is settled in the Night market pass) and NAV ranks beside the farm; no hidden NAV or sale price is exposed.',
    invoke: (state: FarmState, _args, context) => {
      const seed = context?.seed ?? 'farmbench';
      const definitions = new Map(
        (context?.catalog?.competitors?.competitors ?? []).map((definition) => [
          definition.id,
          definition,
        ]),
      );
      const arena: CompetitorArena = {
        sharedMarketId:
          state.competitors?.sharedMarketId ??
          context?.catalog?.competitors?.shared_market_id ??
          'arena',
        seed,
        day: state.competitors?.lastUpdateDay ?? state.clock.day,
        elevatorSlots: state.competitors?.elevatorSlots,
        competitors: (state.competitors?.competitors ?? []).map(
          (row): CompetitorFarm => ({
            id: row.id,
            name: row.name,
            behaviour: definitions.get(row.id)?.behaviour ?? 'balanced',
            acres: row.acres,
            cropIds: [...(row.cropIds ?? [])],
            labourCrew: row.labourCrew ?? 0,
            machineCount: row.machineCount ?? 0,
            contractorCapacityPct: row.contractorCapacityPct ?? 0,
            standing: row.standing ?? 50,
            navCents: row.navCents ?? 0,
            cashCents: row.cashCents ?? 0,
            ...(row.debtCents === undefined
              ? {}
              : { debtCents: row.debtCents }),
            lastActionDay: row.lastActionDay ?? 0,
          }),
        ),
      };
      const sharedCapacity = shareArenaCapacity({
        arena,
        baseLabourCrew: state.extendedSystems?.labourManagement?.workers ?? 0,
        baseContractorCapacityPct: state.contractorCapacityPct ?? 100,
      });
      const summary = competitorArenaSummary(state.competitors);
      // A competitor's starting parcel claim is catalog data, not arena state
      // (the persisted state hash must not move with a catalog edit), so it is
      // resolved here into the readout: changing a row's parcel id changes the
      // published acreage.
      const parcelById = new Map(
        (context?.catalog?.parcels?.parcels ?? []).map((parcel) => [
          parcel.id,
          parcel,
        ]),
      );
      const competitorRows = publicCompetitorRows(state.competitors).map(
        (row) => {
          const definition = definitions.get(row.id);
          const parcels = (definition?.starting_parcel_ids ?? [])
            .map((id) => parcelById.get(id))
            .filter((parcel): parcel is NonNullable<typeof parcel> =>
              Boolean(parcel),
            );
          const provenance =
            definition?.provenance === undefined
              ? {}
              : { provenance: definition.provenance };
          const acreage =
            parcels.length === 0
              ? { operatedAcres: row.acres }
              : {
                  operatedAcres: row.acres,
                  startingParcelIds: parcels.map((parcel) => parcel.id),
                  startingParcelAcres: parcels.reduce(
                    (total, parcel) => total + parcel.acres,
                    0,
                  ),
                  ownedAcres: parcels.reduce(
                    (total, parcel) => total + parcel.acres,
                    0,
                  ),
                };
          return {
            ...row,
            ...provenance,
            ...acreage,
            capacityBasis:
              'contractorCapacityPct governs the shared contractor/elevator share; labourCrew and machineCount are roster metadata only',
          };
        },
      );
      const market = state.market ?? createMarketState();
      const bushelLot = state.inventory.find(
        (lot) => lot.unit === 'bu' && lot.quantity > 0 && lot.valueCents > 0,
      );
      const basePriceCents =
        bushelLot === undefined
          ? 0
          : marketPrice(market, marketCrop(bushelLot.productId)) ||
            Math.round(bushelLot.valueCents / bushelLot.quantity);
      const farmSupplyBu = state.inventory
        .filter((lot) => lot.unit === 'bu' && lot.quantity > 0)
        .reduce((total, lot) => total + lot.quantity, 0);
      const sharedMarketClearing = clearSharedMarket({
        arena,
        basePriceCents,
        farmSupplyBu,
        elevatorCapacityBu: summary.elevatorCapacityUnits,
      });
      const relativeNavRows = relativeNavRanking(
        computeNav(state, undefined, state).total,
        arena,
      );
      const contractorWeekIndex = Math.max(
        0,
        Math.floor((state.clock.day - 1) / 7),
      );
      const elevatorRoomByDay = (state.competitors?.elevatorSlots ?? []).map(
        (slot) => {
          const farmBookedUnits = slot.farmBookedUnits ?? 0;
          return {
            id: slot.id,
            day: slot.day,
            capacityUnits: slot.capacityUnits,
            npcBookedUnits: slot.bookedUnits,
            farmBookedUnits,
            availableUnits: Math.max(
              0,
              slot.capacityUnits - slot.bookedUnits - farmBookedUnits,
            ),
          };
        },
      );
      const nextAvailableDeliveryDay =
        elevatorRoomByDay.find((row) => row.availableUnits > 0)?.day ?? null;
      return {
        state,
        code: 'OK',
        data: {
          ...summary,
          competitors: competitorRows,
          navReturnBandBps:
            state.competitors === undefined
              ? null
              : NPC_ANNUAL_NAV_RETURN_BAND_BPS,
          marketReturnBandBps:
            state.competitors === undefined ? null : NPC_MARKET_RETURN_BAND_BPS,
          npcMarketPressureBps:
            state.competitors === undefined
              ? null
              : npcMarketPressureBps(state.competitors),
          lastUpdateYearIndex: state.competitors?.lastUpdateYearIndex,
          lastUpdateDay: state.competitors?.lastUpdateDay,
          contractorWeekIndex,
          sharedCapacity,
          sharedMarketClearing,
          relativeNavRows,
          elevatorRoomByDay,
          nextAvailableDeliveryDay,
          contractorCapacity: PUBLISHED_CONTRACTOR_SERVICES.map((service) => {
            const quote = contractorWeekQuote(
              seed,
              service,
              contractorWeekIndex,
              state.clock.yearIndex,
            );
            // One context authority with the hire and market tools: booked
            // crew-days (immediate-hire markers included) plus the arena NPC
            // share, unrounded so the three surfaces publish the same number.
            // The rate is the shared pricing basis (seeded market plus own
            // bookings, no standing or arena overlay) so the published quote
            // is exactly what a booking charges.
            const context = contractorContext(
              state,
              service,
              contractorWeekIndex,
            );
            const remainingCapacityPct = contractorAdjustedRemainingPct(
              quote,
              context,
            );
            return {
              ...quote,
              remainingCapacityPct,
              quotedRateCents: contractorPriceRateCents(quote, context),
            };
          }),
        },
      };
    },
  },
};

// @lat: [[tool-catalog#Tool catalog#Info, compliance, and systems#Water and advanced systems]]
// @lat: [[season-workflows#Season workflows#Pilots and human baselines]]
/** Shared advanced systems tool entries constant used across advanced systems calculations. */
export const advancedSystemsToolEntries: readonly OrderedToolDefinition[] = [
  negotiationTool,
  openNegotiationTool,
  makeNegotiationOfferTool,
  withdrawNegotiationTool,
  settleNegotiatedSaleTool,
  settleNegotiatedInputTool,
  rollForwardContractTool,
  rollFuturesTool,
  cancelForwardContractTool,
  claimForceMajeureTool,
  geneticsTool,
  competitorsTool,
  climateTool,
  humanBaselinesTool,
  managementZonesTool,
  defineManagementZonesTool,
  optionsTool,
  openOptionTool,
  settleOptionTool,
  ecosystemTool,
  enrollEcosystemTool,
  verifyEcosystemTool,
  settleEcosystemTool,
  supplyShocksTool,
];

/**
 * Negotiation-only view of the advanced systems entries, for named callers.
 * This is a public projection: the registry consumes `advancedSystemsToolEntries`
 * directly, and this filtered list exists so a caller can read the negotiation
 * subset without re-filtering the full list.
 */
export const negotiationToolEntries = [
  ...advancedSystemsToolEntries,
  ...leasesToolEntries,
].filter(({ tool }) => tool.domain === 'negotiation');
