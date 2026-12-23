/** Agent tool for market calendar, cash bids and weight classes. */
import {
  cashBidCents,
  enableMarketRhythm,
  MARKET_REPORTS,
  marketRhythmAlerts,
  marketRhythmStatus,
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
function marketRhythmSpecies(speciesId: string): 'cattle' | 'hog' | undefined {
  if (
    speciesId === 'cattle' ||
    speciesId === 'feedlot' ||
    speciesId === 'beef_cow_calf' ||
    speciesId === 'dairy_cow'
  ) {
    return 'cattle';
  }
  if (speciesId === 'hog' || speciesId === 'swine' || speciesId === 'pig') {
    return 'hog';
  }
  return undefined;
}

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
        'Market rhythm: opt into scheduled report days, read the report calendar, read a noisy daily cash bid (optionally for a specific sale lot), or assess a live animal by species or persisted herd weight.',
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
              return {
                state,
                code: 'OK' as const,
                data: {
                  crop: requestedCrop,
                  bidCents: unboundBid,
                  unit: marketPriceUnit(crop, state.market?.priceProfiles),
                  // Same comparison fields as the lot-bound form: the market
                  // close is the reference quote when no lot is named.
                  spotQuoteCentsPerUnit: referenceCents,
                  spreadCentsPerUnit:
                    unboundBid === null || referenceCents === undefined
                      ? null
                      : unboundBid - referenceCents,
                  bidBasis: 'market-close',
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
            return {
              state,
              code: 'OK' as const,
              data: {
                ...quote,
                unit: lot.unit,
                bidCents,
                spotQuoteCentsPerUnit: quote.priceCentsPerUnit,
                spreadCentsPerUnit:
                  bidCents === null ? null : bidCents - quote.priceCentsPerUnit,
                bidBasis: 'lot-quote',
                enablingTool: 'sell_spot',
              },
            };
          }
          case 'weight': {
            const speciesArg = stringArgAny(input, 'species');
            const speciesArgClass = marketRhythmSpecies(speciesArg);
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
                : marketRhythmSpecies(herd.speciesId);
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
                ? numberArg(
                    input,
                    'weightKg',
                    numberArg(input, 'weight_kg', 0),
                  )
                : herd.avgWeightKg;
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
            // one actually settles through where a shared helper exists.
            const cullQuote =
              herd === undefined
                ? undefined
                : cullQuoteForHerd(state, herd, context);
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
                ...(herd === undefined
                  ? { weightSource: 'caller-weight' }
                  : { herdId, weightSource: 'herd-state' }),
                ...assessment,
                ...(assessment.advice === 'sell' &&
                herd !== undefined &&
                cullQuote !== undefined
                  ? {
                      recommendation: {
                        headCount: herd.head,
                        limitPriceCentsPerHead:
                          cullQuote.priceCentsPerHead,
                        grossProceedsCents:
                          cullQuote.priceCentsPerHead * herd.head,
                        proceedsBasis:
                          'headCount × cull quote (before sale fees)',
                      },
                    }
                  : {}),
                ...(assessment.advice === 'sell'
                  ? {
                      enablingTool: 'send_to_processing',
                      ...(herd === undefined
                        ? {}
                        : {
                            enablingArgs: {
                              herdId,
                              headCount: herd.head,
                            },
                            outlets: [
                              {
                                tool: 'send_to_processing',
                                args: { herdId, headCount: herd.head },
                              },
                              ...(cullQuote === undefined
                                ? []
                                : [
                                    {
                                      tool: 'cull_livestock',
                                      args: { herdId },
                                      priceCentsPerHead:
                                        cullQuote.priceCentsPerHead,
                                      cullClass: cullQuote.cullClass,
                                      monthsLate: cullQuote.monthsLate,
                                    },
                                  ]),
                              {
                                tool: 'manage_livestock',
                                args: { action: 'sell', herdId },
                              },
                            ],
                          }),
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
