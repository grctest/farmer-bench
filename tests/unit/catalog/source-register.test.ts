/** Source register. */
import { describe, expect, test } from 'bun:test';
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expectTypeOf } from 'expect-type';
import {
  assertCatalogConstantBindings,
  assertCatalogConstantBindingsMatchEngine,
  assertCatalogConstantBindingsResolve,
  assertEngineSettlementConstantsRegistered,
  CATALOG_CONSTANT_BINDINGS,
  LEGACY_UNREGISTERED_ENGINE_SETTLEMENT_CONSTANTS,
} from '../../../src/farmbench/catalog/constant-inventory.ts';
import {
  assertProvisionalCoverage,
  assertProvisionalEstimate,
  assertProvisionalRegister,
  PROVISIONAL_REGISTER,
  untaggedProvisional,
} from '../../../src/farmbench/catalog/provisional.ts';
import {
  aggregateCoverage,
  assertSourceRecord,
  assertSourceRegister,
  assertSourceRegisterCitationsResolve,
  assertSourceRegisterRequired,
  findSource,
  NON_REQUIRED_SOURCE_CONSTANTS,
  REQUIRED_SOURCE_CONSTANT_IDS,
  SOURCE_REGISTER,
  summarizeProvenance,
} from '../../../src/farmbench/catalog/source-register.ts';

// @lat: [[unit-catalog#Catalog unit tests#source register]]
describe('source register', () => {
  test('registers unique, complete provenance rows', () => {
    expect(() => assertSourceRegister(SOURCE_REGISTER)).not.toThrow();
    expect(SOURCE_REGISTER.length).toBeGreaterThanOrEqual(30);
    expect(new Set(SOURCE_REGISTER.map((row) => row.constantId)).size).toBe(
      SOURCE_REGISTER.length,
    );
    for (const row of SOURCE_REGISTER) {
      expect(row.source.length).toBeGreaterThan(0);
      expect(row.citation.length).toBeGreaterThan(0);
      expect(row.confidence).toBeDefined();
      expect(row.unit?.length ?? 0).toBeGreaterThan(0);
    }
  });

  test('every source-path register citation resolves in the shipped source', () => {
    expect(() =>
      assertSourceRegisterCitationsResolve(
        new URL('../../../src/farmbench/', import.meta.url).pathname,
      ),
    ).not.toThrow();
    expect(() =>
      assertSourceRegisterCitationsResolve('/nonexistent-catalog-root'),
    ).toThrow(/missing file/);
  });

  test('binds every inventory constant to a register row that resolves', () => {
    expect(CATALOG_CONSTANT_BINDINGS.length).toBeGreaterThan(0);
    expect(() =>
      assertCatalogConstantBindings([
        ...SOURCE_REGISTER.map((row) => row.constantId),
        ...PROVISIONAL_REGISTER.map((row) => row.constantId),
      ]),
    ).not.toThrow();
    expect(() =>
      assertCatalogConstantBindingsResolve(
        new URL('../../../src/farmbench/', import.meta.url).pathname,
      ),
    ).not.toThrow();
    expect(() =>
      assertCatalogConstantBindings(['not-an-inventory-constant']),
    ).toThrow(/no source or provisional register row/);
    expect(() =>
      assertCatalogConstantBindingsResolve('/nonexistent-catalog-root'),
    ).toThrow(/missing file/);
  });

  test('covers every required constant with no silent gaps', () => {
    const coverage = aggregateCoverage(
      SOURCE_REGISTER,
      REQUIRED_SOURCE_CONSTANT_IDS,
    );
    expect(coverage.missing).toEqual([]);
    expect(coverage.covered).toBe(coverage.required);
    expect(coverage.coveragePct).toBe(100);
    expect(
      findSource(SOURCE_REGISTER, 'corn-mrtn-band-soybean-previous'),
    ).not.toBeNull();
    expect(findSource(SOURCE_REGISTER, 'missing-constant')).toBeNull();
  });

  test('accounts for every register row as required or explicitly non-required', () => {
    expect(() => assertSourceRegisterRequired(SOURCE_REGISTER)).not.toThrow();
    for (const entry of NON_REQUIRED_SOURCE_CONSTANTS) {
      expect(findSource(SOURCE_REGISTER, entry.constantId)).not.toBeNull();
      expect(entry.reason.length).toBeGreaterThan(0);
    }
    const known = findSource(SOURCE_REGISTER, 'corn-gdd-base-c');
    if (known === null) {
      throw new Error('Source fixture is missing corn-gdd-base-c');
    }
    const unlisted = { ...known, constantId: 'unlisted-source-row' };
    expect(() =>
      assertSourceRegisterRequired([...SOURCE_REGISTER, unlisted]),
    ).toThrow(/unlisted-source-row/);
  });

  test('keeps source confidence and retrieval gaps explicit', () => {
    const summary = summarizeProvenance(SOURCE_REGISTER);
    expect(summary.total).toBe(SOURCE_REGISTER.length);
    expect(summary.low + summary.medium + summary.high).toBe(summary.total);
    expect(summary.withUnit).toBe(summary.total);
    expect(summary.withUrl).toBeGreaterThan(0);
    expect(summary.withRetrievalDate).toBe(summary.withUrl);
    expect(summary.withUrl).toBeLessThan(summary.total);
  });

  test('rejects malformed source rows', () => {
    expect(() =>
      assertSourceRecord({
        constantId: '',
        source: 'x',
        citation: 'x',
        tolerancePct: null,
        retrievedAtIso: null,
        url: null,
        confidence: 'low',
      }),
    ).toThrow();
    expect(() =>
      assertSourceRecord({
        constantId: 'x',
        source: 'x',
        citation: 'x',
        tolerancePct: -1,
        retrievedAtIso: null,
        url: null,
        confidence: 'low',
      }),
    ).toThrow();
    expect(() =>
      assertSourceRecord({
        constantId: 'x',
        source: 'x',
        citation: 'x',
        tolerancePct: null,
        retrievedAtIso: null,
        url: 'not-a-url',
        confidence: 'low',
      }),
    ).toThrow();
  });
});

// @lat: [[unit-catalog#Catalog unit tests#provisional register]]
describe('provisional register', () => {
  test('tags every low-confidence source row with an owner and issue', () => {
    expect(() => assertProvisionalRegister(PROVISIONAL_REGISTER)).not.toThrow();
    const lowConfidenceIds = SOURCE_REGISTER.filter(
      (row) => row.confidence === 'low',
    ).map((row) => row.constantId);
    expect(() =>
      assertProvisionalCoverage(PROVISIONAL_REGISTER, lowConfidenceIds),
    ).not.toThrow();
    const gap = untaggedProvisional(
      PROVISIONAL_REGISTER,
      REQUIRED_SOURCE_CONSTANT_IDS,
    );
    expect(gap.untagged).toEqual([]);
    for (const row of PROVISIONAL_REGISTER) {
      expect(row.owner.length).toBeGreaterThan(0);
      expect(row.issue).toMatch(/^[a-z0-9-]+$/);
      expect(row.sourceId).toBe(row.constantId);
    }
  });

  test('counts only required ids as tagged', () => {
    const gap = untaggedProvisional(PROVISIONAL_REGISTER, [
      ...REQUIRED_SOURCE_CONSTANT_IDS,
      'not-in-register',
    ]);
    expect(gap.total).toBe(REQUIRED_SOURCE_CONSTANT_IDS.length + 1);
    expect(gap.tagged).toBe(REQUIRED_SOURCE_CONSTANT_IDS.length);
    expect(gap.tagged).toBeLessThanOrEqual(gap.total);
    expect(gap.untagged).toEqual(['not-in-register']);
    expect(
      untaggedProvisional(PROVISIONAL_REGISTER, ['not-in-register']),
    ).toEqual({ total: 1, tagged: 0, untagged: ['not-in-register'] });
  });

  test('rejects malformed provisional rows and mismatched bindings', () => {
    expect(() =>
      assertProvisionalEstimate({
        constantId: '',
        value: 'x',
        owner: 'x',
        issue: 'drainage-pasture-provisional',
        tolerancePct: null,
      }),
    ).toThrow();
    expect(() =>
      assertProvisionalEstimate({
        constantId: 'x',
        value: 'x',
        owner: 'x',
        issue: 'drainage-pasture-provisional',
        tolerancePct: null,
        sourceId: 'y',
      }),
    ).toThrow();
  });
});

// @lat: [[unit-catalog#Catalog unit tests#source register]]
describe('engine settlement constant completeness', () => {
  const root = new URL('../../../src/farmbench/', import.meta.url).pathname;
  const registeredIds = [
    ...SOURCE_REGISTER.map((row) => row.constantId),
    ...PROVISIONAL_REGISTER.map((row) => row.constantId),
  ];

  test('every exported engine settlement constant is registered or backlogged', () => {
    expect(() =>
      assertEngineSettlementConstantsRegistered(root, registeredIds),
    ).not.toThrow();
    // The frozen backlog is an explicit ratchet entry, never a register tag.
    for (const key of LEGACY_UNREGISTERED_ENGINE_SETTLEMENT_CONSTANTS) {
      expect(key).toContain('#');
    }
  });

  test('a new unregistered engine price literal fails the completeness check', () => {
    const tempRoot = mkdtempSync(join(tmpdir(), 'farmbench-settlement-'));
    try {
      mkdirSync(join(tempRoot, 'engine'), { recursive: true });
      writeFileSync(
        join(tempRoot, 'engine', 'probe.ts'),
        'export const PROBE_UNTAGGED_PRICE_CENTS = 123;\n',
      );
      expect(() =>
        assertEngineSettlementConstantsRegistered(tempRoot, []),
      ).toThrow(/PROBE_UNTAGGED_PRICE_CENTS/);
      expect(() =>
        assertEngineSettlementConstantsRegistered(tempRoot, [
          'PROBE_UNTAGGED_PRICE_CENTS',
        ]),
      ).not.toThrow();
    } finally {
      rmSync(tempRoot, { recursive: true, force: true });
    }
  });

  test('engine-backed provisional values must equal the live constant', () => {
    expect(() =>
      assertCatalogConstantBindingsMatchEngine(PROVISIONAL_REGISTER, root),
    ).not.toThrow();
    const row = PROVISIONAL_REGISTER.find(
      (estimate) => estimate.constantId === 'EXCHANGE_FEE_BPS',
    );
    if (row === undefined) throw new Error('missing EXCHANGE_FEE_BPS row');
    const mutable = row as {
      value: string;
      numeric?: { number: number; unit: string; text: string };
    };
    const originalValue = row.value;
    const originalNumeric = row.numeric;
    mutable.value = '999';
    mutable.numeric = { number: 999, unit: row.unit ?? '', text: '999' };
    try {
      expect(() =>
        assertCatalogConstantBindingsMatchEngine(PROVISIONAL_REGISTER, root),
      ).toThrow(/EXCHANGE_FEE_BPS/);
    } finally {
      mutable.value = originalValue;
      if (originalNumeric === undefined) delete mutable.numeric;
      else mutable.numeric = originalNumeric;
    }
  });

  test('every priced catalog row carries a provenance tag', () => {
    const dataRoot = join(root, 'catalog/data');
    const priceKey = /(price|cents|fee|cost|premium|commission)/;
    const missing: string[] = [];
    const walk = (node: unknown, path: string, tagged: boolean): void => {
      if (Array.isArray(node)) {
        node.forEach((item, index) => {
          walk(item, `${path}[${index}]`, tagged);
        });
        return;
      }
      if (node === null || typeof node !== 'object') return;
      const record = node as Record<string, unknown>;
      const hasProvenance = tagged || record['provenance'] !== undefined;
      for (const [key, value] of Object.entries(record)) {
        if (key === 'provenance') continue;
        if (typeof value === 'number' && priceKey.test(key)) {
          if (!hasProvenance) missing.push(`${path}/${key}`);
        } else if (value !== null && typeof value === 'object') {
          walk(value, `${path}/${key}`, hasProvenance);
        }
      }
    };
    const files = [
      'equipment.json',
      'products/manifest.json',
      'products/feed.json',
      'products/fertilizer.json',
      'products/crop_protection.json',
      'products/fuel.json',
      'products/bedding.json',
      'products/bee_supply.json',
      'products/housing.json',
      'products/livestock.json',
      'markets/markets.json',
    ];
    for (const file of files) {
      const parsed: unknown = JSON.parse(
        readFileSync(join(dataRoot, file), 'utf8'),
      );
      walk(parsed, file, false);
    }
    expect(missing).toEqual([]);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(PROVISIONAL_REGISTER).not.toBeAny();
expectTypeOf(REQUIRED_SOURCE_CONSTANT_IDS).not.toBeAny();
expectTypeOf(SOURCE_REGISTER).not.toBeAny();
expectTypeOf(aggregateCoverage).not.toBeAny();
expectTypeOf(assertProvisionalCoverage).not.toBeAny();
expectTypeOf(assertProvisionalEstimate).not.toBeAny();
expectTypeOf(assertProvisionalRegister).not.toBeAny();
expectTypeOf(assertSourceRecord).not.toBeAny();
expectTypeOf(assertSourceRegister).not.toBeAny();
expectTypeOf(findSource).not.toBeAny();
expectTypeOf(summarizeProvenance).not.toBeAny();
expectTypeOf(untaggedProvisional).not.toBeAny();
