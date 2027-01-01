/** Enabling-tool integrity across alert, notice and opportunity references. */
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { resolveEnablingTool } from '../../src/farmbench/engine/enabling-tool-aliases.ts';
import {
  normalizeToolReference,
  parseToolReference,
  registeredToolNames,
  validateRegisteredToolReference,
  validateToolReference,
} from '../../src/farmbench/engine/enabling-tool-integrity.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import {
  domainObservationAlerts,
  enterpriseAlerts,
  environmentalReadinessAlerts,
  noticeEnablingTool,
  perennialPaybackAlerts,
  pestForecastAlerts,
  salesAlertEnablingTool,
  valueAddedAlerts,
  weedManagementAlerts,
} from '../../src/farmbench/engine/observe-alerts.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import { TOOL_REGISTRY } from '../../src/farmbench/tools/registry.ts';

// @lat: [[unit#Unit test suite#enabling-tool-integrity]]
const ALERTS_SOURCE = 'observe-alerts.ts';
const OPPORTUNITIES_SOURCE = 'profit-opportunities.ts';

const sourceFor = (file: string): string =>
  readFileSync(
    new URL(`../../src/farmbench/engine/${file}`, import.meta.url),
    'utf8',
  );

const toolNames = registeredToolNames(TOOL_REGISTRY);
const alertState = (await createRun({ seed: 'e07-alert-integrity' })).state;

interface CollectedReference {
  readonly source: string;
  readonly raw: string;
}

function collectMatches(
  source: string,
  text: string,
  pattern: RegExp,
): CollectedReference[] {
  return Array.from(text.matchAll(pattern), (match) => ({
    source,
    raw: match[1] as string,
  }));
}

function noticeMapBlock(text: string): string {
  const start = text.indexOf('const NOTICE_TOOL_BY_CODE');
  const end = text.indexOf('};', start);
  if (start < 0 || end < 0) return '';
  return text.slice(start, end);
}

function salesToolBlock(text: string): string {
  const start = text.indexOf('export function salesAlertEnablingTool');
  const end = text.indexOf('\n}', start);
  if (start < 0 || end < 0) return '';
  return text.slice(start, end);
}

function collectReferences(): readonly CollectedReference[] {
  const alerts = sourceFor(ALERTS_SOURCE);
  const opportunities = sourceFor(OPPORTUNITIES_SOURCE);
  return [
    ...collectMatches(
      ALERTS_SOURCE,
      alerts,
      /\b(?:enablingTool|secondaryEnablingTool)\s*:\s*'([^']+)'/g,
    ),
    ...collectMatches(ALERTS_SOURCE, alerts, /\brequires\s*:\s*'([^']+)'/g),
    ...collectMatches(
      ALERTS_SOURCE,
      noticeMapBlock(alerts),
      /^\s*[A-Z][A-Z0-9_]*\s*:\s*'([^']+)'/gm,
    ),
    ...collectMatches(
      ALERTS_SOURCE,
      salesToolBlock(alerts),
      /'([a-z][a-z0-9_]+)'/g,
    ),
    ...collectMatches(
      OPPORTUNITIES_SOURCE,
      opportunities,
      /\btool\s*:\s*'([^']+)'/g,
    ),
  ].sort((left, right) =>
    `${left.source}:${left.raw}`.localeCompare(`${right.source}:${right.raw}`),
  );
}

const references = collectReferences();

const KNOWN_NOTICE_CODES = [
  'AUTOMATION_EXECUTED',
  'OVERDUE_ORDER',
  'CROP_SETTLEMENT_FAILED',
  'MACHINE_BREAKDOWN',
  'ELEVATOR_REJECTED',
  'CLIMATE_REGIME_CHANGED',
  'SUPPLY_SHOCK_STARTED',
  'SUPPLY_SHOCK_EXPIRED',
  'MARKET_REPORT',
  'WET_HOLDING_LIMIT',
  'SILO_HEATING',
  'INFRASTRUCTURE_FAILED',
  'FSA_PAYMENT',
  'ACREAGE_SPOT_CHECK_FAILED',
  'COVENANT_WAIVER',
  'COVENANT_DEFAULT',
  'OPERATING_LINE_FROZEN',
  'OVERDRAFT_DISTRESS',
  'LIEN_RELEASED',
  'DUE_SERVICE',
  'IRRIGATION_POWER_UNAVAILABLE',
  'POWER_UNAVAILABLE',
  'GRID_OUTAGE_REPORTED',
  'HUSBANDRY_DISCIPLINE',
  'COLD_STRESS_DANGER',
  'THERMAL_SHELTERED',
  'HERD_ATTRITION',
  'PROCESSOR_PICKUP_MISSED',
  'BIN_DUST_FIRE_LOSS',
  'OPTION_MARGIN_CALL',
  'OPTION_AUTO_SETTLED',
  'SPRAY_STOP_BREACH',
  'COVENANT_BREACH',
  'CRP_BREACH',
  'LAND_ENTERPRISE_BREACH',
  'CHAIN_WINDOW_OPEN',
  'CHAIN_WINDOW_CLOSING',
  'COMPOUND_EVENT_FACTOR',
  'EVENT_BREAKDOWN',
  'EVENT_COLD_SNAP',
  'EVENT_FORAGE_FAILURE',
  'EVENT_PEST_OUTBREAK',
  'EVENT_THEFT',
  'ESTIMATED_TAX_PAYMENT_DUE',
  'WELLBEING_STATUS',
] as const;

describe('tool reference parsing', () => {
  test('splits an embedded action from the tool name', () => {
    expect(parseToolReference('manage_livestock action:shelter')).toEqual({
      tool: 'manage_livestock',
      action: 'shelter',
      embeddedAction: true,
    });
    expect(normalizeToolReference('manage_bees action=split')).toEqual({
      tool: 'manage_bees',
      action: 'split',
      embeddedAction: true,
    });
  });

  test('validates a bare tool with a separate action hint', () => {
    const result = validateToolReference(
      { tool: 'manage_livestock', action: 'shelter' },
      toolNames,
    );
    expect(result.ok).toBe(true);
    expect(result.tool).toBe('manage_livestock');
    expect(result.embeddedAction).toBe(false);
  });

  test('rejects empty and unregistered tools', () => {
    expect(validateToolReference('   ', toolNames)).toMatchObject({
      ok: false,
      reason: 'EMPTY_REFERENCE',
    });
    expect(validateToolReference('not_a_real_tool', toolNames)).toMatchObject({
      ok: false,
      reason: 'UNKNOWN_TOOL',
    });
  });
});

describe('registered tool reference validation', () => {
  test('rejects an embedded action outside the tool vocabulary', () => {
    expect(
      validateRegisteredToolReference('get_grid_status action:this_is_bogus'),
    ).toMatchObject({ ok: false, reason: 'UNKNOWN_ACTION' });
    expect(
      validateRegisteredToolReference(
        'manage_livestock action=definitely_bogus',
      ),
    ).toMatchObject({ ok: false, reason: 'UNKNOWN_ACTION' });
  });

  test('accepts a registered action hint', () => {
    const result = validateRegisteredToolReference(
      'manage_livestock action=feed',
    );
    expect(result.ok).toBe(true);
    expect(result).toMatchObject({ tool: 'manage_livestock', action: 'feed' });
  });

  test('blank reference is rejected before the registry is installed', async () => {
    const key = '__farmbenchInstalledToolRegistry';
    const globals = globalThis as Record<string, unknown>;
    const saved = globals[key];
    delete globals[key];
    try {
      const fresh = await import(
        '../../src/farmbench/engine/enabling-tool-integrity.ts?pre-install=1'
      );
      expect(fresh.validateRegisteredToolReference('   ')).toMatchObject({
        ok: false,
        reason: 'EMPTY_REFERENCE',
      });
    } finally {
      globals[key] = saved;
    }
  });

  test('a reloaded validator module keeps the installed registry names', async () => {
    const reloaded = await import(
      '../../src/farmbench/engine/enabling-tool-integrity.ts?reload=1'
    );
    expect(
      reloaded.validateRegisteredToolReference('totally_unknown_tool'),
    ).toMatchObject({ ok: false, reason: 'UNKNOWN_TOOL' });
    expect(reloaded.validateRegisteredToolReference('   ')).toMatchObject({
      ok: false,
      reason: 'EMPTY_REFERENCE',
    });
  });

  test('noticeEnablingTool drops a state-supplied unknown reference', () => {
    const dropped = noticeEnablingTool({
      id: 'injected-notice',
      code: 'INJECTED_TEST',
      message: 'injected',
      enablingTool: 'totally_unknown_tool',
    });
    expect(dropped.enablingTool).toBeUndefined();
  });

  test('get_observation never publishes a state-supplied unknown enabling tool', async () => {
    const run = await createRun({ seed: 'e07-injected-tool' });
    const session = createSession(run);
    const state = session.run.state;
    const injected = {
      ...state,
      notices: [
        {
          id: 'n-injected',
          day: state.clock.day,
          yearIndex: state.clock.yearIndex,
          phase: state.clock.phase,
          code: 'INJECTED_TEST',
          message: 'injected notice',
          enablingTool: 'totally_unknown_tool',
        },
      ],
    };
    const observation = await invokeTool(
      {
        ...session,
        run: { ...session.run, state: injected },
      } as typeof session,
      'get_observation',
      {},
    );
    expect(JSON.stringify(observation.data)).not.toContain(
      'totally_unknown_tool',
    );
  });
});

describe('source reference integrity', () => {
  test('collects a deterministic, non-empty reference list', () => {
    expect(references.length).toBeGreaterThan(0);
    expect(references).toEqual(
      [...references].sort((left, right) =>
        `${left.source}:${left.raw}`.localeCompare(
          `${right.source}:${right.raw}`,
        ),
      ),
    );
  });

  test('every collected reference resolves to a registered tool', () => {
    const invalid = references
      .map(({ source, raw }) => ({
        source,
        raw,
        result: validateToolReference(resolveEnablingTool(raw), toolNames),
      }))
      .filter(({ result }) => !result.ok);
    expect(invalid).toEqual([]);
  });

  test('embedded actions in references parse to registered tools', () => {
    const embedded = references.filter(({ raw }) => /action[:=]/.test(raw));
    expect(embedded.length).toBeGreaterThan(0);
    for (const { raw } of embedded) {
      const parsed = parseToolReference(raw);
      expect(parsed.embeddedAction).toBe(true);
      expect(toolNames).toContain(parsed.tool);
      expect(validateToolReference(raw, toolNames).ok).toBe(true);
    }
    expect(
      references.filter(({ raw }) => parseToolReference(raw).embeddedAction),
    ).toEqual(embedded);
  });

  test('known notice codes map to a registered enabling tool', () => {
    const missing = KNOWN_NOTICE_CODES.filter((code) => {
      const tool = noticeEnablingTool(code);
      return (
        tool === undefined ||
        !validateToolReference(tool, toolNames).ok ||
        parseToolReference(tool).embeddedAction
      );
    });
    expect(missing).toEqual([]);
  });
});

describe('full alert payloads', () => {
  const state = alertState;

  test('every alert surface publishes id, message, severity and enablingTool', () => {
    const surfaces = [
      perennialPaybackAlerts(state),
      environmentalReadinessAlerts(state, undefined),
      enterpriseAlerts(state),
      pestForecastAlerts(state, 'e07-alert-integrity'),
      valueAddedAlerts(state),
      weedManagementAlerts(state),
      domainObservationAlerts(state, 'e07-alert-integrity'),
    ];
    expect(surfaces.length).toBeGreaterThan(0);
    for (const alerts of surfaces) {
      for (const alert of alerts) {
        expect(typeof alert.id).toBe('string');
        expect(alert.id.length).toBeGreaterThan(0);
        expect(typeof alert.message).toBe('string');
        expect(alert.message.length).toBeGreaterThan(0);
        expect(['low', 'medium', 'high']).toContain(alert.severity ?? 'low');
        expect(alert.enablingTool).toBeDefined();
        const parsed = parseToolReference(alert.enablingTool ?? '');
        expect(toolNames.has(parsed.tool)).toBe(true);
      }
    }
  });

  test('containment, clamp, capacity and PPE ids name registered tools', () => {
    const expected: readonly [string, string][] = [
      ['spill:yard:runoff', 'contain_spill'],
      ['root:clamp:frost', 'configure_root_store'],
      ['elevator:capacity:full', 'get_elevator_slots'],
      ['worker:heat_safety', 'buy_ppe'],
    ];
    for (const [id, tool] of expected) {
      expect(salesAlertEnablingTool({ id })).toBe(tool);
      expect(validateToolReference(tool, toolNames).ok).toBe(true);
    }
  });

  test('pending-expiry cap keeps high-severity notices over lower rows', () => {
    const days = [2, 2, 3, 4, 5, 6];
    const withBatches = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        valueAdded: {
          lines: [],
          batches: days.map((day, index) => ({
            id: `BATCH-${index}`,
            lineId: 'cheese',
            outputLotId: `LOT-${index}`,
            kind: 'cheese' as const,
            producedYearIndex: state.clock.yearIndex,
            producedDay: state.clock.day - 1,
            shelfLifeDays: day + 1,
            spoiled: false,
          })),
        },
      },
    };
    const pending = valueAddedAlerts(withBatches).filter((alert) =>
      alert.id.startsWith('value_added:pending_expiry:'),
    );
    expect(pending).toHaveLength(4);
    expect(pending.filter((alert) => alert.severity === 'high')).toHaveLength(
      2,
    );
    for (const alert of pending) {
      expect(alert.enablingTool).toBe('sell_product');
    }
  });
});
