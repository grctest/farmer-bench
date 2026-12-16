/**
 * Hand-written provider schemas for registry tools whose handlers read keys
 * outside the shared generated vocabulary. Each schema includes every fallback
 * key plus the tool's declared extras; `dry_run` mirrors the dry-run allowlist.
 */
import {
  DRY_RUN_DOMAINS,
  fallbackArgKeysFor,
  toolArgSchema,
} from '../input-schema-fallbacks.ts';

// @lat: [[finance#Finance and capital#Final finance parity pass]]
/**
 * Builds a closed JSON Schema containing all generated keys for the tool plus
 * the named extras. Extra keys keep their declared fragment when supplied.
 */
export function schemaWithExtraArgs(
  name: string,
  domain: string,
  extras: Readonly<Record<string, Record<string, unknown>>> = {},
): Record<string, unknown> {
  const keys = Array.from(
    new Set([...fallbackArgKeysFor(name), ...Object.keys(extras)]),
  );
  return {
    type: 'object',
    additionalProperties: false,
    properties: {
      ...Object.fromEntries(
        keys.map((key) => [key, extras[key] ?? toolArgSchema(key)]),
      ),
      ...(DRY_RUN_DOMAINS.has(domain)
        ? {
            dry_run: {
              type: 'boolean',
              description:
                'When true, preview the invocation against isolated state without mutating the farm.',
            },
          }
        : {}),
    },
  };
}
