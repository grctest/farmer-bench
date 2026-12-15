import type { GameActionView } from './types';

// @lat: [[operator-dashboard#Web client#Game logic#Tool labels]]
const READ_VERBS: Readonly<Record<string, string>> = {
  get: 'Check',
  list: 'Check',
  inspect: 'Inspect',
  view: 'Open',
  read: 'Read',
  query: 'Check',
  show: 'Check',
};

/**
 * Player-facing name for a tool the catalog does not cover:
 * `get_elevator_slots` -> "Check elevator slots". Unknown shapes keep their
 * words, only losing the underscores.
 */
export function humanToolName(name: string): string {
  const [head, ...rest] = name.split('_');
  const verb = head === undefined ? undefined : READ_VERBS[head];
  const words = rest.join(' ');
  if (verb !== undefined && words.length > 0) return `${verb} ${words}`;
  const plain = name.replace(/_/g, ' ').trim();
  return plain.length === 0
    ? name
    : plain.charAt(0).toUpperCase() + plain.slice(1);
}

/** The catalog's own label for a tool, when the action exists. */
export function actionLabelForTool(
  actions: readonly GameActionView[],
  tool: string | undefined,
): string | undefined {
  if (tool === undefined) return undefined;
  return actions.find((action) => action.toolName === tool)?.label;
}

/** Catalog label first, humanised tool name second. */
export function toolDisplayName(
  actions: readonly GameActionView[],
  tool: string | undefined,
): string {
  if (tool === undefined) return 'Open';
  return actionLabelForTool(actions, tool) ?? humanToolName(tool);
}

/** `field_work` -> "Field work". */
export function humanDomain(domain: string): string {
  const words = domain.replace(/_/g, ' ').trim();
  return words.length === 0
    ? domain
    : words.charAt(0).toUpperCase() + words.slice(1);
}
