/** Acceptance tests for automation rule authority, scale, labour, billing and status fixes. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { runNightAutomations } from '../../src/farmbench/engine/automation.ts';
import {
  AUTOMATION_ASSET_PROFILES,
  AUTOMATION_POWER_KW,
  AUTOMATION_SERVICE_DUE_CONDITION_PCT,
  automationLabourHoursForState,
  buyAutomationAsset,
  chargeAutomationAnnualMaintenance,
  scaleForAsset,
} from '../../src/farmbench/engine/automation-assets.ts';
import type { SimClock } from '../../src/farmbench/engine/clock.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../src/farmbench/engine/ledger.ts';
import {
  creditPowerExportMeter,
  installedAutomationLoadKw,
  lowGeneratorReserveAlert,
  powerExportQuoteCents,
} from '../../src/farmbench/engine/power-system.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import {
  AUTOMATION_RULE_KINDS,
  type AutomationRuleState,
} from '../../src/farmbench/engine/state/advanced-systems-state.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();

/** Funded state with the opening layer herd replaced by a chosen enterprise. */
function fundedState(
  options: {
    readonly head?: number;
    readonly speciesId?: 'dairy_cow' | 'layer' | 'beef_cow';
    readonly clock?: Partial<SimClock>;
  } = {},
): FarmState {
  const base = buildStartingState(catalog);
  const extra = 500_000_000;
  const ledger = postLedgerEntry(base.ledger, base.clock, 'test funding', [
    { accountId: 'cash', direction: 'debit', amountCents: extra },
    { accountId: 'owner_equity', direction: 'credit', amountCents: extra },
  ]);
  return {
    ...base,
    ledger,
    clock: { ...base.clock, ...(options.clock ?? {}) },
    finance: {
      ...base.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
    livestock: base.livestock.map((herd) => ({
      ...herd,
      head: options.head ?? 80,
      ...(options.speciesId === undefined
        ? {}
        : { speciesId: options.speciesId }),
    })),
  };
}

/** Installs one asset directly for Night-loop tests. */
function withAsset(
  state: FarmState,
  kind: keyof typeof AUTOMATION_ASSET_PROFILES,
  overrides: Record<string, unknown> = {},
): FarmState {
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      automationAssets: {
        assets: [
          {
            id: 'AUTO-TEST',
            kind,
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

/** Tool results with loosely typed data for boundary assertions. */
interface LooseToolResult {
  readonly code: string;
  readonly data?: Record<string, unknown>;
}

/** Wraps invokeTool so result data can be indexed by key. */
async function toolCall(
  session: unknown,
  name: string,
  args?: unknown,
): Promise<LooseToolResult> {
  const result = await invokeTool(session as never, name, args as never);
  return result as unknown as LooseToolResult;
}

// @lat: [[tests/unit#Automation and energy readiness fixes]]
describe('automation fixes: rule authority and enterprise scope', () => {
  test('F2 set_milking is a schedulable rule kind accepted by set_automation', async () => {
    expect(AUTOMATION_RULE_KINDS).toContain('set_milking');
    const base = fundedState({ speciesId: 'dairy_cow' });
    const bought = buyAutomationAsset(
      base,
      'robotic_milker',
      undefined,
      base.clock,
    );
    expect(bought.ok).toBe(true);
    if (!bought.ok) return;
    const run = await createRunState(bought.state);
    const session = createSession(run);
    const set = await toolCall(session, 'set_automation', {
      ruleType: 'set_milking',
      assetId: bought.state.extendedSystems?.automationAssets?.assets[0]?.id,
    });
    expect(set.code).toBe('OK');
    expect(session.run.state.automation?.rules[0]?.kind).toBe('set_milking');
    const night = runNightAutomations(session.run.state, {
      ...base.clock,
      phase: 'night',
    });
    expect(
      night.executions.some((entry) =>
        entry.reason.startsWith('asset_executed'),
      ),
    ).toBe(true);
  });

  test('F3 an enabled asset-bound rule runs once; no rule leaves the asset idle', () => {
    const base = fundedState({ speciesId: 'dairy_cow', head: 30 });
    const night = { ...base.clock, phase: 'night' as const };
    const staged = withAsset(base, 'robotic_milker');
    const livestock = staged.livestock.map((herd) => ({
      ...herd,
      missedMilkings: 3,
    }));
    const idle = runNightAutomations({ ...staged, livestock }, night);
    expect(
      idle.executions.some((entry) => entry.reason === 'no_enabled_rule'),
    ).toBe(true);
    expect(idle.state.livestock[0]?.missedMilkings).toBe(3);
    const rule: AutomationRuleState = {
      id: 'RULE-MILK',
      kind: 'set_milking',
      enabled: true,
      assetId: 'AUTO-TEST',
      createdYearIndex: base.clock.yearIndex,
      createdDay: base.clock.day,
    };
    const bound = runNightAutomations(
      { ...staged, livestock, automation: { rules: [rule] } },
      night,
    );
    expect(bound.state.livestock[0]?.missedMilkings).toBe(0);
    expect(
      bound.executions.filter((entry) =>
        entry.reason.startsWith('asset_executed'),
      ).length,
    ).toBe(1);
    const disabled = runNightAutomations(
      {
        ...staged,
        livestock,
        automation: { rules: [{ ...rule, enabled: false }] },
      },
      night,
    );
    expect(disabled.state.livestock[0]?.missedMilkings).toBe(3);
  });

  test('F7 scale gate counts only the enterprise the asset serves', () => {
    const dairy = fundedState({ head: 40, speciesId: 'dairy_cow' });
    expect(
      buyAutomationAsset(dairy, 'robotic_milker', undefined, dairy.clock).ok,
    ).toBe(true);
    const beef = fundedState({ head: 100, speciesId: 'beef_cow' });
    expect(
      buyAutomationAsset(beef, 'robotic_milker', undefined, beef.clock),
    ).toEqual({ ok: false, code: 'SCALE_NOT_MET' });
    expect(scaleForAsset(beef, 'robotic_milker')).toBe(0);
    const layers = fundedState({ head: 200, speciesId: 'layer' });
    expect(
      buyAutomationAsset(layers, 'egg_collector', undefined, layers.clock).ok,
    ).toBe(true);
    const dryland = {
      ...fundedState(),
      fields: buildStartingState(catalog).fields.map((field) => {
        const { pivotUniformityPct: _uniformity, ...withoutPivot } = field;
        return { ...withoutPivot, acres: 100 };
      }),
    };
    expect(
      buyAutomationAsset(
        dryland,
        'irrigation_controller',
        undefined,
        dryland.clock,
      ),
    ).toEqual({ ok: false, code: 'SCALE_NOT_MET' });
    const pivots = {
      ...dryland,
      fields: dryland.fields.map((field) => ({
        ...field,
        pivotUniformityPct: 90,
      })),
    };
    expect(
      buyAutomationAsset(
        pivots,
        'irrigation_controller',
        undefined,
        pivots.clock,
      ).ok,
    ).toBe(true);
  });

  test('F8 a duplicate purchase is refused before cash moves', async () => {
    const base = fundedState({ speciesId: 'dairy_cow' });
    const first = buyAutomationAsset(
      base,
      'robotic_milker',
      undefined,
      base.clock,
    );
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    const second = buyAutomationAsset(
      first.state,
      'robotic_milker',
      undefined,
      base.clock,
    );
    expect(second).toEqual({ ok: false, code: 'ALREADY_INSTALLED' });
    expect(second.ok || false).toBe(false);
    const run = await createRunState(first.state);
    const session = createSession(run);
    const tool = await toolCall(session, 'buy_automation', {
      assetKind: 'robotic_milker',
    });
    expect(tool.code).toBe('PRECONDITION_FAILED');
    expect(tool.data?.['reason']).toBe('ALREADY_INSTALLED');
    expect(tool.data?.['enablingTool']).toBe('get_automation_status');
    // A cash refusal names the operating line, not a generic hint. Drain cash
    // through the ledger so the state stays invariant-consistent.
    const drainedLedger = postLedgerEntry(
      first.state.ledger,
      first.state.clock,
      'test drain cash',
      [
        {
          accountId: 'owner_equity',
          direction: 'debit',
          amountCents: first.state.finance.cashCents,
        },
        {
          accountId: 'cash',
          direction: 'credit',
          amountCents: first.state.finance.cashCents,
        },
      ],
    );
    const broke = await createRunState({
      ...first.state,
      ledger: drainedLedger,
      finance: {
        ...first.state.finance,
        cashCents: accountBalanceCents(drainedLedger, 'cash'),
      },
    });
    const brokeSession = createSession(broke);
    const noCash = await toolCall(brokeSession, 'buy_automation', {
      assetKind: 'auto_scraper',
    });
    expect(noCash.code).toBe('INSUFFICIENT_CASH');
    expect(noCash.data?.['enablingTool']).toBe('borrow_operating_line');
    expect(session.run.state.finance.cashCents).toBe(
      first.state.finance.cashCents,
    );
    const different = buyAutomationAsset(
      first.state,
      'auto_scraper',
      undefined,
      base.clock,
    );
    expect(different.ok).toBe(true);
  });
});

// @lat: [[tests/unit#Automation and energy readiness fixes#Automation Night billing and published seams]]
describe('automation fixes: billing and published seams', () => {
  test('F6 annual maintenance posts once at the year boundary with a dated stamp', () => {
    const base = fundedState({ clock: { day: 1 } });
    const staged = withAsset(base, 'auto_feeder');
    const first = chargeAutomationAnnualMaintenance(staged, {
      ...base.clock,
      phase: 'night',
    });
    const expected =
      AUTOMATION_ASSET_PROFILES.auto_feeder.annualMaintenanceCents;
    const postings = first.ledger.postings.filter((posting) =>
      posting.memo.includes('Automation annual maintenance'),
    );
    expect(postings).toHaveLength(1);
    expect(postings[0]?.entries).toHaveLength(2);
    expect(accountBalanceCents(first.ledger, 'utilities')).toBe(expected);
    expect(
      first.extendedSystems?.automationAssets?.assets[0]
        ?.lastMaintenanceYearIndex,
    ).toBe(base.clock.yearIndex);
    const second = chargeAutomationAnnualMaintenance(first, {
      ...base.clock,
      phase: 'night',
    });
    expect(second).toBe(first);
  });

  test('F1 published labour hours drive one Night upkeep charge', () => {
    const base = fundedState({ clock: { day: 10 } });
    const herdId = base.livestock[0]?.id;
    const staged = withAsset(base, 'auto_feeder', {
      linkedId: herdId,
    });
    const boundRule: AutomationRuleState = {
      id: 'RULE-FEED',
      kind: 'auto_feeder',
      ...(herdId === undefined ? {} : { herdId }),
      assetId: 'AUTO-TEST',
      enabled: true,
      createdYearIndex: base.clock.yearIndex,
      createdDay: base.clock.day,
    };
    const bound = { ...staged, automation: { rules: [boundRule] } };
    const labour = automationLabourHoursForState(bound);
    expect(labour.hoursSavedPerDay).toBe(
      AUTOMATION_ASSET_PROFILES.auto_feeder.hoursSavedPerDay,
    );
    expect(labour.netHoursSavedPerDay).toBe(1);
    const night = runNightAutomations(bound, {
      ...base.clock,
      phase: 'night',
    });
    expect(
      night.state.ledger.postings.some(
        (posting) => posting.memo === 'Automation labour upkeep',
      ),
    ).toBe(true);
    const empty = runNightAutomations(base, {
      ...base.clock,
      phase: 'night',
    });
    expect(
      empty.state.ledger.postings.some(
        (posting) => posting.memo === 'Automation labour upkeep',
      ),
    ).toBe(false);
  });

  test('F5 rated draw has a single profile-derived authority', () => {
    for (const kind of Object.keys(AUTOMATION_ASSET_PROFILES) as Array<
      keyof typeof AUTOMATION_ASSET_PROFILES
    >) {
      expect(AUTOMATION_POWER_KW[kind]).toBe(
        AUTOMATION_ASSET_PROFILES[kind].powerKw,
      );
    }
    const staged = withAsset(fundedState(), 'auto_feeder');
    expect(installedAutomationLoadKw(staged)).toBe(
      AUTOMATION_ASSET_PROFILES.auto_feeder.powerKw,
    );
    expect(installedAutomationLoadKw(fundedState())).toBe(0);
    expect(
      creditPowerExportMeter(fundedState(), 10).extendedSystems?.power
        ?.exportMeterKwh,
    ).toBe(10);
    expect(powerExportQuoteCents(fundedState()).creditCents).toBe(0);
  });

  test('F4 condition and generator reserve alerts publish their enabling tools', async () => {
    const base = fundedState({ clock: { day: 10 } });
    const worn = withAsset(base, 'auto_feeder', {
      conditionPct: AUTOMATION_SERVICE_DUE_CONDITION_PCT,
    });
    const run = await createRunState(worn);
    const session = createSession(run);
    const status = await toolCall(session, 'get_automation_status', {});
    expect(status.code).toBe('OK');
    const alerts = status.data?.['conditionAlerts'] as
      | readonly { readonly enablingTool?: string }[]
      | undefined;
    expect(alerts?.[0]?.enablingTool).toBe('service_automation');
    const powered = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        power: {
          gridUp: true,
          generatorKw: 20,
          generatorFuelL: 1,
          autoTransfer: true,
          outageDaysRemaining: 0,
        },
      },
    };
    expect(lowGeneratorReserveAlert(powered)?.enablingTool).toBe(
      'refuel_generator',
    );
    const powerRun = await createRunState(powered);
    const powerSession = createSession(powerRun);
    const powerStatus = await toolCall(powerSession, 'get_power_status', {});
    expect(
      (
        powerStatus.data?.['lowReserveAlert'] as {
          enablingTool?: string;
        } | null
      )?.enablingTool,
    ).toBe('refuel_generator');
  });
});

/** Creates a run whose state is the supplied state. */
async function createRunState(state: FarmState) {
  const { createRun } = await import('../../src/farmbench/engine/facade.ts');
  const run = await createRun({ seed: 'automation-fixes' });
  return { ...run, state };
}
