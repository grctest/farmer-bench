/** Maps lifecycle duties to tool paths, time costs, and consequences. */

export interface ChainDuty {
  readonly id: string;
  readonly title: string;
  readonly toolNames: readonly string[];
  readonly timeCostMinutes: number;
  readonly consequence: string;
}

/** Structured lifecycle chain exchanged between lifecycle chains callers. */
export interface LifecycleChain {
  readonly id: string;
  readonly title: string;
  /** Season window used for tick-side chain notices. */
  readonly seasonStartDay: number;
  readonly seasonEndDay: number;
  readonly duties: readonly ChainDuty[];
}

/** Named chain season stage variant used across lifecycle chains. */
export type ChainSeasonStage = 'dormant' | 'open' | 'closing' | 'closed';

/** Structured chain notice exchanged between lifecycle chains callers. */
export interface ChainNotice {
  readonly id: string;
  readonly code: 'CHAIN_WINDOW_OPEN' | 'CHAIN_WINDOW_CLOSING';
  readonly message: string;
}

// @lat: [[enterprise-economics#Enterprise economics#Chains and sale paths]]
/** Season stage for a chain on a calendar day. */
export function chainSeasonStage(
  chain: Pick<LifecycleChain, 'seasonStartDay' | 'seasonEndDay'>,
  day: number,
): ChainSeasonStage {
  if (!Number.isFinite(day) || day < 1 || day > 365) {
    throw new RangeError('day must be between 1 and 365');
  }
  if (chain.seasonStartDay <= chain.seasonEndDay) {
    if (day < chain.seasonStartDay) return 'dormant';
    if (day === chain.seasonStartDay) return 'open';
    if (day === chain.seasonEndDay) return 'closing';
    if (day < chain.seasonEndDay) return 'open';
    return 'closed';
  }
  if (day >= chain.seasonStartDay || day <= chain.seasonEndDay) {
    return day === chain.seasonStartDay
      ? 'open'
      : day === chain.seasonEndDay
        ? 'closing'
        : 'open';
  }
  return 'dormant';
}

/**
 * Tick-side chain orchestration: emits one notice when a chain season opens and
 * one when it closes. Deduplicated by year/chain/stage so repeated Night ticks
 * never spam the briefing.
 */
export function lifecycleChainNotices(
  chains: readonly LifecycleChain[],
  clock: {
    readonly yearIndex: number;
    readonly day: number;
    readonly phase: string;
  },
  existingNoticeIds: readonly string[] = [],
): readonly ChainNotice[] {
  if (clock.phase !== 'night') return [];
  const existing = new Set(existingNoticeIds);
  const notices: ChainNotice[] = [];
  for (const chain of chains) {
    const stage = chainSeasonStage(chain, clock.day);
    if (stage !== 'open' && stage !== 'closing') continue;
    const id = `NOTICE-CHAIN-${chain.id}-${clock.yearIndex}-${stage}`;
    if (existing.has(id)) continue;
    notices.push({
      id,
      code: stage === 'open' ? 'CHAIN_WINDOW_OPEN' : 'CHAIN_WINDOW_CLOSING',
      message:
        stage === 'open'
          ? `${chain.title} window opened`
          : `${chain.title} window is closing`,
    });
  }
  return notices;
}

/** Structured chain walk exchanged between lifecycle chains callers. */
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
  seasonStartDay: 60,
  seasonEndDay: 330,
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
  seasonStartDay: 1,
  seasonEndDay: 365,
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
  seasonStartDay: 45,
  seasonEndDay: 260,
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

/** Livestock-herd chain: ten stages from acquisition to records. */
const LIVESTOCK_HERD_CHAIN: LifecycleChain = {
  id: 'livestock-herd',
  title: 'Livestock herd lifecycle',
  seasonStartDay: 1,
  seasonEndDay: 365,
  duties: [
    {
      id: 'acquire',
      title: 'Buy stock, check health papers and quarantine arrivals',
      toolNames: ['buy_livestock', 'manage_livestock'],
      timeCostMinutes: 120,
      consequence: 'Unquarantined stock can infect the resident herd.',
    },
    {
      id: 'housing',
      title: 'Prepare housing, fencing and water before arrival',
      toolNames: ['manage_livestock', 'start_work_order'],
      timeCostMinutes: 180,
      consequence: 'Crowding and frozen water cut condition and gain.',
    },
    {
      id: 'feed-water',
      title: 'Feed and water every day',
      toolNames: ['manage_livestock', 'husbandry_task'],
      timeCostMinutes: 60,
      consequence: 'Hunger and thirst tiers cut output and raise mortality.',
    },
    {
      id: 'health',
      title: 'Vaccinate, deworm and treat illness with withdrawal records',
      toolNames: ['husbandry_task', 'manage_livestock'],
      timeCostMinutes: 60,
      consequence: 'Untreated disease spreads and blocks sales.',
    },
    {
      id: 'breed',
      title: 'Breed, pregnancy-check and assist births',
      toolNames: ['manage_livestock'],
      timeCostMinutes: 90,
      consequence: 'Missed reproduction delays the next generation.',
    },
    {
      id: 'growth',
      title: 'Track age class, weight and feed conversion',
      toolNames: ['manage_livestock'],
      timeCostMinutes: 30,
      consequence: 'Selling under- or over-finished animals loses grade.',
    },
    {
      id: 'pasture',
      title: 'Rotate pasture and rest paddocks',
      toolNames: ['manage_livestock', 'start_work_order'],
      timeCostMinutes: 45,
      consequence: 'Continuous grazing degrades forage and raises parasites.',
    },
    {
      id: 'manure',
      title: 'Store and spread manure within capacity and setbacks',
      toolNames: ['manage_storage', 'start_work_order'],
      timeCostMinutes: 60,
      consequence: 'Overflow is a compliance and neighbour-relations event.',
    },
    {
      id: 'market',
      title: 'Sell live animals by auction or processor delivery',
      toolNames: ['manage_livestock', 'sell_product'],
      timeCostMinutes: 90,
      consequence: 'Missed slots, welfare penalties and shrink cut proceeds.',
    },
    {
      id: 'records',
      title: 'Keep ID, treatment and movement records',
      toolNames: ['get_document', 'file_report'],
      timeCostMinutes: 30,
      consequence: 'Missing records void claims and trigger inspection fines.',
    },
  ],
};

/** Fish-pond season chain; kept separate until its catalog row is published. */
export const AQUACULTURE_SEASON_CHAIN: LifecycleChain = {
  id: 'aquaculture-season',
  title: 'Fish pond season lifecycle',
  seasonStartDay: 60,
  seasonEndDay: 330,
  duties: [
    {
      id: 'site-stock',
      title: 'Build a pond on a free field and stock within the per-acre cap',
      toolNames: ['build_fish_pond', 'stock_fish_pond', 'get_fish_pond_status'],
      timeCostMinutes: 120,
      consequence: 'Overstocking or a field conflict blocks a valid harvest.',
    },
    {
      id: 'care',
      title: 'Check health, feed and water through the grow-out',
      toolNames: ['manage_fish_pond', 'get_fish_pond_status'],
      timeCostMinutes: 45,
      consequence: 'Neglected ponds lose survival and grade before harvest.',
    },
    {
      id: 'harvest',
      title: 'Book a harvest work order and take the pond at maturity',
      toolNames: ['harvest_fish_pond', 'activate_work_order'],
      timeCostMinutes: 180,
      consequence: 'Early or unbooked harvests are refused.',
    },
    {
      id: 'sell',
      title: 'Sell fish lots at the published price',
      toolNames: ['sell_fish'],
      timeCostMinutes: 30,
      consequence: 'Unsold fish ties up working capital.',
    },
  ],
};

/** Published pond season window shared with the nightly aquaculture lifecycle. */
export const POND_SEASON_START_DAY = AQUACULTURE_SEASON_CHAIN.seasonStartDay;
export const POND_SEASON_END_DAY = AQUACULTURE_SEASON_CHAIN.seasonEndDay;

/** Value-added chain: cleanout, labelling, traceability, withdrawal and sale. */
export const VALUE_ADDED_CHAIN: LifecycleChain = {
  id: 'value-added',
  title: 'Value-added processing lifecycle',
  seasonStartDay: 1,
  seasonEndDay: 365,
  duties: [
    {
      id: 'cleanout',
      title: 'Clean and sanitize the processing line between batches',
      toolNames: ['process_value_added_batch', 'build_processing_line'],
      timeCostMinutes: 60,
      consequence:
        'Cross-contamination condemned finished goods and voids the lot.',
    },
    {
      id: 'label',
      title: 'Label finished goods with batch and ingredient identity',
      toolNames: ['process_value_added_batch', 'file_log_entry'],
      timeCostMinutes: 30,
      consequence: 'Unlabelled goods cannot be traced at a buyer audit.',
    },
    {
      id: 'traceability',
      title: 'Retain source-lot lineage for every finished-good batch',
      toolNames: ['get_value_added_status', 'file_log_entry'],
      timeCostMinutes: 20,
      consequence: 'A missing source lot draws foreign-matter risk at sale.',
    },
    {
      id: 'withdrawal',
      title: 'Honor source-herd withdrawal before selling processed goods',
      toolNames: ['get_value_added_status', 'get_herd_status'],
      timeCostMinutes: 20,
      consequence: 'Processed goods from treated herds are residue-rejected.',
    },
    {
      id: 'sell',
      title: 'Settle finished goods through a valid direct channel',
      toolNames: ['sell_product', 'sell_direct'],
      timeCostMinutes: 30,
      consequence: 'Unsold finished goods tie up working capital and spoil.',
    },
    {
      id: 'expired_disposal',
      title: 'Dispose of expired finished goods',
      toolNames: ['get_value_added_status', 'dispose_expired_finished_good'],
      timeCostMinutes: 10,
      consequence:
        'Expired lots cannot be sold and continue occupying finished-batch capacity until disposed.',
    },
  ],
};

/**
 * Duty recorded by the engine when a value-added batch is produced. It is the
 * existing published duty whose tool set owns `process_value_added_batch`, so
 * production writes a chain record without inventing a catalog-only duty.
 */
export const VALUE_ADDED_PRODUCTION_DUTY_ID =
  VALUE_ADDED_CHAIN.duties.find((duty) =>
    duty.toolNames.includes('process_value_added_batch'),
  )?.id ?? 'cleanout';

/** All lifecycle chains covered by the duty registry. */
export const LIFECYCLE_CHAINS: readonly LifecycleChain[] = [
  CROP_SEASON_CHAIN,
  DAIRY_DAY_CHAIN,
  APIARY_SEASON_CHAIN,
  LIVESTOCK_HERD_CHAIN,
  VALUE_ADDED_CHAIN,
];

/** Chains whose duty rows are not yet published in chains.json. */
export const PENDING_CATALOG_CHAINS: readonly LifecycleChain[] = [];

/** Every duty across every chain, keyed for coverage mapping. */
export function allDuties(): ChainDuty[] {
  return [...LIFECYCLE_CHAINS, ...PENDING_CATALOG_CHAINS].flatMap((chain) => [
    ...chain.duties,
  ]);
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

/**
 * Per-duty deadline ordered across the chain's season window. Purpose: the
 * published deadline tells an agent which duty comes first (soil-test before
 * plant, dry-store after harvest) instead of returning one season-end date
 * for every duty. Owner: lifecycle-chains; Sync: ordinal position only.
 */
export function chainDutyDueDay(
  chain: LifecycleChain,
  duty: ChainDuty,
): number {
  const index = chain.duties.findIndex((candidate) => candidate.id === duty.id);
  if (index < 0) return chain.seasonEndDay;
  const span = chain.seasonEndDay - chain.seasonStartDay;
  if (span <= 0) return chain.seasonEndDay;
  const share = (index + 1) / chain.duties.length;
  return Math.min(
    chain.seasonEndDay,
    Math.max(
      chain.seasonStartDay,
      Math.round(chain.seasonStartDay + span * share),
    ),
  );
}
