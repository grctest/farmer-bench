/**
 * Hand-written provider schemas for registry tools whose handlers read keys
 * outside the shared generated vocabulary. Each schema contains only the keys
 * the handler is recorded as reading plus the tool's declared extras, so the
 * global fallback union never reaches the provider; `dry_run` mirrors the
 * dry-run allowlist.
 */
import {
  DRY_RUN_DOMAINS,
  handlerArgSurfaceFor,
  toolArgSchema,
} from '../input-schema-fallbacks.ts';

// @lat: [[finance#Finance and capital#Final finance parity pass]]
/**
 * Builds a closed JSON Schema containing the handler's recorded keys for the
 * tool plus the named extras. Extra keys keep their declared fragment when
 * supplied.
 */
export function schemaWithExtraArgs(
  name: string,
  domain: string,
  extras: Readonly<Record<string, Record<string, unknown>>> = {},
): Record<string, unknown> {
  const keys = Array.from(
    new Set([
      ...handlerArgSurfaceFor(name, { strict: true }),
      ...Object.keys(extras),
    ]),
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
