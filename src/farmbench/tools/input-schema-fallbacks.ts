/** Generated closed fallback argument keys per registered tool (B-03 bridge).
 *
 * The large data lives in the adjacent minified JSON so the TypeScript module
 * stays small and reviewable. Regenerate both together with the tool-schema
 * migration script; explicit hand-written schemas remain the typed contract.
 */
import raw from './input-schema-fallbacks.json' with { type: 'json' };

// @lat: [[tool-domains#Tool domains#Schema fallbacks]]
/** Observed closed argument surface per tool. */
export const TOOL_ARG_KEYS_BY_NAME: Readonly<
  Record<string, readonly string[]>
> = raw.tools;

/** Broad closed key set used for generated-schema validation. */
export const ALL_TOOL_ARG_KEYS: readonly string[] = raw.all;

const NUMERIC_KEY_SUFFIX =
  /(?:cents|kg|km|mm|hours|days|acres|bu|lb|pct|year_index|year|day|count|qty|population|rate|speed|width|depth|pressure|temp|units)$/i;

/** Best-effort JSON Schema fragment for a generated argument key. */
export function toolArgSchema(key: string): Record<string, unknown> {
  if (key === 'dry_run') return { type: 'boolean' };
  if (key === 'action') return { type: 'string' };
  if (key.endsWith('Ids') || key.endsWith('_ids')) {
    return { type: 'array', items: { type: 'string' } };
  }
  if (key === 'id' || key.endsWith('Id') || key.endsWith('_id')) {
    return { type: 'string' };
  }
  if (NUMERIC_KEY_SUFFIX.test(key)) return { type: 'number' };
  return {};
}
