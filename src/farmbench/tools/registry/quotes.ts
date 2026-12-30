import { assessHiveSiting } from '../../engine/apiary-quality.ts';
import { getBuyerStanding } from '../../engine/buyer-standing.ts';
import { convectiveRainCorrelation } from '../../engine/calibrated-weather.ts';
import { activeCertifications } from '../../engine/certifications.ts';
import { nearestSensitiveNeighbour } from '../../engine/community.ts';
import {
  estimateHarvestMoisture,
  harvestDelayDays,
} from '../../engine/crop-completion.ts';
import { harvestShatterFactor } from '../../engine/crop-completion-harvest.ts';
import {
  grainTestWeightBand,
  produceHoldingDays,
  SUGAR_BEET_QUALITY_BANDS,
} from '../../engine/crop-quality.ts';
import {
  harvestFloweringHeatFactor,
  representativeFieldStand,
} from '../../engine/crop-zones.ts';
import {
  channelSaleUnit,
  directPremiumPct,
  directSalesCounterKey,
} from '../../engine/direct-channels.ts';
import { disasterAidStatus } from '../../engine/disaster-aid.ts';
import {
  assertLotSaleable,
  CANONICAL_GRADE_DISCOUNTS,
  canonicalGradeDiscountRate,
} from '../../engine/elevator.ts';
import {
  lotBinTemperatureC,
  matchingWithdrawalActive,
  residueTestAcrossLots,
  residueTestRequired,
  traceabilityComplete,
  traceabilityLotId,
  UNSOUND_LOT_GRADES,
} from '../../engine/food-safety.ts';
import { greenhouseDiseaseFactor } from '../../engine/greenhouse-climate.ts';
import { hasLedgerOnceKey, postLedgerEntry } from '../../engine/ledger.ts';
import {
  DEFAULT_CULL_PRICE_CENTS_PER_KG,
  DEFAULT_CULL_WEIGHT_KG,
  defaultCullPriceCentsPerHead,
} from '../../engine/livestock-breeding.ts';
import {
  auctionBidsFromPrice,
  auctionFeeSchedule,
  calfPreSaleQuote,
} from '../../engine/livestock-processing.ts';
import { cullPriceCurve } from '../../engine/livestock-ration.ts';
import {
  bushelOnlyCropBlock,
  bushelOnlyLotBlock,
  CONTRACT_FALLBACK_FACTOR,
  contractFallbackPriceCents,
  GRADE_DISCOUNTS,
  MALTING_PREMIUM_CENTS_PER_BU,
} from '../../engine/market-sale-paths.ts';
import { futuresMaintenanceFloorCents } from '../../engine/market-system.ts';
import {
  contractFeeBandMenu,
  forceMajeureClaimStatus,
  forwardOfferPriceCents,
} from '../../engine/marketing-contracts.ts';
import {
  FUTURES_INITIAL_MARGIN_RATE,
  FUTURES_MAINTENANCE_MARGIN_RATE,
  futuresMarkPriceCents,
  futuresQuoteCents,
  marketPrice,
  spotQuoteForLot,
} from '../../engine/markets.ts';
import {
  optionCatalogPremiumCentsPerUnit,
  quoteOptionPremiumCents,
} from '../../engine/options.ts';
import {
  PEST_ALERT_CROP_VALUE_CENTS_PER_ACRE,
  pestCropValueCentsPerAcre,
  pestTreatmentDecision,
  treatmentProfileForGuild,
} from '../../engine/pests.ts';
import { protectedCoverShare } from '../../engine/protected-cultivation.ts';
import { microclimateGridCouplingEnabledFor } from '../../engine/run-config.ts';
import { HIVE_SITE_KINDS } from '../../engine/state/foundation-seams.ts';
import type { FarmState } from '../../engine/state/types.ts';
import {
  FROST_POCKET_OFFSET_LIMIT_C,
  fieldLocationFromId,
  fieldWeatherProfileForField,
} from '../../engine/weather.ts';
import { biologicalYield } from '../../engine/yield.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArg,
  stringArgAny,
} from '../registry-types.ts';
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
      'Authoritative pre-sale spot quote for a stored lot: the exact engine pricing chain used at settlement, with market base, grade discount and buyer standing. Caller prices are never accepted.',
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
      const quote = spotQuoteForLot(
        state,
        lot.id,
        buyerId.length === 0 ? undefined : buyerId,
      );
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
      const days = Array.isArray(requested)
        ? requested.filter(
            (day): day is number =>
              typeof day === 'number' &&
              Number.isSafeInteger(day) &&
              day >= 1 &&
              day <= 365,
          )
        : [30, 60, 90, 120, 180, 270];
      const quotes = days.map((deliveryDay) => ({
        crop,
        deliveryDay,
        quoteCents: futuresQuoteCents(
          market,
          crop,
          deliveryDay,
          state.clock.day,
          state.clock.yearIndex,
          state.clock.yearIndex,
        ),
      }));
      return {
        state,
        code: 'OK',
        data: {
          crop,
          spotCents: marketPrice(market, crop),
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
      const contracts = context?.catalog?.options?.contracts ?? [];
      const market = state.market;
      const crop = stringArgAny(input, 'cropId', 'crop');
      const underlyingPriceCents =
        market === undefined || crop.length === 0
          ? undefined
          : marketPrice(market, crop);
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
        const premiumCents = underlyingPriceCents
          ? quoteOptionPremiumCents({
              contract,
              strikeCentsPerUnit,
              underlyingPriceCents,
              daysRemaining: numberArg(input, 'daysRemaining', 30),
            })
          : catalogFloor;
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
          expiresDay: contract.expiry_day,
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
        context?.catalog?.certifications.certifications ?? [],
        state.clock,
      );
      const rows = channels
        .filter(
          (channel) =>
            cropId.length === 0 ||
            channel.crop_ids.includes(cropId) ||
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
          const saleUnit = channelSaleUnit(channel, channelCrop);
          const counterKey = directSalesCounterKey(
            channel.id,
            channelCrop,
            saleUnit,
          );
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
          const certified =
            requiredCertification === undefined ||
            activeCertificationsForState.some(
              ({ definition }) => definition.id === requiredCertification,
            );
          const isDirectChannel = channel.channel_type === 'direct';
          const headlinePremiumPct = channel.price_premium_pct ?? 0;
          const buyerStanding = isDirectChannel
            ? getBuyerStanding(state, channel.id).score
            : undefined;
          const settledPremiumPct =
            buyerStanding === undefined
              ? headlinePremiumPct
              : directPremiumPct(headlinePremiumPct, buyerStanding);
          const acceptedGrades = channel.accepted_grades ?? [];
          // A channel whose every accepted grade is unsound is refused by the
          // food-safety authority regardless of certification.
          const unsoundOnly =
            isDirectChannel &&
            acceptedGrades.length > 0 &&
            acceptedGrades.every((grade) =>
              UNSOUND_LOT_GRADES.has(grade.toLowerCase()),
            );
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
            gateSatisfied: certified && !unsoundOnly,
            ...(unsoundOnly
              ? {
                  gateRefusal: {
                    authority: 'food-safety',
                    reason: 'channel accepts only unsound lot grades',
                    enablingTool: 'get_quality_schedule',
                  },
                }
              : {}),
            enablingTool: isDirectChannel ? 'sell_direct' : 'sell_spot',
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
      'Published grain grade haircuts, test-weight bands and malting premium so a lot can be priced before sale; all values come from the canonical engine tables.',
    inputSchema: schemaWithExtraArgs('get_quality_schedule', 'markets', {
      cumulativeQuality: { type: 'number' },
    }),
    invoke: (state, args) => {
      const input = asRecord(args);
      const cropId = stringArgAny(input, 'cropId', 'crop') || 'corn';
      const quality = numberArg(input, 'cumulativeQuality', 0.7);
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
          contractFallbackFactor: CONTRACT_FALLBACK_FACTOR,
          contractFallbackPriceCents: contractFallbackPriceCents(10000),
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
          enablingTool: 'sell_spot',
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
    invoke: (state, args) => {
      const input = asRecord(args);
      const herd = state.livestock.find(
        (candidate) =>
          candidate.id === stringArgAny(input, 'herdId', 'herd_id'),
      );
      const speciesId =
        stringArgAny(input, 'speciesId', 'species') || herd?.speciesId || '';
      if (speciesId.length === 0) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: { field: 'speciesId' },
        };
      }
      const avgWeightKg = numberArg(
        input,
        'avgWeightKg',
        DEFAULT_CULL_WEIGHT_KG[speciesId] ?? 0,
      );
      const priceCentsPerKg = DEFAULT_CULL_PRICE_CENTS_PER_KG[speciesId] ?? 0;
      const basePriceCentsPerHead = defaultCullPriceCentsPerHead({
        speciesId,
        avgWeightKg,
        priceCentsPerKg,
      });
      const cullClass = stringArgAny(input, 'cullClass');
      const curve = cullPriceCurve({
        ...(cullClass.length === 0 ? {} : { cullClass }),
        basePriceCentsPerHead,
        monthsLate: numberArg(input, 'monthsLate', 0),
      });
      return {
        state,
        code: 'OK',
        data: {
          speciesId,
          herdId: herd?.id ?? null,
          priceCentsPerKg,
          ...curve,
          enablingTool: 'cull_livestock',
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
      'Deterministic pre-listing auction estimate: engine gross from state-derived book, condition and hours, net settlement fees and a bid ladder, without mutating state. Pass machineId for a machine or speciesId and head for livestock.',
    inputSchema: schemaWithExtraArgs('get_auction_quote', 'markets', {
      machineId: { type: 'string' },
      machine_id: { type: 'string' },
      head: { type: 'number' },
      speciesId: { type: 'string' },
      species: { type: 'string' },
    }),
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
        const quote = machineryAuctionQuoteFor(state, machine, seed);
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
            noisePct: quote.noisePct,
            settlement: quote.settlement,
            valuationBasis: 'persisted_nav_resale_plus_bounded_noise',
            ignoredArgs,
            enablingTool: 'list_machine_auction',
          },
        };
      }
      const speciesId = stringArgAny(input, 'speciesId', 'species');
      const referenceCents = defaultCullPriceCentsPerHead({
        speciesId: speciesId.length === 0 ? 'dairy_cow' : speciesId,
      });
      const bids = auctionBidsFromPrice({
        head: Math.max(1, Math.floor(head)),
        priceCentsPerHead: referenceCents,
        seedDraws: [0.25, 0.5, 0.75],
      });
      return {
        state,
        code: 'OK',
        data: {
          kind: 'livestock',
          head: Math.max(1, Math.floor(head)),
          referenceCentsPerHead: referenceCents,
          bids,
          fees: auctionFeeSchedule({ head: Math.max(1, Math.floor(head)) }),
          enablingTool: 'cull_livestock',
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
      'Book of open futures positions with current engine marks, unrealized P&L, maintenance floor and expiry from live market state.',
    invoke: (state) => {
      const market = state.market;
      const positions = market?.positions ?? [];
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
        return {
          ...position,
          markCents,
          unrealizedPnlCents:
            position.side === 'long'
              ? (markCents - position.entryPriceCents) * position.quantityBu
              : (position.entryPriceCents - markCents) * position.quantityBu,
          initialMarginAtMarkCents: Math.round(
            notional * FUTURES_INITIAL_MARGIN_RATE,
          ),
          marginBasis: 'mark',
          maintenanceFloorCents: market
            ? futuresMaintenanceFloorCents(state, position, markCents)
            : Math.round(notional * FUTURES_MAINTENANCE_MARGIN_RATE),
        };
      });
      return {
        state,
        code: 'OK',
        data: {
          positions: rows,
          enablingTool: 'close_position',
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
        return {
          ...contract,
          spotCents,
          offerCents: forwardOfferPriceCents(spotCents),
          feeBands: contractFeeBandMenu(),
          enablingTool: 'roll_forward_contract',
        };
      });
      const zeroTicks = state.forceMajeure?.zeroTicks ?? 0;
      const windowTicks = state.forceMajeure?.windowTicks ?? 0;
      const claim = forceMajeureClaimStatus({
        filed: state.forceMajeure?.filed === true,
        inspectorSignoff:
          (state.programsState?.applications ?? []).some((entry) =>
            entry.startsWith('safety_inspection_done:'),
          ) || state.notices.some((n) => n.code === 'SAFETY_INSPECTION_DONE'),
        weatherRecord: windowTicks > 0 && zeroTicks >= windowTicks,
      });
      void input;
      return {
        state,
        code: 'OK',
        data: {
          contracts: rows,
          claim,
          enablingTool: 'cancel_forward_contract',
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
        deliveredQuantity: contract.deliveredQuantity,
        grossDeliveredQuantity: contract.grossDeliveredQuantity ?? null,
        scaleShrinkQuantity: contract.scaleShrinkQuantity ?? 0,
        dryingFeeCents: contract.dryingFeeCents ?? 0,
        shortfallQuantity: contract.shortfallQuantity,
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
      const sourceHerdIds = lots.flatMap((lot) => {
        const originHerdId = lot.origin?.herdId;
        return [originHerdId, lot.sourceHerdId].filter(
          (id): id is string => typeof id === 'string' && id.length > 0,
        );
      });
      const outcome = residueTestAcrossLots({
        seed: seedFor(context),
        productId,
        clock: state.clock,
        withdrawalActive: matchingWithdrawalActive(
          state.livestock,
          productId,
          state.clock.ticks,
          sourceHerdIds,
        ),
        lots,
      });
      return {
        state,
        code: 'OK',
        data: {
          productId,
          required: residueTestRequired(productId),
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
        const decision =
          profile === undefined
            ? undefined
            : pestTreatmentDecision({
                profile,
                pressure,
                cropValueCentsPerAcre:
                  catalogValue ?? PEST_ALERT_CROP_VALUE_CENTS_PER_ACRE,
                stageSusceptible:
                  stand?.stage === undefined ||
                  profile.susceptibleStages === undefined ||
                  profile.susceptibleStages.includes(stand.stage),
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
      'Pre-filing disaster-aid status: active eligible events, existing filing, required documents, acres cap, pool remaining and notice deadline.',
    invoke: (state, args) => {
      const input = asRecord(args);
      const kind = stringArgAny(input, 'kind') || 'feed';
      const aidKind = kind === 'grazing' ? 'grazing' : 'feed';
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
      'Predicted harvest moisture and grade band per field from field-resolved weather and the engine calibrated drydown estimate, plus the delayed-harvest shatter risk from the stand maturity date and accrued standing shatter.',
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
        const shatterRiskPct =
          stand === undefined
            ? null
            : Math.round(
                (1 -
                  harvestShatterFactor({
                    cropId: stand.cropId,
                    harvestMoisturePct: moisturePct,
                    daysDelayed,
                    biologicalYieldPerAcre,
                    isProduceHarvest:
                      produceHoldingDays(stand.cropId) !== undefined,
                    ...(stand.shatterPct === undefined
                      ? {}
                      : { standingShatterPct: stand.shatterPct }),
                  })) *
                  1000,
              ) / 10;
        return {
          fieldId: candidate.id,
          cropId: stand?.cropId ?? null,
          // A fallow field has no stand, so there is no harvest moisture to
          // predict; publish null rather than a fabricated corn number.
          predictedMoisturePct: stand === undefined ? null : moisturePct,
          daysDelayed: stand === undefined ? null : daysDelayed,
          shatterRiskPct,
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
