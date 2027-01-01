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
/** Every action `manage_bees` dispatches, including handler aliases. */
const MANAGE_BEES_ACTIONS = [
  'inspect',
  'establish',
  'place',
  'reposition',
  'split',
  'feed',
  'water',
  'treat',
  'requeen',
  'harvest',
  'extraction',
  'extraction_plan',
  'storage',
  'dry_storage',
  'clean_storage',
  'ventilate_storage',
  'grade',
  'honey_grade',
  'forage',
  'forage_report',
  'standing',
  'buyer_standing',
  'plan_move',
  'stand_upkeep',
  'dispose_colony',
  'sell_hive',
  'offers',
  'accept_contract',
  'cancel_contract',
  'inspect_contracts',
] as const;

/** Shared apiary tool entries constant used across apiary calculations. */
export const apiaryToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 82,
    tool: {
      name: 'manage_bees',
      domain: 'apiary',
      action: 'manage',
      actions: MANAGE_BEES_ACTIONS,
      phase: 'M/A/E',
      description:
        "Manage the apiary. Actions: inspect, establish, place, reposition, split, feed, water, treat, requeen, harvest, extraction (quote), storage, clean_storage, grade, forage_report, standing, plan_move, stand_upkeep, dispose_colony, sell_hive, offers, accept_contract, cancel_contract, inspect_contracts. Honey sells through sell_product. harvest requires Evening: Morning/Afternoon calls return VALIDATION_ERROR with requiredPhase:'evening', retry in the Evening phase. Honey extraction runs indoors in the honey house, so harvest is not smoke-work-window gated: harvest settles the lot at the colony's current smoke-taint grade and scales the colony's carried taint down with the extracted share. Bloom nectar follows the seam field stand (canola, sunflower, pumpkin, soybean, alfalfa, dry_bean, sugar_beet, cover_mix, potato, cut flowers) or the calibrated wildflower calendar; perennial orchard blocks are not nectar sources. place is one-shot once placementConfigured: use reposition to move a configured colony. water hauls up to 300 L into the hive tank at 1 c/L (no rain refill); the tank empties at 1 L per tick scaled by colony population, heat and drought. manage_pasture action=mow_crop mows a blooming cash-crop stand and starts the 45-day nectar blackout. harvest lots are floored to whole pounds (fractional pounds remain in the supers); extracted honey still requires a complete lifecycle chain audit before sale.",
      invoke: invokeApiaryTool,
    },
  },
];
