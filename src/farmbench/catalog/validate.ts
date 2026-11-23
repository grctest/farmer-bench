/** Single shared schema validator for catalogs and records.
 *
 * Purpose: one Ajv instance (and one options set) for the whole project
 * instead of ~40 per-module instances compiled at import time. Use
 * `sharedAjv.compile<T>(Schema)` so the returned guard narrows `unknown`
 * to `T` — no `as` cast needed at the call site. Failures throw
 * FarmBenchValidationError so callers catch on the stable code, never on
 * message strings.
 * Owner: catalog/validate.ts (used by catalog/*, runner/conduct.ts,
 * runner/results.ts). Sync: keep `{ allErrors: true, strict: true }`;
 * loosening strict would silently accept unknown schema keywords.
 */
import Ajv, { type ValidateFunction } from 'ajv';
import { errorMessage, FarmBenchValidationError } from '../core/errors.ts';

// @lat: [[catalog-domains#Catalog domains#Schema and validation]]
/** Shared Ajv instance; compile once per schema via the module-level call. */
export const sharedAjv = new Ajv({ allErrors: true, strict: true });

const compiled = new Map<object, ValidateFunction>();

// @lat: [[error-model#Error model#Validation boundaries]]
/** Validates a value against a schema, returning it typed or throwing.
 *
 * The single audited assertion point for catalog-shaped input: the guard
 * narrows `unknown` to `T`, so no `as` cast is needed downstream.
 */
export function validateCatalogValue<T>(
  schema: object,
  value: unknown,
  label: string,
): T {
  let validate = compiled.get(schema);
  if (validate === undefined) {
    validate = sharedAjv.compile<T>(schema);
    compiled.set(schema, validate);
  }
  if ((validate as ValidateFunction<T>)(value)) {
    return value;
  }
  const details =
    validate.errors
      ?.map(
        (error) =>
          `${error.instancePath || '/'} ${error.message ?? 'is invalid'}`,
      )
      .join('; ') || 'unknown schema validation error';
  throw new FarmBenchValidationError(`Invalid ${label}: ${details}`);
}

/** Reads a bundled catalog JSON file, rethrowing JSON failures as typed errors. */
export async function readCatalogJson(path: string | URL): Promise<unknown> {
  try {
    return await Bun.file(path).json();
  } catch (error) {
    if (error instanceof FarmBenchValidationError) throw error;
    throw new FarmBenchValidationError(
      `Invalid catalog JSON at ${String(path)}: ${errorMessage(error)}`,
      { cause: error },
    );
  }
}
