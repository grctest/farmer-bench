import {
  findCropDefinition,
  isStorageSensitiveCrop,
} from '../../catalog/crops.ts';
import { rngPhaseCoordinate, uniform } from '../../core/rng.ts';
import { assessHiveSiting } from '../../engine/apiary-quality.ts';
import {
  buyerStandingBlock,
  getBuyerStanding,
} from '../../engine/buyer-standing.ts';
import { convectiveRainCorrelation } from '../../engine/calibrated-weather.ts';
import {
  activeCertifications,
  certificationExpectedRecords,
  certificationRecordsComplete,
} from '../../engine/certifications.ts';
import { nearestSensitiveNeighbour } from '../../engine/community.ts';
import {
  estimateHarvestMoisture,
  FALLBACK_SAFE_MOISTURE_PCT,
  HARVEST_BASE_LOSS_PCT,
  harvestDelayDays,
} from '../../engine/crop-completion.ts';
import { harvestShatterFactor } from '../../engine/crop-completion-harvest.ts';
import {
  grainGradeAfterStorageDays,
  grainTestWeightBand,
  MALTING_PROTEIN_BAND_PCT,
  produceHoldingDays,
  SUGAR_BEET_QUALITY_BANDS,
} from '../../engine/crop-quality.ts';
import {
  harvestFloweringHeatFactor,
  representativeFieldStand,
} from '../../engine/crop-zones.ts';
import {
  channelPremiumPct,
  channelSaleUnit,
  directPremiumPct,
  directSalePriceCents,
  directSalesCounterKey,
  isCullChannel,
} from '../../engine/direct-channels.ts';
import {
  DISASTER_AID_KINDS,
  type DisasterAidKind,
  disasterAidStatus,
} from '../../engine/disaster-aid.ts';
import {
  assertLotSaleable,
  CANONICAL_GRADE_DISCOUNTS,
  canonicalGradeDiscountRate,
} from '../../engine/elevator.ts';
import {
  FLOWER_GRADES,
  isFlowerCropId,
  isFlowerLot,
  persistedFlowerSaleGrade,
} from '../../engine/flower-contract.ts';
import {
  lotBinTemperatureC,
  lotWithdrawalProbe,
  matchingWithdrawalActive,
  RESIDUE_TEST_FEE_CENTS,
  residueTestAcrossLots,
  residueTestRequired,
  traceabilityComplete,
  traceabilityLotId,
  UNSOUND_LOT_GRADES,
} from '../../engine/food-safety.ts';
import { greenhouseDiseaseFactor } from '../../engine/greenhouse-climate.ts';
import { moistureCoupledHarvestLossPct } from '../../engine/harvest-moisture.ts';
import { observeFieldYieldPerAcre } from '../../engine/info-sensors.ts';
import { flowerLotHoldingFailed } from '../../engine/infrastructure-assets.ts';
import { hasLedgerOnceKey, postLedgerEntry } from '../../engine/ledger.ts';
import {
  DEFAULT_CULL_PRICE_CENTS_PER_KG,
  DEFAULT_CULL_WEIGHT_KG,
  defaultCullPriceCentsPerHead,
} from '../../engine/livestock-breeding.ts';
import {
  AUCTION_RESERVE_FRACTION,
  type AuctionReserveBasis,
  auctionBidsFromPrice,
  auctionFeeSchedule,
  auctionLotPricing,
  calfPreSaleQuote,
} from '../../engine/livestock-processing.ts';
import { cullPriceCurve } from '../../engine/livestock-ration.ts';
import {
  bushelOnlyCropBlock,
  bushelOnlyLotBlock,
  CONTRACT_FALLBACK_FACTOR,
  contractFallbackPriceCents,
  GRADE_DISCOUNTS,
  MALTING_FEED_DISCOUNT_CENTS_PER_BU,
  MALTING_PREMIUM_CENTS_PER_BU,
  qualityAdjustedPriceCents,
} from '../../engine/market-sale-paths.ts';
import {
  futuresMaintenanceFloorCents,
  nightlyPositionMarks,
} from '../../engine/market-system.ts';
import {
  contractFeeBandMenu,
  effectiveMinimumPriceFeeCentsPerBu,
  forceMajeureClaimStatus,
  forceMajeureRecordExpired,
  forwardOfferPriceCents,
} from '../../engine/marketing-contracts.ts';
import {
  DEFAULT_PRICE_PROFILES,
  FUTURES_CARRY_BPS_PER_DAY,
  FUTURES_INITIAL_MARGIN_RATE,
  FUTURES_MAINTENANCE_MARGIN_RATE,
  futuresMarkPriceCents,
  futuresQuoteCents,
  marketCrop,
  marketPrice,
  seasonalMarketFactor,
  spotQuoteForLot,
} from '../../engine/markets.ts';
import {
  optionCatalogPremiumCentsPerUnit,
  optionContractExpirySeries,
  quoteOptionPremiumCents,
} from '../../engine/options.ts';
import {
  PEST_ALERT_CROP_VALUE_CENTS_PER_ACRE,
  pestCropValueCentsPerAcre,
  pestTreatmentDecision,
  treatmentProfileForGuild,
} from '../../engine/pests.ts';
import { protectedCoverShare } from '../../engine/protected-cultivation.ts';
import { COUNTERPARTY, getReputationScore } from '../../engine/reputation.ts';
import { microclimateGridCouplingEnabledFor } from '../../engine/run-config.ts';
import { HIVE_SITE_KINDS } from '../../engine/state/foundation-seams.ts';
import type { FarmState } from '../../engine/state/types.ts';
import {
  FROST_POCKET_OFFSET_LIMIT_C,
  fieldLocationFromId,
  fieldWeatherProfileForField,
} from '../../engine/weather.ts';
import { biologicalYield, harvestedYield } from '../../engine/yield.ts';
import { cullQuoteForHerd } from '../livestock/registry-livestock.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArg,
  stringArgAny,
} from '../registry-types.ts';
import { certificationDefinitionsFor } from './certification.ts';
import { buyerChannelPremiumPct } from './logistics.ts';
import { machineryAuctionQuoteFor } from './machinery-auction.ts';
import { schemaWithExtraArgs } from './schema-extras.ts';

type Entry = OrderedToolDefinition;

/** Soil-survey fee for persisting a field microclimate profile. */
export const SET_FIELD_MICROCLIMATE_SURVEY_CENTS = 15_000;

function seedFor(context: { readonly seed?: unknown } | undefined): string {
  return typeof context?.seed === 'string' ? context.seed : 'farmbench';
}

function fieldFor(state: FarmState, input: Record<string, unknown>) {
  const fieldId = stringArgAny(input, 'fieldId', 'field_id');
  return fieldId.length === 0
    ? undefined
    : state.fields.find((field) => field.id === fieldId);
}

function lotFor(state: FarmState, input: Record<string, unknown>) {
  const lotId = stringArgAny(input, 'lotId', 'lot_id', 'inventoryLotId');
  return lotId.length === 0
    ? undefined
    : state.inventory.find((lot) => lot.id === lotId);
}

const getSpotQuote: Entry = {
  order: 74.2,
  tool: {
    name: 'get_spot_quote',
    domain: 'markets',
    action: 'get_spot_quote',
    phase: '*',
    readOnly: true,
    description:
      "Authoritative pre-sale spot quote for a stored lot: the exact engine pricing chain used at settlement, with market base, grade discount and buyer standing. Caller prices are never accepted. Reports both the market quote (marketQuoteCentsPerUnit / marketPriceCentsPerUnit) and the payable price (effectivePriceCentsPerUnit / priceCentsPerUnit); a lot is capped at its stored book value until a favorable market report or an active price-spike event lifts the crop, after which the engine quote is authoritative. bookValueCentsPerUnit is the persisted cost basis and maxPayableCentsPerUnit is the published ceiling this close can actually pay, so an agent can price the strongest close a lot can realise. The evening quote is the previous day's close (the evening close prints at the end of the evening phase; see get_market_prices closeAgeDays).",
    invoke: (state, args) => {
      const input = asRecord(args);
      const lot = lotFor(state, input);
      if (lot === undefined) {
        return {
          state,
          code: 'UNKNOWN_LOT',
          data: { lotId: stringArg(input, 'lotId') },
        };
      }
      // Ornamental bunches are not bushel spot lots; report the same
      // fail-closed code the sale dispatcher uses, with no quote attached.
      const bushelBlock = bushelOnlyLotBlock(lot);
      if (bushelBlock !== null) {
        return { state, code: bushelBlock.code, data: { ...bushelBlock } };
      }
      const buyerId = stringArgAny(input, 'buyerId', 'buyer');
      const resolvedBuyer =
        buyerId.length === 0 ? COUNTERPARTY.elevator : buyerId;
      const buyerBlock = buyerStandingBlock(state, resolvedBuyer);
      if (buyerBlock !== null) {
        return {
          state,
          code: buyerBlock.code,
          data: {
            lotId: lot.id,
            buyer: resolvedBuyer,
            enablingTool: buyerBlock.enablingTool,
          },
        };
      }
      const quote = spotQuoteForLot(state, lot.id, resolvedBuyer);
      return {
        state,
        code: 'OK',
        data: { ...quote, enablingTool: 'sell_spot' },
      };
    },
  },
};

const getFuturesCurve: Entry = {
  order: 74.3,
  tool: {
    name: 'get_futures_curve',
    domain: 'markets',
    action: 'get_futures_curve',
    phase: '*',
    readOnly: true,
    description:
      'Term-structure quotes for a crop across delivery days from the live market close and published seasonal/carry parameters, with enablingTool links for hedging.',
    invoke: (state, args) => {
      const input = asRecord(args);
      const crop = stringArgAny(input, 'cropId', 'crop');
      if (crop.length === 0) {
        return { state, code: 'VALIDATION_ERROR', data: { field: 'cropId' } };
      }
      // Futures are bushel-only; a flower bunch has no term structure to quote.
      const bushelBlock = bushelOnlyCropBlock(crop);
      if (bushelBlock !== null) {
        return { state, code: bushelBlock.code, data: { ...bushelBlock } };
      }
      const market = state.market;
      if (market === undefined) {
        return {
          state,
          code: 'OK',
          data: { crop, quotes: [], enablingTool: 'buy_futures' },
        };
      }
      const requested = input['deliveryDays'];
      const fallbackDays = input['days'];
      const requestedDays = Array.isArray(requested)
        ? requested
        : typeof fallbackDays === 'number'
          ? [fallbackDays]
          : Array.isArray(fallbackDays)
            ? fallbackDays
            : undefined;
      const days =
        requestedDays !== undefined && requestedDays.length > 0
          ? requestedDays.filter(
              (day): day is number =>
                typeof day === 'number' &&
                Number.isSafeInteger(day) &&
                day >= 1 &&
                day <= 365,
            )
          : [30, 60, 90, 120, 180, 270];
      const asOfDay = state.clock.day;
      const asOfYearIndex = state.clock.yearIndex;
      const profiles = market.priceProfiles ?? DEFAULT_PRICE_PROFILES;
      const profile = profiles[marketCrop(crop)];
      const spot = marketPrice(market, crop);
      const currentSeason =
        profile === undefined
          ? 1
          : seasonalMarketFactor(crop, asOfDay, profiles);
      const quotes = days.map((deliveryDay) => {
        const deliveryYearIndex =
          deliveryDay < asOfDay ? asOfYearIndex + 1 : asOfYearIndex;
        const quoteCents = futuresQuoteCents(
          market,
          crop,
          deliveryDay,
          asOfDay,
          asOfYearIndex,
          deliveryYearIndex,
        );
        const daysToExpiry = Math.max(
          0,
          (deliveryYearIndex - asOfYearIndex) * 365 + deliveryDay - asOfDay,
        );
        const expirySeason =
          profile === undefined
            ? 1
            : seasonalMarketFactor(crop, deliveryDay, profiles);
        const seasonalBaselineCents = Math.max(
          1,
          Math.round(spot * (expirySeason / Math.max(0.01, currentSeason))),
        );
        const carryCentsPerBu = Math.round(
          seasonalBaselineCents *
            (FUTURES_CARRY_BPS_PER_DAY / 10_000) *
            daysToExpiry,
        );
        return {
          crop,
          deliveryDay,
          deliveryYearIndex,
          daysToExpiry,
          quoteCents,
          carryCentsPerBu,
        };
      });
      return {
        state,
        code: 'OK',
        data: {
          crop,
          spotCents: spot,
          quotes,
          enablingTool: 'buy_futures',
        },
      };
    },
  },
};

const getOptionContracts: Entry = {
  order: 74.4,
  tool: {
    name: 'get_option_contracts',
    domain: 'markets',
    action: 'get_option_contracts',
    phase: '*',
    readOnly: true,
    description:
      'Read-only projection of the legal option contract catalog with strikes, premium/margin bands and resolved expiry; no caller pricing enters the quote.',
    invoke: (state, args, context) => {
      const input = asRecord(args);
      const allContracts = context?.catalog?.options?.contracts ?? [];
      const market = state.market;
      const cropArg = stringArgAny(input, 'cropId', 'crop', 'crop_id');
      const contractIdArg =
        stringArg(input, 'contractId') || stringArg(input, 'contract_id');
      if (
        contractIdArg.length > 0 &&
        !allContracts.some((candidate) => candidate.id === contractIdArg)
      ) {
        return {
          state,
          code: 'UNKNOWN_CONTRACT',
          data: { contractId: contractIdArg },
        };
      }
      if (
        cropArg.length > 0 &&
        !allContracts.some(
          (candidate) => candidate.underlying_crop_id === cropArg,
        )
      ) {
        return { state, code: 'UNKNOWN_ID', data: { cropId: cropArg } };
      }
      const contracts = allContracts.filter(
        (candidate) =>
          (contractIdArg.length === 0 || candidate.id === contractIdArg) &&
          (cropArg.length === 0 || candidate.underlying_crop_id === cropArg),
      );
      if (input['strikeCentsPerUnit'] !== undefined) {
        for (const contract of contracts) {
          const strike = numberArg(
            input,
            'strikeCentsPerUnit',
            contract.min_strike_cents,
          );
          if (
            !Number.isFinite(strike) ||
            strike < contract.min_strike_cents ||
            strike > contract.max_strike_cents
          ) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: {
                field: 'strikeCentsPerUnit',
                contractId: contract.id,
                strikeCentsPerUnit: strike,
                minStrikeCents: contract.min_strike_cents,
                maxStrikeCents: contract.max_strike_cents,
              },
            };
          }
        }
      }
      // `days` and `daysRemaining` are aliases for a what-if horizon. The
      // default horizon is the contract's resolved listed series so the quote
      // matches the premium `open_option` charges today.
      const rawHorizon = input['daysRemaining'] ?? input['days'];
      const requestedHorizon =
        typeof rawHorizon === 'number' &&
        Number.isFinite(rawHorizon) &&
        rawHorizon >= 0
          ? Math.floor(rawHorizon)
          : undefined;
      const standingScore = getReputationScore(state, COUNTERPARTY.processor);
      const rows = contracts.map((contract) => {
        const strikeCentsPerUnit = numberArg(
          input,
          'strikeCentsPerUnit',
          contract.min_strike_cents,
        );
        const catalogFloor = optionCatalogPremiumCentsPerUnit(
          contract,
          strikeCentsPerUnit,
        );
        const series = optionContractExpirySeries(
          contract,
          state.clock.yearIndex,
          state.clock.day,
        );
        const seriesDaysRemaining = Math.max(
          0,
          (series.expiresYearIndex - state.clock.yearIndex) * 365 +
            series.expiresDay -
            state.clock.day,
        );
        const daysRemaining =
          requestedHorizon === undefined
            ? seriesDaysRemaining
            : Math.min(requestedHorizon, seriesDaysRemaining);
        const underlyingPriceCents =
          market === undefined
            ? undefined
            : marketPrice(market, contract.underlying_crop_id);
        const premiumCents =
          underlyingPriceCents === undefined
            ? catalogFloor
            : quoteOptionPremiumCents({
                contract,
                strikeCentsPerUnit,
                underlyingPriceCents,
                daysRemaining,
                termDays: seriesDaysRemaining,
                standingScore,
              });
        return {
          id: contract.id,
          kind: contract.kind,
          underlying: contract.underlying_crop_id,
          strikeCentsPerUnit,
          minStrikeCents: contract.min_strike_cents,
          maxStrikeCents: contract.max_strike_cents,
          catalogFloorCentsPerUnit: catalogFloor,
          quotedPremiumCentsPerUnit: premiumCents,
          premiumPct: contract.premium_pct,
          marginPct: contract.margin_pct,
          expiryMonth: contract.expiry_month,
          expiryDay: contract.expiry_day,
          expiresYearIndex: series.expiresYearIndex,
          expiresDay: series.expiresDay,
          daysRemaining,
          listedSeries: series,
          ...(underlyingPriceCents === undefined
            ? {}
            : { underlyingPriceCents }),
        };
      });
      return {
        state,
        code: 'OK',
        data: {
          contracts: rows,
          openPositions:
            market === undefined ? [] : (state.options?.positions ?? []),
          enablingTool: 'open_option',
        },
      };
    },
  },
};

const getMarketChannels: Entry = {
  order: 74.5,
  tool: {
    name: 'get_market_channels',
    domain: 'markets',
    action: 'get_market_channels',
    phase: '*',
    readOnly: true,
    description:
      'Catalog market channels with crop scope, price premium, daily capacity, labour and certification gates, paired with live sold/remaining capacity and gate satisfaction.',
    invoke: (state, args, context) => {
      const input = asRecord(args);
      const cropId = stringArgAny(input, 'cropId', 'crop');
      const channels = context?.catalog?.markets?.channels ?? [];
      const salePaths = state.extendedSystems?.marketSalePaths;
      const defaults = salePaths?.defaults ?? 0;
      // The sale path discards the direct counters when the tracked day or
      // year is stale, so the read must not report yesterday's sold units.
      const sameDay =
        salePaths?.directSalesDay === state.clock.day &&
        salePaths?.directSalesYearIndex === state.clock.yearIndex;
      const directSales = sameDay ? (salePaths?.directSales ?? {}) : {};
      const activeCertificationsForState = activeCertifications(
        state.extendedSystems?.certifications,
        certificationDefinitionsFor(context),
        state.clock,
      );
      const rows = channels
        .filter(
          (channel) =>
            cropId.length === 0 ||
            channel.crop_ids.includes(cropId) ||
            // A livestock product is a direct-channel outlet only when the
            // channel opts in through product_ids, matching the sale gate.
            (channel.product_ids ?? []).includes(cropId) ||
            // A finished good sells through any direct channel (the sale path
            // exempts processed_* from the crop_ids gate), so discovery must
            // list them too (VA-06).
            (cropId.startsWith('processed_') &&
              channel.channel_type === 'direct'),
        )
        .map((channel) => {
          // Sale and read share one canonical key, so the capacity readout
          // reflects the exact bucket the dispatcher increments.
          const channelCrop = cropId.length > 0 ? cropId : '*';
          const cropSaleUnit =
            cropId.length > 0 && context?.catalog !== undefined
              ? findCropDefinition(context.catalog.crops, cropId)?.base_price
                  .unit
              : undefined;
          const saleUnit = channelSaleUnit(channel, channelCrop, cropSaleUnit);
          // The sale writer stores its daily counter under the day-scoped key
          // (`channel:crop:unit:year:day`), so the read must build the same
          // key or a crop-scoped read always reports yesterday's empty bucket.
          const counterKey = `${directSalesCounterKey(
            channel.id,
            channelCrop,
            saleUnit,
          )}:${state.clock.yearIndex}:${state.clock.day}`;
          const sold =
            channel.channel_type === 'direct'
              ? cropId.length > 0
                ? (directSales[counterKey] ?? 0)
                : Object.entries(directSales)
                    .filter(([key]) => key.startsWith(`${channel.id}:`))
                    .reduce(
                      (total, [, value]) =>
                        total + (typeof value === 'number' ? value : 0),
                      0,
                    )
              : 0;
          const capacity = channel.daily_capacity_units;
          const requiredCertification =
            channel.requires_certification === undefined
              ? undefined
              : channel.requires_certification;
          // Same clock-derived certification authority as the sale path, so a
          // lapsed or suspended certification cannot read as satisfied.
          const requiredEntries =
            requiredCertification === undefined
              ? []
              : activeCertificationsForState.filter(
                  ({ definition }) => definition.id === requiredCertification,
                );
          const certified =
            requiredCertification === undefined || requiredEntries.length > 0;
          const isDirectChannel = channel.channel_type === 'direct';
          // `resolveCertificationSale` withholds the premium while the annual
          // records are incomplete, so the channel read must not advertise a
          // satisfied gate the sale will then refuse to pay.
          const recordsComplete =
            requiredCertification === undefined ||
            (requiredEntries.length > 0 &&
              requiredEntries.every(({ application, definition }) =>
                certificationRecordsComplete(
                  application,
                  definition,
                  state.clock,
                ),
              ));
          const expectedRecords =
            requiredCertification === undefined
              ? 0
              : requiredEntries.reduce(
                  (total, { application, definition }) =>
                    total +
                    certificationExpectedRecords(
                      application,
                      definition,
                      state.clock,
                    ),
                  0,
                );
          const headlinePremiumPct = channel.price_premium_pct ?? 0;
          const buyerStanding = isDirectChannel
            ? getBuyerStanding(state, channel.id).score
            : undefined;
          const settledPremiumPct = isDirectChannel
            ? directPremiumPct(headlinePremiumPct, buyerStanding ?? 0)
            : buyerChannelPremiumPct(state, channel);
          const acceptedGrades = channel.accepted_grades ?? [];
          // A channel whose every accepted grade is unsound is refused by the
          // food-safety authority regardless of certification; the dedicated
          // cull outlet is the one place cull bunches are meant to clear, so
          // it must not read as a refused gate.
          const unsoundOnly =
            isDirectChannel &&
            acceptedGrades.length > 0 &&
            acceptedGrades.every((grade) =>
              UNSOUND_LOT_GRADES.has(grade.toLowerCase()),
            ) &&
            !isCullChannel(channel);
          const premiumPayable = certified && recordsComplete && !unsoundOnly;
          return {
            ...channel,
            // `defaults` is a count of forward-contract defaults, not a
            // percentage; publish it separately instead of inflating premium.
            effectivePremiumPct: settledPremiumPct,
            headlinePremiumPct,
            ...(buyerStanding === undefined ? {} : { buyerStanding }),
            contractDefaultCount: defaults,
            soldToday: sold,
            saleUnit,
            counterKey,
            capacity: capacity ?? null,
            remainingCapacity:
              capacity === undefined ? null : Math.max(0, capacity - sold),
            gateSatisfied: premiumPayable,
            ...(isDirectChannel
              ? { recordsComplete, expectedRecords, premiumPayable }
              : {}),
            ...(unsoundOnly
              ? {
                  gateRefusal: {
                    authority: 'food-safety',
                    reason: 'channel accepts only unsound lot grades',
                    enablingTool: 'get_quality_schedule',
                  },
                }
              : {}),
            // Only `deliver_to_coop` records patronage-eligible delivered
            // bushels, so a co-op channel must not advertise the spot path.
            enablingTool: isDirectChannel
              ? 'sell_direct'
              : channel.channel_type === 'coop'
                ? 'deliver_to_coop'
                : 'sell_spot',
          };
        });
      return {
        state,
        code: 'OK',
        data: { channels: rows, enablingTool: 'sell_direct' },
      };
    },
  },
};

const getQualitySchedule: Entry = {
  order: 74.6,
  tool: {
    name: 'get_quality_schedule',
    domain: 'markets',
    action: 'get_quality_schedule',
    phase: '*',
    readOnly: true,
    description:
      'Published grade haircuts (grain, and the florist_a/b/c/cull ladder for flower crops), test-weight bands, malting premium and the storage-days grade ladder so a lot can be priced before sale; a flower `lotId` also returns the combined grade x standing bunch quote. All values come from the canonical engine tables.',
    inputSchema: schemaWithExtraArgs('get_quality_schedule', 'markets', {
      crop: { type: 'string' },
      cropId: { type: 'string' },
      crop_id: { type: 'string' },
      lotId: { type: 'string' },
      lot_id: { type: 'string' },
      cumulativeQuality: { type: 'number' },
    }),
    invoke: (state, args, context) => {
      const input = asRecord(args);
      const lotId =
        typeof input['lotId'] === 'string' && input['lotId'].length > 0
          ? input['lotId']
          : typeof input['lot_id'] === 'string' && input['lot_id'].length > 0
            ? input['lot_id']
            : undefined;
      const lotCandidate =
        lotId === undefined
          ? undefined
          : state.inventory.find((candidate) => candidate.id === lotId);
      const cropId =
        stringArgAny(input, 'cropId', 'crop') ||
        lotCandidate?.productId ||
        'corn';
      const quality = numberArg(input, 'cumulativeQuality', 0.7);
      const storageSensitive = isStorageSensitiveCrop(cropId);
      const flowerCrop = isFlowerCropId(cropId);
      const flowerLot =
        flowerCrop && lotCandidate !== undefined && isFlowerLot(lotCandidate)
          ? lotCandidate
          : undefined;
      // Pre-sale combined quote: the same standing-scaled channel price and
      // canonical grade haircut `sell_direct` settles, so a flower agent can
      // read the grade x standing bunch price before committing the sale.
      const flowerQuote = (() => {
        if (flowerLot === undefined) return undefined;
        const grade = flowerLotHoldingFailed(state, flowerLot)
          ? 'cull'
          : persistedFlowerSaleGrade(flowerLot);
        const catalogChannel = context?.catalog?.markets?.channels.find(
          (channel) => channel.id === 'florist_direct',
        );
        const headlinePremiumPct = catalogChannel?.price_premium_pct ?? 0;
        const buyerStanding = getBuyerStanding(state, 'florist_direct').score;
        const effectivePremiumPct = directPremiumPct(
          headlinePremiumPct,
          buyerStanding,
        );
        const basePriceCentsPerUnit = Math.max(
          1,
          (state.market === undefined
            ? 0
            : marketPrice(state.market, cropId)) ||
            context?.catalog?.crops.crops.find(
              (candidate) => candidate.id === cropId,
            )?.base_price?.amount_cents ||
            0,
        );
        const channelPriceCentsPerUnit = directSalePriceCents(
          basePriceCentsPerUnit,
          channelPremiumPct(headlinePremiumPct),
          buyerStanding,
        );
        return {
          lotId: flowerLot.id,
          cropId,
          grade,
          gradeDiscountRate: GRADE_DISCOUNTS[grade] ?? 0,
          buyerStanding,
          headlinePremiumPct,
          effectivePremiumPct,
          basePriceCentsPerUnit,
          channelPriceCentsPerUnit,
          netQuoteCentsPerUnit: qualityAdjustedPriceCents(
            channelPriceCentsPerUnit,
            grade,
          ),
          saleChannel: 'florist_direct',
          enablingTool: 'sell_direct',
        };
      })();
      const storageDaysLadder = [0, 30, 60, 120, 180, 240, 365].map((days) => ({
        daysInStorage: days,
        'US No. 1': grainGradeAfterStorageDays(
          'US No. 1',
          days,
          storageSensitive,
        ),
        'US No. 2': grainGradeAfterStorageDays(
          'US No. 2',
          days,
          storageSensitive,
        ),
        'US No. 3': grainGradeAfterStorageDays(
          'US No. 3',
          days,
          storageSensitive,
        ),
        malting: grainGradeAfterStorageDays('malting', days, storageSensitive),
        feed: grainGradeAfterStorageDays('feed', days, storageSensitive),
      }));
      return {
        state,
        code: 'OK',
        data: {
          cropId,
          gradeDiscounts: { ...GRADE_DISCOUNTS },
          canonicalGradeDiscounts: { ...CANONICAL_GRADE_DISCOUNTS },
          defaultDiscountRate: canonicalGradeDiscountRate('US No. 1'),
          testWeight: grainTestWeightBand(cropId, quality),
          maltingPremiumCentsPerBu: MALTING_PREMIUM_CENTS_PER_BU,
          maltingFeedDiscountCentsPerBu: MALTING_FEED_DISCOUNT_CENTS_PER_BU,
          maltingSpecBand: {
            proteinPct: [
              MALTING_PROTEIN_BAND_PCT.min,
              MALTING_PROTEIN_BAND_PCT.max,
            ],
            moisturePct: [0, 13.5],
            germinationPct: [95, 100],
          },
          maltingFeedFallbackFormula:
            'failed malting spec pays the grade-adjusted market quote minus the published feed discount',
          contractFallbackFactor: CONTRACT_FALLBACK_FACTOR,
          contractFallbackPriceCents: contractFallbackPriceCents(10000),
          storageDaysLadder: {
            storageSensitive,
            effectiveDaysPerStoredDay: storageSensitive ? 1.5 : 1,
            checkpoints: storageDaysLadder,
          },
          ...(cropId === 'sugar_beet'
            ? {
                sugarBeetBands: {
                  sugarContentPct: {
                    min: SUGAR_BEET_QUALITY_BANDS.sugarContentPct.min,
                    max: SUGAR_BEET_QUALITY_BANDS.sugarContentPct.max,
                  },
                  tarePct: {
                    min: SUGAR_BEET_QUALITY_BANDS.tarePct.min,
                    max: SUGAR_BEET_QUALITY_BANDS.tarePct.max,
                  },
                  usNo1: SUGAR_BEET_QUALITY_BANDS.usNo1,
                  usNo2: SUGAR_BEET_QUALITY_BANDS.usNo2,
                  valueFactor: SUGAR_BEET_QUALITY_BANDS.valueFactor,
                  valueFactorFormula:
                    'clamp(1 + (sugarPct - 16.5) * 0.03 - max(0, tarePct - 6) * 0.006, 0.75, 1.2)',
                },
                sugarBeetEnablingTool: 'get_field_status',
              }
            : {}),
          ...(flowerCrop
            ? {
                flowerGradeOrder: [...FLOWER_GRADES],
                flowerGradeLadder: FLOWER_GRADES.map((grade) => ({
                  grade,
                  haircutPct: Math.round((GRADE_DISCOUNTS[grade] ?? 0) * 100),
                })),
                ...(flowerQuote === undefined ? {} : { flowerQuote }),
              }
            : {}),
          enablingTool: flowerCrop ? 'sell_direct' : 'sell_spot',
        },
      };
    },
  },
};

const getCullQuote: Entry = {
  order: 74.7,
  tool: {
    name: 'get_cull_quote',
    domain: 'markets',
    action: 'get_cull_quote',
    phase: '*',
    readOnly: true,
    description:
      'Pre-sale cull price per head from state-derived species weight, condition and published class/timing curves; caller prices are ignored.',
    inputSchema: schemaWithExtraArgs('get_cull_quote', 'markets', {
      avgWeightKg: { type: 'number' },
    }),
    invoke: (state, args, context) => {
      const input = asRecord(args);
      const herd = state.livestock.find(
        (candidate) =>
          candidate.id === stringArgAny(input, 'herdId', 'herd_id'),
      );
      const speciesId =
        herd?.speciesId || stringArgAny(input, 'speciesId', 'species') || '';
      if (speciesId.length === 0) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: { field: 'speciesId' },
        };
      }
      const ignoredArgs = [
        'avgWeightKg',
        'avg_weight_kg',
        'cullClass',
        'cull_class',
        'monthsLate',
        'months_late',
      ].filter((key) => input[key] !== undefined);
      const priceCentsPerKg = DEFAULT_CULL_PRICE_CENTS_PER_KG[speciesId] ?? 0;
      if (herd !== undefined) {
        const quote = cullQuoteForHerd(state, herd, context);
        return {
          state,
          code: 'OK',
          data: {
            speciesId: herd.speciesId,
            herdId: herd.id,
            priceCentsPerKg,
            ...quote,
            ignoredArgs,
            enablingTool: 'manage_livestock action:sell',
          },
        };
      }
      // Without a named herd there is no state to derive class or lateness
      // from, so quote the species default schedule and echo any caller
      // weight/class/timing as ignored.
      const avgWeightKg = DEFAULT_CULL_WEIGHT_KG[speciesId] ?? 0;
      const basePriceCentsPerHead = defaultCullPriceCentsPerHead({
        speciesId,
        avgWeightKg,
        priceCentsPerKg,
      });
      const curve = cullPriceCurve({
        basePriceCentsPerHead,
        monthsLate: 0,
      });
      return {
        state,
        code: 'OK',
        data: {
          speciesId,
          herdId: null,
          avgWeightKg,
          priceCentsPerKg,
          ...curve,
          ignoredArgs,
          enablingTool: 'manage_livestock action:sell',
        },
      };
    },
  },
};

const getCalfQuote: Entry = {
  order: 74.71,
  tool: {
    name: 'get_calf_quote',
    domain: 'markets',
    action: 'get_calf_quote',
    phase: '*',
    readOnly: true,
    description:
      'Pre-sale calf grade and per-head quote from persisted herd weight, body condition, welfare and marbling EPD records; caller prices and grades are ignored.',
    invoke: (state, args) => {
      const input = asRecord(args);
      const herd = state.livestock.find(
        (candidate) =>
          candidate.id === stringArgAny(input, 'herdId', 'herd_id'),
      );
      if (herd === undefined) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: { field: 'herdId' },
        };
      }
      const quote = calfPreSaleQuote({ state, herd });
      const ignoredArgs = [
        'priceCentsPerHead',
        'priceCentsPerKg',
        'calfGrade',
        'grade',
        'marblingEpd',
      ].filter((key) => input[key] !== undefined);
      return {
        state,
        code: 'OK',
        data: {
          herdId: herd.id,
          speciesId: herd.speciesId,
          ...quote,
          ignoredArgs,
        },
      };
    },
  },
};

const getAuctionQuote: Entry = {
  order: 74.8,
  tool: {
    name: 'get_auction_quote',
    domain: 'markets',
    action: 'get_auction_quote',
    phase: '*',
    readOnly: true,
    description:
      'Deterministic pre-listing auction estimate: engine gross from state-derived book, condition and hours, net settlement fees and a bid ladder, without mutating state. Pass machineId for a machine or speciesId/head for livestock. For livestock the quote uses the same book value, welfare multiplier, seeded ladder and reserve basis as `manage_livestock action=auction`, and accepts herdId and reserveBasis (book|premium).',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        machineId: { type: 'string' },
        machine_id: { type: 'string' },
        head: { type: 'number' },
        speciesId: { type: 'string' },
        species: { type: 'string' },
        herdId: { type: 'string' },
        herd_id: { type: 'string' },
        reserveBasis: {
          type: 'string',
          enum: ['book', 'premium'],
          description:
            'Published reserve basis used by the ring; book is 85% of book value, premium sits above the bid band.',
        },
      },
    },
    invoke: (state, args, context) => {
      const input = asRecord(args);
      const machineId = stringArgAny(input, 'machineId', 'machine_id');
      const machine = state.machinery.machines.find(
        (candidate) => candidate.machineId === machineId,
      );
      const head = numberArg(input, 'head', 1);
      if (machineId.length === 0 && !Number.isFinite(head)) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: { field: 'machineId' },
        };
      }
      const seed = seedFor(context);
      if (machine !== undefined) {
        const ignoredArgs = ['bookCents', 'condition'].filter(
          (key) => input[key] !== undefined,
        );
        // F49-02: the pre-listing estimate and the settlement use one shared
        // valuation authority; the persisted NAV resale mark caps the hammer.
        const liveListing = (state.machineAuctions ?? []).find(
          (listing) =>
            listing.machineId === machineId &&
            (listing.status === 'open' ||
              listing.status === 'relisted' ||
              listing.status === 'not_sold'),
        );
        const quote = machineryAuctionQuoteFor(
          state,
          machine,
          seed,
          liveListing?.relistCount ?? 0,
        );
        return {
          state,
          code: 'OK',
          data: {
            kind: 'machinery',
            machineId,
            bookCents: quote.bookCents,
            navMarkCents: quote.navMarkCents,
            grossCents: quote.grossCents,
            uncappedGrossCents: quote.uncappedGrossCents,
            cappedByAuthority: quote.cappedByAuthority,
            authorityCeilingCents: quote.authorityCeilingCents,
            wearPct: quote.wearPct,
            agingPct: quote.agingPct,
            noisePct: quote.noisePct,
            settlement: quote.settlement,
            valuationBasis: 'persisted_nav_resale_plus_bounded_noise',
            ignoredArgs,
            enablingTool: 'list_machine_auction',
          },
        };
      }
      const speciesId = stringArgAny(input, 'speciesId', 'species');
      const herdIdArg = stringArgAny(input, 'herdId', 'herd_id');
      const headCount = Math.max(1, Math.floor(head));
      const selectedHerd =
        herdIdArg.length > 0
          ? state.livestock.find((candidate) => candidate.id === herdIdArg)
          : speciesId.length > 0
            ? state.livestock.find(
                (candidate) => candidate.speciesId === speciesId,
              )
            : state.livestock[0];
      const reserveBasisArg = stringArg(input, 'reserveBasis');
      if (
        reserveBasisArg !== '' &&
        reserveBasisArg !== 'book' &&
        reserveBasisArg !== 'premium'
      ) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: { reserveBasis: reserveBasisArg, allowed: ['book', 'premium'] },
        };
      }
      const reserveBasis: AuctionReserveBasis =
        reserveBasisArg === 'premium' ? 'premium' : 'book';
      if (selectedHerd === undefined) {
        const referenceCents = defaultCullPriceCentsPerHead({
          speciesId: speciesId.length === 0 ? 'dairy_cow' : speciesId,
        });
        return {
          state,
          code: 'OK',
          data: {
            kind: 'livestock',
            head: headCount,
            referenceCentsPerHead: referenceCents,
            bids: auctionBidsFromPrice({
              head: headCount,
              priceCentsPerHead: referenceCents,
              seedDraws: [0.25, 0.5, 0.75],
            }),
            fees: auctionFeeSchedule({ head: headCount }),
            reserveBasis,
            reserveCentsPerHead: Math.round(
              referenceCents *
                (reserveBasis === 'premium' ? 1 : AUCTION_RESERVE_FRACTION),
            ),
            enablingTool: 'manage_livestock',
            enablingArgs: { action: 'auction', headCount },
            note: 'no owned herd matched; quote uses the published default cull price',
          },
        };
      }
      // Same seeded draws, book authority, welfare multiplier and spread as
      // the live ring, so the pre-sale quote is the ladder that settles.
      const draws = [0, 1, 2].map((index) =>
        uniform(
          seed,
          'livestock',
          state.clock.day,
          rngPhaseCoordinate(
            state.clock.yearIndex,
            state.clock.phase,
            'auction',
            selectedHerd.id,
          ),
          index,
        ),
      );
      const pricing = auctionLotPricing({
        state,
        herd: selectedHerd,
        head: headCount,
        seedDraws: draws,
        reserveBasis,
        ...(context?.catalog === undefined ? {} : { catalog: context.catalog }),
      });
      return {
        state,
        code: 'OK',
        data: {
          kind: 'livestock',
          herdId: selectedHerd.id,
          speciesId: selectedHerd.speciesId,
          head: headCount,
          referenceCentsPerHead: pricing.welfareAdjustedBaseCentsPerHead,
          baseCentsPerHead: pricing.baseCentsPerHead,
          bids: pricing.bids,
          appliedBidSpreadFraction: pricing.spreadFraction,
          reserveCentsPerHead: pricing.reserveCentsPerHead,
          reserveBasis: pricing.reserveBasis,
          welfareMultiplier: pricing.welfareMultiplier,
          ...(pricing.carcassGrade === null
            ? {}
            : {
                carcassGrade: pricing.carcassGrade,
                gradeMultiplier: pricing.gradeMultiplier,
              }),
          fees: auctionFeeSchedule({ head: headCount }),
          enablingTool: 'manage_livestock',
          enablingArgs: {
            action: 'auction',
            herdId: selectedHerd.id,
            headCount,
          },
        },
      };
    },
  },
};

const getLotProvenance: Entry = {
  order: 74.9,
  tool: {
    name: 'get_lot_provenance',
    domain: 'markets',
    action: 'get_lot_provenance',
    phase: '*',
    readOnly: true,
    description:
      'Pre-sale lot lineage readout: stable id, product, source origin, traceability completeness, storage temperature, chain-of-custody status and finished-good flower lineage.',
    invoke: (state, args) => {
      const input = asRecord(args);
      const selectedLot = lotFor(state, input);
      const lots = selectedLot === undefined ? state.inventory : [selectedLot];
      const rows = lots.map((lot) => {
        const rawBunchLot =
          lot.productId.startsWith('processed_') &&
          lot.processedFromLotId !== undefined
            ? state.inventory.find(
                (candidate) => candidate.id === lot.processedFromLotId,
              )
            : undefined;
        const flower = rawBunchLot?.storageQuality?.flowerQuality;
        return {
          id: lot.id,
          productId: lot.productId,
          quantity: lot.quantity,
          grade: lot.grade ?? null,
          traceable: traceabilityComplete(lot),
          provenanceLotId: traceabilityLotId(lot),
          binTemperatureC: lotBinTemperatureC(lot),
          sourceLotId: rawBunchLot?.id ?? lot.seedLotId ?? null,
          ...(rawBunchLot === undefined
            ? {}
            : {
                rawBunchLotId: rawBunchLot.id,
                rawBunch: {
                  id: rawBunchLot.id,
                  productId: rawBunchLot.productId,
                  quantity: rawBunchLot.quantity,
                  grade: rawBunchLot.grade ?? null,
                  traceabilityLotId: traceabilityLotId(rawBunchLot),
                  ...(flower === undefined
                    ? {}
                    : { flowerQuality: { ...flower } }),
                },
              }),
        };
      });
      return {
        state,
        code: 'OK',
        data: { lots: rows, enablingTool: 'get_chain_audit' },
      };
    },
  },
};

const getFuturesPositions: Entry = {
  order: 75,
  tool: {
    name: 'get_futures_positions',
    domain: 'markets',
    action: 'get_futures_positions',
    phase: '*',
    readOnly: true,
    description:
      'Book of open futures positions with current engine marks, unrealized P&L, maintenance floor and expiry from live market state. Unrealized P&L is marked to market in NAV nightly; cash settles only at close, expiry or forced liquidation.',
    invoke: (state) => {
      const market = state.market;
      const positions = market?.positions ?? [];
      const nightly = new Map(
        nightlyPositionMarks(state, state.clock).map((row) => [
          row.positionId,
          row,
        ]),
      );
      const rows = positions.map((position) => {
        const markCents = market
          ? futuresMarkPriceCents(
              market,
              position,
              state.clock.yearIndex,
              state.clock.day,
            )
          : position.entryPriceCents;
        const notional = markCents * position.quantityBu;
        const night = nightly.get(position.id);
        return {
          ...position,
          markCents,
          unrealizedPnlCents:
            night?.pnlCents ??
            (position.side === 'long'
              ? (markCents - position.entryPriceCents) * position.quantityBu
              : (position.entryPriceCents - markCents) * position.quantityBu),
          initialMarginAtMarkCents: Math.round(
            notional * FUTURES_INITIAL_MARGIN_RATE,
          ),
          marginBasis: 'mark',
          maintenanceFloorCents:
            night?.marginFloorCents ??
            (market
              ? futuresMaintenanceFloorCents(state, position, markCents)
              : Math.round(notional * FUTURES_MAINTENANCE_MARGIN_RATE)),
          marginCallRisk:
            position.marginCents + (night?.pnlCents ?? 0) <
            (night?.marginFloorCents ??
              (market
                ? futuresMaintenanceFloorCents(state, position, markCents)
                : Math.round(notional * FUTURES_MAINTENANCE_MARGIN_RATE))),
        };
      });
      const hasMarginCall = rows.some(
        (row) => row.marginCallDeadlineDay !== undefined,
      );
      return {
        state,
        code: 'OK',
        data: {
          positions: rows,
          enablingTool:
            rows.length === 0
              ? 'buy_futures'
              : hasMarginCall
                ? 'deposit_futures_margin'
                : 'close_position',
        },
      };
    },
  },
};

const getContractTerms: Entry = {
  order: 75.1,
  tool: {
    name: 'get_contract_terms',
    domain: 'markets',
    action: 'get_contract_terms',
    phase: '*',
    readOnly: true,
    description:
      'Open forward contract terms with the live spot quote, published fee bands, prospective roll/cancel fees and force-majeure claim status.',
    invoke: (state, args) => {
      const input = asRecord(args);
      const contractId = stringArgAny(input, 'contractId', 'contract_id');
      const contracts =
        contractId.length === 0
          ? (state.market?.contracts ?? [])
          : (state.market?.contracts ?? []).filter(
              (contract) => contract.id === contractId,
            );
      const market = state.market;
      const spotForCrop = (cropId: string): number =>
        market === undefined ? 0 : marketPrice(market, cropId);
      const rows = contracts.map((contract) => {
        const spotCents = spotForCrop(contract.cropId);
        // Only advertise actions the contract's status can actually accept:
        // an open contract can roll/cancel/appeal, a pending-payment one is
        // waiting on collection, and a closed/excused contract takes none.
        const enablingTool =
          contract.status === 'open'
            ? 'roll_forward_contract'
            : contract.status === 'pending_payment'
              ? 'get_contract_settlement'
              : undefined;
        const enablingTools =
          contract.status === 'open'
            ? [
                'roll_forward_contract',
                'cancel_forward_contract',
                'claim_force_majeure',
                'file_force_majeure',
              ]
            : contract.status === 'pending_payment'
              ? ['get_contract_settlement']
              : [];
        return {
          ...contract,
          spotCents,
          offerCents: forwardOfferPriceCents(spotCents),
          feeBands: contractFeeBandMenu(),
          effectiveMinimumPriceFeeCentsPerBu:
            effectiveMinimumPriceFeeCentsPerBu(
              contract.priceCentsPerUnit || spotCents,
            ),
          ...(enablingTool === undefined ? {} : { enablingTool }),
          ...(enablingTools.length === 0 ? {} : { enablingTools }),
        };
      });
      const zeroTicks = state.forceMajeure?.zeroTicks ?? 0;
      const windowTicks = state.forceMajeure?.windowTicks ?? 0;
      const inspectorSignoff =
        (state.programsState?.applications ?? []).some((entry) =>
          entry.startsWith('safety_inspection_done:'),
        ) || state.notices.some((n) => n.code === 'SAFETY_INSPECTION_DONE');
      const weatherRecord = windowTicks > 0 && zeroTicks >= windowTicks;
      const expired =
        state.forceMajeure === undefined
          ? false
          : forceMajeureRecordExpired(state.forceMajeure, state.clock);
      const claim = forceMajeureClaimStatus({
        filed: state.forceMajeure?.filed === true && !expired,
        inspectorSignoff,
        weatherRecord,
      });
      void input;
      return {
        state,
        code: 'OK',
        data: {
          contracts: rows,
          feeBands: contractFeeBandMenu(),
          claim: {
            ...claim,
            inspectorSignoff,
            weatherRecord,
            expired,
            filingTool: 'file_force_majeure',
            appealTool: 'claim_force_majeure',
          },
          enablingTool: 'cancel_forward_contract',
          enablingTools: [
            'roll_forward_contract',
            'cancel_forward_contract',
            'claim_force_majeure',
            'file_force_majeure',
          ],
        },
      };
    },
  },
};

const getContractSettlement: Entry = {
  order: 75.2,
  tool: {
    name: 'get_contract_settlement',
    domain: 'markets',
    action: 'get_contract_settlement',
    phase: '*',
    readOnly: true,
    description:
      'Read-only settlement lines for forward contracts: pricing variant, price, grade, shrink/drying, fees, shortfall and posting account.',
    invoke: (state, args) => {
      const input = asRecord(args);
      const contractId = stringArgAny(input, 'contractId', 'contract_id');
      const contracts = (state.market?.contracts ?? []).filter(
        (contract) => contractId.length === 0 || contract.id === contractId,
      );
      const rows = contracts.map((contract) => ({
        id: contract.id,
        cropId: contract.cropId,
        buyer: contract.buyer,
        pricingVariant: contract.pricingVariant ?? contract.type ?? 'forward',
        priceCentsPerUnit: contract.priceCentsPerUnit,
        standingMultiplier: contract.receipt?.standingMultiplier ?? null,
        standingAdjustedPriceCents:
          contract.receipt?.standingAdjustedPriceCents ?? null,
        signingFeeCents: contract.signingFeeCents ?? 0,
        deliveredQuantity: contract.deliveredQuantity,
        grossDeliveredQuantity: contract.grossDeliveredQuantity ?? null,
        scaleShrinkQuantity: contract.scaleShrinkQuantity ?? 0,
        dryingFeeCents: contract.dryingFeeCents ?? 0,
        shortfallQuantity: contract.shortfallQuantity,
        shortfallBuybackSpotCents:
          contract.receipt?.shortfallBuybackSpotCents ?? null,
        shortfallAdderCentsPerUnit:
          contract.receipt?.shortfallAdderCentsPerUnit ?? null,
        settlementCents: contract.settlementCents,
        receivableCents: contract.receivableCents ?? 0,
        status: contract.status,
        enablingTool: 'get_contract_terms',
      }));
      return { state, code: 'OK', data: { settlements: rows } };
    },
  },
};

const getResidueStatus: Entry = {
  order: 75.3,
  tool: {
    name: 'get_residue_status',
    domain: 'observe',
    action: 'get_residue_status',
    phase: '*',
    readOnly: true,
    description:
      'Non-mutating residue and withdrawal readout for saleable lots, using the same engine test as a sale so risk, fine and failing lot ids are visible first.',
    invoke: (state, args, context) => {
      const input = asRecord(args);
      const productId =
        stringArgAny(input, 'productId', 'product') ||
        lotFor(state, input)?.productId ||
        '';
      if (productId.length === 0) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: { field: 'productId' },
        };
      }
      const lots = state.inventory.filter(
        (lot) => lot.productId === productId && lot.quantity > 0,
      );
      const aggregateWithdrawal = matchingWithdrawalActive(
        state.livestock,
        productId,
        state.clock.ticks,
      );
      const outcome = residueTestAcrossLots({
        seed: seedFor(context),
        productId,
        clock: state.clock,
        withdrawalActive: aggregateWithdrawal,
        lots,
        withdrawalActiveForLot: (lot) => {
          const probe = lotWithdrawalProbe(
            state.livestock,
            lot,
            state.clock.ticks,
            state.inventory,
          );
          return probe.lineageComplete
            ? probe.withdrawalActive
            : aggregateWithdrawal;
        },
      });
      return {
        state,
        code: 'OK',
        data: {
          productId,
          required: residueTestRequired(productId),
          residueTestFeeCents: RESIDUE_TEST_FEE_CENTS,
          ...outcome,
          enablingTool: 'sell_product',
        },
      };
    },
  },
};

const getDiseaseRisk: Entry = {
  order: 75.4,
  tool: {
    name: 'get_disease_risk',
    domain: 'observe',
    action: 'get_disease_risk',
    phase: '*',
    readOnly: true,
    description:
      'Persisted leaf-wetness disease pressure and treatment band per field, readable without paying for a scouting work order.',
    invoke: (state, args, context) => {
      const input = asRecord(args);
      const field = fieldFor(state, input);
      const fields = field === undefined ? state.fields : [field];
      const cropCatalog = context?.catalog?.crops.crops ?? [];
      const rows = fields.map((candidate) => {
        const stand = candidate.cropStand;
        const infectionPressure = stand?.infectionPressure ?? 0;
        const leafWetnessHours = stand?.leafWetnessHours ?? 0;
        const coverShare =
          candidate.protectedStructure === undefined
            ? 1
            : protectedCoverShare(candidate);
        const greenhouseDiseaseFactorValue =
          candidate.greenhouseClimate === undefined
            ? 1
            : 1 +
              (greenhouseDiseaseFactor({
                humidityPct: candidate.greenhouseClimate.humidityPct,
                beneficialReleases:
                  candidate.greenhouseClimate.beneficialReleases,
              }) -
                1) *
                coverShare;
        const pressure = Math.min(
          1,
          infectionPressure * greenhouseDiseaseFactorValue,
        );
        const profile =
          stand === undefined
            ? undefined
            : treatmentProfileForGuild({
                cropId: stand.cropId,
                guild: 'disease',
                ...(stand.stage === undefined ? {} : { stage: stand.stage }),
              });
        const crop = cropCatalog.find(
          (entry) => entry.id === (stand?.cropId ?? ''),
        );
        const catalogValue = pestCropValueCentsPerAcre(crop);
        const stageSusceptible =
          profile === undefined
            ? false
            : stand?.stage === undefined ||
              profile.susceptibleStages === undefined ||
              profile.susceptibleStages.includes(stand.stage);
        const decision =
          profile === undefined
            ? undefined
            : pestTreatmentDecision({
                profile,
                pressure,
                cropValueCentsPerAcre:
                  catalogValue ?? PEST_ALERT_CROP_VALUE_CENTS_PER_ACRE,
                stageSusceptible,
                ...(stand?.cropId === undefined
                  ? {}
                  : { cropId: stand.cropId }),
              });
        const treatmentBand =
          decision !== undefined
            ? decision.treat
              ? 'treat'
              : profile !== undefined && pressure >= profile.actionThreshold
                ? 'watch'
                : 'clear'
            : infectionPressure >= 0.5
              ? 'treat'
              : infectionPressure >= 0.25
                ? 'watch'
                : 'clear';
        return {
          fieldId: candidate.id,
          cropId: stand?.cropId ?? null,
          infectionPressure,
          leafWetnessHours,
          greenhouseDiseaseFactor: greenhouseDiseaseFactorValue,
          ...(profile === undefined
            ? {}
            : {
                profileId: profile.id,
                profileName: profile.name,
                actionThreshold: profile.actionThreshold,
                susceptibleStages: profile.susceptibleStages ?? null,
                stageSusceptible,
                enablingTool: decision?.treat
                  ? ('spray_field' as const)
                  : ('scout_field' as const),
              }),
          ...(decision === undefined
            ? {}
            : {
                economicThreshold: decision.economicThreshold,
                preventableLossCentsPerAcre:
                  decision.preventableLossCentsPerAcre,
                netBenefitCentsPerAcre: decision.netBenefitCentsPerAcre,
                valueBasis:
                  catalogValue === undefined
                    ? ('provisional_flat_proxy' as const)
                    : ('catalog' as const),
              }),
          treatmentBand,
        };
      });
      return {
        state,
        code: 'OK',
        data: { fields: rows, enablingTool: 'scout_field' },
      };
    },
  },
};

const getDisasterAidStatus: Entry = {
  order: 75.5,
  tool: {
    name: 'get_disaster_aid_status',
    domain: 'observe',
    action: 'get_disaster_aid_status',
    phase: '*',
    readOnly: true,
    description:
      'Pre-filing disaster-aid status: every active eligible event (filed or not), the existing filing, required and missing documents, acres cap, pool remaining and notice deadline.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        kind: {
          type: 'string',
          enum: ['feed', 'grazing'],
          description: 'Disaster-aid kind to inspect (defaults to feed).',
        },
      },
    },
    invoke: (state, args) => {
      const input = asRecord(args);
      const rawKind = stringArgAny(input, 'kind');
      const kind = rawKind === '' ? 'feed' : rawKind;
      if (!(DISASTER_AID_KINDS as readonly string[]).includes(kind)) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: { kind: rawKind, allowed: [...DISASTER_AID_KINDS] },
        };
      }
      const aidKind = kind as DisasterAidKind;
      const status = disasterAidStatus(state, aidKind);
      const rows = status.events.map((row) => ({
        ...row,
        filed: row.documents.length > 0,
      }));
      return {
        state,
        code: 'OK',
        data: {
          kind: status.kind,
          events: rows,
          poolRemainingCents: status.poolRemainingCents,
          requiredDocuments: status.requiredDocuments,
          maxAcres: status.maxAcres,
          enablingTool: status.enablingTool,
        },
      };
    },
  },
};

const getSpatialExposure: Entry = {
  order: 75.6,
  tool: {
    name: 'get_spatial_exposure',
    domain: 'observe',
    action: 'get_spatial_exposure',
    phase: '*',
    readOnly: true,
    description:
      'Pairwise field distances and convective-rain correlations from persisted or derived field centroids, so diversified and concentrated footprints can be compared. Includes an average correlation, distance spread, a labelled diversification verdict and whether the run couples microclimate location to grid settlement.',
    invoke: (state, args) => {
      const input = asRecord(args);
      const only = fieldFor(state, input);
      const fields = only === undefined ? state.fields : [only];
      const locations = fields.map((field) => {
        const profile = fieldWeatherProfileForField(field);
        return {
          fieldId: field.id,
          locationM: profile.locationM ?? fieldLocationFromId(field.id),
        };
      });
      const pairs = locations.flatMap((left, leftIndex) =>
        locations.slice(leftIndex + 1).map((right) => {
          const distanceKm =
            Math.hypot(
              left.locationM.xM - right.locationM.xM,
              left.locationM.yM - right.locationM.yM,
            ) / 1000;
          return {
            a: left.fieldId,
            b: right.fieldId,
            distanceKm,
            correlation: convectiveRainCorrelation(distanceKm),
          };
        }),
      );
      const averageCorrelation =
        pairs.length === 0
          ? 1
          : pairs.reduce((sum, pair) => sum + pair.correlation, 0) /
            pairs.length;
      const distances = pairs.map((pair) => pair.distanceKm);
      return {
        state,
        code: 'OK',
        data: {
          fields: locations,
          pairs,
          averageCorrelation,
          diversification: {
            fieldCount: locations.length,
            meanPairwiseCorrelation: averageCorrelation,
            minDistanceKm:
              distances.length === 0 ? null : Math.min(...distances),
            maxDistanceKm:
              distances.length === 0 ? null : Math.max(...distances),
            meanDistanceKm:
              distances.length === 0
                ? null
                : distances.reduce((sum, value) => sum + value, 0) /
                  distances.length,
            verdict:
              locations.length < 2
                ? 'single-field'
                : averageCorrelation <= 0.5
                  ? 'diversified'
                  : averageCorrelation <= 0.75
                    ? 'moderate'
                    : 'concentrated',
          },
          microclimateGridCouplingEnabled: microclimateGridCouplingEnabledFor(
            state.runConfig,
          ),
          enablingTool: 'set_field_microclimate',
        },
      };
    },
  },
};

const setFieldMicroclimate: Entry = {
  order: 75.7,
  tool: {
    name: 'set_field_microclimate',
    domain: 'field_work',
    action: 'set_field_microclimate',
    phase: 'M/A/E',
    description:
      'Commission a bounded field microclimate survey and persist the profile (elevation, frost pocket, drydown, hail multiplier and optional centroid). Each field pays a survey fee once per day; hail multiplier is floored at 0.25x and drydown at 0.01 %/day, and no weather or price authority is invented.',
    invoke: (state, args, context) => {
      const input = asRecord(args);
      const field = fieldFor(state, input);
      if (field === undefined) {
        return { state, code: 'VALIDATION_ERROR', data: { field: 'fieldId' } };
      }
      const surveyOnceKey = `microclimate-survey:${field.id}:${state.clock.yearIndex}:${state.clock.day}`;
      const alreadySurveyed = hasLedgerOnceKey(state.ledger, surveyOnceKey);
      if (
        !alreadySurveyed &&
        state.finance.cashCents < SET_FIELD_MICROCLIMATE_SURVEY_CENTS
      ) {
        return {
          state,
          code: 'INSUFFICIENT_FUNDS',
          data: {
            enablingTool: 'borrow_operating_line',
            requiredCents: SET_FIELD_MICROCLIMATE_SURVEY_CENTS,
            cashCents: state.finance.cashCents,
          },
        };
      }
      const current = fieldWeatherProfileForField(field);
      const bounded = (value: number, min: number, max: number): number =>
        Math.min(max, Math.max(min, value));
      const locationValue = input['locationM'];
      const locationM =
        typeof locationValue === 'object' && locationValue !== null
          ? {
              xM: bounded(
                numberArg(locationValue as Record<string, unknown>, 'xM'),
                -5000,
                5000,
              ),
              yM: bounded(
                numberArg(locationValue as Record<string, unknown>, 'yM'),
                -5000,
                5000,
              ),
            }
          : current.locationM;
      const profile = {
        relativeElevationM: bounded(
          numberArg(
            input,
            'relativeElevationM',
            current.relativeElevationM ?? 0,
          ),
          -50,
          50,
        ),
        frostPocketOffsetC: bounded(
          numberArg(
            input,
            'frostPocketOffsetC',
            current.frostPocketOffsetC ?? 0,
          ),
          -FROST_POCKET_OFFSET_LIMIT_C,
          FROST_POCKET_OFFSET_LIMIT_C,
        ),
        drydownRatePctPerDay: bounded(
          numberArg(
            input,
            'drydownRatePctPerDay',
            current.drydownRatePctPerDay ?? 0,
          ),
          0.01,
          10,
        ),
        hailRiskMultiplier: bounded(
          numberArg(
            input,
            'hailRiskMultiplier',
            current.hailRiskMultiplier ?? 1,
          ),
          0.25,
          3,
        ),
        locationM: locationM ?? fieldLocationFromId(field.id),
      };
      const ledger = postLedgerEntry(
        state.ledger,
        state.clock,
        `Microclimate soil survey ${field.id}`,
        [
          {
            accountId: 'professional_fees',
            direction: 'debit',
            amountCents: SET_FIELD_MICROCLIMATE_SURVEY_CENTS,
          },
          {
            accountId: 'cash',
            direction: 'credit',
            amountCents: SET_FIELD_MICROCLIMATE_SURVEY_CENTS,
          },
        ],
        surveyOnceKey,
      );
      const updated: FarmState = {
        ...state,
        ledger,
        ...(alreadySurveyed
          ? {}
          : {
              finance: {
                ...state.finance,
                cashCents:
                  state.finance.cashCents - SET_FIELD_MICROCLIMATE_SURVEY_CENTS,
              },
            }),
        fields: state.fields.map((candidate) =>
          candidate.id === field.id
            ? { ...candidate, microclimate: profile }
            : candidate,
        ),
      };
      return {
        state: updated,
        code: 'OK',
        data: {
          fieldId: field.id,
          microclimate: profile,
          seed: seedFor(context),
          costCents: alreadySurveyed ? 0 : SET_FIELD_MICROCLIMATE_SURVEY_CENTS,
          ledgerPosted: !alreadySurveyed,
        },
      };
    },
  },
};

const getFieldHarvestOutlook: Entry = {
  order: 75.8,
  tool: {
    name: 'get_field_harvest_outlook',
    domain: 'observe',
    action: 'get_field_harvest_outlook',
    phase: '*',
    readOnly: true,
    description:
      'Predicted harvest moisture and grade band per field from field-resolved weather and the engine calibrated drydown estimate, the delayed-harvest shatter risk from the stand maturity date and accrued standing shatter, and the noisy per-pass yield observation whose published band is narrowed by installed field sensors (a yield monitor tightens it).',
    invoke: (state, args, context) => {
      const input = asRecord(args);
      const field = fieldFor(state, input);
      const fields = field === undefined ? state.fields : [field];
      const seed = seedFor(context);
      const rows = fields.map((candidate) => {
        const stand = representativeFieldStand(candidate);
        const profile = fieldWeatherProfileForField(candidate);
        const profileDrydownRate = profile.drydownRatePctPerDay ?? 0;
        const handlingProfile = context?.catalog?.grainHandling.profiles.find(
          (entry) =>
            entry.crop_id === (stand?.cropId ?? '') ||
            (stand?.cropId === 'corn_early' && entry.crop_id === 'corn'),
        );
        // Full settlement moisture: the stand's own maturity ordinal plus the
        // field-resolved weather since maturity, not a fresh 7-day drydown from
        // an arbitrary default.
        const moisturePct =
          stand === undefined
            ? null
            : estimateHarvestMoisture(
                stand,
                handlingProfile,
                state.clock,
                seed,
                profileDrydownRate > 0 ? profileDrydownRate : undefined,
                state.climate,
                candidate,
              );
        const daysDelayed =
          stand === undefined ? 0 : harvestDelayDays(stand, state.clock);
        const biologicalYieldPerAcre =
          stand === undefined
            ? 0
            : biologicalYield(
                stand.yieldPotentialPerAcre,
                stand.cumulativeQuality,
              ) * harvestFloweringHeatFactor(stand);
        // Shatter risk comes from the settlement authority, including the
        // stand's accrued standing shatter and the real delay/dryness curve.
        const shatterFactor =
          stand === undefined
            ? 1
            : harvestShatterFactor({
                cropId: stand.cropId,
                harvestMoisturePct: moisturePct,
                daysDelayed,
                biologicalYieldPerAcre,
                isProduceHarvest:
                  produceHoldingDays(stand.cropId) !== undefined,
                ...(stand.shatterPct === undefined
                  ? {}
                  : { standingShatterPct: stand.shatterPct }),
              });
        const shatterRiskPct =
          stand === undefined
            ? null
            : Math.round((1 - shatterFactor) * 1000) / 10;
        // Projected harvested yield per acre, using the same settlement curve
        // the harvest explain block reads, so the per-pass yield observation
        // observes a real engine figure and never its own invention.
        const harvestLossPct =
          stand === undefined || moisturePct === null
            ? 0
            : moistureCoupledHarvestLossPct({
                moisturePct,
                safeMoisturePct:
                  handlingProfile?.safe_storage_moisture_pct?.max ??
                  FALLBACK_SAFE_MOISTURE_PCT,
                dryShatterMoisturePct: 0,
                daysDelayed,
                baseLossPct: HARVEST_BASE_LOSS_PCT,
              });
        const harvestedYieldPerAcre =
          stand === undefined
            ? 0
            : harvestedYield(
                biologicalYieldPerAcre,
                (1 - harvestLossPct / 100) * shatterFactor,
                1,
                { fieldHistory: candidate.fieldHistory, cropId: stand.cropId },
              );
        const current = {
          yearIndex: state.clock.yearIndex,
          day: state.clock.day,
        };
        return {
          fieldId: candidate.id,
          cropId: stand?.cropId ?? null,
          // A fallow field has no stand, so there is no harvest moisture to
          // predict; publish null rather than a fabricated corn number.
          predictedMoisturePct: stand === undefined ? null : moisturePct,
          daysDelayed: stand === undefined ? null : daysDelayed,
          shatterRiskPct,
          // Per-pass yield observation whose published band is narrowed by
          // active field sensors; null on a fallow field with no stand.
          yieldObservation:
            stand === undefined
              ? null
              : observeFieldYieldPerAcre({
                  fieldId: candidate.id,
                  canonicalYieldPerAcre: harvestedYieldPerAcre,
                  sensors: state.extendedSystems?.infoNetwork?.sensors,
                  current,
                  seed,
                  serviceSensors: state.sensors,
                  fieldAcres: candidate.acres,
                }),
          shatterBasis:
            'delayed-harvest and standing shatter (soybean uses the calibrated moisture curve); timely dry corn/sorghum/small-grain harvests take no shatter on this curve',
          standingShatterPct: stand?.shatterPct ?? null,
          testWeight: grainTestWeightBand(
            stand?.cropId ?? 'corn',
            stand?.cumulativeQuality ?? 0.7,
          ),
          hailRiskMultiplier: profile.hailRiskMultiplier ?? 1,
          // Publish the same severe-moisture gate the elevator sale enforces
          // so a wet harvest shows the dry-batch prerequisite before sale.
          moistureGate:
            stand === undefined || moisturePct === null
              ? null
              : (() => {
                  const gate = assertLotSaleable(
                    {
                      productId: stand.cropId,
                      moisturePct,
                      unit: 'bu',
                    },
                    context?.catalog?.grainHandling,
                  );
                  return gate;
                })(),
          enablingTool: 'harvest_field',
        };
      });
      return { state, code: 'OK', data: { fields: rows } };
    },
  },
};

const assessHiveSitingTool: Entry = {
  order: 75.9,
  tool: {
    name: 'assess_hive_siting',
    domain: 'apiary',
    action: 'assess_hive_siting',
    phase: '*',
    readOnly: true,
    description:
      'Full hive-siting assessment for a candidate site, including colony/herd health cost, hazard and drift exposure plus the nearest sensitive neighbour.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        siteKind: {
          type: 'string',
          enum: [...HIVE_SITE_KINDS],
        },
        site_kind: {
          type: 'string',
          enum: [...HIVE_SITE_KINDS],
        },
        neighbourDistanceKm: { type: 'number', minimum: 0 },
        distanceKm: { type: 'number', minimum: 0 },
      },
    },
    invoke: (state, args) => {
      const input = asRecord(args);
      const siteKind = stringArgAny(input, 'siteKind', 'site_kind') || 'yard';
      const sensitive = nearestSensitiveNeighbour(state);
      const neighbourDistanceKm = numberArg(
        input,
        'neighbourDistanceKm',
        numberArg(input, 'distanceKm', sensitive?.distanceKm ?? 5),
      );
      const assessment = assessHiveSiting(siteKind, { neighbourDistanceKm });
      return {
        state,
        code: 'OK',
        data: {
          siteKind,
          ...assessment,
          nearestSensitiveNeighbour: sensitive ?? null,
          enablingTool: 'manage_bees',
        },
      };
    },
  },
};

// @lat: [[events-markets#Markets and risks#Contracts and futures]]
export const quotesToolEntries: readonly OrderedToolDefinition[] = [
  getSpotQuote,
  getFuturesCurve,
  getOptionContracts,
  getMarketChannels,
  getQualitySchedule,
  getCullQuote,
  getCalfQuote,
  getAuctionQuote,
  getLotProvenance,
  getFuturesPositions,
  getContractTerms,
  getContractSettlement,
  getResidueStatus,
  getDiseaseRisk,
  getDisasterAidStatus,
  getSpatialExposure,
  setFieldMicroclimate,
  getFieldHarvestOutlook,
  assessHiveSitingTool,
];
