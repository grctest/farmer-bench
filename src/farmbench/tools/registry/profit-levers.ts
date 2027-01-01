/** Read-only discovery of profit levers available on the current farm. */
// @lat: [[enterprise-economics#Enterprise economics#Diversified enterprises]]
// @lat: [[tool-catalog#Tool catalog#Info, compliance, and systems#Information, advice, and read-only diagnostics]]

import { findCropDefinition } from '../../catalog/crops.ts';
import { specialtyCropEconomicsBand } from '../../engine/crop-quality.ts';
import { PROVISIONAL_HARVEST_COST_RATE } from '../../engine/crop-valuation.ts';
import { fullOpportunityReport } from '../../engine/observe.ts';
import { visibleValidatedProfitOpportunities } from '../../engine/profit-opportunities.ts';
import {
  asRecord,
  type OrderedToolDefinition,
  stringArg,
} from '../registry-types.ts';

/** Profit-lever entries. */
export const profitLeversToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 151.5,
    tool: {
      name: 'get_profit_levers',
      domain: 'finance',
      action: 'get_profit_levers',
      phase: '*',
      readOnly: true,
      description:
        'List currently relevant revenue and cost-saving levers with their prerequisite tool names and seasonal caveats. Optional focus narrows to one lever id and adds that crop’s advisory economics band. Read-only; never reveals hidden yields, prices or weather.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          focus: {
            type: 'string',
            description:
              'Lever id to narrow the list, or crop id for the advisory band.',
          },
        },
      },
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const focus = stringArg(input, 'focus');
        const hasOptionsCatalog =
          (context?.catalog?.options?.contracts?.length ?? 0) > 0;
        const levers = visibleValidatedProfitOpportunities(state)
          .filter((lever) => lever.id !== 'options_hedge' || hasOptionsCatalog)
          .filter((lever) => focus.length === 0 || lever.id === focus)
          .map((lever) => ({ ...lever }));
        const opportunityReport = fullOpportunityReport(state);
        const crop =
          focus.length === 0 || context?.catalog === undefined
            ? undefined
            : findCropDefinition(context.catalog.crops, focus);
        const advisoryBand =
          crop === undefined ||
          crop.base_price === null ||
          crop.yield_ceiling === null
            ? null
            : {
                cropId: crop.id,
                ...specialtyCropEconomicsBand({
                  cropId: crop.id,
                  centralYieldPerAcre: crop.yield_ceiling.quantity,
                  priceCentsPerUnit: crop.base_price.amount_cents,
                  costCentsPerAcre: Math.round(
                    crop.yield_ceiling.quantity *
                      crop.base_price.amount_cents *
                      PROVISIONAL_HARVEST_COST_RATE,
                  ),
                }),
              };
        return {
          state,
          code: 'OK',
          data: {
            levers,
            opportunityReport,
            ...(advisoryBand === null
              ? {}
              : {
                  advisoryBand: {
                    ...advisoryBand,
                    settlementAuthority: false,
                    note: 'Catalog-derived pre-season estimate only; no sale path reads this band to set cash. Settled prices come from settledLotPriceCents and the graded lot.',
                  },
                }),
            caveats: [
              'Capital enterprises may not pay back inside a 365-day attempt.',
              'Most levers require cash, labour or an existing enterprise; prerequisites are listed per lever.',
              'advisoryBand is informational and never overrides settled lot cash.',
            ],
          },
        };
      },
    },
  },
];
