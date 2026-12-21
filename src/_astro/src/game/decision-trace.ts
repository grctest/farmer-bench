import { sortBy } from 'remeda';
import { asRecord } from './format';

// @lat: [[web-client#Web client#Game logic#Decision trace]]
const EXACT_DOMAINS: Record<string, string> = {
  apply_manure: 'manure',
  assign_task: 'workers',
  buy_livestock: 'animals',
  buy_machine: 'equipment',
  harvest_field: 'crops',
  hire_worker: 'workers',
  irrigate_field: 'water',
  manage_livestock: 'animals',
  plant_field: 'crops',
  repair_machine: 'equipment',
  scout_field: 'pest',
  sell_spot: 'market',
  settle_elevator: 'market',
  spray_field: 'pest',
  // Wildlife species share one group so a crow/vole/rabbit decision is legible.
  scout_wildlife: 'wildlife',
  install_wildlife_control: 'wildlife',
  get_wildlife_status: 'wildlife',
  manage_predation: 'wildlife',
  // Aquaculture is its own enterprise, not a stray "other" group.
  build_fish_pond: 'aquaculture',
  get_fish_pond_status: 'aquaculture',
  harvest_fish_pond: 'aquaculture',
  manage_fish_pond: 'aquaculture',
  stock_fish_pond: 'aquaculture',
  sell_fish: 'aquaculture',
  create_fish_harvest_work_order: 'aquaculture',
  // Dairy reads beside the herd, not in the generic bucket.
  manage_dairy: 'animals',
  // Forward/specialty contracts and their settlement are one group.
  appeal_contract_default: 'contracts',
  cancel_forward_contract: 'contracts',
  roll_forward_contract: 'contracts',
  get_contract_settlement: 'contracts',
  get_contract_terms: 'contracts',
  sign_marketing_contract: 'contracts',
  sign_specialty_contract: 'contracts',
  settle_specialty_contract: 'contracts',
  settle_energy_contracts: 'contracts',
  // Option contracts read with the market, not as unknown calls.
  get_options: 'market',
  get_option_contracts: 'market',
  settle_option: 'market',
  // Collateral liens belong with credit.
  pledge_collateral: 'credit',
  release_lien: 'credit',
  pay_off_lien: 'credit',
  record_collateral_pledge: 'credit',
  record_lien_release: 'credit',
  // Futures positions and margin sit beside the market tools.
  close_position: 'market',
  deposit_futures_margin: 'market',
  get_futures_positions: 'market',
  get_futures_curve: 'market',
  roll_futures: 'market',
  // Flower enterprise and florist demand are one group.
  settle_florist_demand: 'florist',
  get_flower_enterprise_budget: 'florist',
};

const DOMAIN_PREFIXES: readonly (readonly [string, string])[] = [
  // Apiary and pollination calls group together instead of falling to other.
  ['manage_bees', 'apiary'],
  ['harvest_honey', 'apiary'],
  ['inspect_hive', 'apiary'],
  ['treat_mite', 'apiary'],
  ['split_colony', 'apiary'],
  ['requeen', 'apiary'],
  ['feed_bees', 'apiary'],
  ['assess_hive', 'apiary'],
  ['apiary', 'apiary'],
  ['get_apiary_', 'apiary'],
  ['bee_', 'apiary'],
  ['hive_', 'apiary'],
  ['pollinat', 'apiary'],
  // Energy generation, conversion and settlement.
  ['convert_', 'energy'],
  ['sell_energy', 'energy'],
  ['manage_energy', 'energy'],
  ['repair_panel', 'energy'],
  ['clean_panel', 'energy'],
  ['set_battery', 'energy'],
  ['get_energy_', 'energy'],
  // Credit lines and underwriting.
  ['borrow_', 'credit'],
  ['repay_', 'credit'],
  ['refinance_', 'credit'],
  ['get_credit_', 'credit'],
  // Insurance enrollment, claims and appeals.
  ['enroll_insurance', 'insurance'],
  ['claim_', 'insurance'],
  ['appeal_', 'insurance'],
  ['get_insurance_', 'insurance'],
  // Storage entry, aeration, drying and prep.
  ['manage_storage', 'storage'],
  ['aerate_', 'storage'],
  ['dry_grain', 'storage'],
  ['get_storage_', 'storage'],
  ['apply_manure', 'manure'],
  ['manure_', 'manure'],
  ['spread_manure', 'manure'],
  ['collect_waste', 'manure'],
  ['contain_spill', 'manure'],
  ['record_spill', 'manure'],
  ['get_spill_status', 'manure'],
  ['get_waste_status', 'manure'],
  ['buy_livestock', 'animals'],
  ['sell_livestock', 'animals'],
  ['cull_livestock', 'animals'],
  ['manage_livestock', 'animals'],
  ['manage_pasture', 'animals'],
  ['rotate_pasture', 'animals'],
  ['graze_paddock', 'animals'],
  ['check_rotation', 'animals'],
  ['establish_paddock', 'animals'],
  ['fence_check', 'animals'],
  ['heat_paddock_water', 'animals'],
  ['assign_pasture', 'animals'],
  ['manage_poultry', 'animals'],
  ['manage_herd', 'animals'],
  ['quarantine_', 'animals'],
  ['run_herd_', 'animals'],
  ['milk_', 'animals'],
  ['transfer_embryo', 'animals'],
  ['create_housing', 'animals'],
  ['feed_', 'animals'],
  ['treat_', 'animals'],
  ['breed_', 'animals'],
  ['get_herd_', 'animals'],
  ['get_welfare_', 'animals'],
  ['hire_worker', 'workers'],
  ['assign_task', 'workers'],
  ['manage_workforce', 'workers'],
  ['start_work_order', 'workers'],
  ['hire_contractor', 'workers'],
  ['train_worker', 'workers'],
  ['repair_machine', 'equipment'],
  ['buy_machine', 'equipment'],
  ['sell_machine', 'equipment'],
  ['list_machine_auction', 'equipment'],
  ['haul_load', 'equipment'],
  ['machine_', 'equipment'],
  ['scout_', 'pest'],
  ['spray_', 'pest'],
  ['run_residue_test', 'pest'],
  ['sample_lot', 'pest'],
  ['irrigate_', 'water'],
  ['manage_water', 'water'],
  ['drain_', 'water'],
  // Perennial blocks keep their whole establish/prune/thin/harvest cycle together.
  ['establish_perennial', 'perennials'],
  ['get_perennial', 'perennials'],
  ['harvest_perennial', 'perennials'],
  ['prune_perennial', 'perennials'],
  ['remove_perennial', 'perennials'],
  ['sell_perennial', 'perennials'],
  ['thin_perennial', 'perennials'],
  ['plant_', 'crops'],
  ['harvest_', 'crops'],
  ['fertilise_', 'crops'],
  ['apply_lime', 'crops'],
  ['apply_soil_amendment', 'crops'],
  ['soil_test', 'crops'],
  ['set_tillage_system', 'crops'],
  ['get_field_', 'crops'],
  ['sell_', 'market'],
  ['settle_', 'market'],
  ['buy_futures', 'market'],
  ['place_limit_order', 'market'],
  ['open_option', 'market'],
  ['manage_markets', 'market'],
  ['manage_storage', 'market'],
  ['sign_marketing', 'market'],
  ['deliver_to_coop', 'market'],
  ['roll_forward_contract', 'market'],
  ['pledge_collateral', 'market'],
  ['enroll_land_enterprise', 'market'],
  ['get_market_', 'market'],
  ['get_elevator_', 'market'],
];

export function domainOfTool(name: string): string {
  const tool = name.trim().toLowerCase().split(/[(:]/)[0] ?? '';
  if (tool === '') return 'other';
  const exact = EXACT_DOMAINS[tool];
  if (exact !== undefined) return exact;
  for (const [prefix, domain] of DOMAIN_PREFIXES) {
    if (tool.startsWith(prefix)) return domain;
  }
  return 'other';
}

interface ParsedTraceEntry {
  readonly toolCalls: readonly string[];
  readonly errorCode?: string;
  readonly tick?: number;
  readonly day?: number;
  readonly phase?: string;
  readonly summary?: string;
}

function numberAt(
  record: Record<string, unknown>,
  key: string,
): number | undefined {
  const value = record[key];
  return typeof value === 'number' && Number.isFinite(value)
    ? value
    : undefined;
}

function stringAt(
  record: Record<string, unknown>,
  key: string,
): string | undefined {
  const value = record[key];
  return typeof value === 'string' && value.trim() !== '' ? value : undefined;
}

function parseEntry(value: unknown): ParsedTraceEntry {
  const record = asRecord(value);
  const rawCalls = record['toolCalls'];
  const toolCalls = Array.isArray(rawCalls)
    ? rawCalls.filter(
        (call: unknown): call is string =>
          typeof call === 'string' && call.trim() !== '',
      )
    : [];
  return {
    toolCalls,
    errorCode: stringAt(record, 'errorCode'),
    tick: numberAt(record, 'tick'),
    day: numberAt(record, 'day'),
    phase: stringAt(record, 'phase'),
    summary: stringAt(record, 'summary'),
  };
}

export interface DecisionTraceTool {
  readonly name: string;
  readonly count: number;
  readonly errors: number;
}

export interface DecisionTraceGroup {
  readonly domain: string;
  readonly decisions: number;
  readonly errors: number;
  readonly tools: readonly DecisionTraceTool[];
  readonly firstDay?: number;
  readonly lastDay?: number;
}

interface MutableGroup {
  readonly domain: string;
  decisions: number;
  errors: number;
  readonly tools: Map<string, { count: number; errors: number }>;
  firstDay?: number;
  lastDay?: number;
}

export function buildDecisionTrace(
  entries: readonly unknown[],
): readonly DecisionTraceGroup[] {
  const groups = new Map<string, MutableGroup>();
  const groupFor = (domain: string): MutableGroup => {
    let group = groups.get(domain);
    if (group === undefined) {
      group = { domain, decisions: 0, errors: 0, tools: new Map() };
      groups.set(domain, group);
    }
    return group;
  };
  const markDay = (group: MutableGroup, day: number): void => {
    group.firstDay =
      group.firstDay === undefined ? day : Math.min(group.firstDay, day);
    group.lastDay =
      group.lastDay === undefined ? day : Math.max(group.lastDay, day);
  };

  for (const value of entries) {
    const entry = parseEntry(value);
    const domains = new Set(entry.toolCalls.map(domainOfTool));
    if (entry.errorCode !== undefined && domains.size === 0)
      domains.add('other');

    for (const tool of entry.toolCalls) {
      const group = groupFor(domainOfTool(tool));
      group.decisions += 1;
      const counts = group.tools.get(tool) ?? { count: 0, errors: 0 };
      counts.count += 1;
      group.tools.set(tool, counts);
    }

    if (entry.errorCode !== undefined) {
      for (const domain of domains) groupFor(domain).errors += 1;
      for (const tool of new Set(entry.toolCalls)) {
        const counts = groupFor(domainOfTool(tool)).tools.get(tool);
        if (counts !== undefined) counts.errors += 1;
      }
    }

    if (entry.day !== undefined) {
      for (const domain of domains) markDay(groupFor(domain), entry.day);
    }
  }

  return sortBy(
    [...groups.values()].map((group) => {
      const tools = sortBy(
        [...group.tools.entries()].map(([name, counts]) => ({
          name,
          count: counts.count,
          errors: counts.errors,
        })),
        [(tool) => tool.count, 'desc'],
        [(tool) => tool.errors, 'desc'],
        (tool) => tool.name,
      );
      return {
        domain: group.domain,
        decisions: group.decisions,
        errors: group.errors,
        tools,
        ...(group.firstDay === undefined ? {} : { firstDay: group.firstDay }),
        ...(group.lastDay === undefined ? {} : { lastDay: group.lastDay }),
      };
    }),
    [(group) => group.decisions, 'desc'],
    [(group) => group.errors, 'desc'],
    (group) => group.domain,
  );
}

export interface ErroredDecision {
  readonly id: string;
  readonly tool: string;
  readonly domain: string;
  readonly errorCode: string;
  readonly tick?: number;
  readonly day?: number;
  readonly phase?: string;
  readonly summary?: string;
}

export function recentErroredDecisions(
  entries: readonly unknown[],
  limit = 5,
): readonly ErroredDecision[] {
  const decisions: ErroredDecision[] = [];
  entries.forEach((value, index) => {
    const entry = parseEntry(value);
    if (entry.errorCode === undefined) return;
    const tools =
      entry.toolCalls.length === 0 ? ['(no tool call)'] : entry.toolCalls;
    for (const tool of tools) {
      decisions.push({
        id: `${index}-${tool}-${decisions.length}`,
        tool,
        domain: domainOfTool(tool),
        errorCode: entry.errorCode,
        ...(entry.tick === undefined ? {} : { tick: entry.tick }),
        ...(entry.day === undefined ? {} : { day: entry.day }),
        ...(entry.phase === undefined ? {} : { phase: entry.phase }),
        ...(entry.summary === undefined ? {} : { summary: entry.summary }),
      });
    }
  });
  return decisions.slice(decisions.length - Math.max(0, limit)).reverse();
}

export function traceSummary(groups: readonly DecisionTraceGroup[]): string {
  let decisions = 0;
  let errors = 0;
  for (const group of groups) {
    decisions += group.decisions;
    errors += group.errors;
  }
  const domains = groups.length;
  return `${decisions} decision${decisions === 1 ? '' : 's'} · ${errors} error${errors === 1 ? '' : 's'} · ${domains} domain${domains === 1 ? '' : 's'}`;
}
