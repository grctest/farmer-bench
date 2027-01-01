/** Regression tests for the 54-net-metering-farmer sales-readiness audit findings. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { ProductCategorySchema } from '../../src/farmbench/catalog/products.ts';
import { sharedAjv } from '../../src/farmbench/catalog/validate.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../src/farmbench/engine/ledger.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { computeNav } from '../../src/farmbench/engine/scoring.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import { lensCounterfactualSpec } from '../../src/farmbench/runner/lifecycle-drivers-environmental.ts';

const catalog = await loadCatalogBundle();

interface LooseToolResult {
  readonly code: string;
  readonly data?: Record<string, unknown>;
}

async function toolCall(
  session: unknown,
  name: string,
  args?: unknown,
): Promise<LooseToolResult> {
  const result = await invokeTool(session as never, name, args as never);
  return result as unknown as LooseToolResult;
}

function fundedUnstakedState(): FarmState {
  const base = buildStartingState(catalog);
  const ledger = postLedgerEntry(base.ledger, base.clock, 'test funding', [
    { accountId: 'cash', direction: 'debit', amountCents: 500_000_000 },
    {
      accountId: 'owner_equity',
      direction: 'credit',
      amountCents: 500_000_000,
    },
  ]);
  return {
    ...base,
    ledger,
    finance: {
      ...base.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
    fields: base.fields.map(({ cropStand: _cropStand, ...field }) => field),
  };
}

// @lat: [[enterprise-economics#Enterprise economics#Final energy settlement guards]]
describe('54 net-metering farmer findings', () => {
  test('F-01 standalone generator surplus is metered by a live tool and settles to cash', async () => {
    const run = await createRun({ seed: '54-standalone-surplus' });
    const session = createSession(run);
    const bought = await toolCall(session, 'buy_automation', {
      kind: 'generator_auto_transfer',
    });
    expect(bought.code).toBe('OK');

    const status = await toolCall(session, 'get_power_status', {
      generatedKwh: 1_000,
    });
    expect(status.code).toBe('OK');
    const surplus = status.data?.['standaloneSurplus'] as Record<
      string,
      unknown
    >;
    expect(surplus['enablingTool']).toBe('meter_standalone_generation');
    expect(surplus['creditTool']).toBe('sell_power_export');
    expect(Number(surplus['meteredKwh'])).toBeGreaterThan(0);

    const metered = await toolCall(session, 'meter_standalone_generation', {
      generatedKwh: 1_000,
    });
    expect(metered.code).toBe('OK');
    expect(Number(metered.data?.['meteredKwh'])).toBeGreaterThan(0);
    expect(metered.data?.['enablingTool']).toBe('sell_power_export');

    const receivableNav = computeNav(session.run.state);
    expect(receivableNav.receivables).toBeGreaterThan(0);

    const cashBefore = session.run.state.finance.cashCents;
    const sold = await toolCall(session, 'sell_power_export', {});
    expect(sold.code).toBe('OK');
    expect(session.run.state.finance.cashCents).toBeGreaterThan(cashBefore);
    expect(session.run.state.extendedSystems?.power?.exportMeterKwh ?? 0).toBe(
      0,
    );
  });

  test('F-01 metering without a power seam is a named precondition, not a silent no-op', async () => {
    const session = createSession(
      await createRun({ seed: '54-standalone-no-seam' }),
    );
    const result = await toolCall(session, 'meter_standalone_generation', {
      generatedKwh: 1_000,
    });
    expect(result.code).toBe('PRECONDITION_FAILED');
    expect(result.data?.['reason']).toBe('NO_POWER_SEAM');
    expect(result.data?.['enablingTool']).toBe('buy_automation');
  });

  test('F-02 get_water_status accepts plannedMm and publishes the pumping tariff', async () => {
    const session = createSession(await createRun({ seed: '54-water-tariff' }));
    const planned = await toolCall(session, 'get_water_status', {
      plannedMm: 25,
    });
    expect(planned.code).toBe('OK');
    const field = (
      planned.data?.['fields'] as readonly Record<string, unknown>[]
    )?.[0];
    expect(Number(field?.['projectedEnergyCostCents'])).toBeGreaterThan(0);
    expect(field?.['energyCostCentsPerKwh']).toBe(12);
  });

  test('F-03 the product category schema no longer admits a dead utility category', () => {
    const validate = sharedAjv.compile(ProductCategorySchema);
    expect(validate('seed')).toBe(true);
    expect(validate('utility')).toBe(false);
  });

  test('F-06 observation publishes the export tariff before any power seam exists', async () => {
    const session = createSession(await createRun({ seed: '54-observe-stub' }));
    const obs = await toolCall(session, 'get_observation', {});
    expect(obs.code).toBe('OK');
    const obsData = obs.data as { infrastructure?: { power?: unknown } };
    const power = obsData.infrastructure?.power as
      | Record<string, unknown>
      | null
      | undefined;
    expect(power).not.toBeNull();
    expect(power['seamPresent']).toBe(false);
    expect(power['gridUp']).toBe(true);
    expect(power['exportMeterKwh']).toBe(0);
    expect(power['exportTariffCentsPerKwh']).toBe(8);
    expect(power['exportCreditCents']).toBe(0);
    expect(power['exportGridDown']).toBe(false);
  });

  test('F-08 a generator without a transfer switch points at buy_automation', async () => {
    const run = await createRun({ seed: '54-generator-transfer' });
    const state = fundedUnstakedState();
    const session = createSession({ ...run, state });
    const registered = await toolCall(
      session,
      'register_infrastructure_asset',
      {
        kind: 'generator',
        assetId: 'generator-test-1',
      },
    );
    expect(registered.code).toBe('OK');
    const status = await toolCall(session, 'get_power_status', {});
    expect(status.data?.['autoTransfer']).toBe(false);
    expect(status.data?.['generatorKw']).toBeGreaterThan(0);
    expect(status.data?.['enablingTool']).toBe('buy_automation');
    expect(status.data?.['generatorTransferEnablingTool']).toBe(
      'buy_automation',
    );
  });

  test('F-04 the 54 lens is a real export-settlement counterfactual, not a proxy', () => {
    const spec = lensCounterfactualSpec('54-net-metering-farmer');
    expect(spec.proxy).not.toBe(true);
    expect(spec.metric).toBe('cash');
    const base = fundedUnstakedState();
    const careful = spec.transform(base, 'careful');
    const control = spec.transform(base, 'control');
    expect(careful.extendedSystems?.power?.exportedKwh ?? 0).toBeGreaterThan(0);
    expect(control.extendedSystems?.power?.exportedKwh ?? 0).toBe(0);
    expect(
      Math.max(0, control.extendedSystems?.power?.exportMeterKwh ?? 0),
    ).toBeGreaterThan(0);
    expect(careful.finance.cashCents).toBeGreaterThan(
      control.finance.cashCents,
    );
  });
});
