// @lat: [[catalog#Catalogs and run configuration#Catalog bundle]]
/** Inventory of live settlement constants that are not catalog JSON rows.
 *
 * The source register covers catalog-declared constants, but several engine
 * price/rate literals with live settlement callers have no register row. They
 * are listed here so the catalog-provenance projection can classify them as
 * `untagged` instead of silently omitting them. Adding a row to the source
 * register remains the operator action that clears an untagged entry; this
 * inventory deliberately carries no economics of its own.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export interface CatalogConstantBinding {
  /** Stable constant id, usable as a register `constantId`. */
  readonly constantId: string;
  /** Source file relative to `src/farmbench`. */
  readonly file: string;
  /** Exported symbol in that file. */
  readonly symbol: string;
  /** Display unit for the provenance surface. */
  readonly unit: string;
}

export const CATALOG_CONSTANT_BINDINGS: readonly CatalogConstantBinding[] = [
  {
    constantId: 'EXCHANGE_FEE_BPS',
    file: 'engine/markets.ts',
    symbol: 'EXCHANGE_FEE_BPS',
    unit: 'basis points',
  },
  {
    constantId: 'AUCTION_COMMISSION_RATE',
    file: 'engine/machinery.ts',
    symbol: 'AUCTION_COMMISSION_RATE',
    unit: 'fraction',
  },
  {
    constantId: 'MALTING_PREMIUM_CENTS_PER_BU',
    file: 'engine/market-sale-paths.ts',
    symbol: 'MALTING_PREMIUM_CENTS_PER_BU',
    unit: 'cents/bushel',
  },
] as const;

/** Every inventory constant id in code-unit order. */
export function catalogConstantIds(): readonly string[] {
  return CATALOG_CONSTANT_BINDINGS.map((binding) => binding.constantId).sort();
}

/**
 * Requires every inventory constant to carry a source or provisional register
 * row. Without this binding an inventory constant stays `untagged` and still
 * passes every catalog load check.
 */
export function assertCatalogConstantBindings(
  registeredConstantIds: readonly string[],
): void {
  const registered = new Set(registeredConstantIds);
  const unbound = catalogConstantIds().filter((id) => !registered.has(id));
  if (unbound.length > 0) {
    throw new TypeError(
      `constant inventory entries have no source or provisional register row: ${unbound.join(', ')}`,
    );
  }
}

/**
 * Resolves every inventory binding against the shipped source: the named file
 * must exist under `src/farmbench` and export the named symbol. A phantom
 * binding fails here instead of silently disappearing from the projection.
 */
export function assertCatalogConstantBindingsResolve(
  rootDirectory: string,
): void {
  const fileText = new Map<string, string>();
  for (const binding of CATALOG_CONSTANT_BINDINGS) {
    let text = fileText.get(binding.file);
    if (text === undefined) {
      try {
        text = readFileSync(join(rootDirectory, binding.file), 'utf8');
      } catch {
        throw new TypeError(
          `constant inventory ${binding.constantId} names a missing file ${binding.file}`,
        );
      }
      fileText.set(binding.file, text);
    }
    const exported = new RegExp(
      `export\\s+(?:const|let|function|class)\\s+${binding.symbol}\\b`,
    ).test(text);
    if (!exported) {
      throw new TypeError(
        `constant inventory ${binding.constantId} does not resolve: ${binding.file} does not export ${binding.symbol}`,
      );
    }
  }
}
