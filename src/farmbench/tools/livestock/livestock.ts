/** Defines agent tools for inspecting and managing livestock herds. */

import type { OrderedToolDefinition } from '../registry-types.ts';
import { buyLivestock, manageLivestock } from './registry-livestock.ts';

// @lat: [[tool-catalog#Tool catalog#Field and animals]]
/** Shared livestock tool entries constant used across livestock calculations. */
export const livestockToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 81,
    tool: {
      name: 'manage_livestock',
      domain: 'livestock',
      action: 'manage',
      phase: 'M/A/E',
      description:
        'Livestock enterprise management; requires livestock ownership. Actions: inspect, feed (components, rationId, inventoryLotId, quantityKg, bunkCmPerHead, transitionDays, moldRisk), water, collect (product, unit, inventoryLotId), treat (product, doseMlPerHead, route, withdrawalTicks), sell, movement (certificateId, toPremisesId, counterpartyId, unreported), report_disease (pathogen, standstillDays, severity), standstill_status, depopulate (reason), minerals, colostrum, breed, reserves, growth_curve, shelter (shelterKind: open/windbreak/shelter/barn), microclimate (brooderTempC, creepZoneWarmed, predatorProofed), parturition (assist). Dairy collect needs a milking_parlor machine or a serviced robotic milker (buy_machine/buy_automation); watering needs a working water_system structure (repair_infrastructure_asset). Rejections name the enabling tool.',
      available: (state) => state.livestock.length > 0,
      prerequisite: 'livestock',
      invoke: (state, args, context) => manageLivestock(state, args, context),
    },
  },
  {
    order: 81.1,
    tool: {
      name: 'buy_livestock',
      domain: 'livestock',
      action: 'buy',
      phase: 'M/A/E',
      description:
        'Buy livestock head for a species (layer/broiler/beef_cow_calf/feedlot/sheep/swine/dairy_cow) within housing caps; price from animal catalog. Optional housing: confined (default) or range (healthier, exposed to fox raids).',
      invoke: (state, args, context) => buyLivestock(state, args, context),
    },
  },

  {
    order: 81.2,
    tool: {
      name: 'manage_water',
      domain: 'livestock',
      action: 'water',
      phase: 'M/A/E',
      description:
        'Manage livestock water: fill reserves, thaw frozen waterers, test quality, treat unsafe water or repair a failed water system. Each action checks source, cash and workers and returns the resulting status.',
      available: (state) => state.livestock.length > 0,
      prerequisite: 'livestock',
      invoke: (state, args, context) =>
        manageLivestock(
          state,
          { ...(args as Record<string, unknown>), action: 'water' },
          context,
        ),
    },
  },
];
