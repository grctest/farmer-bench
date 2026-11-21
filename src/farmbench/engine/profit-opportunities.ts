/** Publicly visible profit levers shared by observations and the discovery tool. */
import { isForageCropId } from './forage.ts';
import type { FarmState } from './state/types.ts';

// @lat: [[enterprise-economics#Enterprise economics#Diversified enterprises]]
/** A revenue or cost-saving lever with its prerequisite tool name. */
export interface ProfitOpportunity {
  readonly id: string;
  readonly label: string;
  readonly tool: string;
  readonly requires: string;
}

/** Closed catalog of levers an agent may act on, never hidden truth. */
export const PROFIT_OPPORTUNITIES: readonly ProfitOpportunity[] = [
  {
    id: 'crop',
    label: 'Plant a crop',
    tool: 'plant_field',
    requires: 'a field',
  },
  {
    id: 'value_added_line',
    label: 'Build a line',
    tool: 'build_processing_line',
    requires: 'capital + lot',
  },
  {
    id: 'value_added_batch',
    label: 'Process a raw lot into a graded finished good',
    tool: 'process_value_added_batch',
    requires: 'an owned processing line and a raw kg lot',
  },
  {
    id: 'direct_sale',
    label: 'Sell direct/CSA',
    tool: 'sell_direct',
    requires: 'a lot',
  },
  {
    id: 'specialty_sale',
    label: 'Settle a specialty contract against a finished lot',
    tool: 'settle_specialty_contract',
    requires: 'a specialty contract and a matching lot',
  },
  {
    id: 'forage',
    label: 'Mow, bale and sell a forage crop',
    tool: 'manage_forage',
    requires: 'a forage stand',
  },
  {
    id: 'perennial',
    label: 'Establish orchard',
    tool: 'establish_perennial_block',
    requires: 'capital + field',
  },
  {
    id: 'storage',
    label: 'Store and grade root crops',
    tool: 'store_root_crop',
    requires: 'a harvested lot',
  },
  {
    id: 'precision',
    label: 'Buy imagery and apply a prescription',
    tool: 'order_imagery',
    requires: 'cash and a field',
  },
  {
    id: 'beneficials',
    label: 'Release beneficial insects',
    tool: 'release_beneficials',
    requires: 'cash and a field',
  },
  {
    id: 'programs',
    label: 'Apply for a government program',
    tool: 'apply_grant',
    requires: 'filed documents',
  },
  {
    id: 'plan',
    label: 'File a whole-farm budget and variance',
    tool: 'record_farm_plan',
    requires: 'none',
  },
  {
    id: 'herd',
    label: 'Feed, water and sell herd products',
    tool: 'manage_livestock',
    requires: 'an owned herd',
  },
  {
    id: 'bees',
    label: 'Manage hives and sell honey',
    tool: 'manage_bees',
    requires: 'an apiary',
  },
  {
    id: 'health',
    label: 'Schedule preventive herd health',
    tool: 'schedule_health_programme',
    requires: 'an owned herd',
  },
  {
    id: 'processing',
    label: 'Add a value-added processing line',
    tool: 'build_processing_line',
    requires: 'capital and raw lots',
  },
  {
    id: 'agritourism',
    label: 'Host a paying season event',
    tool: 'offer_agritourism',
    requires: 'non-crop cover above 20 heads',
  },
  {
    id: 'energy',
    label: 'Convert a field to energy contracts',
    tool: 'convert_field_to_energy',
    requires: 'capital and a field',
  },
  {
    id: 'digester',
    label: 'Build a digester and sell biogas',
    tool: 'build_digester',
    requires: 'a qualifying herd',
  },
  {
    id: 'land_enterprise',
    label: 'Enroll land in a conservation or hunting lease',
    tool: 'enroll_land_enterprise',
    requires: 'eligible acres',
  },
  {
    id: 'automation',
    label: 'Buy a labour-saving automation asset',
    tool: 'buy_automation',
    requires: 'capital and enterprise scale',
  },
];

/** True when a lever's prerequisite domain is active in this farm. */
function opportunityAvailable(
  opportunity: ProfitOpportunity,
  state: FarmState,
): boolean {
  switch (opportunity.id) {
    case 'crop':
      return state.fields.some((field) => field.energyUse === undefined);
    case 'value_added_line':
      return state.finance.cashCents > 0;
    case 'value_added_batch':
      return (state.extendedSystems?.valueAdded?.lines.length ?? 0) > 0;
    case 'direct_sale':
      return state.inventory.length > 0;
    case 'specialty_sale':
      return state.inventory.some((lot) => lot.id.startsWith('VAL-LOT-'));
    case 'forage':
      return state.fields.some(
        (field) =>
          field.cropStand !== undefined &&
          isForageCropId(field.cropStand.cropId),
      );
    case 'perennial':
      return state.fields.length > 0 && state.finance.cashCents > 0;
    case 'herd':
    case 'health':
      return state.livestock.length > 0;
    case 'bees':
      return state.apiary.length > 0;
    case 'agritourism':
    case 'digester':
      return state.livestock.length > 0 || state.fields.length > 0;
    case 'energy':
    case 'land_enterprise':
      return state.fields.length > 0;
    case 'processing':
    case 'automation':
      return state.finance.cashCents > 0;
    default:
      return true;
  }
}

/** Levers currently relevant to this farm, in stable catalog order. */
export function visibleProfitOpportunities(
  state: FarmState,
): readonly ProfitOpportunity[] {
  return PROFIT_OPPORTUNITIES.filter((item) =>
    opportunityAvailable(item, state),
  );
}
