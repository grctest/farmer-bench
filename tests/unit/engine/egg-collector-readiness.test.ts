/** Regression tests for the egg_collector entity-readiness findings. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { runNightAutomations } from '../../../src/farmbench/engine/automation.ts';
import {
  AUTOMATION_CONDITION_WEAR_PER_NIGHT,
  type AutomationAssetState,
  automationBackupCoversLoad,
  automationLoadWithinBackup,
  useAutomationAsset,
} from '../../../src/farmbench/engine/automation-assets.ts';
import { applyAutomationEffect } from '../../../src/farmbench/engine/automation-effects.ts';
import {
  AUTOMATION_ASSET_PROFILES,
  automationRepairCostCents,
} from '../../../src/farmbench/engine/automation-profiles.ts';
import { DIRECT_LABOUR_CENTS_PER_HOUR } from '../../../src/farmbench/engine/direct-channels.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import { noticeEnablingTool } from '../../../src/farmbench/engine/observe-alerts.ts';
import { registerPoultryCycle } from '../../../src/farmbench/engine/poultry.ts';
import { powerAvailable } from '../../../src/farmbench/engine/power-system.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const EGG_ID = 'AUTO-EGG-1';
const RULE_ID = 'RULE-EGG-1';
const EGG_PROFILE = AUTOMATION_ASSET_PROFILES.egg_collector;

/** Funded 200-head layer farm with a registered laying flock. */
function layerState(head = 200): FarmState {
  const base = buildStartingState(catalog);
  const extra = 100_000_000;
  const ledger = postLedgerEntry(base.ledger, base.clock, 'test funding', [
    { accountId: 'cash', direction: 'debit', amountCents: extra },
    { accountId: 'owner_equity', direction: 'credit', amountCents: extra },
  ]);
  const funded: FarmState = {
    ...base,
    ledger,
    finance: {
      ...base.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
    livestock: base.livestock.map((herd) => ({ ...herd, head })),
  };
  const herdId = funded.livestock[0]?.id;
  if (herdId === undefined) throw new TypeError('missing opening herd');
  const registered = registerPoultryCycle(funded, herdId);
  if (!registered.ok) throw new TypeError(registered.code);
  return registered.state;
}

function withEggAsset(state: FarmState, conditionPct = 100): FarmState {
  const asset: AutomationAssetState = {
    id: EGG_ID,
    kind: 'egg_collector',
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

function withRule(
  state: FarmState,
  overrides: Record<string, unknown> = {},
): FarmState {
  return {
    ...state,
    automation: {
      rules: [
        {
          id: RULE_ID,
          kind: 'overnight_work_continuation',
          assetId: EGG_ID,
          enabled: true,
          createdYearIndex: state.clock.yearIndex,
          createdDay: state.clock.day,
          ...overrides,
        },
      ],
    },
  };
}

function nightOf(state: FarmState) {
  return { ...state.clock, phase: 'night' as const };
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
  return entry.invoke(state, args, { catalog, seed: 'egg-collector' });
}

function withShellQuality(
  state: FarmState,
  shellQualityPct: number,
): FarmState {
  return {
    ...state,
    livestock: state.livestock.map((herd) =>
      herd.poultryCycle === undefined
        ? herd
        : {
            ...herd,
            poultryCycle: {
              ...herd.poultryCycle,
              batches: herd.poultryCycle.batches.map((batch) => ({
                ...batch,
                shellQualityPct,
              })),
            },
          },
    ),
  };
}

function withRangeHousing(state: FarmState): FarmState {
  return {
    ...state,
    housings: [
      ...(state.housings ?? []),
      {
        id: 'HSG-EGG-RANGE',
        kind: 'freerange',
        capacityHead: 1500,
        condition: 100,
      },
    ],
    livestock: state.livestock.map((herd, index) =>
      index === 0
        ? { ...herd, housingId: 'HSG-EGG-RANGE', housing: 'range' }
        : herd,
    ),
  };
}

function withAccruedEggs(state: FarmState, productUnits = 600): FarmState {
  return {
    ...state,
    livestock: state.livestock.map((herd, index) =>
      index === 0 ? { ...herd, productUnits } : herd,
    ),
  };
}

describe('EC-F1 published wear and annual upkeep', () => {
  test('365 full nights of wear cost one annual maintenance band', () => {
    let state = withEggAsset(layerState(), 100);
    for (let night = 0; night < 365; night += 1) {
      const worn = useAutomationAsset(state, EGG_ID);
      if (worn === undefined) {
        throw new TypeError(`wore out before the published cycle at ${night}`);
      }
      state = worn.state;
    }
    const condition =
      state.extendedSystems?.automationAssets?.assets[0]?.conditionPct ?? 100;
    expect(condition).toBe(0);
    expect(AUTOMATION_CONDITION_WEAR_PER_NIGHT * 365).toBeCloseTo(100, 10);
    expect(automationRepairCostCents(EGG_PROFILE, condition)).toBe(
      EGG_PROFILE.annualMaintenanceCents,
    );
  });

  test('the Night posts the annual maintenance and labour upkeep the status publishes', () => {
    const state = withRule(withEggAsset(layerState(), 100));
    const result = runNightAutomations(state, nightOf(state));
    const maintenance = result.state.ledger.postings.filter((posting) =>
      posting.memo.includes('Automation annual maintenance'),
    );
    const labour = result.state.ledger.postings.filter((posting) =>
      posting.memo.includes('Automation labour upkeep'),
    );
    expect(maintenance).toHaveLength(1);
    expect(maintenance[0]?.entries[0]?.amountCents).toBe(
      EGG_PROFILE.annualMaintenanceCents,
    );
    expect(labour).toHaveLength(1);
    expect(labour[0]?.entries[0]?.amountCents).toBe(
      Math.round(
        EGG_PROFILE.labourHoursStillRequiredPerDay *
          DIRECT_LABOUR_CENTS_PER_HOUR,
      ),
    );
    expect(
      result.state.notices.some(
        (notice) => notice.code === 'AUTOMATION_MAINTENANCE',
      ),
    ).toBe(true);
    expect(
      result.state.notices.some(
        (notice) => notice.code === 'AUTOMATION_LABOUR_UPKEEP',
      ),
    ).toBe(true);
    const data = invoke('get_automation_status', result.state).data as {
      labour: { hoursStillRequiredPerDay: number };
      service: { assets: readonly { serviceCostCents: number }[] };
    };
    expect(data.labour.hoursStillRequiredPerDay).toBe(
      EGG_PROFILE.labourHoursStillRequiredPerDay,
    );
    expect(data.service.assets[0]?.serviceCostCents).toBeLessThanOrEqual(
      EGG_PROFILE.annualMaintenanceCents,
    );
  });
});

describe('EC-F2 structured advisory enabling tool', () => {
  test('no asset names buy_automation', () => {
    const state = withRule(layerState());
    const result = runNightAutomations(state, nightOf(state));
    const advisory = result.state.notices.find(
      (notice) => notice.code === 'AUTOMATION_RULE_ADVISORY',
    );
    expect(advisory?.enablingTool).toBe('buy_automation');
  });

  test('a worn-out asset names service_automation', () => {
    const state = withRule(withEggAsset(layerState(), 0));
    const result = runNightAutomations(state, nightOf(state));
    const advisory = result.state.notices.find(
      (notice) => notice.code === 'AUTOMATION_RULE_ADVISORY',
    );
    expect(advisory?.enablingTool).toBe('service_automation');
  });

  test('an ambiguous shared rule kind names set_automation', () => {
    const base = withEggAsset(layerState(), 100);
    const scraper: AutomationAssetState = {
      id: 'AUTO-SCRAPER-1',
      kind: 'auto_scraper',
      installedYearIndex: base.clock.yearIndex,
      installedDay: base.clock.day,
      conditionPct: 100,
    };
    const state: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        automationAssets: {
          assets: [
            ...(base.extendedSystems?.automationAssets?.assets ?? []),
            scraper,
          ],
        },
      },
      automation: {
        rules: [
          {
            id: RULE_ID,
            kind: 'overnight_work_continuation',
            enabled: true,
            createdYearIndex: base.clock.yearIndex,
            createdDay: base.clock.day,
          },
        ],
      },
    };
    const result = runNightAutomations(state, nightOf(state));
    const advisory = result.state.notices.find(
      (notice) => notice.code === 'AUTOMATION_RULE_ADVISORY',
    );
    expect(advisory?.enablingTool).toBe('set_automation');
    expect(noticeEnablingTool('AUTOMATION_RULE_ADVISORY')).toBe(
      'set_automation',
    );
  });
});

describe('EC-F3 automated egg lot grade parity', () => {
  test('a degraded-shell flock stamps a B lot like manual collect', () => {
    const state = withAccruedEggs(withShellQuality(layerState(), 76));
    const result = applyAutomationEffect(state, 'egg_collector', state.clock);
    const lot = result.state.inventory.find((item) =>
      item.id.startsWith('AUTO-EGG'),
    );
    expect((lot as { grade?: string } | undefined)?.grade).toBe('B');
  });

  test('a healthy confinement flock stamps A and a range flock stamps free-range A', () => {
    const healthy = layerState();
    const autoHealthy = applyAutomationEffect(
      withAccruedEggs(healthy),
      'egg_collector',
      healthy.clock,
    );
    const healthyLot = autoHealthy.state.inventory.find((item) =>
      item.id.startsWith('AUTO-EGG'),
    );
    expect((healthyLot as { grade?: string } | undefined)?.grade).toBe('A');

    const range = withRangeHousing(layerState());
    const autoRange = applyAutomationEffect(
      withAccruedEggs(range),
      'egg_collector',
      range.clock,
    );
    const rangeLot = autoRange.state.inventory.find((item) =>
      item.id.startsWith('AUTO-EGG'),
    );
    expect((rangeLot as { grade?: string } | undefined)?.grade).toBe(
      'free-range A',
    );
  });
});

describe('EC-F4 buy_automation returns the minted assetId', () => {
  test('success data carries assetId that binds without re-reading status', () => {
    const state = layerState();
    const bought = invoke('buy_automation', state, {
      assetKind: 'egg_collector',
    });
    expect(bought.code).toBe('OK');
    const assetId = (bought.data as { assetId?: string }).assetId;
    expect(assetId).toBe('AUTO-ASSET-1');
    if (bought.state === undefined) throw new TypeError('missing state');
    const bound = invoke('set_automation', bought.state, {
      ruleType: 'overnight_work_continuation',
      ruleId: 'RULE-EGG-BUY',
      assetId,
    });
    expect(bound.code).toBe('OK');
    const wrongKind = invoke('set_automation', bought.state, {
      ruleType: 'set_milking',
      ruleId: 'RULE-EGG-WRONG',
      assetId,
    });
    expect(wrongKind.code).toBe('VALIDATION_ERROR');
    expect((wrongKind.data as { ruleKind?: string }).ruleKind).toBe(
      'overnight_work_continuation',
    );
  });
});

describe('EC-F6 idle upkeep is gated and documented', () => {
  test('an unbound collector posts no labour upkeep but still pays annual maintenance', () => {
    const unbound = withEggAsset(layerState(), 100);
    const result = runNightAutomations(unbound, nightOf(unbound));
    expect(
      result.state.ledger.postings.some((posting) =>
        posting.memo.includes('Automation labour upkeep'),
      ),
    ).toBe(false);
    expect(
      result.state.ledger.postings.some((posting) =>
        posting.memo.includes('Automation annual maintenance'),
      ),
    ).toBe(true);
    const data = invoke('get_automation_status', unbound).data as {
      maintenance: { basis: string; annualMaintenanceCents: number };
    };
    expect(data.maintenance.basis).toBe('installed_asset_annual');
    expect(data.maintenance.annualMaintenanceCents).toBe(
      EGG_PROFILE.annualMaintenanceCents,
    );
  });
});

describe('EC-F7 single power predicate and distinct backup capacity', () => {
  test('load above generator capacity fails the Night power gate only while the grid is down', () => {
    const base = withEggAsset(layerState(), 100);
    const power = {
      gridUp: false,
      generatorKw: 1,
      generatorFuelL: 100,
      autoTransfer: true,
      outageDaysRemaining: 1,
    };
    const outage: FarmState = {
      ...base,
      extendedSystems: { ...base.extendedSystems, power },
    };
    expect(powerAvailable(outage)).toBe(false);
    expect(automationLoadWithinBackup(outage)).toBe(false);
    expect(automationBackupCoversLoad(outage)).toBe(false);
    const gridUp: FarmState = {
      ...outage,
      extendedSystems: {
        ...outage.extendedSystems,
        power: { ...power, gridUp: true },
      },
    };
    expect(powerAvailable(gridUp)).toBe(true);
    expect(automationLoadWithinBackup(gridUp)).toBe(powerAvailable(gridUp));
    expect(automationBackupCoversLoad(gridUp)).toBe(false);
    const run = runNightAutomations(withRule(outage), nightOf(outage));
    expect(
      run.executions.some((entry) => entry.reason === 'power_unavailable'),
    ).toBe(true);
  });
});
