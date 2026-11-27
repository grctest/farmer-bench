/**
 * Hand-written provider schemas for registry tools whose handlers read keys
 * outside the shared generated vocabulary.
 * Purpose: keep provider-facing `inputSchema` in parity with handler args
 * without editing the generated fallback vocabulary. Owner: tool registry.
 * Sync: includes every generated fallback key plus each tool's declared extras;
 * `dry_run` mirrors the registry's dry-run domain allowlist.
 */
import {
  fallbackArgKeysFor,
  toolArgSchema,
} from '../input-schema-fallbacks.ts';

/** Domains whose tools accept the public `dry_run` preview flag. */
const DRY_RUN_DOMAINS: ReadonlySet<string> = new Set([
  'machinery',
  'labor',
  'markets',
  'finance',
  'leases',
  'field_work',
  'livestock',
  'apiary',
  'storage',
  'operations',
  'scheduler',
]);

/**
 * Builds a closed JSON Schema containing all generated keys for the tool plus
 * the named extras. Extra keys keep their declared fragment when supplied.
 */
// @lat: [[finance#Final finance parity pass]]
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
