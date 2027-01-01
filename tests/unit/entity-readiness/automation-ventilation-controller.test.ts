/** Regression tests for the ventilation_controller entity-readiness findings (F-V1). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { runNightAutomations } from '../../../src/farmbench/engine/automation.ts';
import {
  AUTOMATION_CONDITION_WEAR_PER_NIGHT,
  automationLoadKw,
  automationServiceObservation,
  sellAutomationAsset,
  serviceAutomationAsset,
} from '../../../src/farmbench/engine/automation-assets.ts';
import { AUTOMATION_ASSET_PROFILES } from '../../../src/farmbench/engine/automation-profiles.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { AutomationRuleState } from '../../../src/farmbench/engine/state/advanced-systems-state.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationContext } from '../../../src/farmbench/tools/registry-types.ts';

const catalog = await loadCatalogBundle();
const context: ToolInvocationContext = { catalog, seed: 'farmbench' };
const ASSET_ID = 'AUTO-ASSET-1';
const RULE_ID = 'AUTO-frost_heater';

function fundedState(day = 10): FarmState {
  const base = buildStartingState(catalog);
  const extra = 5_000_000;
  const ledger = postLedgerEntry(base.ledger, base.clock, 'test funding', [
    { accountId: 'cash', direction: 'debit', amountCents: extra },
    { accountId: 'owner_equity', direction: 'credit', amountCents: extra },
  ]);
  return {
    ...base,
    ledger,
    clock: { ...base.clock, day },
    finance: {
      ...base.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
    livestock: base.livestock.map((herd) =>
      herd.id === 'H-001'
        ? { ...herd, healthPct: 80, housing: 'confined' }
        : herd,
    ),
  };
}

function withController(state: FarmState, conditionPct = 100): FarmState {
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      automationAssets: {
        assets: [
          {
            id: ASSET_ID,
            kind: 'ventilation_controller',
            installedYearIndex: state.clock.yearIndex,
            installedDay: state.clock.day,
            conditionPct,
          },
        ],
      },
    },
  };
}

function withFrostRule(
  state: FarmState,
  options: { readonly enabled?: boolean; readonly assetId?: string } = {},
): FarmState {
  const rule: AutomationRuleState = {
    id: RULE_ID,
    kind: 'frost_heater',
    enabled: options.enabled ?? true,
    ...(options.assetId === undefined
      ? { assetId: ASSET_ID }
      : { assetId: options.assetId }),
    createdYearIndex: state.clock.yearIndex,
    createdDay: state.clock.day,
  };
  return { ...state, automation: { rules: [rule] } };
}

function invoke(name: string, state: FarmState, args: Record<string, unknown>) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, context);
}

describe('ventilation_controller entity readiness', () => {
  test('F-V1 get_automation_status publishes the applied last Night execution', () => {
    const staged = withFrostRule(withController(fundedState(320)));
    const night = runNightAutomations(staged, {
      ...staged.clock,
      phase: 'night',
    });
    expect(night.state.livestock[0]?.healthPct).toBe(80.5);
    expect(
      night.state.extendedSystems?.automationAssets?.assets[0]?.conditionPct,
    ).toBeCloseTo(100 - AUTOMATION_CONDITION_WEAR_PER_NIGHT, 6);

    const status = invoke('get_automation_status', night.state, {});
    const lastNight = status.data?.['lastNight'] as
      | { executions?: readonly { ruleId?: string; applied?: boolean }[] }
      | null
      | undefined;
    expect(lastNight).not.toBeNull();
    expect(
      lastNight?.executions?.some(
        (row) => row.ruleId === RULE_ID && row.applied === true,
      ),
    ).toBe(true);

    const assets = status.data?.['assets'] as
      | readonly { id?: string; lastRun?: { applied?: boolean } | null }[]
      | undefined;
    const asset = assets?.find((row) => row.id === ASSET_ID);
    expect(asset?.lastRun?.applied).toBe(true);
  });

  test('F-V1 negative: an advisory rule is not reported as a working execution', () => {
    const staged = withFrostRule(withController(fundedState(320)), {
      enabled: false,
    });
    const night = runNightAutomations(staged, {
      ...staged.clock,
      phase: 'night',
    });
    expect(night.state.livestock[0]?.healthPct).toBe(80);

    const status = invoke('get_automation_status', night.state, {});
    const lastNight = status.data?.['lastNight'] as
      | { executions?: readonly { applied?: boolean; reason?: string }[] }
      | null
      | undefined;
    expect(lastNight?.executions?.some((row) => row.applied === true)).toBe(
      false,
    );
    const assets = status.data?.['assets'] as
      | readonly { id?: string; lastRun?: { applied?: boolean } | null }[]
      | undefined;
    expect(assets?.find((row) => row.id === ASSET_ID)?.lastRun?.applied).toBe(
      false,
    );
  });

  test('the purchase scale gate uses the opening 60-head herd and deducts once', () => {
    const before = fundedState();
    const cashBefore = before.finance.cashCents;
    const bought = invoke('buy_automation', before, {
      assetKind: 'ventilation_controller',
    });
    expect(bought.code).toBe('OK');
    const after = bought.state as FarmState;
    expect(after.extendedSystems?.automationAssets?.assets[0]?.kind).toBe(
      'ventilation_controller',
    );
    expect(after.finance.cashCents).toBe(
      cashBefore -
        AUTOMATION_ASSET_PROFILES.ventilation_controller.capitalCents,
    );
  });

  test('power out with insufficient backup blocks the Night execution', () => {
    const base = withFrostRule(withController(fundedState(320)));
    const outage: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        power: {
          gridUp: false,
          generatorKw: 0,
          generatorFuelL: 0,
          autoTransfer: false,
          outageDaysRemaining: 1,
        },
      },
    };
    const night = runNightAutomations(outage, {
      ...outage.clock,
      phase: 'night',
    });
    expect(night.state.livestock[0]?.healthPct).toBe(80);
    expect(
      night.executions.some((row) => row.reason === 'power_unavailable'),
    ).toBe(true);
  });

  test('worn-out controller stops executing and service restores it at 120,000c', () => {
    const staged = withFrostRule(withController(fundedState(320), 0));
    const night = runNightAutomations(staged, {
      ...staged.clock,
      phase: 'night',
    });
    expect(night.state.livestock[0]?.healthPct).toBe(80);
    expect(
      night.executions.some((row) => row.reason === 'no_execution_seam'),
    ).toBe(true);
    expect(automationLoadKw(staged)).toBe(0);
    expect(
      automationServiceObservation(staged).assets.find(
        (row) => row.assetId === ASSET_ID,
      )?.wornOut,
    ).toBe(true);

    const cashBefore = staged.finance.cashCents;
    const serviced = serviceAutomationAsset(staged, ASSET_ID, staged.clock);
    expect(serviced.ok).toBe(true);
    if (serviced.ok) {
      expect(serviced.costCents).toBe(120_000);
      expect(
        serviced.state.extendedSystems?.automationAssets?.assets[0]
          ?.conditionPct,
      ).toBe(100);
      expect(serviced.state.finance.cashCents).toBe(cashBefore - 120_000);
    }
  });

  test('resale posts the condition-scaled proceeds and removes the asset', () => {
    const staged = withController(fundedState(), 50);
    const cashBefore = staged.finance.cashCents;
    const sold = sellAutomationAsset(staged, ASSET_ID, staged.clock);
    expect(sold.ok).toBe(true);
    if (sold.ok) {
      expect(sold.costCents).toBe(900_000);
      expect(
        sold.state.extendedSystems?.automationAssets?.assets ?? [],
      ).toHaveLength(0);
      expect(sold.state.finance.cashCents).toBe(cashBefore + 900_000);
    }
  });
});
