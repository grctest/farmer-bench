/** Regression tests for the robotic_milker entity-readiness findings (F-01..F-07). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { runNightAutomations } from '../../../src/farmbench/engine/automation.ts';
import {
  activeAutomationAssetsForState,
  automationLabourHoursForState,
} from '../../../src/farmbench/engine/automation-assets.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import { createLivestockSystem } from '../../../src/farmbench/engine/livestock.ts';
import { dayOrdinal } from '../../../src/farmbench/engine/machinery.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { AutomationRuleState } from '../../../src/farmbench/engine/state/advanced-systems-state.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationContext } from '../../../src/farmbench/tools/registry-types.ts';

const catalog = await loadCatalogBundle();
const SEED = 'robotic-milker';
const context: ToolInvocationContext = { catalog, seed: SEED };
const ROBOT_ID = 'AUTO-MILK-1';
const RULE_ID = 'RULE-MILK-1';

/** Funded state whose first herd is a lactating dairy herd. */
function dairyState(
  overrides: {
    readonly head?: number;
    readonly day?: number;
    readonly herd?: Record<string, unknown>;
  } = {},
): FarmState {
  const base = buildStartingState(catalog);
  const extra = 500_000_000;
  const ledger = postLedgerEntry(base.ledger, base.clock, 'test funding', [
    { accountId: 'cash', direction: 'debit', amountCents: extra },
    { accountId: 'owner_equity', direction: 'credit', amountCents: extra },
  ]);
  return {
    ...base,
    ledger,
    clock: { ...base.clock, day: overrides.day ?? 10 },
    finance: {
      ...base.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
    livestock: base.livestock.map((herd, index) =>
      index === 0
        ? {
            ...herd,
            speciesId: 'dairy_cow' as const,
            head: overrides.head ?? 40,
            lactationDay: 50,
            healthPct: 100,
            scc: 100,
            mastitis: 0,
            milkingsPerDay: 2,
            productUnits: 400,
            productUnitsByProductId: { milk: 400 },
            ...(overrides.herd ?? {}),
          }
        : herd,
    ),
  };
}

function withRobot(state: FarmState, conditionPct = 100): FarmState {
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      automationAssets: {
        assets: [
          {
            id: ROBOT_ID,
            kind: 'robotic_milker',
            installedYearIndex: state.clock.yearIndex,
            installedDay: state.clock.day,
            conditionPct,
          },
        ],
      },
    },
  };
}

function withMilkingRule(state: FarmState): FarmState {
  const rule: AutomationRuleState = {
    id: RULE_ID,
    kind: 'set_milking',
    enabled: true,
    assetId: ROBOT_ID,
    createdYearIndex: state.clock.yearIndex,
    createdDay: state.clock.day,
  };
  return { ...state, automation: { rules: [rule] } };
}

function withPowerOutage(state: FarmState, gridUp = false): FarmState {
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      power: {
        gridUp,
        generatorKw: 0,
        generatorFuelL: 0,
        autoTransfer: false,
        outageDaysRemaining: 1,
      },
    },
  };
}

function invoke(name: string, state: FarmState, args: Record<string, unknown>) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, context);
}

function nightTick(state: FarmState): FarmState {
  const system = createLivestockSystem(catalog.animals);
  const nightClock = { ...state.clock, phase: 'night' as const };
  return system.run(
    { ...state, clock: nightClock },
    { completedClock: nightClock, seed: SEED },
  ) as FarmState;
}

describe('robotic_milker F-01 the Night stamp survives the same-Night livestock roll', () => {
  test('positive: a collected herd stays at missedMilkings 0 after the Night roll', () => {
    const base = dairyState({
      day: 10,
      herd: {
        missedMilkings: 2,
        milkingsToday: 0,
        lastMilkingOrdinal: dayOrdinal(0, 9),
      },
    });
    const staged = withMilkingRule(withRobot(base));
    const nightClock = { ...base.clock, phase: 'night' as const };
    const night = runNightAutomations(staged, nightClock);
    expect(night.state.livestock[0]?.missedMilkings).toBe(0);
    expect(night.state.livestock[0]?.lastMilkingOrdinal).toBe(
      dayOrdinal(0, 10),
    );
    expect(night.state.livestock[0]?.milkingsToday).toBe(2);
    const rolled = nightTick(night.state);
    expect(rolled.livestock[0]?.missedMilkings).toBe(0);
  });

  test('negative: without a bound robot the collected herd loses both sessions', () => {
    const base = dairyState({
      day: 10,
      herd: {
        missedMilkings: 2,
        milkingsToday: 0,
        lastMilkingOrdinal: dayOrdinal(0, 9),
      },
    });
    const rolled = nightTick(withRobot(base));
    expect(rolled.livestock[0]?.missedMilkings).toBe(2);
  });
});

describe('robotic_milker F-02 the collect gate requires a serviced powered robot', () => {
  test('positive: an unpowered robot with no parlor refuses collect with a power recovery tool', () => {
    const state = withPowerOutage(
      withMilkingRule(withRobot(dairyState({ day: 10 }))),
    );
    const result = invoke('manage_livestock', state, {
      action: 'collect',
      product: 'milk',
      herdId: state.livestock[0]?.id,
    });
    expect(result.code).toBe('PREREQUISITE');
    expect((result.data as Record<string, unknown>)?.enablingTool).toBe(
      'buy_automation',
    );
    expect(result.state.inventory.length).toBe(state.inventory.length);
  });

  test('positive: a worn-out robot names service_automation', () => {
    const state = withMilkingRule(withRobot(dairyState({ day: 10 }), 0));
    const result = invoke('manage_livestock', state, {
      action: 'collect',
      product: 'milk',
      herdId: state.livestock[0]?.id,
    });
    expect(result.code).toBe('PREREQUISITE');
    expect((result.data as Record<string, unknown>)?.enablingTool).toBe(
      'service_automation',
    );
  });

  test('negative: with grid power the robot unlocks a graded milk lot', () => {
    const state = withMilkingRule(withRobot(dairyState({ day: 10 })));
    const result = invoke('manage_livestock', state, {
      action: 'collect',
      product: 'milk',
      herdId: state.livestock[0]?.id,
    });
    expect(result.code).toBe('OK');
    expect(
      result.state.inventory.find(
        (lot) => lot.productId === 'milk' && 'netPriceMultiplier' in lot,
      ),
    ).toBeDefined();
  });
});

describe('robotic_milker F-03 get_automation_status reports the last execution', () => {
  test('positive: an executed Night populates lastRun and lastNight', () => {
    const state = withMilkingRule(
      withRobot(dairyState({ day: 10, herd: { missedMilkings: 2 } })),
    );
    const night = runNightAutomations(state, {
      ...state.clock,
      phase: 'night' as const,
    });
    const status = invoke('get_automation_status', night.state, {});
    const data = status.data as Record<string, unknown>;
    const assets = data['assets'] as Array<Record<string, unknown>>;
    expect(data['lastNight']).not.toBeNull();
    expect(assets[0]?.['lastRun']).toEqual({
      applied: true,
      reason: expect.any(String) as unknown as string,
    });
  });

  test('negative: an unbound robot reports no_enabled_rule, not an applied run', () => {
    const state = withRobot(dairyState({ day: 10 }));
    const night = runNightAutomations(state, {
      ...state.clock,
      phase: 'night' as const,
    });
    const status = invoke('get_automation_status', night.state, {});
    const data = status.data as Record<string, unknown>;
    const assets = data['assets'] as Array<Record<string, unknown>>;
    expect(assets[0]?.['lastRun']).toEqual({
      applied: false,
      reason: 'no_enabled_rule',
    });
  });
});

describe('robotic_milker F-04/F-05 refusal recovery tools', () => {
  test('F-04 SCALE_NOT_MET names buy_livestock and documents the 40-head gate', () => {
    const state = dairyState({ head: 39 });
    const result = invoke('buy_automation', state, {
      assetKind: 'robotic_milker',
    });
    expect(result.code).toBe('SCALE_NOT_MET');
    const data = result.data as Record<string, unknown>;
    expect(data['enablingTool']).toBe('buy_livestock');
    expect(String(data['message'])).toContain('40');
  });

  test('F-05 a failed load-within-backup names the power recovery tool', () => {
    const state = withPowerOutage(withMilkingRule(withRobot(dairyState())));
    const status = invoke('get_automation_status', state, {});
    const data = status.data as Record<string, unknown>;
    expect(data['loadWithinBackup']).toBe(false);
    expect(data['powerEnablingTool']).toBe('buy_automation');
  });
});

describe('robotic_milker F-07 unpowered assets do not bill the still-required labour', () => {
  test('positive: an outage zeroes the labour charge and charges no upkeep notice', () => {
    const powered = withMilkingRule(withRobot(dairyState({ day: 10 })));
    expect(
      automationLabourHoursForState(powered).hoursStillRequiredPerDay,
    ).toBe(1.5);
    const unpowered = withPowerOutage(powered);
    expect(activeAutomationAssetsForState(unpowered)).toHaveLength(0);
    expect(
      automationLabourHoursForState(unpowered).hoursStillRequiredPerDay,
    ).toBe(0);
    const night = runNightAutomations(unpowered, {
      ...unpowered.clock,
      phase: 'night' as const,
    });
    expect(
      night.state.ledger.postings.some(
        (posting) => posting.memo === 'Automation labour upkeep',
      ),
    ).toBe(false);
  });

  test('negative: a powered, serviced robot still bills its 1.5 h/day of hands', () => {
    const powered = withMilkingRule(withRobot(dairyState({ day: 10 })));
    const night = runNightAutomations(powered, {
      ...powered.clock,
      phase: 'night' as const,
    });
    expect(
      night.state.ledger.postings.some(
        (posting) => posting.memo === 'Automation labour upkeep',
      ),
    ).toBe(true);
  });
});
