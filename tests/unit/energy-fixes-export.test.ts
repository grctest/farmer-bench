/** Acceptance tests for export-meter durability, grid gating and tool schema fixes. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { convertFieldToEnergy } from '../../src/farmbench/engine/diversified-enterprises.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../src/farmbench/engine/ledger.ts';
import {
  catalogSystemOptions,
  createStandardSystems,
} from '../../src/farmbench/engine/systems.ts';
import { computeNav } from '../../src/farmbench/engine/scoring.ts';
import {
  powerAvailable,
  powerExportQuoteCents,
  reportGridOutage,
  settlePowerExport,
} from '../../src/farmbench/engine/power-system.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import { exportToolSchemas } from '../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();

/** Funds the farm with balanced ledger entries so cash and ledger agree. */
function funded(state: FarmState, extraCents = 500_000_000): FarmState {
  const ledger = postLedgerEntry(state.ledger, state.clock, 'test funding', [
    { accountId: 'cash', direction: 'debit', amountCents: extraCents },
    {
      accountId: 'owner_equity',
      direction: 'credit',
      amountCents: extraCents,
    },
  ]);
  return {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
  };
}

/** Metered state with a 1,000 kWh export balance and ample cash. */
function metered(): FarmState {
  const base = funded(buildStartingState(catalog));
  return {
    ...base,
    fields: base.fields.map(({ cropStand: _cropStand, ...field }) => field),
    extendedSystems: {
      ...base.extendedSystems,
      power: {
        gridUp: true,
        generatorKw: 0,
        generatorFuelL: 0,
        autoTransfer: false,
        outageDaysRemaining: 0,
        exportMeterKwh: 1_000,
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

// @lat: [[tests/unit#Automation and energy readiness fixes#Energy export meter durability and settlement gates]]
describe('energy fixes: export meter and settlement', () => {
  test('F-02 a reported outage preserves the export meter and cumulative totals', () => {
    const state = metered();
    const outage = reportGridOutage(state, 2);
    expect(outage.ok).toBe(true);
    if (!outage.ok) return;
    const quote = powerExportQuoteCents(outage.state);
    expect(quote.exportableKwh).toBe(1_000);
    expect(quote.creditCents).toBe(8_000);
    expect(outage.state.extendedSystems?.power?.gridUp).toBe(false);
    expect(outage.state.extendedSystems?.power?.outageDaysRemaining).toBe(2);
  });

  test('F-03 settlement with the grid down is refused without touching cash or meter', async () => {
    const state = metered();
    const outage = reportGridOutage(state, 2);
    expect(outage.ok).toBe(true);
    if (!outage.ok) return;
    const result = settlePowerExport(outage.state, outage.state.clock);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.code).toBe('GRID_DOWN');
    expect(result.data?.['enablingTool']).toBe('get_power_status');
    const run = await createRun({ seed: 'energy-grid-down' });
    const session = createSession({ ...run, state: outage.state });
    const tool = await toolCall(session, 'sell_power_export', {});
    expect(tool.code).toBe('PRECONDITION_FAILED');
    expect(session.run.state.finance.cashCents).toBe(
      outage.state.finance.cashCents,
    );
    expect(session.run.state.extendedSystems?.power?.exportMeterKwh).toBe(
      1_000,
    );
    expect(powerAvailable(outage.state)).toBe(false);
  });

  test('F-03/F-08 one settlement pays once and the alias settles the same balance', async () => {
    const gridUp = metered();
    const first = settlePowerExport(gridUp, gridUp.clock);
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(first.data.creditCents).toBe(8_000);
    expect(first.state.extendedSystems?.power?.exportMeterKwh).toBe(0);
    const again = settlePowerExport(first.state, gridUp.clock);
    expect(again.ok).toBe(false);
    if (again.ok) return;
    expect(again.code).toBe('NO_POWER_EXPORT');

    const run = await createRun({ seed: 'energy-export-alias' });
    const session = createSession({ ...run, state: gridUp });
    const canonical = await toolCall(session, 'sell_power_export', {});
    expect(canonical.code).toBe('OK');
    expect(canonical.data?.['canonicalTool']).toBe('sell_power_export');
    const alias = await toolCall(session, 'settle_power_export', {});
    expect(alias.code).toBe('NOTHING_TO_SETTLE');
    expect(alias.data?.['aliasOf']).toBe('sell_power_export');
  });

  test('F-01 the published schema admits technology and the handler validates it', async () => {
    const schema = exportToolSchemas().find(
      (entry) => entry.name === 'convert_field_to_energy',
    );
    expect(schema).toBeDefined();
    const properties = schema?.inputSchema['properties'] as
      | Record<string, unknown>
      | undefined;
    expect(properties?.['technology']).toBeDefined();
    expect(properties?.['fieldId'] ?? properties?.['field_id']).toBeDefined();
    const run = await createRun({ seed: 'energy-technology-schema' });
    const session = createSession({
      ...run,
      state: funded(run.state),
    });
    const created = await toolCall(session, 'convert_field_to_energy', {
      technology: 'solar',
      fieldId: session.run.state.fields[0]?.id ?? 'F-001',
      acres: 1,
    });
    expect(created.code).toBe('OK');
    expect(
      session.run.state.extendedSystems?.diversified?.energySites,
    ).toHaveLength(1);
    const bad = await toolCall(session, 'convert_field_to_energy', {
      technology: 'nuclear',
      fieldId: session.run.state.fields[1]?.id ?? 'F-002',
    });
    expect(bad.code).toBe('VALIDATION_ERROR');
    expect(
      session.run.state.extendedSystems?.diversified?.energySites,
    ).toHaveLength(1);
  });
});

describe('F53-2 / F54-H1 year-end energy settlement and export NAV', () => {
  function energyState(): FarmState {
    const base = buildStartingState(catalog);
    const funded: FarmState = {
      ...base,
      finance: { ...base.finance, cashCents: 200_000_000 },
    };
    const field = funded.fields[0];
    if (field === undefined) throw new Error('missing opening field');
    const converted = convertFieldToEnergy(
      funded,
      field.id,
      'solar',
      funded.clock,
    );
    if (!converted.ok) throw new Error(`energy conversion failed: ${converted.code}`);
    return converted.state;
  }

  test('the year-end Night pass auto-settles energy revenue and the export meter', () => {
    const state = energyState();
    const cashBefore = state.finance.cashCents;
    const clock = {
      ...state.clock,
      day: 365,
      phase: 'night' as const,
      ticks: (365 - 1) * 4 + 3,
    };
    const systems = createStandardSystems({
      ...catalogSystemOptions(catalog, 'realism_v1'),
      animals: catalog.animals,
      apiary: catalog.apiary,
      crops: catalog.crops,
      events: catalog.events,
    });
    const finance = systems.find((system) => system.name === 'finance');
    if (finance === undefined) throw new Error('missing finance system');
    const settled = finance.run(
      { ...state, clock },
      { completedClock: clock, seed: 'energy-night' },
    );
    expect(
      settled.notices.some((notice) => notice.code === 'ENERGY_AUTO_SETTLED'),
    ).toBe(true);
    expect(settled.extendedSystems?.power?.exportMeterKwh ?? 0).toBe(0);
    expect(settled.finance.cashCents).toBeGreaterThan(cashBefore);
  });

  test('export credit sits in NAV receivables at the published tariff', () => {
    const state = energyState();
    const base = computeNav(state).receivables;
    const withMeter: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        power: {
          gridUp: true,
          generatorKw: 0,
          generatorFuelL: 0,
          autoTransfer: false,
          outageDaysRemaining: 0,
          exportMeterKwh: 1_000,
        },
      },
    };
    // 1,000 kWh at the 8 c/kWh catalog export tariff.
    expect(computeNav(withMeter).receivables - base).toBe(8_000);
  });
});
