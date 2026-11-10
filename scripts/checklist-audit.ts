/**
 * Plan 14 farming-year checklist parser and action-completeness audit (M8-09).
 *
 * Every checklist bullet must resolve to at least one registered public tool
 * (or a documented Night automation). The parser is exported so unit tests can
 * run the same rules in CI.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export interface ChecklistItem {
  readonly section: string;
  readonly text: string;
  readonly checked: boolean;
}

export interface ChecklistCoverage {
  readonly item: ChecklistItem;
  readonly toolNames: readonly string[];
}

export interface ChecklistAudit {
  readonly total: number;
  readonly covered: number;
  readonly missing: readonly ChecklistItem[];
}

const PLAN_PATH = resolve(import.meta.dir, '../plans/14-lifecycle-roadmap.md');

/** Parses the `## 6` acceptance checklist into sectioned rows. */
export function parseFarmingYearChecklist(markdown: string): ChecklistItem[] {
  const start = markdown.indexOf('## 6. Farming-Year Acceptance Checklist');
  if (start < 0) {
    throw new Error('Plan 14 checklist section was not found');
  }
  const end = markdown.indexOf('\n## 7.', start);
  if (end < 0) {
    throw new Error('Plan 14 checklist section end was not found');
  }
  const lines = markdown.slice(start, end).split(/\r?\n/);
  const items: ChecklistItem[] = [];
  let section = 'checklist';
  for (const line of lines) {
    const heading = /^###\s+(.+)$/.exec(line.trim());
    if (heading?.[1] !== undefined) {
      section = heading[1].trim();
      continue;
    }
    const match = /^-\s+\[([ xX])\]\s+(.+)$/.exec(line.trim());
    if (match === null) continue;
    const text = (match[2] ?? '')
      .replace(/\*\*/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (text.length === 0) {
      throw new Error('Plan 14 checklist contains an empty item');
    }
    items.push({
      section,
      text,
      checked: (match[1] ?? ' ').toLowerCase() === 'x',
    });
  }
  if (items.length === 0) {
    throw new Error('Plan 14 checklist contains no items');
  }
  return items;
}

/** Ordered keyword rules mapping checklist intent to public tool names. */
const TOOL_RULES: readonly {
  readonly match: RegExp;
  readonly tools: readonly string[];
}[] = [
  {
    match: /Review finances, ledger, obligations/,
    tools: ['get_financial_report', 'get_finance', 'get_credit_status'],
  },
  {
    match: /Soil sample, read lab results/,
    tools: ['soil_test', 'get_soil_report'],
  },
  {
    match: /Buy\/lease land/,
    tools: ['buy_land', 'create_lease', 'get_land_auctions'],
  },
  {
    match: /Buy\/lease\/repair equipment/,
    tools: ['buy_machine', 'lease_machine', 'repair_machine'],
  },
  {
    match: /Hire\/retain labour/,
    tools: ['hire_worker', 'set_worker_schedule', 'train_worker'],
  },
  {
    match: /Buy seed \(test germination\)/,
    tools: ['order_input', 'get_input_market'],
  },
  {
    match: /Forward-buy inputs/,
    tools: ['order_input', 'enroll_insurance', 'get_insurance_status'],
  },
  {
    match: /Apply to grants\/programs/,
    tools: ['apply_grant', 'get_documents', 'get_advice'],
  },
  {
    match: /Maintain\/repair structures/,
    tools: ['repair_structure', 'install_tile', 'repair_machine'],
  },
  {
    match: /Plan rotation, cover crops/,
    tools: ['get_fields', 'get_observation'],
  },
  {
    match: /Hedge\/contract future production/,
    tools: ['buy_futures', 'sign_marketing_contract', 'manage_storage'],
  },
  {
    match: /choose insurance plan/,
    tools: ['enroll_insurance', 'get_insurance_status', 'create_lease'],
  },
  {
    match: /Choose hybrid\/variety/,
    tools: ['get_variety_ranking', 'order_input'],
  },
  { match: /FSA enrolment/, tools: ['get_fsa_payment', 'get_programs'] },
  {
    match: /Write the marketing plan/,
    tools: ['set_marketing_plan', 'record_marketing_plan', 'update_memory'],
  },
  {
    match: /Review road restrictions/,
    tools: [
      'get_weather_forecast',
      'get_transaction_friction',
      'schedule_delivery',
    ],
  },
  { match: /Safety plan/, tools: ['get_safety_status', 'apply_certification'] },
  {
    match: /Review programme windows/,
    tools: ['get_programs', 'get_documents'],
  },
  {
    match: /Review all insurance policies/,
    tools: [
      'get_insurance_status',
      'enroll_insurance',
      'get_non_crop_insurance',
    ],
  },
  {
    match: /Prepare the lender package/,
    tools: [
      'get_lender_status',
      'get_financial_report',
      'borrow_operating_line',
    ],
  },
  {
    match: /Review the information sources/,
    tools: ['get_advice', 'subscribe', 'attend_event', 'get_info_network'],
  },
  {
    match: /Check seed licence terms/,
    tools: ['get_documents', 'get_certifications', 'log_certification_record'],
  },
  {
    match: /Review the owner's and workers' schedule/,
    tools: ['get_wellbeing_status', 'get_owner_status', 'set_worker_schedule'],
  },
  {
    match: /Decide on ancillary income/,
    tools: ['record_ancillary_income', 'get_action_capacity'],
  },
  {
    match: /Review upkeep ledger/,
    tools: ['get_upkeep', 'schedule_maintenance', 'repay_operating_line'],
  },
  {
    match: /Livestock: record livestock and bee counts/,
    tools: ['manage_livestock', 'manage_bees', 'file_report'],
  },
  { match: /Tillage \/ no-till/, tools: ['start_work_order', 'field_work'] },
  {
    match: /Apply lime, P\/K, manure/,
    tools: ['apply_lime', 'apply_manure', 'fertilise_field'],
  },
  {
    match: /Plant with correct population/,
    tools: ['plant_field', 'calibrate_equipment'],
  },
  {
    match: /Roll\/cultivate\/weed/,
    tools: ['start_work_order', 'scout_field', 'plant_field'],
  },
  { match: /Pre- and post-emergent herbicide/, tools: ['spray_field'] },
  {
    match: /Side-dress N; irrigate/,
    tools: ['fertilise_field', 'irrigate_field'],
  },
  {
    match: /Scout pests\/weeds\/disease/,
    tools: ['scout_field', 'scout_field_visit'],
  },
  {
    match: /Feed\/water livestock/,
    tools: ['manage_livestock', 'husbandry_task', 'manage_pasture'],
  },
  { match: /Manage hives/, tools: ['manage_bees', 'get_bee_treatment_guard'] },
  {
    match: /Monitor frost\/heat/,
    tools: ['get_weather_forecast', 'get_climate'],
  },
  {
    match: /File acreage \/ insurance reports/,
    tools: ['file_report', 'get_insurance_status'],
  },
  {
    match: /Irrigate, scout, spray, cultivate/,
    tools: ['irrigate_field', 'scout_field', 'spray_field'],
  },
  {
    match: /Harvest hay\/silage/,
    tools: ['start_work_order', 'manage_pasture', 'harvest_field'],
  },
  {
    match: /Manage heat stress/,
    tools: ['manage_livestock', 'manage_bees', 'scout_field'],
  },
  { match: /Pregnancy checks; calving/, tools: ['manage_livestock'] },
  {
    match: /Collect\/sell eggs, milk, wool, honey/,
    tools: ['manage_livestock', 'manage_bees', 'sell_product'],
  },
  {
    match: /Book contractor \/ schedule harvest/,
    tools: ['hire_contractor', 'get_contractor_rate', 'schedule_delivery'],
  },
  {
    match: /Repair\/service machines/,
    tools: ['repair_machine', 'schedule_maintenance'],
  },
  {
    match: /Market: roll hedges/,
    tools: ['get_market_prices', 'get_market_offers', 'manage_storage'],
  },
  {
    match: /Harvest: combine, unload, haul, dry, store/,
    tools: ['harvest_field', 'haul_load', 'store_grain'],
  },
  {
    match: /Test grain moisture\/quality/,
    tools: ['manage_storage', 'sell_spot', 'get_inventory'],
  },
  {
    match: /Bale straw; mulch residue/,
    tools: ['start_work_order', 'manage_pasture'],
  },
  {
    match: /Sell\/hold\/contract grain/,
    tools: ['sell_spot', 'sign_marketing_contract', 'settle_elevator'],
  },
  {
    match: /Sell livestock \/ send to processor/,
    tools: ['manage_livestock', 'send_to_processing', 'buy_livestock'],
  },
  {
    match: /Soil test; lime; manure/,
    tools: ['soil_test', 'apply_lime', 'apply_manure'],
  },
  {
    match: /Winterize water, barns/,
    tools: ['repair_structure', 'manage_livestock', 'refuel'],
  },
  {
    match: /Review insurance claims/,
    tools: ['get_insurance_status', 'file_tax_return', 'get_upkeep'],
  },
  {
    match: /Update memory state/,
    tools: ['update_memory', 'get_memory', 'set_marketing_plan'],
  },
  { match: /Feed hay\/silage/, tools: ['manage_livestock', 'manage_pasture'] },
  {
    match: /Maintain\/overhaul equipment/,
    tools: ['repair_machine', 'buy_machine', 'lease_machine'],
  },
  {
    match: /Hire next season's labour/,
    tools: ['hire_worker', 'negotiate_lease', 'create_lease'],
  },
  {
    match: /Analyze year; plan rotation/,
    tools: ['get_financial_report', 'get_fields', 'get_observation'],
  },
  {
    match: /Hedge\/contract; manage debt/,
    tools: ['buy_futures', 'borrow_operating_line', 'refinance_loan'],
  },
  {
    match: /Repair fences\/tile\/structures/,
    tools: ['repair_structure', 'install_tile'],
  },
  { match: /Order inputs early/, tools: ['order_input', 'get_programs'] },
  {
    match: /Livestock\/bee disaster programme/,
    tools: ['apply_grant', 'enroll_insurance', 'get_programs'],
  },
  {
    match: /Year-end: tax records/,
    tools: ['file_tax_return', 'pay_estimated_tax', 'get_tax_status'],
  },
  {
    match: /At each year boundary, roll forward/,
    tools: ['get_memory', 'get_obligations'],
  },
  {
    match: /Run annual rollover fixtures/,
    tools: ['get_memory', 'get_financial_report', 'get_fields'],
  },
];

/** Resolves one checklist item against an available tool set. */
export function toolsForChecklistItem(
  text: string,
  availableToolNames: readonly string[],
): readonly string[] {
  const available = new Set(availableToolNames);
  for (const rule of TOOL_RULES) {
    if (!rule.match.test(text)) continue;
    const present = rule.tools.filter((tool) => available.has(tool));
    if (present.length > 0) return present;
  }
  return [];
}

/** Audits every checklist item against the live tool registry. */
export function auditChecklist(
  items: readonly ChecklistItem[],
  availableToolNames: readonly string[],
): ChecklistAudit {
  const coverage = items.map((item) => ({
    item,
    toolNames: toolsForChecklistItem(item.text, availableToolNames),
  }));
  const missing = coverage
    .filter((row) => row.toolNames.length === 0)
    .map((row) => row.item);
  return {
    total: items.length,
    covered: items.length - missing.length,
    missing,
  };
}

/** CLI entrypoint used by CI when invoked directly. */
if (import.meta.main) {
  const markdown = readFileSync(PLAN_PATH, 'utf8');
  const { listTools } = await import('../src/farmbench/tools/registry.ts');
  const items = parseFarmingYearChecklist(markdown);
  const audit = auditChecklist(
    items,
    listTools().map((tool) => tool.name),
  );
  console.log(
    `Plan 14 checklist coverage: ${audit.covered}/${audit.total} items`,
  );
  for (const item of audit.missing) {
    console.error(`  missing tool path: [${item.section}] ${item.text}`);
  }
  if (audit.missing.length > 0) process.exitCode = 1;
}
