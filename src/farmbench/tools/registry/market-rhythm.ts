/** Agent tool for market calendar, cash bids and weight classes. */
import { getBuyerStanding } from '../../engine/buyer-standing.ts';
import { resolvedHerdWeightKg } from '../../engine/livestock-growth.ts';
import {
  processorMeatProductId,
  processorQuoteForHerd,
} from '../../engine/livestock-processing.ts';
import {
  cashBidCents,
  cashBidSignalRef,
  enableMarketRhythm,
  MARKET_REPORTS,
  marketRhythmAlerts,
  marketRhythmStatus,
  recordCashBid,
  weightAdviceSpecies,
  weightClassAdvice,
} from '../../engine/market-rhythm.ts';
import {
  bushelOnlyCropBlock,
  bushelOnlyLotBlock,
} from '../../engine/market-sale-paths.ts';
import {
  marketCrop,
  marketPriceUnit,
  spotQuoteForLot,
} from '../../engine/markets.ts';
import { processorReputationKey } from '../../engine/reputation.ts';
import type { FarmState } from '../../engine/state/types.ts';
import { cullQuoteForHerd } from '../livestock/registry-livestock.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArgAny,
  type ToolInvocationContext,
  type ToolInvocationResult,
} from '../registry-types.ts';

// @lat: [[events-markets#Markets and risks#Market report rhythm]]
/** Single entry point for scheduled market information. */
export const marketRhythmToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 114.0,
    tool: {
      name: 'manage_markets',
      domain: 'markets',
      action: 'manage_markets',
      phase: 'M/A/E',
      description:
        'Market rhythm: read the report calendar, read a noisy daily cash bid (optionally for a specific sale lot), or assess a live animal by species or persisted herd weight. Sessions enable the report seam at creation unless the run disables it; send action=enable to opt in explicitly. Reports apply on the report day\'s Night pass after that day\'s close and limit-order sweep, so the repriced quote is visible the following morning. A cash bid is a bounded daily print that never exceeds the settleable engine quote; its signalRef can be passed to sell_spot as decision evidence while settlement stays at the engine quote.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          action: {
            type: 'string',
            enum: ['enable', 'calendar', 'bid', 'weight'],
          },
          crop: { type: 'string' },
          cropId: { type: 'string' },
          crop_id: { type: 'string' },
          lotId: { type: 'string' },
          lot_id: { type: 'string' },
          species: { type: 'string' },
          herdId: { type: 'string' },
          herd_id: { type: 'string' },
          weightKg: { type: 'number' },
          weight_kg: { type: 'number' },
          dry_run: { type: 'boolean' },
        },
        required: ['action'],
      },
      invoke: (
        state: FarmState,
        args: unknown,
        context?: ToolInvocationContext,
      ): ToolInvocationResult => {
        const input = asRecord(args);
        const action = stringArgAny(input, 'action', 'verb');
        const seed =
          typeof context?.seed === 'string' ? context.seed : 'farmbench';
        switch (action) {
          case 'enable':
            return {
              state: enableMarketRhythm(state),
              code: 'OK' as const,
              data: { enabled: true },
            };
          case 'calendar':
            return {
              state,
              code: 'OK' as const,
              data: {
                ...marketRhythmStatus(state),
                ...(context?.marketRhythmEnabledBy === undefined
                  ? {}
                  : { enabledBy: context.marketRhythmEnabledBy }),
                reports: MARKET_REPORTS,
                alerts: marketRhythmAlerts(state).map((alert) => alert.id),
              },
            };
          case 'bid': {
            const requestedCrop = stringArgAny(
              input,
              'crop',
              'cropId',
              'crop_id',
            );
            const lotId = stringArgAny(input, 'lotId', 'lot_id');
            if (lotId.length === 0) {
              if (requestedCrop.length === 0) {
                return {
                  state,
                  code: 'VALIDATION_ERROR',
                  data: { field: 'crop' },
                };
              }
              const crop = marketCrop(requestedCrop);
              const cropBlock = bushelOnlyCropBlock(requestedCrop);
              if (cropBlock !== null) {
                return { state, code: cropBlock.code, data: { ...cropBlock } };
              }
              if (state.market?.pricesCents[crop] === undefined) {
                return {
                  state,
                  code: 'UNKNOWN_CROP',
                  data: {
                    crop: requestedCrop,
                    available: Object.keys(state.market?.pricesCents ?? {}),
                  },
                };
              }
              const referenceCents = state.market?.pricesCents[crop];
              const unboundBid = cashBidCents(state, crop, seed);
              const unit = marketPriceUnit(crop, state.market?.priceProfiles);
              const signalRef = cashBidSignalRef(
                state.clock.yearIndex,
                state.clock.day,
                crop,
              );
              const nextState =
                unboundBid === null || referenceCents === undefined
                  ? state
                  : recordCashBid(state, {
                      signalRef,
                      yearIndex: state.clock.yearIndex,
                      day: state.clock.day,
                      crop,
                      bidCents: unboundBid,
                      spotQuoteCentsPerUnit: referenceCents,
                      bidBasis: 'market-close',
                      unit,
                    });
              return {
                state: nextState,
                code: 'OK' as const,
                data: {
                  crop: requestedCrop,
                  bidCents: unboundBid,
                  unit,
                  // Same comparison fields as the lot-bound form: the market
                  // close is the reference quote when no lot is named.
                  spotQuoteCentsPerUnit: referenceCents,
                  spreadCentsPerUnit:
                    unboundBid === null || referenceCents === undefined
                      ? null
                      : unboundBid - referenceCents,
                  bidBasis: 'market-close',
                  ...(unboundBid === null || referenceCents === undefined
                    ? { signalPersisted: false }
                    : { signalRef, signalPersisted: true }),
                  settlementBasis: 'spotQuote',
                  enablingTool: 'sell_spot',
                },
              };
            }
            const lot = state.inventory.find(
              (candidate) => candidate.id === lotId && candidate.quantity > 0,
            );
            if (lot === undefined) {
              return {
                state,
                code: 'UNKNOWN_LOT',
                data: { lotId },
              };
            }
            const lotBlock = bushelOnlyLotBlock(lot);
            if (lotBlock !== null) {
              return { state, code: lotBlock.code, data: { ...lotBlock } };
            }
            const crop = marketCrop(lot.productId);
            if (
              requestedCrop.length > 0 &&
              marketCrop(requestedCrop) !== crop
            ) {
              return {
                state,
                code: 'VALIDATION_ERROR',
                data: {
                  crop: requestedCrop,
                  lotCrop: crop,
                  lotId,
                  reason: 'crop must match the selected inventory lot',
                },
              };
            }
            const quote = spotQuoteForLot(state, lot.id);
            const bidCents = cashBidCents(
              state,
              crop,
              seed,
              quote.priceCentsPerUnit,
            );
            const signalRef = cashBidSignalRef(
              state.clock.yearIndex,
              state.clock.day,
              lot.id,
            );
            const nextState =
              bidCents === null
                ? state
                : recordCashBid(state, {
                    signalRef,
                    yearIndex: state.clock.yearIndex,
                    day: state.clock.day,
                    crop,
                    bidCents,
                    spotQuoteCentsPerUnit: quote.priceCentsPerUnit,
                    bidBasis: 'lot-quote',
                    unit: lot.unit,
                    lotId: lot.id,
                  });
            return {
              state: nextState,
              code: 'OK' as const,
              data: {
                ...quote,
                unit: lot.unit,
                bidCents,
                spotQuoteCentsPerUnit: quote.priceCentsPerUnit,
                spreadCentsPerUnit:
                  bidCents === null ? null : bidCents - quote.priceCentsPerUnit,
                bidBasis: 'lot-quote',
                ...(bidCents === null
                  ? { signalPersisted: false }
                  : { signalRef, signalPersisted: true }),
                settlementBasis: 'spotQuote',
                enablingTool: 'sell_spot',
              },
            };
          }
          case 'weight': {
            const speciesArg = stringArgAny(input, 'species');
            const speciesArgClass = weightAdviceSpecies(speciesArg);
            const herdId = stringArgAny(input, 'herdId', 'herd_id');
            const herd =
              herdId.length === 0
                ? undefined
                : state.livestock.find((candidate) => candidate.id === herdId);
            if (herdId.length > 0 && herd === undefined) {
              return { state, code: 'UNKNOWN_ID', data: { herdId } };
            }
            if (speciesArg.length > 0 && speciesArgClass === undefined) {
              return {
                state,
                code: 'VALIDATION_ERROR',
                data: { species: speciesArg },
              };
            }
            const herdSpecies =
              herd === undefined
                ? undefined
                : weightAdviceSpecies(herd.speciesId);
            if (herd !== undefined && herdSpecies === undefined) {
              return {
                state,
                code: 'VALIDATION_ERROR',
                data: {
                  herdId,
                  speciesId: herd.speciesId,
                  reason: 'weight advice supports cattle and hog herds only',
                },
              };
            }
            const species = herdSpecies ?? speciesArgClass;
            if (species === undefined) {
              return {
                state,
                code: 'VALIDATION_ERROR',
                data: { species: speciesArg },
              };
            }
            if (
              herd !== undefined &&
              speciesArgClass !== undefined &&
              speciesArgClass !== herdSpecies
            ) {
              return {
                state,
                code: 'VALIDATION_ERROR',
                data: {
                  herdId,
                  species: speciesArg,
                  herdSpecies: herdSpecies,
                  reason: 'species must match the selected herd',
                },
              };
            }
            const weightKg =
              herd === undefined
                ? numberArg(input, 'weightKg', numberArg(input, 'weight_kg', 0))
                : resolvedHerdWeightKg(herd);
            if (
              herd === undefined &&
              (weightKg === undefined ||
                !Number.isFinite(weightKg) ||
                weightKg <= 0)
            ) {
              // A species-only call used to assess 0 kg and answer "wait";
              // with no herd there is no persisted weight, so ask for one.
              return {
                state,
                code: 'VALIDATION_ERROR',
                data: {
                  species,
                  reason: 'weightKg is required when no herd is selected',
                  enablingTool: 'get_herd_status',
                },
              };
            }
            if (
              herd !== undefined &&
              (weightKg === undefined ||
                !Number.isFinite(weightKg) ||
                weightKg <= 0)
            ) {
              return {
                state,
                code: 'VALIDATION_ERROR',
                data: {
                  herdId,
                  reason: 'persisted average live weight is unavailable',
                },
              };
            }
            const assessment = weightClassAdvice(weightKg ?? 0, species);
            // Every outlet the advice can name, with the quote helper each
            // one actually settles through.
            const cullQuote =
              herd === undefined
                ? undefined
                : cullQuoteForHerd(state, herd, context);
            const products = context?.catalog?.products.products ?? [];
            const productPriceCents = (id: string): number =>
              products.find((candidate) => candidate.id === id)?.base_price
                .amount_cents ?? 0;
            const processorStanding = getBuyerStanding(
              state,
              processorReputationKey(
                context?.catalog?.markets.processors?.[0]?.id,
              ),
            );
            const processingQuote =
              herd === undefined
                ? undefined
                : (() => {
                    const meatProductId = processorMeatProductId(
                      herd.speciesId,
                    );
                    const specWeightKg = context?.catalog?.animals.animals.find(
                      (candidate) => candidate.id === herd.speciesId,
                    )?.weight_kg;
                    return processorQuoteForHerd({
                      state,
                      herd,
                      priceCentsPerLb:
                        meatProductId === undefined
                          ? 0
                          : productPriceCents(meatProductId),
                      cullPriceCentsPerHead: cullQuote?.priceCentsPerHead ?? 0,
                      processorPriceMultiplier:
                        processorStanding.priceMultiplier,
                      ...(resolvedHerdWeightKg(herd) === undefined &&
                      typeof specWeightKg === 'number'
                        ? { liveWeightKg: specWeightKg }
                        : {}),
                    });
                  })();
            // A non-meat species quotes through the same state-derived cull
            // quote `send_to_processing` settles, so fall back to it when the
            // carcass quote is unavailable.
            const processingGrossCents =
              processingQuote !== undefined &&
              processingQuote.expectedPayoutCents > 0
                ? processingQuote.expectedPayoutCents
                : (cullQuote?.priceCentsPerHead ?? 0) * (herd?.head ?? 0);
            const processingPerHeadCents =
              herd === undefined || herd.head <= 0
                ? 0
                : Math.round(processingGrossCents / herd.head);
            const primaryQuoteAvailable = processingGrossCents > 0;
            const primaryPriceCentsPerHead = primaryQuoteAvailable
              ? processingPerHeadCents
              : (cullQuote?.priceCentsPerHead ?? 0);
            const primaryProceedsCents = primaryQuoteAvailable
              ? processingGrossCents
              : primaryPriceCentsPerHead * (herd?.head ?? 0);
            return {
              state,
              code: 'OK' as const,
              data: {
                marketingClass: species,
                species,
                // The raw persisted species id is what the sale tools accept;
                // a marketing class is not a species argument.
                ...(herd === undefined
                  ? {}
                  : { saleSpeciesId: herd.speciesId }),
                ...(speciesArg.length > 0 && speciesArg !== species
                  ? { requestedSpecies: speciesArg }
                  : {}),
                weightKg,
                // A species-only read has no persisted herd weight, so its
                // advice is ungrounded and names no outlet quote.
                grounded: herd !== undefined,
                ...(herd === undefined
                  ? { weightSource: 'caller-weight' }
                  : { herdId, weightSource: 'herd-state' }),
                ...assessment,
                ...(assessment.advice === 'sell' &&
                herd !== undefined &&
                cullQuote !== undefined &&
                processingQuote !== undefined
                  ? {
                      quotes: {
                        cull: {
                          priceCentsPerHead: cullQuote.priceCentsPerHead,
                          grossProceedsCents:
                            cullQuote.priceCentsPerHead * herd.head,
                          cullClass: cullQuote.cullClass,
                          monthsLate: cullQuote.monthsLate,
                          enablingTool: 'cull_livestock',
                        },
                        processing: {
                          priceCentsPerHead: processingPerHeadCents,
                          grossProceedsCents: processingGrossCents,
                          expectedPayoutCents: processingGrossCents,
                          quoteAvailable: primaryQuoteAvailable,
                          payoutBasis:
                            processingQuote?.quoteAvailable === true
                              ? processingQuote.payoutBasis
                              : 'state-derived cull quote per head',
                          enablingTool: 'send_to_processing',
                        },
                      },
                      recommendation: {
                        outlet: primaryQuoteAvailable
                          ? 'send_to_processing'
                          : 'cull_livestock',
                        headCount: herd.head,
                        priceCentsPerHead: primaryPriceCentsPerHead,
                        grossProceedsCents: primaryProceedsCents,
                        proceedsBasis: primaryQuoteAvailable
                          ? `headCount × processor quote (${processingQuote.payoutBasis}, before fees)`
                          : 'headCount × cull quote (before sale fees)',
                      },
                    }
                  : {}),
                ...(assessment.advice === 'sell' && herd !== undefined
                  ? {
                      enablingTool: primaryQuoteAvailable
                        ? 'send_to_processing'
                        : 'cull_livestock',
                      enablingArgs: {
                        herdId,
                        headCount: herd.head,
                      },
                      outlets: [
                        {
                          tool: 'send_to_processing',
                          args: { herdId, headCount: herd.head },
                          priceCentsPerHead: processingPerHeadCents,
                          grossProceedsCents: processingGrossCents,
                          quoteAvailable: primaryQuoteAvailable,
                          quoteBasis:
                            processingQuote?.quoteAvailable === true
                              ? processingQuote.payoutBasis
                              : 'state-derived cull quote per head',
                        },
                        ...(cullQuote === undefined
                          ? []
                          : [
                              {
                                tool: 'cull_livestock',
                                args: { herdId },
                                priceCentsPerHead: cullQuote.priceCentsPerHead,
                                grossProceedsCents:
                                  cullQuote.priceCentsPerHead * herd.head,
                                cullClass: cullQuote.cullClass,
                                monthsLate: cullQuote.monthsLate,
                              },
                            ]),
                        {
                          tool: 'manage_livestock',
                          args: { action: 'sell', herdId, head: herd.head },
                        },
                        {
                          tool: 'manage_livestock',
                          args: {
                            action: 'auction',
                            herdId,
                            headCount: herd.head,
                          },
                          note: 'sealed-bid live ring; reserve basis is book (85% of book value) or premium (above the bid band)',
                        },
                      ],
                    }
                  : {}),
                ...(assessment.advice === 'sell' && herd === undefined
                  ? {
                      groundingNote:
                        'species-only read: pass herdId for a persisted weight and an outlet quote',
                    }
                  : {}),
              },
            };
          }
          default:
            return { state, code: 'VALIDATION_ERROR', data: { action } };
        }
      },
    },
  },
];
