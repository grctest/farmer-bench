/** open_option expiry: the contract series prices the premium; caller dates cannot extend it. */

import { describe, expect, test } from 'bun:test';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  type OptionExpirySeries,
  optionContractExpirySeries,
} from '../../../src/farmbench/engine/options.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-tools#Tool unit tests#enh-option-expiry]]
interface ToolResult {
  readonly state: FarmState;
  readonly code: string;
  readonly data: unknown;
}

interface OpenOptionData {
  readonly premiumCentsPerUnit?: number;
  readonly daysRemaining?: number;
  readonly listedSeries?: OptionExpirySeries;
  readonly ignoredArgs?: readonly string[];
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
  context: unknown,
): ToolResult {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`${name} is not registered`);
  return tool.invoke(state, args, context as never) as ToolResult;
}

function optionArgs(
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    contractId: 'opt-corn-call-dec',
    side: 'long',
    quantity: 5_000,
    strikeCentsPerUnit: 500,
    ...overrides,
  };
}

function withCornHedge(state: FarmState, quantity = 5_000): FarmState {
  return {
    ...state,
    inventory: [
      ...state.inventory,
      {
        id: 'L-HEDGE-CORN',
        productId: 'corn',
        quantity,
        unit: 'bu',
        valueCents: quantity * 500,
      },
    ],
  };
}

function openData(result: ToolResult): OpenOptionData {
  return result.data as OpenOptionData;
}

function firstPosition(state: FarmState) {
  const position = state.options?.positions?.[0];
  if (position === undefined) throw new Error('missing option position');
  return position;
}

async function optionRun(seed: string) {
  const run = await createRun({ seed });
  const contract = run.catalog.options?.contracts.find(
    (candidate) => candidate.id === 'opt-corn-call-dec',
  );
  if (contract === undefined) throw new Error('missing corn call contract');
  const series = optionContractExpirySeries(
    contract,
    run.state.clock.yearIndex,
    run.state.clock.day,
  );
  return {
    run,
    context: { catalog: run.catalog, seed: run.seed },
    series,
  };
}

describe('open_option expiry', () => {
  test('a listed expiry prices normally', async () => {
    const { run, context, series } = await optionRun(
      'enh-option-expiry-listed',
    );
    const implicit = invoke('open_option', run.state, optionArgs(), context);
    expect(implicit.code).toBe('OK');
    const explicit = invoke(
      'open_option',
      run.state,
      optionArgs({
        expiresYearIndex: series.expiresYearIndex,
        expiresDay: series.expiresDay,
      }),
      context,
    );
    expect(explicit.code).toBe('OK');
    // Supplying the listed series changes nothing: same position, books and premium.
    expect(explicit.state.options).toEqual(implicit.state.options);
    expect(explicit.state.ledger).toEqual(implicit.state.ledger);
    expect(explicit.state.finance.cashCents).toBe(
      implicit.state.finance.cashCents,
    );
    expect(openData(explicit).listedSeries).toEqual(series);
    const position = firstPosition(explicit.state);
    expect(position.expiresYearIndex).toBe(series.expiresYearIndex);
    expect(position.expiresDay).toBe(series.expiresDay);
    expect(openData(explicit).premiumCentsPerUnit).toBe(
      position.premiumCentsPerUnit,
    );
    expect(() => assertStateInvariants(explicit.state)).not.toThrow();
  });

  test('a later same-year expiry is capped to the series and cannot inflate the premium', async () => {
    const { run, context, series } = await optionRun('enh-option-expiry-cap');
    const baseline = invoke(
      'open_option',
      run.state,
      optionArgs({ expiresDay: series.expiresDay }),
      context,
    );
    expect(baseline.code).toBe('OK');
    const laterDay = Math.min(365, series.expiresDay + 30);
    const forged = invoke(
      'open_option',
      run.state,
      optionArgs({ expiresDay: laterDay }),
      context,
    );
    expect(forged.code).toBe('OK');
    const baselinePosition = firstPosition(baseline.state);
    const forgedPosition = firstPosition(forged.state);
    expect(forgedPosition.expiresDay).toBe(series.expiresDay);
    expect(forgedPosition.premiumCentsPerUnit).toBe(
      baselinePosition.premiumCentsPerUnit,
    );
    expect(openData(forged).daysRemaining).toBe(
      openData(baseline).daysRemaining,
    );
    expect(openData(forged).ignoredArgs).toContain('expiresDay');
    expect(openData(baseline).ignoredArgs).not.toContain('expiresDay');
  });

  test('an arbitrary far-dated expiry is rejected before any state change', async () => {
    const { run, context, series } = await optionRun('enh-option-expiry-far');
    const rejected = invoke(
      'open_option',
      run.state,
      optionArgs({
        expiresYearIndex: series.expiresYearIndex + 4,
        expiresDay: series.expiresDay,
      }),
      context,
    );
    expect(rejected.code).toBe('VALIDATION_ERROR');
    expect(rejected.state).toBe(run.state);
    expect(rejected.state.options?.positions ?? []).toHaveLength(0);
    expect(rejected.state.finance.cashCents).toBe(run.state.finance.cashCents);
    const data = rejected.data as {
      contractId?: unknown;
      reason?: unknown;
      allowedSeries?: unknown;
      enablingTool?: unknown;
    };
    expect(data.contractId).toBe('opt-corn-call-dec');
    expect(data.enablingTool).toBe('open_option');
    expect(typeof data.reason).toBe('string');
    expect(data.allowedSeries).toEqual([series]);
    expect(() => assertStateInvariants(rejected.state)).not.toThrow();
  });

  test('settlement uses the persisted expiry, not the caller expiry', async () => {
    const { run, context, series } = await optionRun(
      'enh-option-expiry-settle',
    );
    const opened = invoke(
      'open_option',
      withCornHedge(run.state),
      optionArgs({
        side: 'short',
        expiresDay: Math.min(365, series.expiresDay + 30),
      }),
      context,
    );
    expect(opened.code).toBe('OK');
    const position = firstPosition(opened.state);
    expect(position.expiresDay).toBe(series.expiresDay);
    // The persisted expiry (not the caller's +30) is already asserted above.
    const atExpiry: FarmState = {
      ...opened.state,
      clock: clockAtTick(series.expiresDay * 4),
    };
    const settled = invoke(
      'settle_option',
      atExpiry,
      { positionId: position.id },
      context,
    );
    expect(settled.code).toBe('OK');
    expect(settled.state.options?.positions?.[0]?.status).not.toBe('open');
    expect(() => assertStateInvariants(settled.state)).not.toThrow();
  });
});
