/** Regression tests for the security_camera entity-readiness findings (SC-M1..SC-M9). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { runNightAutomations } from '../../../src/farmbench/engine/automation.ts';
import {
  AUTOMATION_CONDITION_WEAR_PER_NIGHT,
  type AutomationAssetState,
  automationEconomicsForState,
  automationLabourHoursForState,
  installedSecurityCameras,
  sellAutomationAsset,
} from '../../../src/farmbench/engine/automation-assets.ts';
import {
  theftDeterrenceBreakdown,
  theftDeterrenceFactor,
} from '../../../src/farmbench/engine/farm-security.ts';
import { theftNight } from '../../../src/farmbench/engine/finance/transfers-night.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { AutomationRuleState } from '../../../src/farmbench/engine/state/advanced-systems-state.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  exportToolSchemas,
  findTool,
} from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationContext } from '../../../src/farmbench/tools/registry-types.ts';

const catalog = await loadCatalogBundle();
const SEED = 'security-camera';
const context: ToolInvocationContext = { catalog, seed: SEED };
const CAMERA_ID = 'AUTO-CAM-1';
const RULE_ID = 'RULE-SECURITY-1';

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
  };
}

function withCamera(state: FarmState, conditionPct = 100): FarmState {
  const asset: AutomationAssetState = {
    id: CAMERA_ID,
    kind: 'security_camera',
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

function withSecurityRule(
  state: FarmState,
  options: { readonly enabled?: boolean; readonly assetId?: string } = {},
): FarmState {
  const rule: AutomationRuleState = {
    id: RULE_ID,
    kind: 'security',
    enabled: options.enabled ?? true,
    assetId: options.assetId ?? CAMERA_ID,
    createdYearIndex: state.clock.yearIndex,
    createdDay: state.clock.day,
  };
  return { ...state, automation: { rules: [rule] } };
}

function withPowerOutage(state: FarmState): FarmState {
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      power: {
        gridUp: false,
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

function nightClock(state: FarmState, ticks: number) {
  return { ...state.clock, phase: 'night' as const, ticks };
}

describe('SC-M1 an unbound camera does not deter theft', () => {
  test('positive: a bound, powered camera cuts the theft factor to 0.25', () => {
    const state = withSecurityRule(withCamera(fundedState()));
    expect(installedSecurityCameras(state)).toBe(1);
    // 0.25 camera share times the 0.7 healthy perimeter-fence deterrence.
    expect(theftDeterrenceFactor(state)).toBe(0.175);
  });

  test('negative: an unbound, disabled-rule or unpowered camera earns no share', () => {
    const baseline = theftDeterrenceFactor(fundedState());
    const unbound = withCamera(fundedState());
    expect(installedSecurityCameras(unbound)).toBe(0);
    expect(theftDeterrenceFactor(unbound)).toBe(baseline);

    const disabled = withSecurityRule(withCamera(fundedState()), {
      enabled: false,
    });
    expect(installedSecurityCameras(disabled)).toBe(0);
    expect(theftDeterrenceFactor(disabled)).toBe(baseline);

    const unpowered = withSecurityRule(
      withPowerOutage(withCamera(fundedState())),
    );
    expect(installedSecurityCameras(unpowered)).toBe(0);
    expect(theftDeterrenceFactor(unpowered)).toBe(baseline);
  });
});

describe('SC-M2 the wear rate and the real annual service cost are published', () => {
  test('a bound camera lasts a full year per repair cycle and reports both costs', () => {
    expect(AUTOMATION_CONDITION_WEAR_PER_NIGHT * 365).toBeCloseTo(100, 10);
    const state = withSecurityRule(withCamera(fundedState()));
    const economics = automationEconomicsForState(state);
    expect(economics.conditionWearPerNight).toBeCloseTo(100 / 365, 10);
    expect(economics.nightsToFullWear).toBe(365);
    expect(economics.annualMaintenanceCents).toBe(30_000);
    expect(economics.annualWearRepairCents).toBe(30_000);
    expect(economics.annualServiceCostCents).toBe(60_000);
  });

  test('negative: an unbound camera does not add a wear repair cycle', () => {
    const state = withCamera(fundedState());
    expect(automationEconomicsForState(state).annualWearRepairCents).toBe(0);
  });
});

describe('SC-M3 camerasPowered reports power, not service', () => {
  test('positive: a worn-out powered camera reports camerasPowered true with zero deterrence', () => {
    const state = withSecurityRule(withCamera(fundedState(), 0));
    const result = invoke('get_automation_status', state, {});
    const security = result.data?.['security'] as
      | {
          camerasPowered?: boolean;
          servicedPoweredCameraCount?: number;
          cameraShare?: number;
        }
      | undefined;
    expect(security?.camerasPowered).toBe(true);
    expect(security?.servicedPoweredCameraCount).toBe(0);
    expect(security?.cameraShare).toBe(1);
  });

  test('negative: an unpowered camera reports camerasPowered false', () => {
    const state = withSecurityRule(withPowerOutage(withCamera(fundedState())));
    const result = invoke('get_automation_status', state, {});
    const security = result.data?.['security'] as
      | { camerasPowered?: boolean; servicedPoweredCameraCount?: number }
      | undefined;
    expect(security?.camerasPowered).toBe(false);
    expect(security?.servicedPoweredCameraCount).toBe(0);
  });
});

describe('SC-M4 get_security_status exposes siteId through the read schema', () => {
  test('the generated schema keeps siteId and a site-narrowed call returns that site', () => {
    const schema = exportToolSchemas().find(
      (entry) => entry.name === 'get_security_status',
    );
    if (schema === undefined) throw new Error('missing schema');
    const properties = (schema.inputSchema as Record<string, unknown>)[
      'properties'
    ] as Record<string, unknown>;
    expect(Object.keys(properties)).toContain('siteId');

    const base = fundedState(10);
    const state: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        security: {
          controls: [],
          alarms: [],
          patrols: {
            'site-a': { yearIndex: 0, day: 9 },
            'site-b': { yearIndex: 0, day: 1 },
          },
        },
      },
    };
    const fresh = invoke('get_security_status', state, { siteId: 'site-a' });
    const stale = invoke('get_security_status', state, { siteId: 'site-b' });
    expect(
      (fresh.data as { patrolDaysRemaining?: number }).patrolDaysRemaining,
    ).toBeGreaterThan(0);
    expect(
      (stale.data as { patrolDaysRemaining?: number }).patrolDaysRemaining,
    ).toBe(0);
  });
});

describe('SC-M5 resale retires the full equipment basis at any condition', () => {
  test('positive: a 50% camera sale clears equipment and books the disposal loss', () => {
    const base = fundedState();
    const equipmentBefore = accountBalanceCents(base.ledger, 'equipment');
    const bought = buyCamera(base);
    const boughtId =
      bought.extendedSystems?.automationAssets?.assets[0]?.id ?? '';
    const half: FarmState = {
      ...bought,
      extendedSystems: {
        ...bought.extendedSystems,
        automationAssets: {
          assets: (bought.extendedSystems?.automationAssets?.assets ?? []).map(
            (asset) => ({ ...asset, conditionPct: 50 }),
          ),
        },
      },
    };
    const sold = sellAutomationAsset(half, boughtId, half.clock);
    expect(sold.ok).toBe(true);
    if (!sold.ok) return;
    expect(accountBalanceCents(sold.state.ledger, 'equipment')).toBe(
      equipmentBefore,
    );
    expect(
      accountBalanceCents(sold.state.ledger, 'equipment_disposal_loss'),
    ).toBe(200_000);
  });

  test('negative: a worn-out (0%) sale is refused instead of stranding the equipment basis', () => {
    const bought = buyCamera(fundedState());
    const boughtId =
      bought.extendedSystems?.automationAssets?.assets[0]?.id ?? '';
    const worn: FarmState = {
      ...bought,
      extendedSystems: {
        ...bought.extendedSystems,
        automationAssets: {
          assets: (bought.extendedSystems?.automationAssets?.assets ?? []).map(
            (asset) => ({ ...asset, conditionPct: 0 }),
          ),
        },
      },
    };
    const sold = sellAutomationAsset(worn, boughtId, worn.clock);
    expect(sold).toEqual({ ok: false, code: 'PRECONDITION_FAILED' });
  });
});

function buyCamera(state: FarmState): FarmState {
  const result = invoke('buy_automation', state, {
    assetKind: 'security_camera',
  });
  if (result.code !== 'OK') throw new Error(`buy failed: ${result.code}`);
  return result.state;
}

describe('SC-M6 buy_automation echoes an ignored linkedId for farm-wide kinds', () => {
  test('positive: supplying linkedId on a camera purchase is disclosed', () => {
    const result = invoke('buy_automation', fundedState(), {
      assetKind: 'security_camera',
      linkedId: 'bogus-herd',
    });
    expect(result.code).toBe('OK');
    expect(result.data?.['ignoredArgs']).toEqual(['linkedId']);
    const asset = result.state.extendedSystems?.automationAssets?.assets[0];
    expect(asset?.linkedId).toBeUndefined();
  });

  test('negative: no ignoredArgs key is emitted when linkedId is absent', () => {
    const result = invoke('buy_automation', fundedState(), {
      assetKind: 'security_camera',
    });
    expect(result.code).toBe('OK');
    expect(result.data?.['ignoredArgs']).toBeUndefined();
  });
});

describe('SC-M7 a camera worn to 0% still deters on the Night it monitored', () => {
  test('positive: a condition-0.1 camera that ran that Night still cuts the theft loss', () => {
    const base = withSecurityRule(withCamera(fundedState(), 0.1));
    const clock = nightClock(base, 10);
    const night = runNightAutomations(base, clock);
    expect(
      night.state.extendedSystems?.automationAssets?.assets[0]?.conditionPct,
    ).toBe(0);
    const execution =
      night.state.extendedSystems?.lastAutomationNight?.executions.find(
        (entry) => entry.assetId === CAMERA_ID,
      );
    expect(execution?.applied).toBe(false);
    expect(execution?.monitored).toBe(true);
    expect(execution?.assetId).toBe(CAMERA_ID);

    const event = {
      id: 'EVT-THEFT-NIGHT',
      eventId: 'theft',
      name: 'Theft',
      day: clock.day,
      yearIndex: clock.yearIndex,
      phase: clock.phase,
      startTick: clock.ticks,
      expiresAtTick: clock.ticks + 1,
      severity: 'high' as const,
      affectedSystems: [],
    };
    const withEvent: FarmState = {
      ...night.state,
      events: [...night.state.events, event],
    };
    const settled = theftNight(withEvent, {
      clock,
      seed: SEED,
      inspectionProbability: 0,
    });
    const loss = withEvent.finance.cashCents - settled.finance.cashCents;
    // 2,000,000c published theft exposure × 0.5 magnitude band × 0.25 camera
    // share × 0.7 healthy perimeter-fence deterrence.
    expect(loss).toBe(175_000);
  });

  test('negative: the next Night with no rule binding earns no deterrence', () => {
    const worn = withCamera(fundedState(11), 0);
    expect(theftDeterrenceBreakdown(worn).cameraShare).toBe(1);
  });
});

describe('SC-M8 get_automation_status publishes lastNight', () => {
  test('a bound Night fills lastNight and the per-asset lastRun', () => {
    const base = withSecurityRule(withCamera(fundedState()));
    const clock = nightClock(base, 10);
    const night = runNightAutomations(base, clock);
    const result = invoke('get_automation_status', night.state, {});
    expect(result.data?.['lastNight']).not.toBeNull();
    const asset = (
      result.data?.['assets'] as
        | Array<{
            id?: string;
            lastRun?: { applied?: boolean; monitored?: boolean } | null;
          }>
        | undefined
    )?.find((entry) => entry.id === CAMERA_ID);
    expect(asset?.lastRun?.applied).toBe(false);
    expect(asset?.lastRun?.monitored).toBe(true);
  });
});

describe('SC-M9 a worn-out camera stops crediting hours saved', () => {
  test('positive: a serviced bound camera credits 0.1 h/day', () => {
    const state = withSecurityRule(withCamera(fundedState()));
    expect(automationLabourHoursForState(state).hoursSavedPerDay).toBe(0.1);
  });

  test('negative: worn-out and unbound cameras credit 0 h/day', () => {
    const worn = withSecurityRule(withCamera(fundedState(), 0));
    expect(automationLabourHoursForState(worn).hoursSavedPerDay).toBe(0);
    const unbound = withCamera(fundedState());
    expect(automationLabourHoursForState(unbound).hoursSavedPerDay).toBe(0);
  });
});
