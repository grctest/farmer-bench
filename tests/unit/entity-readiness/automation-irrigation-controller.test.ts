/** Regression tests for the irrigation_controller entity-readiness findings (IC-01..IC-14). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { runNightAutomations } from '../../../src/farmbench/engine/automation.ts';
import {
  AUTOMATION_ASSET_PROFILES,
  automationEconomicsForState,
  buyAutomationAsset,
  chargeAutomationAnnualMaintenance,
  firstYearMaintenanceCents,
  hasTrackedPivot,
  scaleForAsset,
  sellAutomationAsset,
} from '../../../src/farmbench/engine/automation-assets.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  PIVOT_SERVICE_COST_CENTS,
  servicePivot,
} from '../../../src/farmbench/engine/water-operations.ts';
import {
  PIVOT_MAINTAINED_UNIFORMITY_PCT,
  pivotUniformityFactor,
} from '../../../src/farmbench/engine/water-rights.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();

interface LooseToolResult {
  readonly code: string;
  readonly data?: Record<string, unknown>;
}

async function toolCall(
  session: unknown,
  name: string,
  args?: unknown,
): Promise<LooseToolResult> {
  const result = await invokeTool(session as never, name, args as never);
  return result as unknown as LooseToolResult;
}

async function sessionFor(state: FarmState) {
  const run = await createRun({ seed: 'automation-irrigation' });
  return createSession({ ...run, state });
}

function baseState(): FarmState {
  return buildStartingState(catalog);
}

function irrigatedState(): FarmState {
  const base = baseState();
  return {
    ...base,
    fields: base.fields.map((field) => ({
      ...field,
      parcelFeatures: [...(field.parcelFeatures ?? []), 'irrigation_pivot'],
    })),
  };
}

function withController(
  state: FarmState,
  overrides: Record<string, unknown> = {},
): FarmState {
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      automationAssets: {
        assets: [
          {
            id: 'AUTO-ASSET-1',
            kind: 'irrigation_controller',
            installedYearIndex: state.clock.yearIndex,
            installedDay: state.clock.day,
            conditionPct: 100,
            ...overrides,
          },
        ],
      },
    },
  };
}

describe('irrigation_controller entity readiness', () => {
  test('IC-01 a parcel pivot marker satisfies the 40-acre scale gate', async () => {
    const irrigated = irrigatedState();
    expect(hasTrackedPivot(irrigated, irrigated.fields[0]!)).toBe(true);
    expect(scaleForAsset(irrigated, 'irrigation_controller')).toBe(40);
    const session = await sessionFor(irrigated);
    const bought = await toolCall(session, 'buy_automation', {
      assetKind: 'irrigation_controller',
    });
    expect(bought.code).toBe('OK');
    expect(bought.data?.['assetId']).toBe('AUTO-ASSET-1');
    expect(bought.data?.['needsPivot']).toBe(true);
    // The refusal on dryland names the pivot inspection, not a lease.
    const dry = baseState();
    const drySession = await sessionFor(dry);
    const refused = await toolCall(drySession, 'buy_automation', {
      assetKind: 'irrigation_controller',
    });
    expect(refused.code).toBe('SCALE_NOT_MET');
    expect(refused.data?.['enablingTool']).toBe('inspect_pivot');
    expect(refused.data?.['currentScale']).toBe(0);
  });

  test('IC-02 irrigation_timer requires a fieldId', async () => {
    const state = withController(baseState());
    const session = await sessionFor(state);
    const refused = await toolCall(session, 'set_automation', {
      ruleType: 'irrigation_timer',
    });
    expect(refused.code).toBe('VALIDATION_ERROR');
    expect(refused.data?.['reason']).toBe(
      'irrigation_timer must bind one field',
    );
    expect(session.run.state.automation?.rules ?? []).toHaveLength(0);
    const accepted = await toolCall(session, 'set_automation', {
      ruleType: 'irrigation_timer',
      fieldId: 'F-001',
      assetId: 'AUTO-ASSET-1',
    });
    expect(accepted.code).toBe('OK');
  });

  test('IC-03 a controller bound to another field is refused and never silent', async () => {
    const state = withController(baseState(), { linkedId: 'F-999' });
    const session = await sessionFor(state);
    const refused = await toolCall(session, 'set_automation', {
      ruleType: 'irrigation_timer',
      fieldId: 'F-001',
      assetId: 'AUTO-ASSET-1',
    });
    expect(refused.code).toBe('VALIDATION_ERROR');
    expect(refused.data?.['linkedId']).toBe('F-999');
    // A mismatched binding that already exists in state produces a Night advisory.
    const legacy = {
      ...state,
      automation: {
        rules: [
          {
            id: 'AUTO-irrigation_timer',
            kind: 'irrigation_timer' as const,
            fieldId: 'F-001',
            assetId: 'AUTO-ASSET-1',
            enabled: true,
            createdYearIndex: state.clock.yearIndex,
            createdDay: state.clock.day,
          },
        ],
      },
    };
    const night = runNightAutomations(legacy, {
      ...legacy.clock,
      phase: 'night',
    });
    expect(
      night.executions.some((entry) => entry.reason === 'controller_unbound'),
    ).toBe(true);
    expect(
      night.state.notices.some(
        (notice) => notice.code === 'AUTOMATION_RULE_ADVISORY',
      ),
    ).toBe(true);
  });

  test('IC-05 get_automation_status reports the last Night execution', async () => {
    const base = baseState();
    const state = withController(
      {
        ...base,
        fields: base.fields.map((field) => ({
          ...field,
          pivotUniformityPct: 80,
        })),
      },
      { linkedId: 'F-001' },
    );
    const bound = {
      ...state,
      automation: {
        rules: [
          {
            id: 'AUTO-irrigation_timer',
            kind: 'irrigation_timer' as const,
            fieldId: 'F-001',
            assetId: 'AUTO-ASSET-1',
            enabled: true,
            createdYearIndex: state.clock.yearIndex,
            createdDay: state.clock.day,
          },
        ],
      },
    };
    const night = runNightAutomations(bound, {
      ...bound.clock,
      phase: 'night',
    });
    const session = await sessionFor(night.state);
    const status = await toolCall(session, 'get_automation_status', {});
    const lastNight = status.data?.['lastNight'] as
      | { executions?: readonly { reason?: string }[] }
      | null
      | undefined;
    expect(
      lastNight?.executions?.some((row) =>
        row.reason?.startsWith('asset_executed'),
      ),
    ).toBe(true);
  });

  test('IC-06 automation tools fail at the boundary for missing required args', async () => {
    const session = await sessionFor(baseState());
    for (const tool of [
      'buy_automation',
      'service_automation',
      'sell_automation',
    ]) {
      const result = await toolCall(session, tool, {});
      expect(result.code).toBe('VALIDATION_ERROR');
    }
  });

  test('IC-07 power-unavailable execution and notice carry an enabling tool', () => {
    const base = baseState();
    const state = withController(
      {
        ...base,
        fields: base.fields.map((field) => ({
          ...field,
          soil: { ...field.soil, waterMm: field.soil.wiltingPointMm },
        })),
      },
      { linkedId: 'F-001' },
    );
    const withOutage = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        power: {
          gridUp: false,
          generatorKw: 0,
          generatorFuelL: 0,
          autoTransfer: false,
          outageDaysRemaining: 3,
        },
      },
      automation: {
        rules: [
          {
            id: 'AUTO-irrigation_timer',
            kind: 'irrigation_timer' as const,
            fieldId: 'F-001',
            assetId: 'AUTO-ASSET-1',
            enabled: true,
            triggerPct: 100,
            createdYearIndex: state.clock.yearIndex,
            createdDay: state.clock.day,
          },
        ],
      },
    };
    const night = runNightAutomations(withOutage, {
      ...withOutage.clock,
      phase: 'night',
    });
    const row = night.executions.find(
      (entry) => entry.reason === 'power_unavailable',
    );
    expect(row?.enablingTool).toBe('buy_automation');
    const notice = night.state.notices.find(
      (item) => item.code === 'IRRIGATION_POWER_UNAVAILABLE',
    );
    expect(notice?.enablingTool).toBe('buy_automation');
  });

  test('IC-09/IC-10/IC-11 status publishes economics, water path and power billing', async () => {
    const state = withController(irrigatedState(), { linkedId: 'F-001' });
    const session = await sessionFor(state);
    const status = await toolCall(session, 'get_automation_status', {});
    const economics = status.data?.['economics'] as
      | {
          annualCashUpkeepCents?: number;
          cashCreditForSavedHoursCents?: number;
        }
      | undefined;
    expect(economics?.cashCreditForSavedHoursCents).toBe(0);
    expect(economics?.annualCashUpkeepCents).toBeGreaterThan(0);
    const water = status.data?.['waterDelivery'] as
      | { controllerRequiredForWaterOrder?: boolean; enablingTool?: string }
      | undefined;
    expect(water?.controllerRequiredForWaterOrder).toBe(false);
    expect(water?.enablingTool).toBe('buy_machine');
    const billing = status.data?.['powerBilling'] as
      | { billedOnGrid?: boolean }
      | undefined;
    expect(billing?.billedOnGrid).toBe(false);
    // Pure-arithmetic authority for the upkeep readout.
    const profile = AUTOMATION_ASSET_PROFILES.irrigation_controller;
    expect(profile.annualMaintenanceCents + 0.25 * 1800 * 365).toBe(254_250);
    const bare = withController(baseState());
    const bareEcon = automationEconomicsForState(bare);
    expect(bareEcon.annualCashUpkeepCents).toBe(profile.annualMaintenanceCents);
  });

  test('IC-12 a worn-out asset can be disposed of at zero proceeds', async () => {
    const state = withController(irrigatedState(), { conditionPct: 0 });
    const postingsBefore = state.ledger.postings.length;
    const result = sellAutomationAsset(state, 'AUTO-ASSET-1', state.clock);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.costCents).toBe(0);
    expect(result.state.ledger.postings.length).toBe(postingsBefore);
    expect(
      result.state.extendedSystems?.automationAssets?.assets ?? [],
    ).toHaveLength(0);
    // A full-condition sale still credits once, condition-scaled.
    const full = withController(irrigatedState());
    const sold = sellAutomationAsset(full, 'AUTO-ASSET-1', full.clock);
    expect(sold.ok).toBe(true);
    if (sold.ok) expect(sold.costCents).toBe(1_200_000);
  });

  test('IC-13 buy_automation discloses the prorated first-year maintenance', async () => {
    const midYear = {
      ...irrigatedState(),
      clock: { ...baseState().clock, day: 200 },
    };
    const expected = Math.round(
      (AUTOMATION_ASSET_PROFILES.irrigation_controller.annualMaintenanceCents *
        (365 - 200)) /
        365,
    );
    expect(firstYearMaintenanceCents('irrigation_controller', 200)).toBe(
      expected,
    );
    const session = await sessionFor(irrigatedState());
    const ok = await toolCall(session, 'buy_automation', {
      assetKind: 'irrigation_controller',
    });
    expect(ok.code).toBe('OK');
    expect(ok.data?.['firstYearMaintenanceCents']).toBe(90_000);
    // And the Night charge matches the disclosed first-year figure exactly.
    const bought = buyAutomationAsset(
      midYear,
      'irrigation_controller',
      undefined,
      midYear.clock,
    );
    expect(bought.ok).toBe(true);
    if (!bought.ok) return;
    const charged = chargeAutomationAnnualMaintenance(bought.state, {
      ...midYear.clock,
      phase: 'night',
    });
    const utilities = charged.ledger.postings
      .filter((posting) =>
        posting.memo.includes('Automation annual maintenance'),
      )
      .reduce(
        (sum, posting) =>
          sum +
          posting.entries
            .filter(
              (entry) =>
                entry.accountId === 'utilities' && entry.direction === 'debit',
            )
            .reduce((total, entry) => total + entry.amountCents, 0),
        0,
      );
    expect(utilities).toBe(expected);
  });

  test('IC-14 the controller has a uniformity benefit the service cannot supply', () => {
    expect(PIVOT_MAINTAINED_UNIFORMITY_PCT).toBe(85);
    expect(pivotUniformityFactor(85).factor).toBe(1);
    expect(pivotUniformityFactor(100).factor).toBeGreaterThan(1);
    const base = baseState();
    const fieldId = base.fields[0]!.id;
    const nearBand = {
      ...base,
      fields: base.fields.map((field) =>
        field.id === fieldId
          ? { ...field, pivotUniformityPct: PIVOT_MAINTAINED_UNIFORMITY_PCT }
          : field,
      ),
    };
    const cashBefore = nearBand.finance.cashCents;
    const serviced = servicePivot(nearBand, fieldId, nearBand.clock);
    expect(serviced.ok).toBe(false);
    if (!serviced.ok) expect(serviced.code).toBe('ALREADY_CONTAINED');
    expect(nearBand.finance.cashCents).toBe(cashBefore);
    // From a clogged pivot the service climbs toward the band at a price.
    const clogged = {
      ...nearBand,
      fields: nearBand.fields.map((field) =>
        field.id === fieldId ? { ...field, pivotUniformityPct: 60 } : field,
      ),
    };
    const first = servicePivot(clogged, fieldId, clogged.clock);
    expect(first.ok).toBe(true);
    if (first.ok) {
      expect(first.state.fields[0]?.pivotUniformityPct).toBe(68);
      expect(first.state.finance.cashCents).toBe(
        clogged.finance.cashCents - PIVOT_SERVICE_COST_CENTS,
      );
    }
  });
});
