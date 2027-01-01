/** Costed automation: scale gate, capital cost, rule execution and power dependency. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { runNightAutomations } from '../../../src/farmbench/engine/automation.ts';
import {
  AUTOMATION_ASSET_PROFILES,
  buyAutomationAsset,
  scaleFor,
  serviceAutomationAsset,
} from '../../../src/farmbench/engine/automation-assets.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { reportGridOutage } from '../../../src/farmbench/engine/power-system.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();

/** Rich state with capital and a large herd. */
function wealthy(size = 80) {
  const base = buildStartingState(catalog);
  return {
    ...base,
    finance: { ...base.finance, cashCents: 100_000_000 },
    livestock: base.livestock.map((herd, index) =>
      index === 0 ? { ...herd, head: size } : herd,
    ),
  };
}

// @lat: [[unit-engine#Engine unit tests#costed automation]]
describe('costed automation', () => {
  test('automation is scale-gated and posts capital to the ledger', () => {
    const small = buildStartingState(catalog);
    const tiny = {
      ...small,
      livestock: small.livestock.map((herd) => ({ ...herd, head: 10 })),
    };
    const cash = {
      ...tiny,
      finance: { ...tiny.finance, cashCents: 100_000_000 },
    };
    expect(
      buyAutomationAsset(cash, 'robotic_milker', undefined, small.clock).ok,
    ).toBe(false);
    const rich = wealthy();
    expect(scaleFor(rich, 'head')).toBeGreaterThanOrEqual(60);
    const bought = buyAutomationAsset(
      rich,
      'auto_feeder',
      rich.livestock[0]?.id,
      rich.clock,
    );
    expect(bought.ok).toBe(true);
    if (!bought.ok) throw new TypeError('purchase failed');
    expect(bought.costCents).toBe(
      AUTOMATION_ASSET_PROFILES.auto_feeder.capitalCents,
    );
    const asset = bought.state.extendedSystems?.automationAssets?.assets?.[0];
    expect(asset?.kind).toBe('auto_feeder');
    expect(bought.state.finance.cashCents).toBeLessThan(rich.finance.cashCents);
    const serviced = serviceAutomationAsset(
      bought.state,
      asset?.id ?? '',
      rich.clock,
    );
    expect(serviced).toEqual({ ok: false, code: 'NO_REPAIR_NEEDED' });
  });

  test('a capital asset enables a rule that otherwise records no_execution_seam', () => {
    const base = wealthy();
    const night = { ...base.clock, phase: 'night' as const };
    const withRule = {
      ...base,
      clock: night,
      automation: {
        rules: [
          {
            id: 'AUTO-1',
            kind: 'auto_feeder' as const,
            enabled: true,
            createdYearIndex: 0,
            createdDay: 1,
          },
        ],
      },
    };
    const withoutAsset = runNightAutomations(
      withRule,
      night,
      'automation-test',
    );
    expect(withoutAsset.executions[0]?.reason).toBe('no_execution_seam');
    const bought = buyAutomationAsset(
      withRule,
      'auto_feeder',
      base.livestock[0]?.id,
      night,
    );
    expect(bought.ok).toBe(true);
    if (!bought.ok) throw new TypeError('purchase failed');
    const withAsset = runNightAutomations(
      bought.state,
      night,
      'automation-test',
    );
    expect(withAsset.executions[0]?.applied).toBe(true);
    expect(withAsset.executions[0]?.reason).toContain('asset_executed');
    expect(withAsset.executions[0]?.reason).toContain('hands_required');
  });

  test('an outage stops automation unless a generator carries the load', () => {
    const base = wealthy();
    const night = { ...base.clock, phase: 'night' as const };
    const bought = buyAutomationAsset(
      base,
      'auto_feeder',
      base.livestock[0]?.id,
      night,
    );
    expect(bought.ok).toBe(true);
    if (!bought.ok) throw new TypeError('purchase failed');
    const outage = reportGridOutage(bought.state, 3);
    expect(outage.ok).toBe(true);
    if (!outage.ok) throw new TypeError('outage failed');
    const withRule = {
      ...outage.state,
      clock: night,
      automation: {
        rules: [
          {
            id: 'AUTO-2',
            kind: 'auto_feeder' as const,
            enabled: true,
            createdYearIndex: 0,
            createdDay: 1,
          },
        ],
      },
    };
    const stopped = runNightAutomations(withRule, night, 'automation-outage');
    expect(stopped.executions[0]?.reason).toBe('power_unavailable');
    const generator = buyAutomationAsset(
      withRule,
      'generator_auto_transfer',
      undefined,
      night,
    );
    expect(generator.ok).toBe(true);
    if (!generator.ok) throw new TypeError('generator failed');
    const resumed = runNightAutomations(
      generator.state,
      night,
      'automation-outage',
    );
    expect(resumed.executions[0]?.applied).toBe(true);
  });

  test('automation wears down and servicing restores it', () => {
    const base = wealthy();
    const night = { ...base.clock, phase: 'night' as const };
    const bought = buyAutomationAsset(
      base,
      'auto_feeder',
      base.livestock[0]?.id,
      night,
    );
    expect(bought.ok).toBe(true);
    if (!bought.ok) throw new TypeError('purchase failed');
    const assetId =
      bought.state.extendedSystems?.automationAssets?.assets[0]?.id ?? '';
    const withRule = {
      ...bought.state,
      clock: night,
      automation: {
        rules: [
          {
            id: 'AUTO-WEAR',
            kind: 'auto_feeder' as const,
            enabled: true,
            createdYearIndex: 0,
            createdDay: 1,
          },
        ],
      },
    };
    const once = runNightAutomations(withRule, night, 'automation-wear');
    expect(
      once.state.extendedSystems?.automationAssets?.assets[0]?.conditionPct,
    ).toBeCloseTo(100 - 100 / 365, 6);
    const serviced = serviceAutomationAsset(once.state, assetId, night);
    expect(serviced.ok).toBe(true);
    if (!serviced.ok) throw new TypeError('service failed');
    expect(
      serviced.state.extendedSystems?.automationAssets?.assets[0]?.conditionPct,
    ).toBe(100);
  });

  test('automation tools are reachable through the dispatcher', async () => {
    const run = await createRun({ seed: 'automation-tools' });
    const session = createSession(run);
    const refused = await invokeTool(session, 'buy_automation', {
      assetKind: 'robotic_milker',
    });
    expect(['SCALE_NOT_MET', 'INSUFFICIENT_FUNDS']).toContain(refused.code);
    const status = await invokeTool(session, 'get_automation_status', {});
    expect(status.code).toBe('OK');
    const power = await invokeTool(session, 'get_power_status', {});
    expect(power.code).toBe('OK');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(buyAutomationAsset).not.toBeAny();
expectTypeOf(runNightAutomations).not.toBeAny();
