/** Loads and validates credit, insurance, and program terms used by farm finance. */
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv from 'ajv';
import { type FinanceCatalog, FinanceCatalogSchema } from './schemas.ts';

const validate = new Ajv({ allErrors: true }).compile(FinanceCatalogSchema);

/** Loads the bundled finance catalog used to configure financial rules. */
export async function loadFinanceCatalog(): Promise<FinanceCatalog> {
  const dir = fileURLToPath(new URL('./data/finance/', import.meta.url));
  const catalog: unknown = await Bun.file(join(dir, 'finance.json')).json();
  return parseFinanceCatalog(catalog);
}

/** Validates raw finance data and returns its typed catalog representation. */
export function parseFinanceCatalog(value: unknown): FinanceCatalog {
  if (!validate(value)) {
    const details =
      validate.errors
        ?.map(
          (validationError) =>
            `${validationError.instancePath || '/'} ${validationError.message ?? 'is invalid'}`,
        )
        .join('; ') ?? 'unknown schema validation error';
    throw new TypeError(`Invalid finance catalog: ${details}`);
  }
  const catalog = value as FinanceCatalog;
  assertFinanceReferences(catalog);
  return catalog;
}

const DAYS_PER_YEAR = 365;

/** Enforces unique IDs and that filing deadlines fall within the calendar. */
function assertFinanceReferences(catalog: FinanceCatalog): void {
  assertUniqueIds(
    catalog.loans.map((loan) => loan.id),
    'finance.loans',
  );
  assertUniqueIds(
    catalog.insurance.map((policy) => policy.id),
    'finance.insurance',
  );
  assertUniqueIds(
    catalog.programs.map((program) => program.id),
    'finance.programs',
  );
  for (const [index, program] of catalog.programs.entries()) {
    if (
      !Number.isInteger(program.deadline_day) ||
      program.deadline_day < 1 ||
      program.deadline_day > DAYS_PER_YEAR
    ) {
      throw new TypeError(
        `finance.programs[${index}].deadline_day must fall within the 1-${DAYS_PER_YEAR} calendar, received ${program.deadline_day} for "${program.id}"`,
      );
    }
  }
}

/** Rejects duplicate IDs with a precise catalog path. */
function assertUniqueIds(ids: readonly string[], path: string): void {
  const seen = new Set<string>();
  for (const id of ids) {
    if (seen.has(id)) {
      throw new TypeError(`${path} duplicates id "${id}"`);
    }
    seen.add(id);
  }
}
