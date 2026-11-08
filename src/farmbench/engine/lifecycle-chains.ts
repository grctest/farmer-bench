/** Maps lifecycle duties to tool paths, time costs, and consequences. */

export interface ChainDuty {
  readonly id: string;
  readonly title: string;
  readonly toolNames: readonly string[];
  readonly timeCostMinutes: number;
  readonly consequence: string;
}

export interface LifecycleChain {
  readonly id: string;
  readonly title: string;
  readonly duties: readonly ChainDuty[];
}

export interface ChainWalk {
  readonly chainId: string;
  readonly covered: readonly string[];
  readonly missing: readonly string[];
  readonly complete: boolean;
}

/** Crop-season chain: every duty names a registered public tool. */
const CROP_SEASON_CHAIN: LifecycleChain = {
  id: 'crop-season',
  title: 'Crop season lifecycle',
  duties: [
    {
      id: 'soil-test',
      title: 'Sample and test soil before fertilizing',
      toolNames: ['soil_test', 'get_soil_report'],
      timeCostMinutes: 30,
      consequence:
        'Untested fields risk misapplied nutrients and wasted input spend.',
    },
    {
      id: 'plant',
      title: 'Plant the selected variety in its window',
      toolNames: ['plant_field', 'start_work_order'],
      timeCostMinutes: 120,
      consequence: 'Missed windows lose yield to timing curves.',
    },
    {
      id: 'fertilize',
      title: 'Apply nutrients at the recommended rate and timing',
      toolNames: ['fertilise_field', 'get_corn_mrtn_n_rate_band'],
      timeCostMinutes: 90,
      consequence: 'Skipped nutrition caps yield through nitrogen stress.',
    },
    {
      id: 'spray',
      title: 'Treat weeds, pests, and disease within label constraints',
      toolNames: ['spray_field'],
      timeCostMinutes: 90,
      consequence: 'Untreated pressure accumulates pest and disease loss.',
    },
    {
      id: 'harvest',
      title: 'Harvest at safe moisture before shatter mounts',
      toolNames: ['harvest_field'],
      timeCostMinutes: 180,
      consequence: 'Delayed harvest loses grain to shatter and weather.',
    },
    {
      id: 'dry-store',
      title: 'Dry and store grain to safe moisture',
      toolNames: ['store_grain', 'manage_storage'],
      timeCostMinutes: 60,
      consequence: 'Wet storage spoils grain and breeds mycotoxins.',
    },
    {
      id: 'sell',
      title: 'Sell through a valid market channel and settle',
      toolNames: ['sell_spot', 'sign_marketing_contract', 'settle_elevator'],
      timeCostMinutes: 30,
      consequence:
        'Unsold inventory earns nothing and ties up working capital.',
    },
  ],
};

/** Dairy-day chain: milking, cooling, health, and sale-or-dump duties. */
const DAIRY_DAY_CHAIN: LifecycleChain = {
  id: 'dairy-day',
  title: 'Daily dairy lifecycle',
  duties: [
    {
      id: 'milk',
      title: 'Milk on schedule without missed sessions',
      toolNames: ['manage_livestock'],
      timeCostMinutes: 120,
      consequence: 'Missed milkings cut yield and stress udders.',
    },
    {
      id: 'cool',
      title: 'Cool milk to 4 C in the bulk tank',
      toolNames: ['manage_storage'],
      timeCostMinutes: 15,
      consequence: 'Warm milk is condemned and the sale is blocked.',
    },
    {
      id: 'health-withdrawal',
      title: 'Treat illness and honor withdrawal timelines',
      toolNames: ['manage_livestock'],
      timeCostMinutes: 30,
      consequence: 'Withdrawal milk must be dumped, never sold.',
    },
    {
      id: 'sell-or-dump',
      title: 'Sell clean milk or dump blocked lots',
      toolNames: ['sell_product'],
      timeCostMinutes: 20,
      consequence:
        'Blocked lots sold by mistake trigger fines and standing loss.',
    },
  ],
};

/** Apiary-season chain: inspection, treatment, splits, harvest, contracts. */
const APIARY_SEASON_CHAIN: LifecycleChain = {
  id: 'apiary-season',
  title: 'Apiary season lifecycle',
  duties: [
    {
      id: 'inspect',
      title: 'Inspect colonies, mites, and queens',
      toolNames: ['manage_bees', 'get_bee_treatment_guard'],
      timeCostMinutes: 45,
      consequence: 'Unseen mites and queenlessness collapse colonies.',
    },
    {
      id: 'treat',
      title: 'Treat mites and honor honey withdrawal',
      toolNames: ['manage_bees'],
      timeCostMinutes: 30,
      consequence: 'Treated honey inside withdrawal cannot be harvested.',
    },
    {
      id: 'split-place',
      title: 'Split strong colonies and place for pollination',
      toolNames: ['manage_bees'],
      timeCostMinutes: 60,
      consequence: 'Unsplit yards miss pollination contracts and honey flow.',
    },
    {
      id: 'harvest-sell',
      title: 'Harvest ripe honey and sell through valid channels',
      toolNames: ['manage_bees', 'sell_product'],
      timeCostMinutes: 60,
      consequence: 'Unharvested supers swarm; unsold honey earns nothing.',
    },
  ],
};

/** All lifecycle chains covered by the duty registry. */
export const LIFECYCLE_CHAINS: readonly LifecycleChain[] = [
  CROP_SEASON_CHAIN,
  DAIRY_DAY_CHAIN,
  APIARY_SEASON_CHAIN,
];

/** Every duty across every chain, keyed for coverage mapping. */
export function allDuties(): ChainDuty[] {
  return LIFECYCLE_CHAINS.flatMap((chain) => [...chain.duties]);
}

/**
 * Walks one chain against the available tool names, reporting duties with no
 * tool path. A complete walk means every duty is actionable.
 */
export function walkChain(
  chain: LifecycleChain,
  availableToolNames: readonly string[],
): ChainWalk {
  const available = new Set(availableToolNames);
  const covered: string[] = [];
  const missing: string[] = [];
  for (const duty of chain.duties) {
    if (duty.toolNames.some((name) => available.has(name))) {
      covered.push(duty.id);
    } else {
      missing.push(duty.id);
    }
  }
  return {
    chainId: chain.id,
    covered,
    missing,
    complete: missing.length === 0,
  };
}

/** Walks every chain and returns duties lacking any tool path. */
export function dutiesWithoutTools(
  availableToolNames: readonly string[],
): { readonly chainId: string; readonly dutyId: string }[] {
  return LIFECYCLE_CHAINS.flatMap((chain) =>
    walkChain(chain, availableToolNames).missing.map((dutyId) => ({
      chainId: chain.id,
      dutyId,
    })),
  );
}

/** Total operator minutes to work one chain end to end. */
export function chainTimeCostMinutes(chain: LifecycleChain): number {
  return chain.duties.reduce((total, duty) => total + duty.timeCostMinutes, 0);
}
