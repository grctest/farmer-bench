/**
 * Entity-readiness regressions for the option-position findings
 * (prompt_results/entity-readiness/finance/option-position): standing-aware
 * maintenance, boundary typing, dead floor removal, mark invariants, and
 * settlement pricing.
 */
import { describe, expect, test } from 'bun:test';
import { PHASES_PER_DAY } from '../../../src/farmbench/core/calendar.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { advanceFinancialLifecycles } from '../../../src/farmbench/engine/financial-lifecycle.ts';
import {
  createMarketState,
  marketPrice,
} from '../../../src/farmbench/engine/markets.ts';
import {
  openOptionPosition,
  optionMaintenanceFloorCents,
  optionMaintenanceMarginPct,
  optionMaintenanceRequiredCents,
  optionSettlementUnderlyingCents,
} from '../../../src/farmbench/engine/options.ts';
import {
  adjustReputation,
  COUNTERPARTY,
} from '../../../src/farmbench/engine/reputation.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type {
  FarmState,
  OptionsPositionState,
} from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { exportToolSchemas } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#finance-option-position]]
type Run = Awaited<ReturnType<typeof createRun>>;

function contractFor(run: Run, id = 'opt-corn-call-dec') {
  const contract = run.catalog.options?.contracts.find(
    (candidate) => candidate.id === id,
  );
  if (contract === undefined) throw new TypeError(`missing option ${id}`);
  return contract;
}

function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

async function openLongCall(
  seed: string,
  args: Record<string, unknown> = {},
): Promise<FarmState> {
  const run = await createRun({ seed });
  const session = createSession(run);
  const opened = await invokeTool(session, 'open_option', {
    contractId: 'opt-corn-call-dec',
    side: 'long',
    quantity: 5000,
    strikeCentsPerUnit: 500,
    ...args,
  });
  if (opened.code !== 'OK') {
    throw new Error(`open_option failed with ${opened.code}`);
  }
  return session.run.state;
}

describe('option-position F-02: standing-aware maintenance floor', () => {
  test('a lowered processor standing widens the floor and the published call', async () => {
    const run = await createRun({ seed: 'option-f02' });
    const contract = contractFor(run);
    const spot = marketPrice(run.state.market ?? createMarketState(), 'corn');
    const shortCall = openOptionPosition({
      id: 'OPT-F02',
      contract,
      side: 'short',
      quantity: 5000,
      strikeCentsPerUnit: 400,
      openedYearIndex: 0,
      openedDay: 1,
      underlyingPriceCents: spot,
    });
    const base = optionMaintenanceRequiredCents({
      position: shortCall,
      underlyingPriceCents: spot,
      maintenancePct: optionMaintenanceMarginPct(),
    });
    expect(base).toBeGreaterThan(0);
    expect(optionMaintenanceFloorCents(run.state, shortCall, spot)).toBe(base);
    const lowered = adjustReputation(
      run.state,
      COUNTERPARTY.processor,
      -30,
      'option standing test',
    );
    const widened = optionMaintenanceFloorCents(lowered, shortCall, spot);
    expect(widened).toBeGreaterThan(base);
    const state: FarmState = {
      ...lowered,
      options: { positions: [shortCall] },
    };
    const session = createSession({ ...run, state });
    const result = await invokeTool(session, 'get_options', {});
    expect(result.code).toBe('OK');
    const row = (
      dataOf(result)['positions'] as readonly Record<string, number>[]
    )[0];
    expect(row?.['maintenanceRequiredCents']).toBe(widened);
    expect(row?.['marginCallCents']).toBe(
      widened - (shortCall.marginCents ?? 0),
    );
  });
});

describe('option-position F-04: integer boundary for option arguments', () => {
  test('a fractional quantity is rejected at the schema boundary', async () => {
    const run = await createRun({ seed: 'option-f04' });
    const session = createSession(run);
    const rejected = await invokeTool(session, 'open_option', {
      contractId: 'opt-corn-call-dec',
      side: 'long',
      quantity: 5000.5,
      strikeCentsPerUnit: 500,
    });
    expect(rejected.code).toBe('VALIDATION_ERROR');
    const issues =
      (dataOf(rejected)['issues'] as readonly { readonly path: string }[]) ??
      [];
    expect(issues.some((issue) => issue.path === '/quantity')).toBe(true);
    expect(session.run.state.options?.positions ?? []).toHaveLength(0);
    const fractionalStrike = await invokeTool(session, 'open_option', {
      contractId: 'opt-corn-call-dec',
      side: 'long',
      quantity: 5000,
      strikeCentsPerUnit: 500.5,
    });
    expect(fractionalStrike.code).toBe('VALIDATION_ERROR');
    const strikeIssues =
      (dataOf(fractionalStrike)['issues'] as readonly {
        readonly path: string;
      }[]) ?? [];
    expect(
      strikeIssues.some((issue) => issue.path === '/strikeCentsPerUnit'),
    ).toBe(true);
    const accepted = await invokeTool(session, 'open_option', {
      contractId: 'opt-corn-call-dec',
      side: 'long',
      quantity: 5000,
      strikeCentsPerUnit: 500,
    });
    expect(accepted.code).toBe('OK');
  });
});

describe('option-position F-05: dead floor field is not advertised', () => {
  test('open_option schema omits floorPriceCentsPerUnit and the dispatcher rejects it', async () => {
    const schema = exportToolSchemas().find(
      (entry) => entry.name === 'open_option',
    );
    const properties = Object.keys(
      (schema?.inputSchema as { readonly properties?: object })?.properties ??
        {},
    );
    expect(properties).not.toContain('floorPriceCentsPerUnit');
    const run = await createRun({ seed: 'option-f05' });
    const session = createSession(run);
    const rejected = await invokeTool(session, 'open_option', {
      contractId: 'opt-corn-call-dec',
      side: 'long',
      quantity: 5000,
      strikeCentsPerUnit: 500,
      floorPriceCentsPerUnit: 550,
    });
    expect(rejected.code).toBe('VALIDATION_ERROR');
    expect(dataOf(rejected)['unsupportedArgs'] as readonly string[]).toContain(
      'floorPriceCentsPerUnit',
    );
  });
});

describe('option-position F-06: contract_size is enforced', () => {
  test('a quantity that is not a contract multiple is rejected with the size named', async () => {
    const run = await createRun({ seed: 'option-f06' });
    const session = createSession(run);
    const rejected = await invokeTool(session, 'open_option', {
      contractId: 'opt-corn-call-dec',
      side: 'long',
      quantity: 1,
      strikeCentsPerUnit: 500,
    });
    expect(rejected.code).toBe('VALIDATION_ERROR');
    expect(dataOf(rejected)['contractSize']).toBe(5000);
    const accepted = await invokeTool(session, 'open_option', {
      contractId: 'opt-corn-call-dec',
      side: 'long',
      quantity: 5000,
      strikeCentsPerUnit: 500,
    });
    expect(accepted.code).toBe('OK');
  });
});

describe('option-position F-07: rolled next-year option expiry is visible', () => {
  test('a next crop-year option expiry reaches get_upcoming_obligations', async () => {
    const run = await createRun({ seed: 'option-f07' });
    const contract = contractFor(run);
    const spot = marketPrice(run.state.market ?? createMarketState(), 'corn');
    const position = openOptionPosition({
      id: 'OPT-NEXT-YEAR',
      contract,
      side: 'long',
      quantity: 5000,
      strikeCentsPerUnit: 500,
      openedYearIndex: 0,
      openedDay: 330,
      underlyingPriceCents: spot,
    });
    expect(position.expiresYearIndex).toBe(1);
    const state: FarmState = {
      ...run.state,
      clock: clockAtTick((330 - 1) * PHASES_PER_DAY),
      options: { positions: [position] },
    };
    const session = createSession({ ...run, state });
    const result = await invokeTool(session, 'get_upcoming_obligations', {
      horizonDays: 365,
    });
    expect(result.code).toBe('OK');
    const deadlines =
      (dataOf(result)['deadlines'] as readonly { readonly id: string }[]) ?? [];
    expect(
      deadlines.some(
        (deadline) => deadline.id === `option:expiry:${position.id}`,
      ),
    ).toBe(true);
  });
});

describe('option-position F-08: persisted mark invariants', () => {
  test('integer mark fields pass and fractional or invalid dates throw', async () => {
    const state = await openLongCall('option-f08');
    const position = state.options?.positions?.[0];
    if (position === undefined) throw new TypeError('missing option');
    const valid: OptionsPositionState = {
      ...position,
      markValueCents: 1000,
      markPriceCents: 460,
      markYearIndex: 0,
      markDay: 1,
      pnlCents: 0,
      marginFloorCents: 0,
      entryTimeValueCentsPerUnit: 5,
    };
    expect(() =>
      assertStateInvariants({
        ...state,
        options: { ...state.options, positions: [valid] },
      }),
    ).not.toThrow();
    const fractional: OptionsPositionState = {
      ...valid,
      markValueCents: 1.5,
    };
    expect(() =>
      assertStateInvariants({
        ...state,
        options: { ...state.options, positions: [fractional] },
      }),
    ).toThrow(TypeError);
    const badDay: OptionsPositionState = { ...valid, markDay: 400 };
    expect(() =>
      assertStateInvariants({
        ...state,
        options: { ...state.options, positions: [badDay] },
      }),
    ).toThrow(TypeError);
  });
});

describe('option-position F-09: settlement delta is unambiguous', () => {
  test('an out-of-the-money long expiry reports only the fee as cash delta', async () => {
    const run = await createRun({ seed: 'option-f09-expired' });
    const spot = marketPrice(run.state.market ?? createMarketState(), 'corn');
    const state = await openLongCall('option-f09-expired', {
      strikeCentsPerUnit: Math.min(800, spot + 100),
    });
    const position = state.options?.positions?.[0];
    if (position === undefined) throw new TypeError('missing option');
    const session = createSession({ ...run, state });
    const settled = await invokeTool(session, 'settle_option', {
      positionId: position.id,
    });
    expect(settled.code).toBe('OK');
    const data = dataOf(settled);
    expect(data['reason']).toBe('expired');
    expect(data['lifetimeCashCents']).toBe(
      -position.premiumCentsPerUnit * position.quantity,
    );
    expect(data['settlementCashDeltaCents']).toBe(0);
    expect(data['cashDeltaCents']).toBe(-(data['feeCents'] as number));
  });

  test('an in-the-money long settlement reports the intrinsic delta', async () => {
    const run = await createRun({ seed: 'option-f09-exercised' });
    const spot = marketPrice(run.state.market ?? createMarketState(), 'corn');
    const state = await openLongCall('option-f09-exercised', {
      strikeCentsPerUnit: Math.max(400, spot - 50),
    });
    const position = state.options?.positions?.[0];
    if (position === undefined) throw new TypeError('missing option');
    const session = createSession({ ...run, state });
    const settled = await invokeTool(session, 'settle_option', {
      positionId: position.id,
    });
    expect(settled.code).toBe('OK');
    const data = dataOf(settled);
    expect(data['reason']).toBe('exercised');
    expect(data['settlementCashDeltaCents']).toBe(
      Math.max(0, spot - position.strikeCentsPerUnit) * position.quantity,
    );
  });
});

describe('option-position F-10: missing underlying price settles at the strike', () => {
  test('a long put with no crop price settles at-the-money in both paths', async () => {
    const run = await createRun({ seed: 'option-f10' });
    const contract = contractFor(run, 'opt-corn-put-dec');
    const position = openOptionPosition({
      id: 'OPT-PUT-MISSING',
      contract,
      side: 'long',
      quantity: 5000,
      strikeCentsPerUnit: 500,
      openedYearIndex: 0,
      openedDay: 1,
      underlyingPriceCents: 460,
    });
    const base = run.state.market ?? createMarketState();
    const unpriced: FarmState = {
      ...run.state,
      clock: clockAtTick(
        (position.expiresYearIndex * 365 + position.expiresDay - 1) *
          PHASES_PER_DAY,
      ),
      market: { ...base, pricesCents: {} },
      options: { positions: [position] },
    };
    expect(optionSettlementUnderlyingCents(unpriced, position)).toBe(500);
    const session = createSession({ ...run, state: unpriced });
    const settled = await invokeTool(session, 'settle_option', {
      positionId: position.id,
    });
    expect(settled.code).toBe('OK');
    expect(dataOf(settled)['reason']).toBe('expired');
    expect(dataOf(settled)['settlementCashDeltaCents']).toBe(0);
    const night = advanceFinancialLifecycles(unpriced, unpriced.clock);
    const nightPosition = night.state.options?.positions?.[0];
    expect(nightPosition?.status).toBe('expired');
    expect(nightPosition?.realizedCents).toBe(
      -position.premiumCentsPerUnit * position.quantity,
    );
  });
});
