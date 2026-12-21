import { titleCase } from '@/lib/format';

// @lat: [[web-client#Web client#Game logic#Canonical entity labels]]
/**
 * One canonical, player-facing projection for an entity. The ids the engine
 * uses to key records stay in the data, but the player sees a named label with
 * the decision-relevant facts attached - never a bare monospace id.
 */

export interface FieldLabelParts {
  readonly fieldId: string;
  readonly acres?: number;
  readonly crop?: string;
}

/** `Field F-001 · 40 ac · Corn`. Absent facts are omitted, not guessed. */
export function fieldEntityLabel({
  fieldId,
  acres,
  crop,
}: FieldLabelParts): string {
  const parts = [`Field ${fieldId}`];
  if (acres !== undefined && Number.isFinite(acres) && acres > 0) {
    parts.push(`${acres.toLocaleString('en-US')} ac`);
  }
  if (crop !== undefined && crop !== '') parts.push(titleCase(crop));
  return parts.join(' · ');
}

export interface HerdLabelParts {
  readonly herdId: string;
  readonly head?: number;
  readonly species?: string;
}

/** `Herd H-001 · 30 head · Beef cow calf`. */
export function herdEntityLabel({
  herdId,
  head,
  species,
}: HerdLabelParts): string {
  const parts = [`Herd ${herdId}`];
  if (head !== undefined && Number.isFinite(head)) {
    parts.push(`${head.toLocaleString('en-US')} head`);
  }
  if (species !== undefined && species !== '') parts.push(titleCase(species));
  return parts.join(' · ');
}

/** A batch label that names the stage instead of showing a raw batch id. */
export function batchEntityLabel(id: string, phase?: string): string {
  return phase === undefined || phase === ''
    ? `Batch ${id}`
    : `${titleCase(phase)} batch ${id}`;
}

const CAPABILITIES: readonly (readonly [RegExp, string])[] = [
  [/replant|plant_field/i, 'Replant guidance'],
  [/field_status|field_work|get_field/i, 'Field status'],
  [/poultry|flock|hatch/i, 'Flock management'],
  [/livestock|herd|collect|milk/i, 'Herd management'],
  [/weather|forecast|climate/i, 'Weather forecast'],
  [/work_order|schedule/i, 'Work orders'],
  [/soil|test|sample/i, 'Soil testing'],
  [/market|price|sell|buy|contract/i, 'Market and contracts'],
  [/finance|loan|payoff|lien/i, 'Finance'],
  [/inventory|seed|input/i, 'Input supply'],
  [/inspect|record|journal|status/i, 'Records'],
];

/**
 * Plain-language capability for a tool the engine names as the next step.
 * The raw `call <tool>` / snake_case id never reaches the player.
 */
export function toolCapabilityLabel(tool: string): string {
  for (const [pattern, label] of CAPABILITIES) {
    if (pattern.test(tool)) return label;
  }
  return titleCase(tool);
}
