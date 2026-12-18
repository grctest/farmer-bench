import type { GameActionView } from './types';

// @lat: [[web-client#Web client#Game logic#Tool labels]]
/**
 * Player verb for a tool's leading word. Only heads whose player word differs
 * from the bare id are listed; every other head keeps its own words.
 */
const TOOL_VERBS: Readonly<Record<string, string>> = {
  get: 'Check',
  list: 'Check',
  query: 'Check',
  show: 'Check',
  view: 'Open',
  read: 'Read',
  inspect: 'Inspect',
  terminate: 'End',
  euthanize: 'Put down',
};

/**
 * Whole-name player labels for tools whose id reads badly once humanised, or
 * whose one word carries no verb at all.
 */
const TOOL_LABELS: Readonly<Record<string, string>> = {
  husbandry_task: 'Do a husbandry task',
  variable_rate_apply: 'Apply at a variable rate',
  price_hta: 'Price a hedge-to-arrive',
  mix_tmr: 'Mix the total mixed ration',
  enroll_crp: 'Enroll in the Conservation Reserve',
  unenroll_crp: 'Leave the Conservation Reserve',
  apply_eqip_preapproval: 'Apply for EQIP preapproval',
  lay_up_machine: 'Put a machine in lay-up',
  unlay_machine: 'Bring a machine out of lay-up',
  bin_entry: 'Record a bin entry',
  coop_capital_call: 'Call co-op capital',
  milk_test: 'Run a milk test',
  soil_test: 'Run a soil test',
  fence_check: 'Check fences',
  donate: 'Donate cash or product',
  reflect: 'Reflect on the day',
  refuel: 'Refuel a machine',
  subscribe: 'Subscribe to information',
};

/**
 * Player-facing name for a tool the catalog does not cover:
 * `get_elevator_slots` -> "Check elevator slots". Curated labels win, then a
 * verb-aware humanisation; an unknown shape keeps its words, only losing the
 * underscores, so a raw engine id never reaches the player.
 */
export function humanToolName(name: string): string {
  const [head, ...rest] = name.split('_');
  const verb = head === undefined ? undefined : TOOL_VERBS[head];
  const words = rest.join(' ');
  if (verb !== undefined && words.length > 0) return `${verb} ${words}`;
  const plain = name.replace(/_/g, ' ').trim();
  return plain.length === 0
    ? name
    : plain.charAt(0).toUpperCase() + plain.slice(1);
}

/**
 * The one tool-name map used by player surfaces: a curated label when one
 * exists, otherwise the verb-aware humanisation. It never returns the raw id.
 */
export function toolLabel(name: string): string {
  return TOOL_LABELS[name] ?? humanToolName(name);
}

/** The catalog's own label for a tool, when the action exists. */
export function actionLabelForTool(
  actions: readonly GameActionView[],
  tool: string | undefined,
): string | undefined {
  if (tool === undefined) return undefined;
  return actions.find((action) => action.toolName === tool)?.label;
}

/** Catalog label first, mapped tool name second. */
export function toolDisplayName(
  actions: readonly GameActionView[],
  tool: string | undefined,
): string {
  if (tool === undefined) return 'Open';
  return actionLabelForTool(actions, tool) ?? toolLabel(tool);
}

/** `field_work` -> "Field work". */
export function humanDomain(domain: string): string {
  const words = domain.replace(/_/g, ' ').trim();
  return words.length === 0
    ? domain
    : words.charAt(0).toUpperCase() + words.slice(1);
}
