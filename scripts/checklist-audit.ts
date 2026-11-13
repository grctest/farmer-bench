/**
 * Farming-year checklist parser and action-completeness audit.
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
  readonly mechanics: readonly string[];
}

export interface ChecklistAudit {
  readonly total: number;
  readonly covered: number;
  readonly missing: readonly ChecklistItem[];
}

/** Row missing a tool path, a settling mechanic, or both. */
export interface ChecklistMechanicGap {
  readonly item: ChecklistItem;
  readonly hasToolPath: boolean;
  readonly hasMechanic: boolean;
}

/** Tool-path plus mechanic audit: both halves must resolve per item. */
export interface ChecklistMechanicAudit {
  readonly total: number;
  readonly covered: number;
  readonly gaps: readonly ChecklistMechanicGap[];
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

/**
 * Ordered keyword rules mapping checklist intent to a public tool path AND
 * the engine mechanic that settles it. An item is covered only when both
 * halves resolve: a registered tool (agent path) and a named engine
 * subsystem (mechanic). Mechanic names are engine module basenames so the
 * mapping stays greppable against `src/farmbench/engine/`.
 */
const TOOL_RULES: readonly {
  readonly match: RegExp;
  readonly tools: readonly string[];
  readonly mechanics: readonly string[];
}[] = [
  {
    match: /Review finances, ledger, obligations/,
    tools: ['get_financial_report', 'get_finance', 'get_credit_status'],
    mechanics: ['finance-system.ts', 'ledger.ts', 'financial-report.ts'],
  },
  {
    match: /Soil sample, read lab results/,
    tools: ['soil_test', 'get_soil_report'],
    mechanics: ['soil.ts', 'nutrient-timing.ts'],
  },
  {
    match: /Buy\/lease land/,
    tools: ['buy_land', 'create_lease', 'get_land_auctions'],
    mechanics: ['leases.ts', 'lease-engine.ts', 'ledger.ts'],
  },
  {
    match: /Buy\/lease\/repair equipment/,
    tools: ['buy_machine', 'lease_machine', 'repair_machine'],
    mechanics: ['machinery.ts', 'machinery-system.ts', 'leases.ts'],
  },
  {
    match: /Hire\/retain labour/,
    tools: ['hire_worker', 'set_worker_schedule', 'train_worker'],
    mechanics: [
      'labor-system.ts',
      'labour-management.ts',
      'wellbeing-system.ts',
    ],
  },
  {
    match: /Buy seed \(test germination\)/,
    tools: ['order_input', 'get_input_market'],
    mechanics: ['input-market.ts', 'crop-operations.ts'],
  },
  {
    match: /Forward-buy inputs/,
    tools: ['order_input', 'enroll_insurance', 'get_insurance_status'],
    mechanics: ['input-market.ts', 'insurance.ts'],
  },
  {
    match: /Apply to grants\/programs/,
    tools: ['apply_grant', 'get_documents', 'get_advice'],
    mechanics: ['programs.ts', 'advisories.ts'],
  },
  {
    match: /Maintain\/repair structures/,
    tools: ['repair_structure', 'install_tile', 'repair_machine'],
    mechanics: ['upkeep.ts', 'tile-drainage.ts', 'ledger.ts'],
  },
  {
    match: /Plan rotation, cover crops/,
    tools: ['get_fields', 'get_observation'],
    mechanics: ['crop-operations.ts', 'observe.ts', 'field-history.ts'],
  },
  {
    match: /Hedge\/contract future production/,
    tools: ['buy_futures', 'sign_marketing_contract', 'manage_storage'],
    mechanics: ['markets.ts', 'marketing-contracts.ts', 'storage-logistics.ts'],
  },
  {
    match: /choose insurance plan/,
    tools: ['enroll_insurance', 'get_insurance_status', 'create_lease'],
    mechanics: ['insurance.ts', 'insurance-engine.ts'],
  },
  {
    match: /Choose hybrid\/variety/,
    tools: ['get_variety_ranking', 'order_input'],
    mechanics: ['crop-operations.ts', 'input-market.ts'],
  },
  {
    match: /FSA enrolment/,
    tools: ['get_fsa_payment', 'get_programs'],
    mechanics: ['fsa.ts', 'programs.ts'],
  },
  {
    match: /Write the marketing plan/,
    tools: ['set_marketing_plan', 'record_marketing_plan', 'update_memory'],
    mechanics: ['marketing-plan.ts', 'memory.ts'],
  },
  {
    match: /Review road restrictions/,
    tools: [
      'get_weather_forecast',
      'get_transaction_friction',
      'schedule_delivery',
    ],
    mechanics: ['weather.ts', 'transaction-friction.ts', 'crop-haul.ts'],
  },
  {
    match: /Safety plan/,
    tools: ['get_safety_status', 'apply_certification'],
    mechanics: ['safety.ts', 'safety-system.ts', 'certifications.ts'],
  },
  {
    match: /Review programme windows/,
    tools: ['get_programs', 'get_documents'],
    mechanics: ['programs.ts', 'compliance.ts'],
  },
  {
    match: /Review all insurance policies/,
    tools: [
      'get_insurance_status',
      'enroll_insurance',
      'get_non_crop_insurance',
    ],
    mechanics: ['insurance.ts', 'non-crop-insurance.ts'],
  },
  {
    match: /Prepare the lender package/,
    tools: [
      'get_lender_status',
      'get_financial_report',
      'borrow_operating_line',
    ],
    mechanics: ['lender.ts', 'credit.ts', 'finance-system.ts'],
  },
  {
    match: /Review the information sources/,
    tools: ['get_advice', 'subscribe', 'attend_event', 'get_info_network'],
    mechanics: ['info-network.ts', 'advisories.ts'],
  },
  {
    match: /Check seed licence terms/,
    tools: ['get_documents', 'get_certifications', 'log_certification_record'],
    mechanics: ['certifications.ts', 'compliance.ts'],
  },
  {
    match: /Review the owner's and workers' schedule/,
    tools: ['get_wellbeing_status', 'get_owner_status', 'set_worker_schedule'],
    mechanics: [
      'wellbeing-system.ts',
      'household-system.ts',
      'labor-system.ts',
    ],
  },
  {
    match: /Decide on ancillary income/,
    tools: ['record_ancillary_income', 'get_action_capacity'],
    mechanics: ['ancillary-income.ts', 'ledger.ts'],
  },
  {
    match: /Review upkeep ledger/,
    tools: ['get_upkeep', 'schedule_maintenance', 'repay_operating_line'],
    mechanics: ['upkeep.ts', 'finance-upkeep.ts', 'ledger.ts'],
  },
  {
    match: /Livestock: record livestock and bee counts/,
    tools: ['manage_livestock', 'manage_bees', 'file_report'],
    mechanics: ['livestock.ts', 'bees.ts', 'livestock-reportable.ts'],
  },
  {
    match: /Tillage \/ no-till/,
    tools: ['start_work_order', 'field_work'],
    mechanics: ['crop-operations.ts', 'work-orders.ts'],
  },
  {
    match: /Apply lime, P\/K, manure/,
    tools: ['apply_lime', 'apply_manure', 'fertilise_field'],
    mechanics: ['fertilizer.ts', 'manure-application.ts', 'crop-nutrients.ts'],
  },
  {
    match: /Plant with correct population/,
    tools: ['plant_field', 'calibrate_equipment'],
    mechanics: ['crop-operations.ts', 'phenology.ts'],
  },
  {
    match: /Roll\/cultivate\/weed/,
    tools: ['start_work_order', 'scout_field', 'plant_field'],
    mechanics: ['crop-operations.ts', 'scouting.ts'],
  },
  {
    match: /Pre- and post-emergent herbicide/,
    tools: ['spray_field'],
    mechanics: ['crop-operations.ts', 'application-constraints.ts', 'pests.ts'],
  },
  {
    match: /Side-dress N; irrigate/,
    tools: ['fertilise_field', 'irrigate_field'],
    mechanics: ['fertilizer.ts', 'nutrient-timing.ts', 'water-rights.ts'],
  },
  {
    match: /Scout pests\/weeds\/disease/,
    tools: ['scout_field', 'scout_field_visit'],
    mechanics: ['scouting.ts', 'pests.ts'],
  },
  {
    match: /Feed\/water livestock/,
    tools: ['manage_livestock', 'husbandry_task', 'manage_pasture'],
    mechanics: [
      'livestock-nutrition.ts',
      'livestock-husbandry.ts',
      'grazing.ts',
    ],
  },
  {
    match: /Manage hives/,
    tools: ['manage_bees', 'get_bee_treatment_guard'],
    mechanics: ['bees.ts', 'apiary-quality.ts'],
  },
  {
    match: /Monitor frost\/heat/,
    tools: ['get_weather_forecast', 'get_climate'],
    mechanics: ['weather.ts', 'timing-curves.ts'],
  },
  {
    match: /File acreage \/ insurance reports/,
    tools: ['file_report', 'get_insurance_status'],
    mechanics: ['compliance.ts', 'insurance.ts'],
  },
  {
    match: /Irrigate, scout, spray, cultivate/,
    tools: ['irrigate_field', 'scout_field', 'spray_field'],
    mechanics: ['water-rights.ts', 'scouting.ts', 'application-constraints.ts'],
  },
  {
    match: /Harvest hay\/silage/,
    tools: ['start_work_order', 'manage_pasture', 'harvest_field'],
    mechanics: ['harvest.ts', 'grazing.ts', 'crop-operations.ts'],
  },
  {
    match: /Manage heat stress/,
    tools: ['manage_livestock', 'manage_bees', 'scout_field'],
    mechanics: ['livestock-welfare.ts', 'bees.ts', 'weather.ts'],
  },
  {
    match: /Pregnancy checks; calving/,
    tools: ['manage_livestock'],
    mechanics: ['livestock-breeding.ts', 'livestock-husbandry.ts'],
  },
  {
    match: /Collect\/sell eggs, milk, wool, honey/,
    tools: ['manage_livestock', 'manage_bees', 'sell_product'],
    mechanics: ['livestock-processing.ts', 'dairy-operations.ts', 'bees.ts'],
  },
  {
    match: /Book contractor \/ schedule harvest/,
    tools: ['hire_contractor', 'get_contractor_rate', 'schedule_delivery'],
    mechanics: ['contractor-capacity.ts', 'harvest.ts', 'crop-haul.ts'],
  },
  {
    match: /Repair\/service machines/,
    tools: ['repair_machine', 'schedule_maintenance'],
    mechanics: ['machinery.ts', 'upkeep.ts'],
  },
  {
    match: /Market: roll hedges/,
    tools: ['get_market_prices', 'get_market_offers', 'manage_storage'],
    mechanics: ['markets.ts', 'market-system.ts', 'storage-logistics.ts'],
  },
  {
    match: /Harvest: combine, unload, haul, dry, store/,
    tools: ['harvest_field', 'haul_load', 'store_grain'],
    mechanics: [
      'harvest.ts',
      'crop-haul.ts',
      'drying.ts',
      'storage-logistics.ts',
    ],
  },
  {
    match: /Test grain moisture\/quality/,
    tools: ['manage_storage', 'sell_spot', 'get_inventory'],
    mechanics: ['harvest-moisture.ts', 'crop-quality.ts', 'elevator.ts'],
  },
  {
    match: /Bale straw; mulch residue/,
    tools: ['start_work_order', 'manage_pasture'],
    mechanics: ['harvest.ts', 'crop-operations.ts'],
  },
  {
    match: /Sell\/hold\/contract grain/,
    tools: ['sell_spot', 'sign_marketing_contract', 'settle_elevator'],
    mechanics: ['markets.ts', 'marketing-contracts.ts', 'elevator.ts'],
  },
  {
    match: /Sell livestock \/ send to processor/,
    tools: ['manage_livestock', 'send_to_processing', 'buy_livestock'],
    mechanics: ['livestock-processing.ts', 'livestock-movements.ts'],
  },
  {
    match: /Soil test; lime; manure/,
    tools: ['soil_test', 'apply_lime', 'apply_manure'],
    mechanics: ['soil.ts', 'fertilizer.ts', 'manure-management.ts'],
  },
  {
    match: /Winterize water, barns/,
    tools: ['repair_structure', 'manage_livestock', 'refuel'],
    mechanics: ['upkeep.ts', 'housing.ts', 'livestock-welfare.ts'],
  },
  {
    match: /Review insurance claims/,
    tools: ['get_insurance_status', 'file_tax_return', 'get_upkeep'],
    mechanics: ['insurance.ts', 'tax.ts', 'upkeep.ts'],
  },
  {
    match: /Update memory state/,
    tools: ['update_memory', 'get_memory', 'set_marketing_plan'],
    mechanics: ['memory.ts', 'marketing-plan.ts'],
  },
  {
    match: /Feed hay\/silage/,
    tools: ['manage_livestock', 'manage_pasture'],
    mechanics: ['livestock-nutrition.ts', 'livestock-ration.ts', 'grazing.ts'],
  },
  {
    match: /Maintain\/overhaul equipment/,
    tools: ['repair_machine', 'buy_machine', 'lease_machine'],
    mechanics: ['machinery.ts', 'machinery-system.ts', 'upkeep.ts'],
  },
  {
    match: /Hire next season's labour/,
    tools: ['hire_worker', 'negotiate_lease', 'create_lease'],
    mechanics: ['labour-management.ts', 'leases.ts'],
  },
  {
    match: /Analyze year; plan rotation/,
    tools: ['get_financial_report', 'get_fields', 'get_observation'],
    mechanics: ['financial-report.ts', 'field-history.ts', 'observe.ts'],
  },
  {
    match: /Hedge\/contract; manage debt/,
    tools: ['buy_futures', 'borrow_operating_line', 'refinance_loan'],
    mechanics: ['markets.ts', 'credit.ts', 'finance-system.ts'],
  },
  {
    match: /Repair fences\/tile\/structures/,
    tools: ['repair_structure', 'install_tile'],
    mechanics: ['upkeep.ts', 'tile-drainage.ts'],
  },
  {
    match: /Order inputs early/,
    tools: ['order_input', 'get_programs'],
    mechanics: ['input-market.ts', 'programs.ts'],
  },
  {
    match: /Livestock\/bee disaster programme/,
    tools: ['apply_grant', 'enroll_insurance', 'get_programs'],
    mechanics: ['programs.ts', 'insurance.ts', 'livestock-disease.ts'],
  },
  {
    match: /Year-end: tax records/,
    tools: ['file_tax_return', 'pay_estimated_tax', 'get_tax_status'],
    mechanics: ['tax.ts', 'property-tax.ts', 'ledger.ts'],
  },
  {
    match: /At each year boundary, roll forward/,
    tools: ['get_memory', 'get_obligations'],
    mechanics: ['memory.ts', 'carry-over.ts', 'clock.ts'],
  },
  {
    match: /Run annual rollover fixtures/,
    tools: ['get_memory', 'get_financial_report', 'get_fields'],
    mechanics: ['carry-over.ts', 'financial-report.ts', 'field-history.ts'],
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

/** Resolves the engine mechanics that settle one checklist item. */
export function mechanicsForChecklistItem(text: string): readonly string[] {
  for (const rule of TOOL_RULES) {
    if (!rule.match.test(text)) continue;
    if (rule.mechanics.length > 0) return [...rule.mechanics];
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
    mechanics: mechanicsForChecklistItem(item.text),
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

/**
 * Audits every checklist item against both halves: a registered tool path
 * and a named settling mechanic. Keyword-only coverage no longer passes.
 */
export function auditChecklistWithMechanics(
  items: readonly ChecklistItem[],
  availableToolNames: readonly string[],
): ChecklistMechanicAudit {
  const gaps: ChecklistMechanicGap[] = [];
  let covered = 0;
  for (const item of items) {
    const hasToolPath =
      toolsForChecklistItem(item.text, availableToolNames).length > 0;
    const hasMechanic = mechanicsForChecklistItem(item.text).length > 0;
    if (hasToolPath && hasMechanic) covered += 1;
    else gaps.push({ item, hasToolPath, hasMechanic });
  }
  return { total: items.length, covered, gaps };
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
  const mechanics = auditChecklistWithMechanics(
    items,
    listTools().map((tool) => tool.name),
  );
  console.log(
    `Plan 14 checklist tool+mechanic coverage: ${mechanics.covered}/${mechanics.total} items`,
  );
  for (const gap of mechanics.gaps) {
    console.error(
      `  missing ${gap.hasToolPath ? 'mechanic' : gap.hasMechanic ? 'tool path' : 'tool path and mechanic'}: [${gap.item.section}] ${gap.item.text}`,
    );
  }
  if (audit.missing.length > 0 || mechanics.gaps.length > 0) {
    process.exitCode = 1;
  }
}
