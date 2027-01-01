/** Acceptance tests for export-meter durability, grid gating and tool schema fixes. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  convertFieldToEnergy,
  ENERGY_SETTLEMENT_DAYS,
  settleEnergyContracts,
} from '../../src/farmbench/engine/diversified-enterprises.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../src/farmbench/engine/ledger.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import {
  creditPowerExportMeter,
  powerAvailable,
  powerExportQuoteCents,
  powerExportReceivableCents,
  reportGridOutage,
  settlePowerExport,
} from '../../src/farmbench/engine/power-system.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { computeNav } from '../../src/farmbench/engine/scoring.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  catalogSystemOptions,
  createStandardSystems,
} from '../../src/farmbench/engine/systems.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import {
  availableToolsForState,
  exportToolSchemas,
} from '../../src/farmbench/tools/registry.ts';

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
    // F-PE-03/F-PE-04: the outage strands the cash (quote is unmetered) but
    // the meter and its NAV receivable survive.
    expect(quote.gridDown).toBe(true);
    expect(quote.creditCents).toBe(0);
    expect(powerExportReceivableCents(outage.state)).toBe(8_000);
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
    expect(tool.code).toBe('GRID_DOWN');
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
    expect(again.code).toBe('ALREADY_SETTLED');

    const run = await createRun({ seed: 'energy-export-alias' });
    const session = createSession({ ...run, state: gridUp });
    const canonical = await toolCall(session, 'sell_power_export', {});
    expect(canonical.code).toBe('OK');
    expect(canonical.data?.['canonicalTool']).toBe('sell_power_export');
    const alias = await toolCall(session, 'settle_power_export', {});
    expect(alias.code).toBe('ALREADY_SETTLED');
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

  test('the published lease financing is accepted and needs no capital', async () => {
    const run = await createRun({ seed: 'energy-lease-financing' });
    const session = createSession({ ...run });
    const leased = await toolCall(session, 'convert_field_to_energy', {
      technology: 'solar',
      fieldId: session.run.state.fields[0]?.id ?? 'F-001',
      financing: 'lease',
    });
    expect(leased.code).toBe('OK');
    expect(leased.data?.['capitalCents']).toBe(0);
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
    if (!converted.ok)
      throw new Error(`energy conversion failed: ${converted.code}`);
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

// @lat: [[tests/unit#Automation and energy readiness fixes#Power export meter entity readiness]]
describe('power export meter entity readiness', () => {
  test('F-PE-03/F-PE-04 an outage keeps the export receivable in NAV and the meter intact', () => {
    const state = metered();
    const outage = reportGridOutage(state, 2);
    expect(outage.ok).toBe(true);
    if (!outage.ok) return;
    const { power: _power, ...restSystems } =
      outage.state.extendedSystems ?? {};
    const withoutSeam: FarmState = {
      ...outage.state,
      extendedSystems: restSystems as FarmState['extendedSystems'],
    };
    const receivable =
      computeNav(outage.state).receivables -
      computeNav(withoutSeam).receivables;
    expect(receivable).toBe(8_000);
    expect(powerExportReceivableCents(outage.state)).toBe(8_000);
  });

  test('F-PE-06 a replayed settlement reads ALREADY_SETTLED and a new credit pays once more', () => {
    const state = metered();
    const first = settlePowerExport(state, state.clock);
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    const replay = settlePowerExport(first.state, state.clock);
    expect(replay.ok).toBe(false);
    if (replay.ok) return;
    expect(replay.code).toBe('ALREADY_SETTLED');
    expect(
      first.state.ledger.postings.filter((posting) =>
        posting.onceKey?.startsWith('power-export-settlement:'),
      ),
    ).toHaveLength(1);
    const credited = creditPowerExportMeter(first.state, 500);
    const again = settlePowerExport(credited, state.clock);
    expect(again.ok).toBe(true);
    if (!again.ok) return;
    expect(again.data.exportKwh).toBe(500);
    expect(again.data.creditCents).toBe(4_000);
  });

  test('F-PE-05 a metered balance raises an export alert and status publishes the meter', async () => {
    const state = metered();
    const alerts = buildObservation(state).alerts ?? [];
    const exportAlert = alerts.find(
      (alert) => alert.id === 'power:export_meter',
    );
    expect(exportAlert?.enablingTool).toBe('sell_power_export');
    expect(exportAlert?.deadlineDay).toBe(ENERGY_SETTLEMENT_DAYS);
    expect(exportAlert?.message).toContain('1000');
    const empty = buildObservation(funded(buildStartingState(catalog)));
    expect(
      empty.alerts.some((alert) => alert.id === 'power:export_meter'),
    ).toBe(false);
    const run = await createRun({ seed: 'power-export-status' });
    const session = createSession({ ...run, state });
    const status = await toolCall(session, 'get_enterprise_status', {});
    const powerExport = status.data?.['powerExport'] as
      | Record<string, unknown>
      | undefined;
    expect(powerExport?.['exportMeterKwh']).toBe(1_000);
    expect(powerExport?.['exportTariffCentsPerKwh']).toBe(8);
    expect(powerExport?.['exportCreditCents']).toBe(8_000);
    expect(powerExport?.['exportGridDown']).toBe(false);
  });

  test('F-PE-07 the provider schema advertises priceCents and settlement still uses the tariff', async () => {
    for (const name of ['sell_power_export', 'settle_power_export']) {
      const schema = exportToolSchemas().find((entry) => entry.name === name);
      const properties = schema?.inputSchema['properties'] as
        | Record<string, unknown>
        | undefined;
      expect(properties?.['priceCents']).toBeDefined();
      expect(properties?.['exportKwh']).toBeDefined();
      expect(properties?.['tariffCentsPerKwh']).toBeDefined();
    }
    const run = await createRun({ seed: 'power-export-price-echo' });
    const session = createSession({ ...run, state: metered() });
    const paid = await toolCall(session, 'sell_power_export', {
      priceCents: 99,
    });
    expect(paid.code).toBe('OK');
    expect(paid.data?.['ignoredArgs']).toEqual(['priceCents']);
    expect(paid.data?.['creditCents']).toBe(8_000);
  });

  test('F-PE-10 the settlement tools are exposed only where a meter can exist', () => {
    const bare = funded(buildStartingState(catalog));
    const bareNames = availableToolsForState(bare, 'morning').map(
      (tool) => tool.name,
    );
    expect(bareNames).not.toContain('sell_power_export');
    expect(bareNames).not.toContain('settle_power_export');
    const withMeter = metered();
    const names = availableToolsForState(withMeter, 'morning').map(
      (tool) => tool.name,
    );
    expect(names).toContain('sell_power_export');
    expect(names).toContain('settle_power_export');
  });

  test('F-PE-11 NOT_DUE names the clock advance, not itself', () => {
    const base = funded(buildStartingState(catalog), 200_000_000);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing opening field');
    const converted = convertFieldToEnergy(base, field.id, 'solar', base.clock);
    if (!converted.ok) throw new TypeError(converted.code);
    const early = settleEnergyContracts(converted.state, base.clock, {
      solarMjSeasonTotal: 1_000,
    });
    expect(early.ok).toBe(false);
    if (early.ok) return;
    expect(early.code).toBe('NOT_DUE');
    expect(early.data?.['settlementDueDay']).toBe(ENERGY_SETTLEMENT_DAYS);
    expect(early.data?.['enablingTool']).toBe('end_phase');
  });
});
