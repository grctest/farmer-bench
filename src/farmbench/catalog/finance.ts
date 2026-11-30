/** Loads and validates credit, insurance, and program terms used by farm finance. */
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  type FinanceCatalog,
  FinanceCatalogSchema,
  type RealismCatalog,
} from './schemas.ts';
import { validateCatalogValue } from './validate.ts';

// @lat: [[catalog-domains#Catalog domains#Products, markets, and finance]]
/** Loads the bundled finance catalog used to configure financial rules. */
export async function loadFinanceCatalog(): Promise<FinanceCatalog> {
  const dir = fileURLToPath(new URL('./data/finance/', import.meta.url));
  const catalog: unknown = await Bun.file(join(dir, 'finance.json')).json();
  return parseFinanceCatalog(catalog);
}

/** Validates raw finance data and returns its typed catalog representation. */
export function parseFinanceCatalog(value: unknown): FinanceCatalog {
  const catalog = validateCatalogValue<FinanceCatalog>(
    FinanceCatalogSchema,
    value,
    'finance catalog',
  );
  assertFinanceReferences(catalog);
  return catalog;
}

// @lat: [[catalog-domains#Catalog domains#Registers and realism data]]
export interface NamedLender {
  readonly id: string;
  readonly name: string;
  readonly contact: string;
  readonly serviceArea: string;
  readonly responseBandDays: Readonly<{
    readonly min: number;
    readonly max: number;
  }>;
}

export interface LenderCatalog {
  readonly domain: 'lenders';
  readonly lenders: readonly NamedLender[];
  readonly provenance: RealismCatalog['provenance'];
}

export function parseLenderCatalog(
  source: RealismCatalog | undefined,
): LenderCatalog {
  if (source === undefined || source.domain !== 'lenders') {
    throw new TypeError('lenders realism catalog is required');
  }
  const values = new Map<string, string>();
  const prefixes = new Set<string>();
  for (const rule of source.rules) {
    if (typeof rule.value !== 'string') continue;
    values.set(rule.id, rule.value);
    const separator = rule.id.indexOf('.');
    if (separator > 0) prefixes.add(rule.id.slice(0, separator));
  }
  const lenders = [...prefixes].sort().map((prefix) => {
    const id = lenderRule(values, `${prefix}.id`);
    const name = lenderRule(values, `${prefix}.name`);
    const contact = lenderRule(values, `${prefix}.contact`);
    const serviceArea = lenderRule(values, `${prefix}.serviceArea`);
    const band = lenderRule(values, `${prefix}.responseBandDays`);
    const parts = /^(\d+)-(\d+)$/.exec(band);
    const min = parts === null ? Number.NaN : Number(parts[1]);
    const max = parts === null ? Number.NaN : Number(parts[2]);
    if (!Number.isSafeInteger(min) || !Number.isSafeInteger(max) || min > max) {
      throw new TypeError(
        `lenders.${prefix}.responseBandDays must be a min-max day band, received "${band}"`,
      );
    }
    return {
      id,
      name,
      contact,
      serviceArea,
      responseBandDays: { min, max },
    };
  });
  if (lenders.length === 0) {
    throw new TypeError('lenders catalog has no named counterparties');
  }
  assertUniqueIds(
    lenders.map((lender) => lender.id),
    'lenders.named',
  );
  return { domain: 'lenders', lenders, provenance: source.provenance };
}

function lenderRule(values: ReadonlyMap<string, string>, key: string): string {
  const value = values.get(key);
  if (value === undefined || value.length === 0) {
    throw new TypeError(`lenders catalog is missing rule "${key}"`);
  }
  return value;
}

export function namedLenderFromCatalog(
  catalog: LenderCatalog | undefined,
): NamedLender | null {
  return catalog?.lenders[0] ?? null;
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
