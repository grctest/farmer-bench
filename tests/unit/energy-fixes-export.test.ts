/** Acceptance tests for export-meter durability, grid gating and tool schema fixes. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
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

/** Metered state with a 1,000 kWh export balance and ample cash. */
function metered(): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    finance: { ...base.finance, cashCents: 500_000_000 },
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
    expect(properties?.['fieldId']).toBeDefined();
    const run = await createRun({ seed: 'energy-technology-schema' });
    const session = createSession({
      ...run,
      state: {
        ...run.state,
        finance: { ...run.state.finance, cashCents: 500_000_000 },
      },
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
