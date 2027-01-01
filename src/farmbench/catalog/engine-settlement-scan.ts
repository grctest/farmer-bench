/** Scans the engine source for exported numeric settlement constants. */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { compareCodeUnits } from '../core/canonical.ts';

export interface EngineSettlementConstant {
  /** Path relative to `src/farmbench`. */
  readonly file: string;
  /** Exported symbol name. */
  readonly symbol: string;
  /** Numeric literal the export is initialised with. */
  readonly value: number;
}

/**
 * Names of exported engine constants that price or rate a settlement: fees,
 * commissions, premiums, per-unit cents and basis-point rates. A constant with
 * one of these names is a provenance candidate even when it is a bare literal
 * outside any catalog JSON row.
 */
const SETTLEMENT_NAME_PATTERN =
  /(?:_CENTS|_CENTS_PER_[A-Z0-9_]+|_PRICE(?:_CENTS)?_PER_[A-Z0-9_]+|_FEE_[A-Z0-9_]+|_COMMISSION_[A-Z0-9_]+|_PREMIUM_[A-Z0-9_]+|_BPS|_BPS_PER_[A-Z0-9_]+)$/;

const EXPORTED_NUMERIC_LITERAL =
  /^export const ([A-Z][A-Z0-9_]*)\s*=\s*(-?[0-9][0-9_.eE+-]*)\s*;/gm;

function numericLiteral(text: string): number | null {
  const normalized = text.replaceAll('_', '');
  const value = Number(normalized);
  return Number.isFinite(value) ? value : null;
}

function listEngineFiles(directory: string, prefix = ''): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const relative =
      prefix.length === 0 ? entry.name : `${prefix}/${entry.name}`;
    if (entry.isDirectory()) {
      files.push(...listEngineFiles(join(directory, entry.name), relative));
    } else if (entry.name.endsWith('.ts')) {
      files.push(relative);
    }
  }
  return files.sort(compareCodeUnits);
}

/** Per-root scan cache: engine source does not change inside one process. */
const SCAN_CACHE = new Map<string, readonly EngineSettlementConstant[]>();

/** Every exported numeric settlement constant under `src/farmbench/engine`. */
export function scanEngineSettlementConstants(
  rootDirectory: string,
): readonly EngineSettlementConstant[] {
  const cached = SCAN_CACHE.get(rootDirectory);
  if (cached !== undefined) return cached;
  const engineRoot = join(rootDirectory, 'engine');
  const found: EngineSettlementConstant[] = [];
  for (const relative of listEngineFiles(engineRoot)) {
    const text = readFileSync(join(engineRoot, relative), 'utf8');
    EXPORTED_NUMERIC_LITERAL.lastIndex = 0;
    for (;;) {
      const match = EXPORTED_NUMERIC_LITERAL.exec(text);
      if (match === null) break;
      const symbol = match[1] ?? '';
      if (!SETTLEMENT_NAME_PATTERN.test(symbol)) continue;
      const value = numericLiteral(match[2] ?? '');
      if (value === null) continue;
      found.push({ file: `engine/${relative}`, symbol, value });
    }
  }
  SCAN_CACHE.set(rootDirectory, found);
  return found;
}
