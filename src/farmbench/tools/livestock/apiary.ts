/** Defines agent tools for apiary inspection, colony management, and contracts. */

import {
  asRecord,
  type OrderedToolDefinition,
  stringArg,
} from '../registry-types.ts';
import { manageApiaryContracts } from './registry-apiary-contracts.ts';
import { manageBees } from './registry-livestock.ts';

/** Dispatches a request to the apiary tool handler and returns its result. */
function invokeApiaryTool(
  state: Parameters<typeof manageBees>[0],
  args: unknown,
  context?: Parameters<typeof manageBees>[2],
) {
  const action = stringArg(asRecord(args), 'action');
  if (
    action === 'offers' ||
    action === 'accept_contract' ||
    action === 'inspect_contracts'
  ) {
    return manageApiaryContracts(state, args, context);
  }
  return manageBees(state, args, context);
}

// @lat: [[tool-catalog#Tool catalog#Field and animals]]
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
        'Inspect or establish colonies, place, split, feed, treat, requeen, harvest honey, or list and accept seasonal pollination offers.',
      invoke: invokeApiaryTool,
    },
  },
];
