/** Regression tests for the generator_auto_transfer entity-readiness findings. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { runNightAutomations } from '../../../src/farmbench/engine/automation.ts';
import {
  AUTOMATION_ASSET_PROFILES,
  assetForRule,
  buyAutomationAsset,
  sellAutomationAsset,
} from '../../../src/farmbench/engine/automation-assets.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import {
  generatorReserveAlertNights,
  generatorReserveCapacityL,
  lowGeneratorReserveAlert,
  reportGridOutage,
} from '../../../src/farmbench/engine/power-system.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();

interface LooseToolResult {
  readonly state?: FarmState;
  readonly code: string;
  readonly data?: Record<string, unknown>;
}

async function toolCall(
  name: string,
  state: FarmState,
  args: unknown = {},
): Promise<LooseToolResult> {
  return (await toolCallWithState(name, state, args)).result;
}

async function toolCallWithState(
  name: string,
  state: FarmState,
  args: unknown = {},
): Promise<{
  readonly result: LooseToolResult;
  readonly state: FarmState;
}> {
  const run = await createRun({ seed: 'generator-auto-transfer' });
  const session = createSession({ ...run, state });
  const result = (await invokeTool(
    session,
    name,
    args as never,
  )) as unknown as LooseToolResult;
  return { result, state: session.run.state };
}

function night(clock: FarmState['clock']): FarmState['clock'] {
  return { ...clock, phase: 'night' };
}

function purchasedGenerator(): FarmState {
  const base = buildStartingState(catalog);
  const bought = buyAutomationAsset(
    base,
    'generator_auto_transfer',
    undefined,
    base.clock,
  );
  if (!bought.ok) throw new TypeError(bought.code);
  return bought.state;
}

function withSecurityRule(state: FarmState): FarmState {
  const assetId = state.extendedSystems?.automationAssets?.assets[0]?.id;
  if (assetId === undefined) throw new TypeError('missing generator asset');
  return {
    ...state,
    automation: {
      rules: [
        {
          id: 'RULE-GENERATOR-SECURITY',
          kind: 'security',
          assetId,
          enabled: true,
          createdYearIndex: state.clock.yearIndex,
          createdDay: state.clock.day,
        },
      ],
    },
  };
}

function withFeederRule(state: FarmState): FarmState {
  const assets = state.extendedSystems?.automationAssets?.assets ?? [];
  const generator = assets.find(
    (asset) => asset.kind === 'generator_auto_transfer',
  );
  const feeder = {
    id: 'AUTO-FEEDER-POWER',
    kind: 'auto_feeder' as const,
    installedYearIndex: state.clock.yearIndex,
    installedDay: state.clock.day,
    conditionPct: 100,
  };
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      automationAssets: {
        assets: [...(generator === undefined ? [] : [generator]), feeder],
      },
    },
    automation: {
      rules: [
        {
          id: 'RULE-FEEDER-POWER',
          kind: 'auto_feeder',
          assetId: feeder.id,
          enabled: true,
          createdYearIndex: state.clock.yearIndex,
          createdDay: state.clock.day,
        },
      ],
    },
  };
}

function withPower(
  state: FarmState,
  power: {
    readonly generatorKw: number;
    readonly generatorFuelL: number;
    readonly autoTransfer: boolean;
  },
  switchConditionPct: number,
): FarmState {
  const assets = (state.extendedSystems?.automationAssets?.assets ?? []).map(
    (asset) =>
      asset.kind === 'generator_auto_transfer'
        ? { ...asset, conditionPct: switchConditionPct }
        : asset,
  );
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      power: {
        gridUp: false,
        outageDaysRemaining: 1,
        ...power,
      },
      automationAssets: { assets },
    },
  };
}

// @lat: [[tests/unit#Automation and energy readiness fixes#Generator auto-transfer readiness]]
describe('generator_auto_transfer readiness', () => {
  test('F-01: a bound security rule wears the switch once per carried outage night', () => {
    const base = withSecurityRule(purchasedGenerator());
    const outage = reportGridOutage(base, 1);
    if (!outage.ok) throw new TypeError(outage.code);
    const result = runNightAutomations(outage.state, night(base.clock));
    const asset = result.state.extendedSystems?.automationAssets?.assets[0];
    expect(asset?.conditionPct).toBe(99);
    expect(result.state.extendedSystems?.power?.generatorFuelL).toBe(199);
    expect(result.executions[0]?.applied).toBe(true);
  });

  test('F-01: the switch still wears once without a rule and does not wear with the grid up', () => {
    const base = purchasedGenerator();
    const outage = reportGridOutage(base, 1);
    if (!outage.ok) throw new TypeError(outage.code);
    const unbound = runNightAutomations(outage.state, night(base.clock));
    expect(
      unbound.state.extendedSystems?.automationAssets?.assets[0]?.conditionPct,
    ).toBe(99);
    const gridUp = runNightAutomations(base, night(base.clock));
    expect(
      gridUp.state.extendedSystems?.automationAssets?.assets[0]?.conditionPct,
    ).toBe(100);
  });

  test('F-02: POWER_UNAVAILABLE names the actual blocker and recovery tool', () => {
    const base = withFeederRule(purchasedGenerator());
    const cases = [
      {
        expected: 'service_automation',
        state: withPower(
          base,
          { generatorKw: 20, generatorFuelL: 200, autoTransfer: true },
          0,
        ),
      },
      {
        expected: 'refuel_generator',
        state: withPower(
          base,
          { generatorKw: 20, generatorFuelL: 0, autoTransfer: true },
          100,
        ),
      },
      {
        expected: 'buy_automation',
        state: withPower(
          base,
          { generatorKw: 0, generatorFuelL: 0, autoTransfer: false },
          100,
        ),
      },
      {
        expected: 'buy_automation',
        state: withPower(
          base,
          { generatorKw: 2, generatorFuelL: 20, autoTransfer: true },
          100,
        ),
      },
    ];
    for (const entry of cases) {
      const result = runNightAutomations(entry.state, night(base.clock));
      const notice = result.state.notices.find(
        (candidate) => candidate.code === 'POWER_UNAVAILABLE',
      );
      expect(notice?.enablingTool).toBe(entry.expected);
    }
    const gridUp = runNightAutomations(
      {
        ...base,
        extendedSystems: {
          ...base.extendedSystems,
          power: {
            gridUp: true,
            generatorKw: 20,
            generatorFuelL: 200,
            autoTransfer: true,
            outageDaysRemaining: 0,
          },
        },
      },
      night(base.clock),
    );
    expect(
      gridUp.state.notices.some(
        (candidate) => candidate.code === 'POWER_UNAVAILABLE',
      ),
    ).toBe(false);
  });

  test('F-03: the low-reserve alert scales to the installed reserve and is exposed in status', async () => {
    const fresh = purchasedGenerator();
    expect(generatorReserveCapacityL(fresh)).toBe(
      AUTOMATION_ASSET_PROFILES.generator_auto_transfer.fuelReserveL,
    );
    expect(generatorReserveAlertNights(fresh)).toBe(20);
    expect(lowGeneratorReserveAlert(fresh)).toBeUndefined();

    const power = fresh.extendedSystems?.power;
    if (power === undefined) throw new TypeError('missing power seam');
    const atTenPercent: FarmState = {
      ...fresh,
      extendedSystems: {
        ...fresh.extendedSystems,
        power: { ...power, generatorFuelL: 20 },
      },
    };
    expect(lowGeneratorReserveAlert(atTenPercent)?.nightsRemaining).toBe(20);
    const status = await toolCall('get_power_status', atTenPercent);
    expect(status.data?.['reserveCapacityL']).toBe(200);
    expect(status.data?.['lowReserveNights']).toBe(20);
    expect(status.data?.['lowReserveThresholdL']).toBe(20);
    expect(
      (status.data?.['lowReserveAlert'] as { enablingTool?: string } | null)
        ?.enablingTool,
    ).toBe('refuel_generator');

    const full: FarmState = {
      ...fresh,
      extendedSystems: {
        ...fresh.extendedSystems,
        power: { ...power, generatorFuelL: 200 },
      },
    };
    expect(lowGeneratorReserveAlert(full)).toBeUndefined();
  });

  test('F-04: farm-wide generator ignores caller linkedId while scoped assets keep it', async () => {
    const base = buildStartingState(catalog);
    const fieldId = base.fields[0]?.id;
    if (fieldId === undefined) throw new TypeError('missing field');
    const bought = await toolCallWithState('buy_automation', base, {
      assetKind: 'generator_auto_transfer',
      linkedId: fieldId,
    });
    expect(bought.result.code).toBe('OK');
    const generatorState = bought.state;
    const generator =
      generatorState.extendedSystems?.automationAssets?.assets[0];
    expect(generator?.linkedId).toBeUndefined();
    const otherFieldId = base.fields[1]?.id ?? fieldId;
    const bound = assetForRule(
      {
        ...generatorState,
        automation: {
          rules: [
            {
              id: 'RULE-SECURITY-OTHER-FIELD',
              kind: 'security',
              fieldId: otherFieldId,
              enabled: true,
              createdYearIndex: base.clock.yearIndex,
              createdDay: base.clock.day,
            },
          ],
        },
      },
      'security',
      otherFieldId,
    );
    expect(bound?.id).toBe(generator?.id);

    const herd = base.livestock[0];
    if (herd !== undefined) {
      const feeder = await toolCallWithState('buy_automation', base, {
        assetKind: 'auto_feeder',
        linkedId: herd.id,
      });
      const feederAsset =
        feeder.state.extendedSystems?.automationAssets?.assets[0];
      expect(feederAsset?.linkedId).toBe(herd.id);
    }
  });

  test('F-05: resale retires the full equipment basis and books the disposal loss', () => {
    const base = buildStartingState(catalog);
    const equipmentBefore = accountBalanceCents(base.ledger, 'equipment');
    const bought = buyAutomationAsset(
      base,
      'generator_auto_transfer',
      undefined,
      base.clock,
    );
    if (!bought.ok) throw new TypeError(bought.code);
    const asset = bought.state.extendedSystems?.automationAssets?.assets[0];
    if (asset === undefined) throw new TypeError('missing asset');
    const halfWorn: FarmState = {
      ...bought.state,
      extendedSystems: {
        ...bought.state.extendedSystems,
        automationAssets: {
          assets: [{ ...asset, conditionPct: 50 }],
        },
      },
    };
    const sold = sellAutomationAsset(halfWorn, asset.id, base.clock);
    if (!sold.ok) throw new TypeError(sold.code);
    expect(accountBalanceCents(sold.state.ledger, 'equipment')).toBe(
      equipmentBefore,
    );
    expect(
      accountBalanceCents(sold.state.ledger, 'equipment_disposal_loss'),
    ).toBe(1_400_000);
    expect(sold.costCents).toBe(1_400_000);

    const soldFull = sellAutomationAsset(
      withCondition(bought.state, asset.id, 100),
      asset.id,
      base.clock,
    );
    if (!soldFull.ok) throw new TypeError(soldFull.code);
    expect(
      accountBalanceCents(soldFull.state.ledger, 'equipment_disposal_loss'),
    ).toBe(0);
    expect(
      sellAutomationAsset(
        withCondition(bought.state, asset.id, 0),
        asset.id,
        base.clock,
      ),
    ).toEqual({ ok: false, code: 'PRECONDITION_FAILED' });
  });

  test('F-06: get_power_status derives its top-level enabling tool from the live blocker', async () => {
    const base = withFeederRule(purchasedGenerator());
    const worn = await toolCall(
      'get_power_status',
      withPower(
        base,
        { generatorKw: 20, generatorFuelL: 200, autoTransfer: true },
        0,
      ),
    );
    expect(worn.data?.['enablingTool']).toBe('service_automation');
    const dry = await toolCall(
      'get_power_status',
      withPower(
        base,
        { generatorKw: 20, generatorFuelL: 0, autoTransfer: true },
        100,
      ),
    );
    expect(dry.data?.['enablingTool']).toBe('refuel_generator');
    const gridUp = await toolCall('get_power_status', {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        power: {
          gridUp: true,
          generatorKw: 20,
          generatorFuelL: 200,
          autoTransfer: true,
          outageDaysRemaining: 0,
        },
      },
    });
    expect(gridUp.data?.['enablingTool']).toBe('settle_power_export');
  });
});

function withCondition(
  state: FarmState,
  assetId: string,
  conditionPct: number,
): FarmState {
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      automationAssets: {
        assets: (state.extendedSystems?.automationAssets?.assets ?? []).map(
          (asset) =>
            asset.id === assetId ? { ...asset, conditionPct } : asset,
        ),
      },
    },
  };
}
