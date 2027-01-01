/** Regression tests for the auto_scraper entity-readiness findings. */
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
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { overheadReserveHoursForState } from '../../../src/farmbench/engine/scheduler/capacity.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const SCRAPER_ID = 'AUTO-SCRAPER-1';
const DRYER_ID = 'AUTO-DRYER-1';
const RULE_ID = 'RULE-SCRAPER-1';
const DEFAULT_RULE_ID = 'AUTO-overnight_work_continuation';

function richState(head = 80): FarmState {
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
      index === 0 ? { ...herd, head } : herd,
    ),
  };
}

function herdIdOf(state: FarmState): string {
  const herdId = state.livestock[0]?.id;
  if (herdId === undefined) throw new TypeError('missing herd');
  return herdId;
}

function withScraper(
  state: FarmState,
  conditionPct = 100,
  linkedId: string | undefined = herdIdOf(state),
): FarmState {
  const asset: AutomationAssetState = {
    id: SCRAPER_ID,
    kind: 'auto_scraper',
    ...(linkedId === undefined ? {} : { linkedId }),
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

function withScraperRule(state: FarmState, enabled = true): FarmState {
  return {
    ...state,
    automation: {
      rules: [
        {
          id: RULE_ID,
          kind: 'overnight_work_continuation',
          herdId: herdIdOf(state),
          assetId: SCRAPER_ID,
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
  return entry.invoke(state, args, { catalog, seed: 'auto-scraper' });
}

describe('auto_scraper entity readiness', () => {
  test('AS-M1 unbound or worn scraper earns no labour credit', () => {
    const base = richState();
    const unbound = withScraper(base, 100);
    expect(automationLabourHoursForState(unbound).netHoursSavedPerDay).toBe(0);
    expect(overheadReserveHoursForState(unbound)).toBe(
      overheadReserveHoursForState(base),
    );
    const bound = withScraperRule(withScraper(base, 80));
    expect(automationLabourHoursForState(bound)).toMatchObject({
      hoursSavedPerDay: 1,
      hoursStillRequiredPerDay: 0.25,
      netHoursSavedPerDay: 0.75,
      assetCount: 1,
    });
    expect(overheadReserveHoursForState(bound)).toBeLessThan(
      overheadReserveHoursForState(base),
    );
    const worn = withScraperRule(withScraper(base, 0));
    expect(activeAutomationAssetsForState(worn)).toHaveLength(0);
    expect(automationLabourHoursForState(worn).netHoursSavedPerDay).toBe(0);
    const disabled = withScraperRule(withScraper(base, 100), false);
    expect(automationLabourHoursForState(disabled).netHoursSavedPerDay).toBe(0);
  });

  test('AS-M2 a year of nightly wear costs one annual maintenance basis', () => {
    expect(AUTOMATION_CONDITION_WEAR_PER_NIGHT).toBeCloseTo(100 / 365, 10);
    let state = withScraper(richState(), 100);
    for (let night = 0; night < 365; night += 1) {
      const worn = useAutomationAsset(state, SCRAPER_ID);
      if (worn === undefined) break;
      state = worn.state;
    }
    const condition =
      state.extendedSystems?.automationAssets?.assets[0]?.conditionPct ?? -1;
    expect(condition).toBeCloseTo(0, 5);
    expect(
      automationRepairCostCents(
        AUTOMATION_ASSET_PROFILES.auto_scraper,
        condition,
      ),
    ).toBeCloseTo(
      AUTOMATION_ASSET_PROFILES.auto_scraper.annualMaintenanceCents,
      0,
    );
  });

  test('AS-M3 default shared ruleId does not overwrite a differently bound rule', () => {
    const base = richState();
    const scraper = withScraper(base, 100);
    const state: FarmState = {
      ...scraper,
      extendedSystems: {
        ...scraper.extendedSystems,
        automationAssets: {
          assets: [
            ...(scraper.extendedSystems?.automationAssets?.assets ?? []),
            {
              id: DRYER_ID,
              kind: 'grain_dryer_controller',
              installedYearIndex: base.clock.yearIndex,
              installedDay: base.clock.day,
              conditionPct: 100,
            },
          ],
        },
      },
      automation: {
        rules: [
          {
            id: DEFAULT_RULE_ID,
            kind: 'overnight_work_continuation',
            assetId: DRYER_ID,
            enabled: true,
            createdYearIndex: base.clock.yearIndex,
            createdDay: base.clock.day,
          },
        ],
      },
    };
    const refused = invoke('set_automation', state, {
      ruleType: 'overnight_work_continuation',
      assetId: SCRAPER_ID,
    });
    expect(refused.code).toBe('VALIDATION_ERROR');
    expect(
      (refused.data as { conflictingRuleId?: string }).conflictingRuleId,
    ).toBe(DEFAULT_RULE_ID);
    expect(state.automation?.rules).toHaveLength(1);
    expect(state.automation?.rules?.[0]?.assetId).toBe(DRYER_ID);
    const explicit = invoke('set_automation', state, {
      ruleType: 'overnight_work_continuation',
      assetId: SCRAPER_ID,
      ruleId: RULE_ID,
    });
    expect(explicit.code).toBe('OK');
    expect(explicit.state?.automation?.rules).toHaveLength(2);
    expect(
      explicit.state?.automation?.rules.some((rule) => rule.id === RULE_ID),
    ).toBe(true);
  });

  test('AS-L1 repair debits repairs and resale retires the equipment basis', () => {
    const base = richState();
    const purchased = buyAutomationAsset(
      base,
      'auto_scraper',
      herdIdOf(base),
      base.clock,
    );
    expect(purchased.ok).toBe(true);
    if (!purchased.ok) return;
    const assetId =
      purchased.state.extendedSystems?.automationAssets?.assets[0]?.id ?? '';
    const equipmentAfterPurchase = accountBalanceCents(
      purchased.state.ledger,
      'equipment',
    );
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
    const repaired = serviceAutomationAsset(worn, assetId, worn.clock);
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
    const sold = sellAutomationAsset(half, assetId, half.clock);
    expect(sold.ok).toBe(true);
    if (!sold.ok) return;
    expect(accountBalanceCents(sold.state.ledger, 'equipment')).toBe(0);
    expect(
      accountBalanceCents(sold.state.ledger, 'equipment_disposal_loss'),
    ).toBeGreaterThan(0);
  });

  test('AS-L2 status exposes lastNight and advisory rule state', () => {
    const base = richState();
    const bound = withScraperRule(withScraper(base, 100));
    const night = runNightAutomations(bound, {
      ...base.clock,
      phase: 'night',
    });
    const status = invoke('get_automation_status', night.state);
    expect(status.code).toBe('OK');
    const data = status.data as {
      lastNight?: unknown;
      advisoryRuleIds?: string[];
      boundAssetIds?: string[];
      rules?: Array<{ advisory?: boolean; boundAssetId?: string | null }>;
    };
    expect(data.lastNight).not.toBeNull();
    expect(data.advisoryRuleIds).toEqual([]);
    expect(data.boundAssetIds).toContain(SCRAPER_ID);
    expect(data.rules?.[0]?.advisory).toBe(false);
    expect(data.rules?.[0]?.boundAssetId).toBe(SCRAPER_ID);

    const advisory = withScraperRule(base, true);
    const advisoryState: FarmState = {
      ...advisory,
      extendedSystems: {
        ...advisory.extendedSystems,
        automationAssets: { assets: [] },
      },
    };
    const advisoryNight = runNightAutomations(advisoryState, {
      ...base.clock,
      phase: 'night',
    });
    const advisoryStatus = invoke('get_automation_status', advisoryNight.state);
    const advisoryData = advisoryStatus.data as {
      advisoryRuleIds?: string[];
      lastNight?: { executions?: Array<{ reason?: string }> };
    };
    expect(advisoryData.advisoryRuleIds).toContain(RULE_ID);
    expect(advisoryData.lastNight?.executions?.[0]?.reason).toBe(
      'no_execution_seam',
    );
  });

  test('AS-L3 outage recovery hint names buy_automation when no generator', () => {
    const base = richState();
    const bound = withScraperRule(withScraper(base, 100));
    const state: FarmState = {
      ...bound,
      extendedSystems: {
        ...bound.extendedSystems,
        power: {
          gridUp: false,
          generatorKw: 0,
          generatorFuelL: 0,
          autoTransfer: false,
          outageDaysRemaining: 1,
        },
      },
    };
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

  test('AS-L4 invariants reject duplicate ids and dangling linkedId', () => {
    const base = richState();
    const valid = withScraper(base, 100);
    expect(() => assertStateInvariants(valid)).not.toThrow();
    const duplicate: FarmState = {
      ...valid,
      extendedSystems: {
        ...valid.extendedSystems,
        automationAssets: {
          assets: [
            ...(valid.extendedSystems?.automationAssets?.assets ?? []),
            {
              id: SCRAPER_ID,
              kind: 'auto_scraper',
              linkedId: herdIdOf(base),
              installedYearIndex: base.clock.yearIndex,
              installedDay: base.clock.day,
              conditionPct: 100,
            },
          ],
        },
      },
    };
    expect(() => assertStateInvariants(duplicate)).toThrow(/duplicated/);
    const dangling = withScraper(base, 100, 'HERD-DOES-NOT-EXIST');
    expect(() => assertStateInvariants(dangling)).toThrow(/linkedId/);
  });
});
