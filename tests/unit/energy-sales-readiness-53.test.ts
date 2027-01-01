/** Regression tests for the 53-solar-wind-electricity-farmer audit findings. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { PHASES_PER_DAY } from '../../src/farmbench/core/calendar.ts';
import { clockAtTick } from '../../src/farmbench/engine/clock.ts';
import {
  DIVERSIFIED_DECOMMISSION_SHARE,
  DIVERSIFIED_RESALE_SHARE,
  ENERGY_CONTRACTED_FLOOR_SHARE,
  ENERGY_GRID_EXPORT_SHARE,
  ENERGY_SETTLEMENT_DAYS,
  ENERGY_WIND_REFERENCE_MS,
} from '../../src/farmbench/engine/diversified-enterprises.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../src/farmbench/engine/ledger.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();

/** A farm with cash for a whole-field solar conversion and no standing crops. */
function unstakedFarm(day = 1): FarmState {
  const base = buildStartingState(catalog);
  const funded = postLedgerEntry(
    base.ledger,
    clockAtTick((day - 1) * PHASES_PER_DAY),
    'test funding',
    [
      { accountId: 'cash', direction: 'debit', amountCents: 500_000_000 },
      {
        accountId: 'owner_equity',
        direction: 'credit',
        amountCents: 500_000_000,
      },
    ],
  );
  return {
    ...base,
    clock: clockAtTick((day - 1) * PHASES_PER_DAY),
    ledger: funded,
    finance: {
      ...base.finance,
      cashCents: accountBalanceCents(funded, 'cash'),
    },
    fields: base.fields.map(({ cropStand: _cropStand, ...field }) => field),
  };
}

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

// @lat: [[enterprise-economics#Enterprise economics#Diversified enterprises]]
describe('53 solar-wind-electricity farmer findings', () => {
  test('F-53-3 conversion response reports post-posting cash', async () => {
    const run = await createRun({ seed: '53-convert-cash' });
    const state = unstakedFarm();
    const session = createSession({ ...run, state });
    const cashBefore = state.finance.cashCents;
    const fieldId = state.fields[0]?.id ?? 'F-001';
    const converted = await toolCall(session, 'convert_field_to_energy', {
      fieldId,
      technology: 'solar',
    });
    expect(converted.code).toBe('OK');
    const postCash =
      session.run.state.finance.cashCents === cashBefore
        ? cashBefore
        : session.run.state.finance.cashCents;
    expect(converted.data?.['cashCents']).toBe(
      accountBalanceCents(session.run.state.ledger, 'cash'),
    );
    expect(converted.data?.['cashCents']).toBe(postCash);
    expect(converted.data?.['cashCents']).toBeLessThan(cashBefore);
  });

  test('F-53-1 settlement discloses the export leg and total energy revenue', async () => {
    const run = await createRun({ seed: '53-settle-export' });
    const base = unstakedFarm();
    const session = createSession({ ...run, state: base });
    const fieldId = base.fields[0]?.id ?? 'F-001';
    const converted = await toolCall(session, 'convert_field_to_energy', {
      fieldId,
      technology: 'solar',
    });
    expect(converted.code).toBe('OK');
    const due = createSession({
      ...run,
      state: {
        ...session.run.state,
        clock: clockAtTick((ENERGY_SETTLEMENT_DAYS - 1) * PHASES_PER_DAY),
      },
    });
    const settled = await toolCall(due, 'settle_energy_contracts', {});
    expect(settled.code).toBe('OK');
    const revenueCents = Number(settled.data?.['revenueCents'] ?? 0);
    const exportCreditCents = Number(settled.data?.['exportCreditCents'] ?? 0);
    const totalEnergyRevenueCents = Number(
      settled.data?.['totalEnergyRevenueCents'] ?? 0,
    );
    const exportKwh = Number(settled.data?.['exportKwh'] ?? 0);
    const tariff = Number(settled.data?.['exportTariffCentsPerKwh'] ?? 0);
    expect(revenueCents).toBeGreaterThan(0);
    expect(exportKwh).toBeGreaterThan(0);
    expect(exportCreditCents).toBe(exportKwh * tariff);
    expect(totalEnergyRevenueCents).toBe(revenueCents + exportCreditCents);

    const cashBeforeExport = due.run.state.finance.cashCents;
    const sold = await toolCall(due, 'sell_power_export', {});
    expect(sold.code).toBe('OK');
    expect(due.run.state.finance.cashCents - cashBeforeExport).toBe(
      exportCreditCents,
    );
  });

  test('F-53-2 observation surfaces contract terms and per-site settled state', async () => {
    const run = await createRun({ seed: '53-observation-terms' });
    const base = unstakedFarm();
    const before = createSession({ ...run, state: base });
    const opening = await toolCall(before, 'get_observation', {});
    expect(opening.code).toBe('OK');
    const diversified = opening.data?.['diversified'] as
      | Record<string, unknown>
      | undefined;
    const contractTerms = diversified?.['contractTerms'] as
      | Record<string, unknown>
      | undefined;
    expect(contractTerms?.['contractedFloorShare']).toBe(
      ENERGY_CONTRACTED_FLOOR_SHARE,
    );
    expect(contractTerms?.['gridExportShare']).toBe(ENERGY_GRID_EXPORT_SHARE);
    expect(contractTerms?.['settlementDueDay']).toBe(ENERGY_SETTLEMENT_DAYS);
    expect(contractTerms?.['windReferenceMs']).toBe(ENERGY_WIND_REFERENCE_MS);
    expect(contractTerms?.['decommissionShare']).toBe(
      DIVERSIFIED_DECOMMISSION_SHARE,
    );
    expect(contractTerms?.['resaleShare']).toBe(DIVERSIFIED_RESALE_SHARE);
    expect(contractTerms?.['decommissionDischargeTrigger']).toBe(
      'retire_enterprise',
    );
    expect(diversified?.['energySiteStatus']).toEqual([]);

    const fieldId = base.fields[0]?.id ?? 'F-001';
    const converted = await toolCall(before, 'convert_field_to_energy', {
      fieldId,
      technology: 'solar',
    });
    expect(converted.code).toBe('OK');
    const due = createSession({
      ...run,
      state: {
        ...before.run.state,
        clock: clockAtTick((ENERGY_SETTLEMENT_DAYS - 1) * PHASES_PER_DAY),
      },
    });
    const settled = await toolCall(due, 'settle_energy_contracts', {});
    expect(settled.code).toBe('OK');
    const after = await toolCall(due, 'get_observation', {});
    const status = (after.data?.['diversified'] as Record<string, unknown>)?.[
      'energySiteStatus'
    ] as readonly Record<string, unknown>[] | undefined;
    expect(status).toHaveLength(1);
    expect(status?.[0]?.['lastSettledYearIndex']).toBe(0);
    expect(Number(status?.[0]?.['lastSettledKwhGenerated'])).toBeGreaterThan(0);
    const afterTerms = (after.data?.['diversified'] as Record<string, unknown>)
      ?.contractTerms as Record<string, unknown> | undefined;
    expect(afterTerms?.['decommissionLiabilityCents']).toBeGreaterThan(0);
  });

  test('F-53-4 caller revenueCents and priceCents are rejected, not silently dropped', async () => {
    const run = await createRun({ seed: '53-reject-revenue-arg' });
    const base = unstakedFarm(ENERGY_SETTLEMENT_DAYS);
    const session = createSession({ ...run, state: base });
    const fieldId = base.fields[0]?.id ?? 'F-001';
    await toolCall(session, 'convert_field_to_energy', {
      fieldId,
      technology: 'solar',
    });
    const rejectedRevenue = await toolCall(session, 'settle_energy_contracts', {
      revenueCents: 1,
    });
    expect(rejectedRevenue.code).toBe('VALIDATION_ERROR');
    const rejectedPrice = await toolCall(session, 'settle_energy_contracts', {
      priceCents: 1,
    });
    expect(rejectedPrice.code).toBe('VALIDATION_ERROR');
    const sites = session.run.state.extendedSystems?.diversified?.energySites;
    expect(sites?.[0]?.lastSettledYearIndex).toBeUndefined();
  });

  test('F-53-5 decommission trigger is published as divestiture', async () => {
    const run = await createRun({ seed: '53-decommission-trigger' });
    const state = unstakedFarm();
    const session = createSession({ ...run, state });
    const status = await toolCall(session, 'get_enterprise_status', {});
    expect(status.code).toBe('OK');
    const weather = status.data?.['energyWeather'] as
      | Record<string, unknown>
      | undefined;
    expect(weather?.['decommissionDischargeTrigger']).toBe('retire_enterprise');
  });
});
