/** P7 driver evidence: canonicalization safety, seeded sales mechanics, and ledger value flow. */
import { describe, expect, test } from 'bun:test';
import { canonicalStringify } from '../../../src/farmbench/core/canonical.ts';
import {
  runSalesMechanicScenario,
  runScriptedFarmYear,
  SALES_MECHANIC_CORE_SCENARIOS,
  SALES_MECHANIC_SCENARIOS,
  sanitizeCanonicalInput,
} from '../../../src/farmbench/runner/scripted.ts';

// @lat: [[unit-runner#Runner unit tests#p0-driver-evidence]]
describe('P7 canonicalization safety', () => {
  test('sanitization removes undefined values before canonical encoding', () => {
    const input = {
      keep: 7,
      drop: undefined,
      nested: { retained: 'ok', missing: undefined },
      list: [1, undefined, 3],
    };
    const sanitized = sanitizeCanonicalInput(input);
    expect(() => canonicalStringify(sanitized)).not.toThrow();
    expect(Object.hasOwn(sanitized, 'drop')).toBe(false);
    expect(Object.hasOwn(sanitized.nested, 'missing')).toBe(false);
    expect(sanitized.list as readonly unknown[]).toEqual([1, null, 3]);
    expect(sanitized.keep).toBe(7);
    expect(sanitized.nested.retained).toBe('ok');
  });

  test('sanitization is cycle-safe and preserves maps and sets', () => {
    const node: Record<string, unknown> = { value: 1, absent: undefined };
    node['self'] = node;
    const input = { node, map: new Map([['k', undefined]]), set: new Set([2]) };
    const sanitized = sanitizeCanonicalInput(input);
    expect(sanitized.node['self']).toBe(sanitized.node);
    expect(() =>
      canonicalStringify({ map: sanitized.map, set: sanitized.set }),
    ).not.toThrow();
    expect(sanitized.map.has('k')).toBe(false);
    expect([...sanitized.set]).toEqual([2]);
  });
});

describe('P7 seeded sales-mechanic drivers', () => {
  test.each(SALES_MECHANIC_SCENARIOS)(
    '%s is a named scenario with a fixed-seed artifact',
    async (scenario) => {
      const result = await runSalesMechanicScenario(scenario, '1');
      expect(result.scenario).toBe(scenario);
      expect(result.seed).toBe('1');
      expect(result.finalHash).toMatch(/^[a-f0-9]{64}$/);
      expect(result.outcome).toBe('completed');
      expect(result.toolCodes.length).toBeGreaterThan(0);
      for (const tool of result.toolCodes) {
        expect(tool.code).toBe('OK');
      }
    },
  );

  test.each(SALES_MECHANIC_CORE_SCENARIOS)(
    '%s balances its ledger and moves positive target value under seed 1',
    async (scenario) => {
      const result = await runSalesMechanicScenario(scenario, '1');
      expect(result.ledgerBalanced).toBe(true);
      expect(result.targetAccount).toBe('cash');
      if (scenario === 'forage_byproduct_sale') {
        expect(result.targetValueFlowCents).toBe(1800);
      } else {
        expect(result.targetValueFlowCents).toBeGreaterThan(0);
      }
      expect(result.terminalNavCents).toBe(result.navCents);
    },
  );

  test('limit-order scenario records a resting intent and fills at the Night close', async () => {
    const result = await runSalesMechanicScenario('limit_order_fill', '1');
    expect(result.ledgerBalanced).toBe(true);
    expect(result.targetValueFlowCents).toBeGreaterThan(0);
    expect(result.toolCodes).toContainEqual({
      tool: 'place_limit_order',
      code: 'OK',
    });
    expect(result.toolCodes.every((tool) => tool.code === 'OK')).toBe(true);
  });

  test('scenario hashes are reproducible under the same seed', async () => {
    const first = await runSalesMechanicScenario(
      'grade_moisture_settlement',
      '1',
    );
    const second = await runSalesMechanicScenario(
      'grade_moisture_settlement',
      '1',
    );
    expect(second.finalHash).toBe(first.finalHash);
    expect(second.targetValueFlowCents).toBe(first.targetValueFlowCents);
  });
});

describe('P7 default driver preservation', () => {
  test('the existing scripted_farm_year driver still completes a full year', async () => {
    const result = await runScriptedFarmYear('1');
    expect(result.completedYears).toBe(1);
    expect(result.ticks).toBe(1460);
    expect(result.score.outcome).toBe('completed');
  }, 90_000);
});
