/** Regression tests for the auto_feeder entity-readiness findings. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { runNightAutomations } from '../../../src/farmbench/engine/automation.ts';
import {
  AUTOMATION_CONDITION_WEAR_PER_NIGHT,
  type AutomationAssetState,
  activeAutomationAssetsForState,
  automationLabourHoursForState,
  buyAutomationAsset,
  sellAutomationAsset,
  serviceAutomationAsset,
  useAutomationAsset,
} from '../../../src/farmbench/engine/automation-assets.ts';
import {
  AUTOMATION_ASSET_PROFILES,
  automationRepairCostCents,
} from '../../../src/farmbench/engine/automation-profiles.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import { noticeEnablingTool } from '../../../src/farmbench/engine/observe-alerts.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { overheadReserveHoursForState } from '../../../src/farmbench/engine/scheduler/capacity.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const FEEDER_ID = 'AUTO-FEEDER-1';
const RULE_ID = 'RULE-FEEDER-1';

function richState(head = 80, speciesId?: string): FarmState {
  const base = buildStartingState(catalog);
  const amount = 100_000_000;
  const ledger = postLedgerEntry(base.ledger, base.clock, 'test funding', [
    { accountId: 'cash', direction: 'debit', amountCents: amount },
    { accountId: 'owner_equity', direction: 'credit', amountCents: amount },
  ]);
  return {
    ...base,
    ledger,
    finance: {
      ...base.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
    livestock: base.livestock.map((herd, index) =>
      index === 0
        ? {
            ...herd,
            head,
            ...(speciesId === undefined ? {} : { speciesId }),
          }
        : herd,
    ),
  };
}

function herdIdOf(state: FarmState): string {
  const herdId = state.livestock[0]?.id;
  if (herdId === undefined) throw new TypeError('missing herd');
  return herdId;
}

function withFeeder(state: FarmState, conditionPct: number): FarmState {
  const asset: AutomationAssetState = {
    id: FEEDER_ID,
    kind: 'auto_feeder',
    linkedId: herdIdOf(state),
    installedYearIndex: state.clock.yearIndex,
    installedDay: state.clock.day,
    conditionPct,
  };
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      automationAssets: { assets: [asset] },
    },
  };
}

function withRule(state: FarmState, enabled = true): FarmState {
  return {
    ...state,
    automation: {
      rules: [
        {
          id: RULE_ID,
          kind: 'auto_feeder',
          herdId: herdIdOf(state),
          assetId: FEEDER_ID,
          enabled,
          createdYearIndex: state.clock.yearIndex,
          createdDay: state.clock.day,
        },
      ],
    },
  };
}

function invoke(
  name: string,
  state: FarmState,
  args: unknown = {},
): {
  readonly state?: FarmState;
  readonly code: string;
  readonly data?: unknown;
} {
  const entry = findTool(name);
  if (entry === undefined) throw new TypeError(`${name} missing`);
  return entry.invoke(state, args, { catalog, seed: 'auto-feeder' });
}

describe('AF-M1 active automation labour credit', () => {
  test('an unbound feeder earns no labour credit and posts no upkeep', () => {
    const base = richState();
    const unbound = withFeeder(base, 100);
    expect(automationLabourHoursForState(unbound).netHoursSavedPerDay).toBe(0);
    expect(overheadReserveHoursForState(unbound)).toBe(
      overheadReserveHoursForState(base),
    );
    const night = runNightAutomations(unbound, {
      ...base.clock,
      phase: 'night',
    });
    expect(
      night.state.ledger.postings.some(
        (posting) => posting.memo === 'Automation labour upkeep',
      ),
    ).toBe(false);
  });

  test('a serviced, enabled-rule-bound feeder earns the published credit', () => {
    const base = richState();
    const bound = withRule(withFeeder(base, 80));
    expect(automationLabourHoursForState(bound).netHoursSavedPerDay).toBe(1);
    expect(overheadReserveHoursForState(bound)).toBeLessThan(
      overheadReserveHoursForState(base),
    );
    expect(overheadReserveHoursForState(bound)).toBe(
      Math.max(
        0.5,
        Math.round((overheadReserveHoursForState(base) - 1) * 1000) / 1000,
      ),
    );
  });

  test('a worn-out or disabled-rule feeder earns no credit', () => {
    const base = richState();
    const worn = withRule(withFeeder(base, 0));
    expect(activeAutomationAssetsForState(worn)).toHaveLength(0);
    expect(automationLabourHoursForState(worn).netHoursSavedPerDay).toBe(0);
    const disabled = withRule(withFeeder(base, 100), false);
    expect(automationLabourHoursForState(disabled).netHoursSavedPerDay).toBe(0);
  });
});

describe('AF-M2 wear-cycle billing', () => {
  test('a year of nightly work wears one full repair cycle', () => {
    expect(AUTOMATION_CONDITION_WEAR_PER_NIGHT).toBeCloseTo(100 / 365, 10);
    let state = withFeeder(richState(), 100);
    for (let night = 0; night < 365; night += 1) {
      const worn = useAutomationAsset(state, FEEDER_ID);
      if (worn === undefined) break;
      state = worn.state;
    }
    const condition =
      state.extendedSystems?.automationAssets?.assets[0]?.conditionPct ?? -1;
    expect(condition).toBeCloseTo(0, 5);
    expect(
      automationRepairCostCents(
        AUTOMATION_ASSET_PROFILES.auto_feeder,
        condition,
      ),
    ).toBeCloseTo(
      AUTOMATION_ASSET_PROFILES.auto_feeder.annualMaintenanceCents,
      0,
    );
  });
});

describe('AF-L1 ledger classification', () => {
  test('a repair debits repairs and a sale retires the full equipment basis', () => {
    const base = richState();
    const purchased = buyAutomationAsset(
      base,
      'auto_feeder',
      herdIdOf(base),
      base.clock,
    );
    expect(purchased.ok).toBe(true);
    if (!purchased.ok) return;
    const equipmentAfterPurchase = accountBalanceCents(
      purchased.state.ledger,
      'equipment',
    );
    const purchasedAssetId =
      purchased.state.extendedSystems?.automationAssets?.assets[0]?.id ?? '';
    const worn: FarmState = {
      ...purchased.state,
      extendedSystems: {
        ...purchased.state.extendedSystems,
        automationAssets: {
          assets: (
            purchased.state.extendedSystems?.automationAssets?.assets ?? []
          ).map((asset) => ({ ...asset, conditionPct: 50 })),
        },
      },
    };
    const repaired = serviceAutomationAsset(worn, purchasedAssetId, worn.clock);
    expect(repaired.ok).toBe(true);
    if (!repaired.ok) return;
    expect(accountBalanceCents(repaired.state.ledger, 'equipment')).toBe(
      equipmentAfterPurchase,
    );
    expect(
      accountBalanceCents(repaired.state.ledger, 'repairs'),
    ).toBeGreaterThan(0);
    const half: FarmState = {
      ...repaired.state,
      extendedSystems: {
        ...repaired.state.extendedSystems,
        automationAssets: {
          assets: (
            repaired.state.extendedSystems?.automationAssets?.assets ?? []
          ).map((asset) => ({ ...asset, conditionPct: 50 })),
        },
      },
    };
    const sold = sellAutomationAsset(half, purchasedAssetId, half.clock);
    expect(sold.ok).toBe(true);
    if (!sold.ok) return;
    expect(accountBalanceCents(sold.state.ledger, 'equipment')).toBe(0);
    expect(
      accountBalanceCents(sold.state.ledger, 'equipment_disposal_loss'),
    ).toBeGreaterThan(0);
  });
});

describe('AF-L2 status surface', () => {
  test('status reports lastNight, bound assets and advisory rules', () => {
    const base = richState();
    const bound = withRule(withFeeder(base, 100));
    const night = runNightAutomations(bound, {
      ...base.clock,
      phase: 'night',
    });
    const status = invoke('get_automation_status', night.state);
    expect(status.code).toBe('OK');
    const data = status.data as {
      lastNight?: unknown;
      advisoryRuleIds?: string[];
      rules?: Array<{ advisory?: boolean; boundAssetId?: string | null }>;
    };
    expect(data.lastNight).not.toBeNull();
    expect(data.advisoryRuleIds).toEqual([]);
    expect(data.rules?.[0]?.advisory).toBe(false);
    expect(data.rules?.[0]?.boundAssetId).toBe(FEEDER_ID);

    const noAssetRule = withRule(base);
    const advisoryNight = runNightAutomations(noAssetRule, {
      ...base.clock,
      phase: 'night',
    });
    const advisoryStatus = invoke('get_automation_status', advisoryNight.state);
    const advisoryData = advisoryStatus.data as {
      advisoryRuleIds?: string[];
      lastNight?: {
        executions?: Array<{ reason?: string; applied?: boolean }>;
      };
    };
    expect(advisoryData.advisoryRuleIds).toContain(RULE_ID);
    expect(advisoryData.lastNight?.executions?.[0]?.applied).toBe(false);
    expect(advisoryData.lastNight?.executions?.[0]?.reason).toBe(
      'no_execution_seam',
    );
  });

  test('the advisory notice publishes a structured enabling tool', () => {
    expect(noticeEnablingTool('AUTOMATION_RULE_ADVISORY')).toBe(
      'set_automation',
    );
    const base = richState();
    const noAssetRule = withRule(base);
    const night = runNightAutomations(noAssetRule, {
      ...base.clock,
      phase: 'night',
    });
    const advisoryNotice = night.state.notices.find(
      (notice) => notice.code === 'AUTOMATION_RULE_ADVISORY',
    );
    expect(advisoryNotice?.enablingTool).toBe('buy_automation');
  });
});

describe('AF-L3 power recovery hints', () => {
  test('a grid outage without a generator names buy_automation', () => {
    const base = richState();
    const state = withRule({
      ...withFeeder(base, 100),
      extendedSystems: {
        ...base.extendedSystems,
        automationAssets: {
          assets: [
            {
              id: FEEDER_ID,
              kind: 'auto_feeder',
              linkedId: herdIdOf(base),
              installedYearIndex: 0,
              installedDay: 1,
              conditionPct: 100,
            },
          ],
        },
        power: {
          gridUp: false,
          generatorKw: 0,
          generatorFuelL: 0,
          autoTransfer: false,
          outageDaysRemaining: 1,
        },
      },
    });
    const night = runNightAutomations(state, {
      ...base.clock,
      phase: 'night',
    });
    const notice = night.state.notices.find(
      (candidate) => candidate.code === 'POWER_UNAVAILABLE',
    );
    expect(notice?.enablingTool).toBe('buy_automation');
    const status = invoke('get_power_status', state);
    const data = status.data as {
      enablingTool?: string;
      recoveryTool?: string;
    };
    expect(data.enablingTool).toBe('buy_automation');
    expect(data.recoveryTool).toBe('buy_automation');
  });

  test('a dry generator reserve names refuel_generator', () => {
    const base = richState();
    const state = withRule({
      ...withFeeder(base, 100),
      extendedSystems: {
        ...base.extendedSystems,
        automationAssets: {
          assets: [
            {
              id: FEEDER_ID,
              kind: 'auto_feeder',
              linkedId: herdIdOf(base),
              installedYearIndex: 0,
              installedDay: 1,
              conditionPct: 100,
            },
          ],
        },
        power: {
          gridUp: false,
          generatorKw: 20,
          generatorFuelL: 0,
          autoTransfer: true,
          outageDaysRemaining: 1,
        },
      },
    });
    const night = runNightAutomations(state, {
      ...base.clock,
      phase: 'night',
    });
    const notice = night.state.notices.find(
      (candidate) => candidate.code === 'POWER_UNAVAILABLE',
    );
    expect(notice?.enablingTool).toBe('refuel_generator');
  });
});

describe('AF-L4 missing linkedId refusal', () => {
  test('buy_automation without linkedId names the herd argument', () => {
    const base = richState();
    const result = invoke('buy_automation', base, {
      assetKind: 'auto_feeder',
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    const data = result.data as {
      reason?: string;
      requiredArg?: string;
      enablingTool?: string;
    };
    expect(data.reason).toBe('HERD_REQUIRED');
    expect(data.requiredArg).toBe('linkedId');
    expect(data.enablingTool).toBe('get_herd_status');
  });
});

describe('AF-L5 leverage invariants', () => {
  test('duplicate ids and dangling herd links are rejected', () => {
    const base = richState();
    const valid = withFeeder(base, 100);
    expect(() => assertStateInvariants(valid)).not.toThrow();
    const duplicate: FarmState = {
      ...valid,
      extendedSystems: {
        ...valid.extendedSystems,
        automationAssets: {
          assets: [
            ...(valid.extendedSystems?.automationAssets?.assets ?? []),
            {
              id: FEEDER_ID,
              kind: 'auto_feeder',
              linkedId: herdIdOf(base),
              installedYearIndex: 0,
              installedDay: 1,
              conditionPct: 100,
            },
          ],
        },
      },
    };
    expect(() => assertStateInvariants(duplicate)).toThrow(/duplicated/);
    const dangling: FarmState = {
      ...valid,
      extendedSystems: {
        ...valid.extendedSystems,
        automationAssets: {
          assets: [
            {
              ...(valid.extendedSystems?.automationAssets
                ?.assets?.[0] as AutomationAssetState),
              linkedId: 'HERD-DOES-NOT-EXIST',
            },
          ],
        },
      },
    };
    expect(() => assertStateInvariants(dangling)).toThrow(/linkedId/);
    const unlinked: FarmState = {
      ...valid,
      extendedSystems: {
        ...valid.extendedSystems,
        automationAssets: {
          assets: [
            {
              id: FEEDER_ID,
              kind: 'auto_feeder',
              installedYearIndex: 0,
              installedDay: 1,
              conditionPct: 100,
            },
          ],
        },
      },
    };
    expect(() => assertStateInvariants(unlinked)).toThrow(/linkedId/);
  });
});
