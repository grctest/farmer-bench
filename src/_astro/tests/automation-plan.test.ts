import { describe, expect, test } from 'bun:test';
import {
  automationChoices,
  automationLogEntries,
  automationPlan,
  automationStatusSlice,
  backupAssets,
  powerSummary,
  ruleCatalogue,
  ruleEditPrefill,
  ruleSummary,
  serviceQueue,
} from '../src/game/automation-plan.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#automation-plan]]
const UNBOUND_RULE = 'No rule bound - nothing will run';

describe('automation plan', () => {
  test('keeps only automation, controller and transfer records', () => {
    const choices = automationChoices([
      {
        kind: 'auto-feeder',
        id: 'A-1',
        label: 'Feeder',
        fields: { status: 'on' },
      },
      { kind: 'ventilation-controller', id: 'A-2', fields: {} },
      { kind: 'security-camera', id: 'A-3' },
      { kind: 'generator-auto-transfer', id: 'A-4', fields: {} },
      { kind: 'tractor', id: 'M-1', fields: { condition: 80 } },
    ]);
    expect(choices.map((choice) => choice.id)).toEqual([
      'A-1',
      'A-2',
      'A-3',
      'A-4',
    ]);
    expect(choices[0]).toEqual({
      id: 'A-1',
      kind: 'auto-feeder',
      label: 'Feeder',
      fields: { status: 'on' },
    });
    expect(choices[2]?.fields).toEqual({});
  });

  test('renders only present fields and formats money and units', () => {
    const plan = automationPlan({
      id: 'A-1',
      kind: 'auto-feeder',
      fields: {
        status: 'running',
        rule: 'feed at dawn',
        target: '2 kg',
        powerKw: 1.5,
        upkeepCents: 1250,
        serviceDueDay: 12,
        condition: 74,
        backup: true,
      },
    });
    expect(plan.ruleBound).toBe(true);
    expect(plan.warnings).toEqual([]);
    expect(plan.lines).toEqual([
      { label: 'Status', value: 'running' },
      { label: 'Rule', value: 'feed at dawn' },
      { label: 'Target', value: '2 kg' },
      { label: 'Power kW', value: '1.5 kW' },
      { label: 'Upkeep', value: '$12.50' },
      { label: 'Service due', value: 'day 12' },
      { label: 'Condition', value: '74%' },
      { label: 'Backup', value: 'yes' },
    ]);
  });

  test('warns when no rule is bound or the rule is empty', () => {
    const missing = automationPlan({
      id: 'A-2',
      kind: 'auto-scraper',
      fields: { status: 'idle' },
    });
    expect(missing.ruleBound).toBe(false);
    expect(missing.warnings).toContain(UNBOUND_RULE);
    expect(missing.lines.map((line) => line.label)).toEqual(['Status']);

    const empty = automationPlan({
      id: 'A-3',
      kind: 'auto-scraper',
      fields: { rule: '   ' },
    });
    expect(empty.ruleBound).toBe(false);
    expect(empty.warnings).toContain(UNBOUND_RULE);
    expect(empty.lines).toEqual([]);

    expect(automationPlan(undefined)).toEqual({
      lines: [],
      warnings: [],
      ruleBound: false,
    });
  });

  test('sums power and fuel and estimates nights only with both inputs', () => {
    expect(powerSummary([{ powerKw: 5, fuelL: 90 }])).toEqual({
      kw: 5,
      fuelL: 90,
    });
    expect(powerSummary([{ fuelL: 90, fuelBurnLPerNight: 9 }])).toEqual({
      fuelL: 90,
      nightsLeft: 10,
    });
    expect(
      powerSummary([{ powerKw: 2 }, { powerKw: 3, fuel: 40, burnPerNight: 8 }]),
    ).toEqual({ kw: 5, fuelL: 40, nightsLeft: 5 });
    expect(powerSummary([{ name: 'Tractor' }])).toEqual({});
    expect(powerSummary([])).toEqual({});
  });

  test('queues service rows by days left with missing days last', () => {
    const rows = serviceQueue([
      {
        id: 'M-1',
        fields: {
          serviceDueDay: 20,
          daysLeft: 8,
          feeCents: 4500,
          resaleCents: 120000,
        },
      },
      {
        id: 'M-2',
        fields: { serviceDueDay: 11, daysLeft: 2, feeCents: 1500 },
      },
      { id: 'M-3', fields: { resaleCents: 30000 } },
      { id: 'M-4', fields: { condition: 50 } },
    ]);
    expect(rows.map((row) => row.id)).toEqual(['M-2', 'M-1', 'M-3']);
    expect(rows[0]).toEqual({
      id: 'M-2',
      serviceDueDay: 11,
      daysLeft: 2,
      feeCents: 1500,
    });
    expect(rows[1]?.resaleCents).toBe(120000);

    const tied = serviceQueue([
      { id: 'B', fields: { daysLeft: 3, serviceDueDay: 9 } },
      { id: 'A', fields: { daysLeft: 3, serviceDueDay: 8 } },
    ]);
    expect(tied.map((row) => row.id)).toEqual(['A', 'B']);
  });

  test('lists ids with a true backup or standby field', () => {
    expect(
      backupAssets([
        { id: 'G-1', fields: { backup: true } },
        { id: 'G-2', fields: { standby: 'yes' } },
        { id: 'G-3', fields: { backup: false } },
        { id: 'G-4', fields: { condition: 80 } },
      ]),
    ).toEqual(['G-1', 'G-2']);
  });
});

describe('nightly automation log', () => {
  test('labels delivered, no-op and power notices without rewording them', () => {
    const entries = automationLogEntries([
      {
        id: 'N-1',
        day: 12,
        code: 'AUTOMATION_FEED_DELIVERED',
        message: 'Automatic feeder delivered 480 kg across 1 herd(s)',
      },
      {
        id: 'N-2',
        day: 12,
        code: 'AUTOMATION_NO_FEED',
        message: 'Automatic feeder found no feed inventory',
        enablingTool: 'order_input',
      },
      {
        id: 'N-3',
        day: 11,
        code: 'POWER_UNAVAILABLE',
        message: 'Asset AUTO-1 (auto_feeder) had no usable power',
        enablingTool: 'refuel_generator',
      },
    ]);
    expect(entries.map((entry) => entry.outcome)).toEqual([
      'delivered',
      'no-op',
      'power',
    ]);
    expect(entries.map((entry) => entry.outcomeLabel)).toEqual([
      'Delivered',
      'No-op',
      'No power',
    ]);
    expect(entries[1]?.message).toBe(
      'Automatic feeder found no feed inventory',
    );
    expect(entries[1]?.enablingTool).toBe('order_input');
    expect(entries[0]?.enablingTool).toBeUndefined();
  });

  test('ignores unrelated notices and notices without a day', () => {
    expect(
      automationLogEntries([
        { id: 'N-1', day: 4, code: 'WEATHER_FROST', message: 'Frost' },
        { id: 'N-2', code: 'AUTOMATION_NO_FEED', message: 'No feed' },
        {
          id: 'N-3',
          day: 5,
          code: 'AUTOMATION_GENERATOR_READY',
          message: 'Generator ready',
        },
      ]).map((entry) => entry.id),
    ).toEqual(['N-3']);
  });

  test('sorts newest day first and keeps the engine order inside a day', () => {
    const entries = automationLogEntries([
      { id: 'B', day: 3, code: 'AUTOMATION_NO_FEED', message: 'b' },
      { id: 'A', day: 3, code: 'AUTOMATION_NO_HERD', message: 'a' },
      { id: 'C', day: 9, code: 'POWER_UNAVAILABLE', message: 'c' },
    ]);
    expect(entries.map((entry) => entry.id)).toEqual(['C', 'A', 'B']);
  });

  test('is empty with no notices', () => {
    expect(automationLogEntries([])).toEqual([]);
  });
});

describe('automation status slice', () => {
  test('reads asset condition, rule binding, load, labour and last run', () => {
    const slice = automationStatusSlice({
      assets: [
        {
          assetId: 'AUTO-1',
          kind: 'auto_feeder',
          label: 'Automated feed delivery',
          conditionPct: 72,
          serviceDue: false,
          wornOut: false,
          serviceCostCents: 180000,
          serviceDueDay: 82,
          powerKw: 3,
          ruleKind: 'auto_feeder',
          ruleBound: true,
          linkedId: 'H-1',
          hoursSavedPerDay: 1.5,
          hoursStillRequiredPerDay: 0.5,
          enablingTool: null,
          lastRun: { applied: true, reason: 'asset_executed:auto_feeder' },
        },
      ],
      totalLoadKw: 3,
      backupCapacityKw: 20,
      loadWithinBackup: true,
      labour: {
        hoursSavedPerDay: 1.5,
        hoursStillRequiredPerDay: 0.5,
        netHoursSavedPerDay: 1,
        assetCount: 1,
      },
      maxAssets: 20,
      lastNight: { day: 12, yearIndex: 0, executions: [] },
    });
    expect(slice.assets).toHaveLength(1);
    expect(slice.assets[0]).toEqual({
      assetId: 'AUTO-1',
      kind: 'auto_feeder',
      label: 'Automated feed delivery',
      conditionPct: 72,
      serviceDue: false,
      wornOut: false,
      serviceCostCents: 180000,
      serviceDueDay: 82,
      powerKw: 3,
      ruleKind: 'auto_feeder',
      ruleBound: true,
      targetId: 'H-1',
      hoursSavedPerDay: 1.5,
      hoursStillRequiredPerDay: 0.5,
      lastRunApplied: true,
      lastRunReason: 'asset_executed:auto_feeder',
    });
    expect(slice.totalLoadKw).toBe(3);
    expect(slice.backupCapacityKw).toBe(20);
    expect(slice.loadWithinBackup).toBe(true);
    expect(slice.hoursSavedPerDay).toBe(1.5);
    expect(slice.hoursStillRequiredPerDay).toBe(0.5);
    expect(slice.maxAssets).toBe(20);
    expect(slice.lastNightDay).toBe(12);
  });

  test('keeps the robotic-milker effect note when published', () => {
    const slice = automationStatusSlice({
      assets: [
        {
          assetId: 'AUTO-MILK',
          conditionPct: 90,
          milkingEffect: 'stamp-only: missedMilkings/lastMilkDay',
        },
      ],
    });
    expect(slice.assets[0]?.milkingEffect).toBe(
      'stamp-only: missedMilkings/lastMilkDay',
    );
  });

  test('keeps per-asset powered state when the slice publishes it', () => {
    const slice = automationStatusSlice({
      assets: [
        { assetId: 'AUTO-1', conditionPct: 90, powered: false },
        { assetId: 'AUTO-2', conditionPct: 90, powered: true },
      ],
    });
    expect(slice.assets.map((asset) => asset.powered)).toEqual([false, true]);
  });

  test('drops malformed assets and keeps an unbound rule explicit', () => {
    const slice = automationStatusSlice({
      assets: [
        { assetId: 'AUTO-1', conditionPct: 90, ruleBound: false },
        { kind: 'auto_feeder', conditionPct: 40 },
        { assetId: 'AUTO-3' },
      ],
    });
    expect(slice.assets.map((asset) => asset.assetId)).toEqual(['AUTO-1']);
    expect(slice.assets[0]?.ruleBound).toBe(false);
    expect(slice.totalLoadKw).toBeUndefined();
  });

  test('is empty when the observation carries no automation slice', () => {
    expect(automationStatusSlice(undefined)).toEqual({ assets: [] });
    expect(automationStatusSlice({ power: {} })).toEqual({ assets: [] });
  });

  test('reads standing rules and the engine rule-kind catalogue', () => {
    const slice = automationStatusSlice({
      assets: [],
      rules: [
        {
          ruleId: 'AUTO-auto_feeder',
          kind: 'auto_feeder',
          enabled: true,
          herdId: 'H-1',
          amount: 2,
          createdYearIndex: 0,
          createdDay: 12,
        },
        { ruleId: 'AUTO-security', kind: 'security', enabled: false },
        { ruleId: '', kind: 'security' },
        { ruleId: 'AUTO-nokind' },
      ],
      ruleCount: 2,
      ruleKinds: ['auto_feeder', 'security', 'irrigation_timer', 7],
    });
    expect(slice.rules).toEqual([
      {
        ruleId: 'AUTO-auto_feeder',
        kind: 'auto_feeder',
        enabled: true,
        herdId: 'H-1',
        amount: 2,
        createdYearIndex: 0,
        createdDay: 12,
      },
      { ruleId: 'AUTO-security', kind: 'security', enabled: false },
    ]);
    expect(slice.ruleCount).toBe(2);
    expect(slice.ruleKinds).toEqual([
      'auto_feeder',
      'security',
      'irrigation_timer',
    ]);
  });

  test('catalogue lists every published kind and groups its rules', () => {
    const catalogue = ruleCatalogue(
      automationStatusSlice({
        assets: [],
        rules: [
          { ruleId: 'R-1', kind: 'auto_feeder', enabled: true },
          { ruleId: 'R-2', kind: 'auto_feeder', enabled: false },
        ],
        ruleKinds: ['auto_feeder', 'irrigation_timer'],
      }),
    );
    expect(catalogue.map((entry) => entry.kind)).toEqual([
      'auto_feeder',
      'irrigation_timer',
    ]);
    expect(catalogue[0]?.rules.map((rule) => rule.ruleId)).toEqual([
      'R-1',
      'R-2',
    ]);
    expect(catalogue[0]?.enabledCount).toBe(1);
    expect(catalogue[0]?.summary).toContain('bound herd');
    expect(catalogue[1]?.rules).toEqual([]);
  });

  test('catalogue is empty when the engine publishes no rule kinds', () => {
    expect(ruleCatalogue(automationStatusSlice({ assets: [] }))).toEqual([]);
  });

  test('edit prefill reuses the rule id and only the published fields', () => {
    expect(
      ruleEditPrefill({
        ruleId: 'AUTO-irrigation_timer',
        kind: 'irrigation_timer',
        enabled: true,
        fieldId: 'F-2',
        triggerPct: 40,
        amount: 6,
      }),
    ).toEqual({
      ruleId: 'AUTO-irrigation_timer',
      ruleType: 'irrigation_timer',
      fieldId: 'F-2',
      triggerPct: 40,
      amount: 6,
    });
    expect(
      ruleEditPrefill({
        ruleId: 'AUTO-security',
        kind: 'security',
        enabled: false,
      }),
    ).toEqual({ ruleId: 'AUTO-security', ruleType: 'security' });
  });
});

describe('rule summaries', () => {
  test('explains a known rule in plain language', () => {
    expect(ruleSummary('auto_feeder')).toContain('bound herd');
    expect(ruleSummary('set_milking')).toContain('creates no milk');
  });

  test('does not borrow another rule for an unknown kind', () => {
    expect(ruleSummary('invented_rule')).toBe(
      'No plain-language summary is published for the invented_rule rule.',
    );
    expect(ruleSummary(undefined)).toBe('No rule kind is published.');
  });
});
