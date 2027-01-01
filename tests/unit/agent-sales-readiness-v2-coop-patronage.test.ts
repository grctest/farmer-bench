/**
 * Regression coverage for the co-op patronage sales-readiness lens:
 * inactive-membership gating, idempotent departure, channel enabling tool,
 * derived status/observation reads, premium eligibility and cash-flow income.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { COOP_DELIVERY_BUYER_ID } from '../../src/farmbench/engine/coop.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import {
  adjustReputation,
  COUNTERPARTY,
} from '../../src/farmbench/engine/reputation.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { patronageNight } from '../../src/farmbench/engine/finance/transfers-night.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';
import type {
  ToolInvocationResult,
  ToolInvocationContext,
} from '../../src/farmbench/tools/registry-types.ts';

const catalog = await loadCatalogBundle();
const context: ToolInvocationContext = { catalog };

function invoke(
  name: string,
  state: FarmState,
  args: unknown = {},
): ToolInvocationResult {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, context);
}

function withCoop(
  overrides: Partial<NonNullable<FarmState['extendedSystems']>['coop']> = {},
  neighbourStanding = 50,
): FarmState {
  const base = buildStartingState(catalog);
  // The co-op premium gate reads the one buyer-standing authority, so the
  // fixture moves the counterparty reputation and the delivery standing it
  // blends rather than the community neighbour score alone.
  const reputation = adjustReputation(
    base,
    COUNTERPARTY.coopContract,
    neighbourStanding - 50,
    'co-op patronage standing fixture',
    base.clock,
  );
  return {
    ...reputation,
    extendedSystems: {
      ...reputation.extendedSystems,
      coop: { equityCents: 100_000, membershipShares: 1, ...overrides },
      marketSalePaths: {
        contracts: 0,
        ...(reputation.extendedSystems?.marketSalePaths ?? {}),
        counterpartyStanding: {
          ...(reputation.extendedSystems?.marketSalePaths
            ?.counterpartyStanding ?? {}),
          [COOP_DELIVERY_BUYER_ID]: neighbourStanding,
        },
      },
    },
    neighbours: (reputation.neighbours ?? []).map((neighbour) =>
      neighbour.id === 'neighbour-coop'
        ? { ...neighbour, standing: neighbourStanding }
        : neighbour,
    ),
    inventory: [
      ...reputation.inventory,
      {
        id: 'L-COOP-IMPL',
        productId: 'corn',
        quantity: 1000,
        unit: 'bu' as const,
        valueCents: 500_000,
        grade: 'US No. 1',
        moisturePct: 14,
      },
    ],
  };
}

function inactiveCoop(): FarmState {
  const base = withCoop();
  return {
    ...base,
    extendedSystems: {
      ...base.extendedSystems,
      coop: {
        equityCents: 0,
        membershipShares: 0,
        failedYearIndex: 0,
        deliveredBushels: 1000,
      },
    },
  };
}

describe('co-op patronage sales readiness', () => {
  test('F1 inactive membership cannot deliver, schedule, record failure or be paid patronage', () => {
    const failed = inactiveCoop();
    expect(
      invoke('deliver_to_coop', failed, {
        lotId: 'L-COOP-IMPL',
        bushels: 100,
      }).code,
    ).toBe('PRECONDITION_FAILED');
    expect(invoke('schedule_coop_capital_call', failed, {}).code).toBe(
      'PRECONDITION_FAILED',
    );
    expect(invoke('coop_capital_call', failed, {}).code).toBe(
      'PRECONDITION_FAILED',
    );
    expect(invoke('record_coop_failure', failed, {}).code).toBe(
      'PRECONDITION_FAILED',
    );
    const night = patronageNight(failed, {
      clock: { ...failed.clock, day: 365, phase: 'night' },
      seed: '1',
      inspectionProbability: 0,
    });
    expect(night.notices.some((n) => n.code === 'COOP_PATRONAGE')).toBe(false);
    expect(night.extendedSystems?.coop?.equityCents ?? 0).toBe(0);
    expect(night.extendedSystems?.coop?.cashPatronageCents ?? 0).toBe(0);
  });

  test('F1 pay_coop_call is refused for an inactive membership', () => {
    const failed = inactiveCoop();
    const withDebt: FarmState = {
      ...failed,
      programsState: {
        applications: failed.programsState?.applications ?? [],
        funds: { coop_call_default_cents: 10_000 },
      },
    };
    expect(invoke('pay_coop_call', withDebt, {}).code).toBe(
      'PRECONDITION_FAILED',
    );
  });

  test('F2 leave_coop is idempotent and does not re-dock standing', () => {
    const member = withCoop();
    const left = invoke('leave_coop', member, {});
    expect(left.code).toBe('OK');
    const standingAfterLeft =
      left.state.neighbours?.find((n) => n.id === 'neighbour-coop')?.standing;
    const again = invoke('leave_coop', left.state, {});
    expect(again.code).toBe('PRECONDITION_FAILED');
    expect(
      (again.data as { code?: string }).code,
    ).toBe('ALREADY_DEPARTED');
    expect(
      again.state.neighbours?.find((n) => n.id === 'neighbour-coop')?.standing,
    ).toBe(standingAfterLeft);
    expect(again.state).toBe(left.state);
  });

  test('F3 get_market_channels advertises deliver_to_coop for the co-op channel', () => {
    const result = invoke('get_market_channels', withCoop(), { cropId: 'corn' });
    expect(result.code).toBe('OK');
    const channels = (
      result.data as {
        channels: readonly { id: string; enablingTool: string }[];
      }
    ).channels;
    const byId = new Map(channels.map((channel) => [channel.id, channel]));
    expect(byId.get('coop_contract')?.enablingTool).toBe('deliver_to_coop');
    expect(byId.get('spot_elevator')?.enablingTool).toBe('sell_spot');
    expect(byId.get('direct_csa')?.enablingTool).toBe('sell_direct');
  });

  test('F4 get_coop_status exposes patronage due, delivery and standing state', () => {
    const state = withCoop(
      { deliveredBushels: 5000, patronizedBushels: 0 },
      75,
    );
    const result = invoke('get_coop_status', state, {});
    expect(result.code).toBe('OK');
    expect(result.data).toMatchObject({
      member: true,
      membershipActive: true,
      patronageDueCents: 25_000,
      deliveredBushels: 5000,
      patronizedBushels: 0,
      cooldownDaysRemaining: 0,
      premiumEligible: true,
      premiumThresholdBand: 'friendly',
      premiumThresholdStanding: 65,
    });
    const standing = (result.data as { standing: number }).standing;
    expect(typeof standing).toBe('number');
  });

  test('F5 observation publishes pre-delivery premium eligibility', () => {
    const eligible = buildObservation(
      withCoop({ deliveredBushels: 5000 }, 75),
    );
    expect(eligible.coop).toMatchObject({
      premiumEligible: true,
      premiumThresholdBand: 'friendly',
      premiumThresholdStanding: 65,
      patronageDueCents: 25_000,
    });
    const ineligible = buildObservation(withCoop({}, 50));
    expect(ineligible.coop?.premiumEligible).toBe(false);
  });

  test('F6 observation advises join_coop when membership is inactive', () => {
    const failed = buildObservation(inactiveCoop());
    expect(failed.coop?.membershipActive).toBe(false);
    expect(failed.coop?.enablingTool).toBe('join_coop');
    const departed: FarmState = {
      ...withCoop({ membershipShares: 0, leftYearIndex: 0, leftDay: 1 }),
      clock: { ...withCoop().clock, day: 60 },
    };
    const afterCooldown = buildObservation(departed);
    expect(afterCooldown.coop?.enablingTool).toBe('join_coop');
  });

  test('F7 project_cash_flow includes day-365 patronage as scheduled income', () => {
    const nearYearEnd: FarmState = {
      ...withCoop({ deliveredBushels: 5000, patronizedBushels: 0 }),
      clock: { ...buildStartingState(catalog).clock, day: 360 },
    };
    const late = invoke('project_cash_flow', nearYearEnd, {
      horizonDays: 30,
    });
    expect(late.code).toBe('OK');
    expect(late.data).toMatchObject({
      scheduledIncomeCents: 25_000,
      scheduledIncome: {
        kind: 'coop_patronage',
        amountCents: 25_000,
        settlementDay: 365,
      },
    });
    const early = invoke('project_cash_flow', nearYearEnd, {
      horizonDays: 2,
    });
    expect((early.data as { scheduledIncomeCents: number }).scheduledIncomeCents)
      .toBe(0);
  });
});
