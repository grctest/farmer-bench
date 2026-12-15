/** Single shared schema validator for catalogs and records.
 *
 * One Ajv instance: `sharedAjv.compile<T>(Schema)` narrows `unknown` to `T`,
 * and failures throw FarmBenchValidationError (catch the code, never message
 * strings). Keep `{ allErrors: true, strict: true }`; loosening strict would
 * silently accept unknown schema keywords.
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
