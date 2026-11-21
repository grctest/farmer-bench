/** Agent tool for market calendar, cash bids and weight classes. */
// @lat: [[events-markets#Market report rhythm]]
import {
  cashBidCents,
  enableMarketRhythm,
  MARKET_REPORTS,
  marketRhythmAlerts,
  weightClassAdvice,
} from '../../engine/market-rhythm.ts';
import type { FarmState } from '../../engine/state/types.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArgAny,
  type ToolInvocationResult,
} from '../registry-types.ts';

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
        'Market rhythm: opt into scheduled report days, read the report calendar, read a noisy daily cash bid, or assess a live animal against target-weight marketing classes.',
      invoke: (
        state: FarmState,
        args: unknown,
        context?: { seed?: string },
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
                reports: MARKET_REPORTS,
                alerts: marketRhythmAlerts(state).map((alert) => alert.id),
              },
            };
          case 'bid': {
            const crop = stringArgAny(input, 'crop', 'cropId', 'crop_id');
            return {
              state,
              code: 'OK' as const,
              data: { crop, bidCents: cashBidCents(state, crop, seed) },
            };
          }
          case 'weight': {
            const speciesArg = stringArgAny(input, 'species');
            const species =
              speciesArg === 'cattle' ||
              speciesArg === 'feedlot' ||
              speciesArg === 'beef_cow_calf' ||
              speciesArg === 'dairy_cow'
                ? ('cattle' as const)
                : speciesArg === 'hog' ||
                    speciesArg === 'swine' ||
                    speciesArg === 'pig'
                  ? ('hog' as const)
                  : undefined;
            if (species === undefined) {
              return {
                state,
                code: 'VALIDATION_ERROR',
                data: { species: speciesArg },
              };
            }
            const weightKg = numberArg(input, 'weightKg', 0);
            return {
              state,
              code: 'OK' as const,
              data: {
                species,
                ...(speciesArg === species
                  ? {}
                  : { requestedSpecies: speciesArg }),
                weightKg,
                ...weightClassAdvice(weightKg, species),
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
