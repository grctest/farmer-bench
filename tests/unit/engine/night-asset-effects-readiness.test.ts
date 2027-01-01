/** Regression tests for the night-asset-effects readiness audit findings. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { runNightAutomations } from '../../../src/farmbench/engine/automation.ts';
import {
  AUTOMATION_ASSET_KINDS,
  AUTOMATION_ASSET_PROFILES,
  AUTOMATION_CONDITION_WEAR_PER_NIGHT,
  useAutomationAsset,
} from '../../../src/farmbench/engine/automation-assets.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { reportGridOutage } from '../../../src/farmbench/engine/power-system.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();

async function sessionFor(state: FarmState) {
  const run = await createRun({ seed: 'night-asset-effects-readiness' });
  return createSession({ ...run, state });
}

const base = buildStartingState(catalog);

function stateWithFeeder(): FarmState {
  return {
    ...base,
    automation: {
      rules: [
        {
          id: 'R-feed',
          kind: 'auto_feeder',
          herdId: 'H-001',
          assetId: 'AUTO-ASSET-1',
          enabled: true,
          createdYearIndex: 0,
          createdDay: 1,
        },
      ],
    },
    extendedSystems: {
      ...base.extendedSystems,
      automationAssets: {
        assets: [
          {
            id: 'AUTO-ASSET-1',
            kind: 'auto_feeder',
            linkedId: 'H-001',
            installedYearIndex: 0,
            installedDay: 1,
            conditionPct: 100,
          },
        ],
      },
    },
  };
}

describe('night asset effects readiness', () => {
  test('F5: every profile publishes its Night wear rate and use reads it', () => {
    for (const kind of AUTOMATION_ASSET_KINDS) {
      expect(AUTOMATION_ASSET_PROFILES[kind].wearPerNight).toBeCloseTo(
        AUTOMATION_CONDITION_WEAR_PER_NIGHT,
        10,
      );
    }
    const state = stateWithFeeder();
    const worn = useAutomationAsset(state, 'AUTO-ASSET-1');
    expect(worn?.asset.conditionPct).toBeCloseTo(
      100 - AUTOMATION_ASSET_PROFILES.auto_feeder.wearPerNight,
      10,
    );
  });

  test('F4: status publishes the Night log and the single wear delta', async () => {
    const night = runNightAutomations(stateWithFeeder(), {
      ...stateWithFeeder().clock,
      phase: 'night',
    });
    const session = await sessionFor(night.state);
    const status = await invokeTool(session, 'get_automation_status', {});
    expect(status.code).toBe('OK');
    const data = status.data as Record<string, unknown>;
    expect(data['lastNight']).not.toBeNull();
    const wears = data['nightWears'] as Array<{
      assetId: string;
      wearPct: number;
    }>;
    expect(wears).toHaveLength(1);
    expect(wears[0]?.assetId).toBe('AUTO-ASSET-1');
    expect(wears[0]?.wearPct).toBeCloseTo(
      AUTOMATION_ASSET_PROFILES.auto_feeder.wearPerNight,
      6,
    );
    const assets = data['assets'] as Array<Record<string, unknown>>;
    const feeder = assets.find((asset) => asset['id'] === 'AUTO-ASSET-1');
    expect(feeder?.['woreThisNight']).toBe(true);
    expect(feeder?.['conditionWearThisNightPct'] as number).toBeCloseTo(
      AUTOMATION_ASSET_PROFILES.auto_feeder.wearPerNight,
      6,
    );
  });

  test('F2: a default ruleId cannot silently overwrite a same-kind rule for another asset', async () => {
    const state: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        automationAssets: {
          assets: [
            {
              id: 'AUTO-SCRAPER',
              kind: 'auto_scraper',
              installedYearIndex: 0,
              installedDay: 1,
              conditionPct: 100,
            },
            {
              id: 'AUTO-EGG',
              kind: 'egg_collector',
              installedYearIndex: 0,
              installedDay: 1,
              conditionPct: 100,
            },
          ],
        },
      },
    };
    const session = await sessionFor(state);
    const first = await invokeTool(session, 'set_automation', {
      ruleType: 'overnight_work_continuation',
      assetId: 'AUTO-SCRAPER',
    });
    expect(first.code).toBe('OK');
    const second = await invokeTool(session, 'set_automation', {
      ruleType: 'overnight_work_continuation',
      assetId: 'AUTO-EGG',
    });
    expect(second.code).toBe('VALIDATION_ERROR');
    expect(
      (second.data as { conflictingRuleId?: string }).conflictingRuleId,
    ).toBe('AUTO-overnight_work_continuation');
    const rules = session.run.state.automation?.rules ?? [];
    expect(rules).toHaveLength(1);
    expect(rules[0]?.assetId).toBe('AUTO-SCRAPER');
  });

  test('F3: power status distinguishes an unmodelled seam from a live grid', async () => {
    const fresh = await sessionFor(base);
    const freshStatus = await invokeTool(fresh, 'get_power_status', {});
    expect(freshStatus.code).toBe('OK');
    const freshData = freshStatus.data as Record<string, unknown>;
    expect(freshData['seamPresent']).toBe(false);
    expect(freshData['assumedUp']).toBe(true);

    const outage = reportGridOutage(base, 2);
    if (!outage.ok) throw new Error(outage.code);
    const modelled = await sessionFor(outage.state);
    const modelledStatus = await invokeTool(modelled, 'get_power_status', {});
    expect(modelledStatus.code).toBe('OK');
    const modelledData = modelledStatus.data as Record<string, unknown>;
    expect(modelledData['seamPresent']).toBe(true);
    expect(modelledData['assumedUp']).toBe(false);
    expect(modelledData['available']).toBe(false);
  });

  test('F7: an outage refusal is logged once per asset, not twice', () => {
    const state = stateWithFeeder();
    const outage = reportGridOutage(state, 2);
    if (!outage.ok) throw new Error(outage.code);
    const night = runNightAutomations(outage.state, {
      ...outage.state.clock,
      phase: 'night',
    });
    const powerRows = night.executions.filter(
      (entry) => entry.reason === 'power_unavailable',
    );
    expect(powerRows).toHaveLength(1);
    expect(powerRows[0]?.ruleId).toBe('R-feed');
    expect(powerRows[0]?.assetId).toBe('AUTO-ASSET-1');
    expect(
      night.executions.some((entry) => entry.ruleId.startsWith('asset:')),
    ).toBe(false);
  });

  test('F7: a worn-out asset refusal is logged once, not as no_execution_seam plus no_enabled_rule', () => {
    const worn: FarmState = {
      ...stateWithFeeder(),
      extendedSystems: {
        ...stateWithFeeder().extendedSystems,
        automationAssets: {
          assets: [
            {
              id: 'AUTO-ASSET-1',
              kind: 'auto_feeder',
              linkedId: 'H-001',
              installedYearIndex: 0,
              installedDay: 1,
              conditionPct: 0,
            },
          ],
        },
      },
    };
    const night = runNightAutomations(worn, {
      ...worn.clock,
      phase: 'night',
    });
    expect(
      night.executions.filter((entry) => entry.reason === 'no_execution_seam'),
    ).toHaveLength(1);
    expect(
      night.executions.some((entry) => entry.reason === 'no_enabled_rule'),
    ).toBe(false);
  });
});
