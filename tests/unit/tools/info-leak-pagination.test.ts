/** Information tools leak only agent-visible data. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const SENSITIVE_KEYS = [
  'rngState',
  'rawSeed',
  'futureWeather',
  'secret',
  'apiKey',
  'OPENROUTER_API_KEY',
  'privateKey',
];

/** Collect keys. */
function collectKeys(value: unknown, keys: string[] = []): string[] {
  if (Array.isArray(value)) {
    for (const item of value) collectKeys(item, keys);
    return keys;
  }
  if (value !== null && typeof value === 'object') {
    for (const [key, item] of Object.entries(value)) {
      keys.push(key);
      collectKeys(item, keys);
    }
  }
  return keys;
}

// @lat: [[unit-tools#Tool unit tests#information tools leak only agent-visible data]]
describe('information tools leak only agent-visible data', () => {
  test('read-only information tools never expose seeds, RNG or hidden state', async () => {
    const seed = 'agent-only-info-leak-seed';
    const run = await createRun({ seed });
    const reads = [
      ['get_observation', {}],
      ['get_fields', {}],
      ['get_inventory', {}],
      ['get_work_orders', {}],
      ['get_notices', {}],
      ['get_finance', {}],
      ['get_financial_report', { days: 7 }],
      ['get_market_prices', {}],
      ['get_soil_report', {}],
      ['get_events', {}],
      ['get_info_network', {}],
      ['get_scouting_history', {}],
      ['get_sensors', {}],
      ['get_subscriptions', {}],
      ['get_trial_results', {}],
    ] as const;

    for (const [name, args] of reads) {
      const tool = findTool(name);
      if (tool === undefined) throw new TypeError(`${name} is not registered`);
      const result = tool.invoke(run.state, args, {
        catalog: run.catalog,
        seed: run.seed,
      });
      expect(result.code).toBe('OK');
      const keys = collectKeys(result.data);
      for (const key of SENSITIVE_KEYS) {
        expect(keys).not.toContain(key);
      }
      const encoded = JSON.stringify(result.data);
      expect(encoded).not.toContain(seed);
      expect(encoded).not.toMatch(/sk-or-[A-Za-z0-9]+/);
      expect(encoded).not.toMatch(/sk-ant-[A-Za-z0-9]+/);
    }
  });

  test('scouting history paginates every retained record exactly once', async () => {
    const run = await createRun({ seed: 'scouting-pagination-seed' });
    const scout = findTool('scout_field_visit');
    const history = findTool('get_scouting_history');
    if (scout === undefined || history === undefined) {
      throw new TypeError('scouting tools are not registered');
    }
    const fieldId = run.state.fields[0]?.id;
    if (fieldId === undefined) throw new Error('missing starting field');
    const context = { catalog: run.catalog, seed: run.seed };

    let state = {
      ...run.state,
      finance: { ...run.state.finance, cashCents: 10_000_000 },
    };
    for (let index = 0; index < 12; index += 1) {
      const result = scout.invoke(state, { fieldId, focus: 'pest' }, context);
      expect(result.code).toBe('OK');
      state = result.state;
    }

    const first = history.invoke(
      state,
      { fieldId, cursor: 0, limit: 5 },
      context,
    );
    expect(first.code).toBe('OK');
    const firstPage = first.data as {
      items: readonly { fieldId: string; record: { id: string } }[];
      nextCursor: number | null;
      total: number;
    };
    expect(firstPage.total).toBe(12);
    expect(firstPage.items).toHaveLength(5);
    expect(firstPage.nextCursor).toBe(5);

    const ids: string[] = firstPage.items.map((item) => item.record.id);
    let cursor = firstPage.nextCursor;
    while (cursor !== null) {
      const page = history.invoke(
        state,
        { fieldId, cursor, limit: 5 },
        context,
      );
      const data = page.data as typeof firstPage;
      ids.push(...data.items.map((item) => item.record.id));
      cursor = data.nextCursor;
    }

    expect(ids).toHaveLength(12);
    expect(new Set(ids).size).toBe(12);
    expect(new Set(ids)).toEqual(
      new Set(
        (
          history.invoke(state, { fieldId }, context).data as {
            fields: readonly { records: readonly { id: string }[] }[];
          }
        ).fields.flatMap((field) => field.records.map((record) => record.id)),
      ),
    );

    const badCursor = history.invoke(state, { fieldId, cursor: -1 }, context);
    expect(badCursor).toMatchObject({
      code: 'VALIDATION_ERROR',
      data: { field: 'cursor' },
    });
    const badLimit = history.invoke(state, { fieldId, limit: 0 }, context);
    expect(badLimit).toMatchObject({
      code: 'VALIDATION_ERROR',
      data: { field: 'limit' },
    });
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(findTool).not.toBeAny();
