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
import {
  CATALOG_CROP_BASE_PRICES,
  cropBasePriceConstantId,
} from './crop-base-prices.ts';
import engineSettlementLegacy from './engine-settlement-legacy.json' with {
  type: 'json',
};
import { scanEngineSettlementConstants } from './engine-settlement-scan.ts';
import {
  type ProvisionalEstimate,
  provisionalNumericValue,
} from './provisional.ts';

export interface CatalogConstantBinding {
  /** Stable constant id, usable as a register `constantId`. */
  readonly constantId: string;
  /** Source file relative to `src/farmbench`. */
  readonly file: string;
  /** Exported symbol in that file (required unless `jsonPath` is set). */
  readonly symbol?: string;
  /** Dotted JSON path inside a catalog data file, for catalog-declared constants. */
  readonly jsonPath?: string;
  /** Display unit for the provenance surface. */
  readonly unit: string;
}

const CROP_BASE_PRICE_BINDINGS: readonly CatalogConstantBinding[] =
  CATALOG_CROP_BASE_PRICES.map((row) => ({
    constantId: cropBasePriceConstantId(row.cropId),
    file: `catalog/data/crops/${row.cropId}.json`,
    jsonPath: 'base_price.amount_cents',
    unit: `cents/${row.unit}`,
  }));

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
  {
    constantId: 'NITROGEN_INHIBITOR_CENTS_PER_ACRE',
    file: 'engine/nutrient-timing.ts',
    symbol: 'NITROGEN_INHIBITOR_CENTS_PER_ACRE',
    unit: 'cents/acre',
  },
  ...CROP_BASE_PRICE_BINDINGS,
];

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
 * Resolves a dotted JSON path against a parsed catalog file, returning
 * `undefined` when any segment is missing.
 */
function jsonPathValue(parsed: unknown, path: string): unknown {
  let current: unknown = parsed;
  for (const segment of path.split('.')) {
    if (
      typeof current !== 'object' ||
      current === null ||
      !(segment in current)
    ) {
      return undefined;
    }
    current = (current as Record<string, unknown>)[segment];
  }
  return current;
}

/**
 * Resolves every inventory binding against the shipped source: the named file
 * must exist under `src/farmbench` and either export the named symbol or
 * resolve the named JSON path. A phantom binding fails here instead of
 * silently disappearing from the projection.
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
    if (binding.jsonPath !== undefined) {
      let parsed: unknown;
      try {
        parsed = JSON.parse(text);
      } catch {
        throw new TypeError(
          `constant inventory ${binding.constantId} names an unreadable JSON file ${binding.file}`,
        );
      }
      if (jsonPathValue(parsed, binding.jsonPath) === undefined) {
        throw new TypeError(
          `constant inventory ${binding.constantId} does not resolve: ${binding.file} has no ${binding.jsonPath}`,
        );
      }
      continue;
    }
    if (binding.symbol === undefined) {
      throw new TypeError(
        `constant inventory ${binding.constantId} names no symbol or jsonPath`,
      );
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

/**
 * Requires every symbol-bound inventory constant to carry a provisional
 * register value equal to the live numeric literal its file exports. A register
 * row that echoes a different number than the engine settles with cannot be a
 * provenance tag for that constant, so bundle assembly fails instead of
 * accepting a lying tag.
 */
export function assertCatalogConstantBindingsMatchEngine(
  register: readonly ProvisionalEstimate[],
  rootDirectory: string,
): void {
  const byId = new Map(register.map((row) => [row.constantId, row]));
  const fileText = new Map<string, string>();
  for (const binding of CATALOG_CONSTANT_BINDINGS) {
    if (binding.jsonPath !== undefined || binding.symbol === undefined)
      continue;
    const row = byId.get(binding.constantId);
    if (row === undefined) continue;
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
    const match = new RegExp(
      `export\\s+const\\s+${binding.symbol}\\s*=\\s*(-?\\d+(?:\\.\\d+)?)\\s*[;\\n]`,
    ).exec(text);
    if (match === null) {
      throw new TypeError(
        `constant inventory ${binding.constantId} cannot verify a live numeric value for ${binding.symbol}`,
      );
    }
    const live = Number(match[1]);
    const registered = provisionalNumericValue(row);
    if (registered === null || registered.number !== live) {
      throw new TypeError(
        `constant inventory ${binding.constantId} register value ${row.value} does not match the live engine constant ${live}`,
      );
    }
  }
}

/**
 * Frozen backlog of engine settlement constants that predate register coverage.
 * The list is a ratchet, never a destination: a new exported engine price or
 * fee constant that is absent here and has no register row fails bundle
 * assembly instead of silently reaching a run.
 */
export const LEGACY_UNREGISTERED_ENGINE_SETTLEMENT_CONSTANTS: readonly string[] =
  engineSettlementLegacy.constants;

/** Key matching one scanned engine constant to the frozen backlog. */
export function engineSettlementConstantKey(
  file: string,
  symbol: string,
): string {
  return `${file}#${symbol}`;
}

/**
 * Requires every scanned engine settlement constant to carry a source or
 * provisional register row, or to be grandfathered in the frozen backlog. This
 * closes the seam where a new price literal added to `src/farmbench/engine/**`
 * was invisible to the manual constant inventory.
 */
export function assertEngineSettlementConstantsRegistered(
  rootDirectory: string,
  registeredConstantIds: readonly string[],
  legacyConstantKeys: readonly string[] = LEGACY_UNREGISTERED_ENGINE_SETTLEMENT_CONSTANTS,
): void {
  const registered = new Set(registeredConstantIds);
  const legacy = new Set(legacyConstantKeys);
  const unregistered: string[] = [];
  for (const constant of scanEngineSettlementConstants(rootDirectory)) {
    if (registered.has(constant.symbol)) continue;
    if (
      legacy.has(engineSettlementConstantKey(constant.file, constant.symbol))
    ) {
      continue;
    }
    unregistered.push(`${constant.symbol} (${constant.file})`);
  }
  if (unregistered.length > 0) {
    throw new TypeError(
      `engine settlement constants have no source or provisional register row: ${unregistered.join(', ')}`,
    );
  }
}
