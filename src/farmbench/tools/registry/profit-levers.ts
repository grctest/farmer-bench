/** Read-only discovery of profit levers available on the current farm. */
// @lat: [[enterprise-economics#Enterprise economics#Diversified enterprises]]
// @lat: [[tool-catalog#Tool catalog#Info, compliance, and systems]]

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
        'List currently relevant revenue and cost-saving levers with their prerequisite tool names and seasonal caveats. Read-only; never reveals hidden yields, prices or weather.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const focus = stringArg(input, 'focus');
        const levers = visibleValidatedProfitOpportunities(state)
          .filter((lever) => focus.length === 0 || lever.id === focus)
          .map((lever) => ({ ...lever }));
        return {
          state,
          code: 'OK',
          data: {
            levers,
            caveats: [
              'Capital enterprises may not pay back inside a 365-day attempt.',
              'Most levers require cash, labour or an existing enterprise; prerequisites are listed per lever.',
            ],
          },
        };
      },
    },
  },
];
