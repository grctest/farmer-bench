/** Cattle-only v6 readiness: fixed-seed loop driver, scenario and gate regressions. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import {
  DRIVER_BANDS,
  driverWithinBand,
  LIFECYCLE_DRIVERS,
  runLifecycleDriver,
} from '../../../src/farmbench/runner/lifecycle-drivers.ts';
import { SCENARIOS } from '../../../src/farmbench/runner/scenario-library.ts';

// @lat: [[unit-runner#Runner unit tests#cattle-year-driver]]
describe('cattle-only cow-farmer readiness', () => {
  test('registers the cattle year driver, band and scenario', () => {
    expect(
      LIFECYCLE_DRIVERS.some((driver) => driver.id === 'cattle_year_loop'),
    ).toBe(true);
    expect(
      DRIVER_BANDS.some((band) => band.driverId === 'cattle_year_loop'),
    ).toBe(true);
    expect(
      SCENARIOS.find((scenario) => scenario.id === 'cattle-year'),
    ).toMatchObject({
      driverId: 'cattle_year_loop',
      days: 365,
    });
    // The band fails closed for an out-of-range terminal NAV ratio.
    expect(driverWithinBand('cattle_year_loop', 100, 150)).toBe(true);
    expect(driverWithinBand('cattle_year_loop', 100, 20)).toBe(false);
    expect(driverWithinBand('cattle_year_loop', 100, 250)).toBe(false);
  });

  test('drives buy, feed, breed, collect, manure and sale through the dispatcher', async () => {
    const result = await runLifecycleDriver(
      'cattle_year_loop',
      'cattle-trace',
      12,
      { traceCalls: true },
    );
    expect(result.outcome).toBe('completed');
    const tools = new Set(
      (result.driverCallTrace ?? []).map((entry) => entry.tool),
    );
    for (const tool of [
      'buy_livestock',
      'buy_machine',
      'manage_livestock',
      'sell_product',
      'apply_manure',
    ]) {
      expect(tools.has(tool)).toBe(true);
    }
    const okCodes = new Map(
      (result.driverCallTrace ?? []).map((entry) => [
        `${entry.tool}`,
        entry.code,
      ]),
    );
    expect(okCodes.get('buy_livestock')).toBe('OK');
    expect(okCodes.get('buy_machine')).toBe('OK');
    expect(
      (result.driverCallTrace ?? []).some(
        (entry) => entry.tool === 'manage_livestock' && entry.code === 'OK',
      ),
    ).toBe(true);
  }, 300_000);

  test('the cattle year loop is deterministic on a fixed seed', async () => {
    const first = await runLifecycleDriver(
      'cattle_year_loop',
      'cattle-determinism',
      12,
    );
    const second = await runLifecycleDriver(
      'cattle_year_loop',
      'cattle-determinism',
      12,
    );
    expect(second.finalHash).toBe(first.finalHash);
    expect(second.navCents).toBe(first.navCents);
    expect(second.outcome).toBe('completed');
  }, 300_000);

  test('a herd without a milking parlor is refused at collect with an enabling tool', async () => {
    const run = await createRun({ seed: 'cattle-no-parlor' });
    const session = createSession(run);
    await invokeTool(session, 'retire_enterprise', { target: 'livestock' });
    await invokeTool(session, 'buy_livestock', {
      species: 'dairy_cow',
      head: 6,
      lactating: true,
      lactationDay: 0,
    });
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        livestock: session.run.state.livestock.map((herd) => ({
          ...herd,
          productUnits: 100,
        })),
      },
    };
    const result = await invokeTool(session, 'manage_livestock', {
      action: 'collect',
      herdId: 'H-001',
      product: 'milk',
    });
    expect(result.code).toBe('PREREQUISITE');
    expect(result.data).toMatchObject({
      prerequisite: 'milking_parlor',
      enablingTool: 'buy_machine',
    });
  });

  test('fixed-seed 365-day cattle-only loop completes with herd ledger activity', async () => {
    const result = await runLifecycleDriver(
      'cattle_year_loop',
      'scenario-cattle',
      365,
      { traceCalls: true },
    );
    expect(result.outcome).toBe('completed');
    expect(result.days).toBe(365);
    expect(result.ticks).toBe(365 * 4);
    expect(result.navCents).toBeGreaterThan(0);
    expect(
      driverWithinBand(
        'cattle_year_loop',
        result.openingNavCents ?? 1,
        result.navCents,
      ),
    ).toBe(true);
    const trace = result.driverCallTrace ?? [];
    expect(
      trace.some(
        (entry) => entry.tool === 'buy_livestock' && entry.code === 'OK',
      ),
    ).toBe(true);
    expect(
      trace.some(
        (entry) => entry.tool === 'sell_product' && entry.code === 'OK',
      ),
    ).toBe(true);
  }, 3_600_000);
});

expectTypeOf(DRIVER_BANDS).not.toBeAny();
expectTypeOf(LIFECYCLE_DRIVERS).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(invokeTool).not.toBeAny();
expectTypeOf(runLifecycleDriver).not.toBeAny();
