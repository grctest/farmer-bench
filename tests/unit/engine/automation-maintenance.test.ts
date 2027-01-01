/** Automation maintenance: pro-rated repairs, the 100% guard and the annual charge. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  type AutomationAssetState,
  chargeAutomationAnnualMaintenance,
  serviceAutomationAsset,
} from '../../../src/farmbench/engine/automation-assets.ts';
import {
  AUTOMATION_ASSET_PROFILES,
  automationRepairCostCents,
} from '../../../src/farmbench/engine/automation-profiles.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
// Imported before the registry graph on purpose: `tool-validation` owns the
// registry-dependent initializer, so this order avoids the known circular
// TOOL_REGISTRY TDZ in single-file runs.
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-engine#Engine unit tests#automation-maintenance]]
const catalog = await loadCatalogBundle();

const ASSET_ID = 'AUTO-MAINT-1';
const ANNUAL_CENTS =
  AUTOMATION_ASSET_PROFILES.auto_feeder.annualMaintenanceCents;

function baseState(): FarmState {
  return buildStartingState(catalog);
}

function withAsset(state: FarmState, conditionPct: number): FarmState {
  const herdId = state.livestock[0]?.id;
  const asset: AutomationAssetState = {
    id: ASSET_ID,
    kind: 'auto_feeder',
    ...(herdId === undefined ? {} : { linkedId: herdId }),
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

function conditionOf(state: FarmState): number | undefined {
  return state.extendedSystems?.automationAssets?.assets[0]?.conditionPct;
}

interface ToolResultLike {
  readonly state: FarmState;
  readonly code: string;
  readonly data: unknown;
}

function invoke(name: string, state: FarmState, args: unknown): ToolResultLike {
  const entry = findTool(name);
  if (entry === undefined) throw new Error(`${name} tool missing`);
  return entry.invoke(state, args, { catalog, seed: 'automation-maintenance' });
}

describe('automation maintenance', () => {
  test('a repair charges only for the condition restored', () => {
    const state = withAsset(baseState(), 40);
    const cashBefore = accountBalanceCents(state.ledger, 'cash');
    const equipmentBefore = accountBalanceCents(state.ledger, 'equipment');
    const repairsBefore = accountBalanceCents(state.ledger, 'repairs');
    const result = serviceAutomationAsset(state, ASSET_ID, state.clock);
    expect(result.ok).toBe(true);
    if (!result.ok) throw new TypeError('service failed');
    const expected = Math.round(ANNUAL_CENTS * 0.6);
    expect(result.costCents).toBe(expected);
    expect(
      automationRepairCostCents(AUTOMATION_ASSET_PROFILES.auto_feeder, 40),
    ).toBe(expected);
    expect(conditionOf(result.state)).toBe(100);
    expect(result.state.finance.cashCents).toBe(cashBefore - expected);
    expect(accountBalanceCents(result.state.ledger, 'equipment')).toBe(
      equipmentBefore,
    );
    expect(accountBalanceCents(result.state.ledger, 'repairs')).toBe(
      repairsBefore + expected,
    );
  });

  test('two repairs in one year cost less than 2x the annual fee and the annual charge posts once', () => {
    void validateToolArgs;
    const clock = { ...baseState().clock, day: 1, phase: 'night' as const };
    const first = withAsset(baseState(), 50);
    const repairedOnce = serviceAutomationAsset(first, ASSET_ID, clock);
    expect(repairedOnce.ok).toBe(true);
    if (!repairedOnce.ok) throw new TypeError('first service failed');
    const wornAgain = withAsset(repairedOnce.state, 50);
    const repairedTwice = serviceAutomationAsset(wornAgain, ASSET_ID, clock);
    expect(repairedTwice.ok).toBe(true);
    if (!repairedTwice.ok) throw new TypeError('second service failed');
    expect(repairedOnce.costCents + repairedTwice.costCents).toBeLessThan(
      2 * ANNUAL_CENTS,
    );

    const charged = chargeAutomationAnnualMaintenance(
      repairedTwice.state,
      clock,
    );
    const postings = charged.ledger.postings.filter((posting) =>
      posting.memo.includes('Automation annual maintenance'),
    );
    expect(postings).toHaveLength(1);
    expect(postings[0]?.entries[0]?.amountCents).toBe(ANNUAL_CENTS);
    expect(
      charged.extendedSystems?.automationAssets?.assets[0]
        ?.lastMaintenanceYearIndex,
    ).toBe(clock.yearIndex);
    const again = chargeAutomationAnnualMaintenance(charged, clock);
    expect(again).toBe(charged);
  });

  test('a direct engine call at full condition refuses while a worn asset repairs', () => {
    const healthy = withAsset(baseState(), 100);
    const refused = serviceAutomationAsset(healthy, ASSET_ID, healthy.clock);
    expect(refused).toEqual({ ok: false, code: 'NO_REPAIR_NEEDED' });

    const worn = withAsset(baseState(), 60);
    const repaired = serviceAutomationAsset(worn, ASSET_ID, worn.clock);
    expect(repaired.ok).toBe(true);
    if (!repaired.ok) throw new TypeError('service failed');
    expect(repaired.costCents).toBeGreaterThan(0);
    expect(repaired.costCents).toBeLessThan(ANNUAL_CENTS);
    expect(conditionOf(repaired.state)).toBe(100);
  });

  test('the service tool delegates the guard and reports the pro-rated price', () => {
    const healthy = withAsset(baseState(), 100);
    const cashBefore = healthy.finance.cashCents;
    const refused = invoke('service_automation', healthy, {
      assetId: ASSET_ID,
    });
    expect(refused.code).toBe('PRECONDITION_FAILED');
    expect((refused.data as { reason?: string }).reason).toBe(
      'NO_REPAIR_NEEDED',
    );
    expect(refused.state.finance.cashCents).toBe(cashBefore);

    const worn = withAsset(baseState(), 25);
    const serviced = invoke('service_automation', worn, { assetId: ASSET_ID });
    expect(serviced.code).toBe('OK');
    const data = serviced.data as { costCents?: number };
    expect(data.costCents).toBe(Math.round(ANNUAL_CENTS * 0.75));
    expect(conditionOf(serviced.state)).toBe(100);
  });
});

describe('GAT-13 annual maintenance timing and stamp', () => {
  test('a missed day-1 boundary still charges once at the first Night', () => {
    const clock = { ...baseState().clock, day: 2, phase: 'night' as const };
    const state = withAsset(baseState(), 100);
    const charged = chargeAutomationAnnualMaintenance(state, clock);
    expect(
      charged.extendedSystems?.automationAssets?.assets[0]
        ?.lastMaintenanceYearIndex,
    ).toBe(clock.yearIndex);
    expect(chargeAutomationAnnualMaintenance(charged, clock)).toBe(charged);
  });

  test('an asset bought mid-year pays only the remaining days (GAT-13)', () => {
    const base = baseState();
    const state: FarmState = {
      ...base,
      clock: { ...base.clock, day: 200 },
      extendedSystems: {
        ...base.extendedSystems,
        automationAssets: {
          assets: [
            {
              id: ASSET_ID,
              kind: 'generator_auto_transfer',
              installedYearIndex: 0,
              installedDay: 200,
              conditionPct: 100,
            },
          ],
        },
      },
    };
    const charged = chargeAutomationAnnualMaintenance(state, state.clock);
    const posting = charged.ledger.postings.find((entry) =>
      entry.memo.includes('Automation annual maintenance'),
    );
    const generatorAnnual =
      AUTOMATION_ASSET_PROFILES.generator_auto_transfer.annualMaintenanceCents;
    expect(posting?.entries[0]?.amountCents).toBe(
      Math.round((generatorAnnual * 165) / 365),
    );
    expect(posting?.entries[0]?.amountCents).toBe(72_329);
    expect(
      charged.extendedSystems?.automationAssets?.assets[0]
        ?.lastMaintenanceYearIndex,
    ).toBe(0);
    expect(chargeAutomationAnnualMaintenance(charged, state.clock)).toBe(
      charged,
    );
  });

  test('a future maintenance stamp is rejected by the invariant hub', () => {
    const base = withAsset(baseState(), 100);
    const asset = base.extendedSystems?.automationAssets?.assets[0];
    if (asset === undefined) throw new Error('missing asset');
    const forged: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        automationAssets: {
          assets: [
            { ...asset, lastMaintenanceYearIndex: base.clock.yearIndex + 1 },
          ],
        },
      },
    };
    expect(() => assertStateInvariants(forged)).toThrow(/automation asset/);
    expect(() => assertStateInvariants(base)).not.toThrow();
  });
});
