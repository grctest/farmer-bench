/** Advisor and standing tools. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-tools#Tool unit tests#advisor and standing tools]]
describe('advisor and standing tools', () => {
  test('get_advice derives guidance from the settled cash position', async () => {
    const tool = findTool('get_advice');
    if (tool === undefined) throw new TypeError('get_advice not registered');

    const clearRun = await createRun({ seed: 'advisor-clear' });
    const clearState = {
      ...clearRun.state,
      finance: { ...clearRun.state.finance, cashCents: 50_000 },
    };
    const healthy = tool.invoke(clearState, {});
    expect(healthy.code).toBe('OK');
    const healthyData = healthy.data as {
      advice: string;
      cashCents: number;
      fieldCount: number;
    };
    expect(healthyData).toMatchObject({ cashCents: 50_000 });
    expect(healthyData.advice).toContain('Monitor weather');

    const shortRun = await createRun({ seed: 'advisor-short' });
    const shortState = {
      ...shortRun.state,
      finance: { ...shortRun.state.finance, cashCents: -300_000 },
    };
    const distressed = tool.invoke(shortState, {});
    expect(distressed.code).toBe('OK');
    const distressedData = distressed.data as { advice: string };
    expect(distressedData.advice).toContain('Cash is negative');
  });

  test('get_standing derives a band from cash, debt and the outstanding line', async () => {
    const tool = findTool('get_standing');
    if (tool === undefined) throw new TypeError('get_standing not registered');

    const run = await createRun({ seed: 'standing-clear' });
    const result = tool.invoke(run.state, {});
    expect(result.code).toBe('OK');
    expect(result.data).toMatchObject({
      standing: expect.any(String),
      cashCents: expect.any(Number),
      debtCents: expect.any(Number),
      operatingLineCents: expect.any(Number),
    });
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(findTool).not.toBeAny();
