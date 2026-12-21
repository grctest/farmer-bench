/** Defines agent tools for apiary inspection, colony management, and contracts. */

import {
  asRecord,
  type OrderedToolDefinition,
  stringArg,
} from '../registry-types.ts';
import { manageApiaryContracts } from './registry-apiary-contracts.ts';
import { honeyTradeBlocked } from './registry-apiary-harvest.ts';
import { manageBees } from './registry-livestock.ts';

/** Dispatches a request to the apiary tool handler and returns its result. */
function invokeApiaryTool(
  state: Parameters<typeof manageBees>[0],
  args: unknown,
  context?: Parameters<typeof manageBees>[2],
) {
  const input = asRecord(args);
  const action = stringArg(input, 'action');
  if (
    action === 'offers' ||
    action === 'accept_contract' ||
    action === 'cancel_contract' ||
    action === 'inspect_contracts'
  ) {
    return manageApiaryContracts(state, args, context);
  }
  if (
    action === 'sell_honey' ||
    action === 'sell' ||
    action === 'trade' ||
    (action === 'harvest' && input['sell'] === true)
  ) {
    const blocked = honeyTradeBlocked(state, 'honey_extracted');
    if (blocked !== null) return blocked;
  }
  return manageBees(state, args, context);
}

// @lat: [[tool-catalog#Tool catalog#Field and animals#Herds and apiary]]
/** Shared apiary tool entries constant used across apiary calculations. */
export const apiaryToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 82,
    tool: {
      name: 'manage_bees',
      domain: 'apiary',
      action: 'manage',
      phase: 'M/A/E',
      description:
        'Manage the apiary. Actions: inspect, establish, place, reposition, split, feed, water, treat, requeen, harvest, extraction (quote), storage, clean_storage, grade, forage_report, standing, plan_move, stand_upkeep, dispose_colony, sell_hive, contracts (offers, accept_contract, cancel_contract, inspect_contracts). Honey sells through sell_product.',
      invoke: invokeApiaryTool,
    },
  },
];
