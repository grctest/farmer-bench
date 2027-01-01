/** Environmental readiness: solar-radiation generation farmer fixes (F-01..F-11). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { PHASES_PER_DAY } from '../../../src/farmbench/core/calendar.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import {
  convertFieldToEnergy,
  ENERGY_LEASE_CENTS_PER_KWH,
  ENERGY_SETTLEMENT_DAYS,
  energyConversionQuote,
  energyPaybackYears,
  settleEnergyContracts,
} from '../../../src/farmbench/engine/diversified-enterprises.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import {
  powerExportQuoteCents,
  settlePowerExport,
} from '../../../src/farmbench/engine/power-system.ts';
import {
  opportunityAvailabilityReport,
  visibleProfitOpportunities,
} from '../../../src/farmbench/engine/profit-opportunities.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { computeNav } from '../../../src/farmbench/engine/scoring.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  dailyWeather,
  forecastWeather,
  forecastWeatherWithConfidence,
} from '../../../src/farmbench/engine/weather.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { lensCounterfactualSpec } from '../../../src/farmbench/runner/lifecycle-drivers-environmental.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();

function openState(extraCash = 0): FarmState {
  const base = buildStartingState(catalog);
  const ledger =
    extraCash > 0
      ? postLedgerEntry(base.ledger, base.clock, 'test funding', [
          { accountId: 'cash', direction: 'debit', amountCents: extraCash },
          {
            accountId: 'owner_equity',
            direction: 'credit',
            amountCents: extraCash,
          },
        ])
      : base.ledger;
  return {
    ...base,
    ledger,
    finance: {
      ...base.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
    fields: base.fields.map(({ cropStand: _cropStand, ...field }) => field),
    runConfig: { ...base.runConfig, weatherSeed: 'solar-readiness-seed' },
  };
}

function taxDay(state: FarmState, day: number): FarmState {
  return {
    ...state,
    clock: clockAtTick((day - 1) * PHASES_PER_DAY),
  };
}

function withGrid(state: FarmState, gridUp: boolean): FarmState {
  const power = state.extendedSystems?.power;
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      power: {
        gridUp,
        generatorKw: power?.generatorKw ?? 0,
        generatorFuelL: power?.generatorFuelL ?? 0,
        autoTransfer: power?.autoTransfer ?? false,
        outageDaysRemaining: power?.outageDaysRemaining ?? 0,
        exportMeterKwh: power?.exportMeterKwh ?? 0,
      },
    },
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
  return (await invokeTool(
    session as never,
    name,
    args as never,
  )) as unknown as LooseToolResult;
}

describe('solar-radiation readiness fixes', () => {
  test('F-01 a hosted solar lease is a capex-free, NAV-positive one-season path', () => {
    const opened = openState(0);
    const state: FarmState = {
      ...opened,
      finance: { ...opened.finance, cashCents: 0 },
    };
    const fieldId = state.fields[0]?.id ?? 'F-001';
    const converted = convertFieldToEnergy(
      state,
      fieldId,
      'solar',
      state.clock,
      1,
      'lease',
    );
    expect(converted.ok).toBe(true);
    if (!converted.ok) return;
    expect(converted.data?.['capitalCents']).toBe(0);
    expect(converted.data?.['decommissionLiabilityCents']).toBe(0);
    expect(converted.data?.['paybackYears']).toBe(0);
    expect(converted.data?.['paybackBasis']).toBe('catalog');
    const site = converted.state.extendedSystems?.diversified?.energySites[0];
    expect(site?.financing).toBe('lease');
    expect(energyPaybackYears('solar', site)).toBe(0);
    const settled = settleEnergyContracts(
      converted.state,
      { ...state.clock, day: ENERGY_SETTLEMENT_DAYS },
      { solarMjSeasonTotal: 5_600 },
    );
    expect(settled.ok).toBe(true);
    if (!settled.ok) return;
    expect(settled.revenueCents).toBeGreaterThan(0);
    expect(computeNav(settled.state).total).toBeGreaterThan(
      computeNav(state).total,
    );
    // Lease pays the per-kWh host rate, not the export meter.
    expect(settled.data?.['exportKwh']).toBe(0);
    expect(settled.revenueCents).toBe(
      Math.round(
        Number(settled.data?.['kwhGenerated']) * ENERGY_LEASE_CENTS_PER_KWH,
      ),
    );
  });

  test('F-02 quotes publish the per-acre diagnostics and whole-field capital', () => {
    const opened = openState(0);
    const state: FarmState = {
      ...opened,
      finance: { ...opened.finance, cashCents: 10_000_000 },
    };
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const full = energyConversionQuote(state, field.id, 'solar');
    expect(full.affordable).toBe(false);
    expect(full.minStageAcres).toBe(1);
    expect(full.minCapitalCents).toBe(900_000);
    expect(full.affordableAcres).toBeGreaterThanOrEqual(1);
    expect(full.acres).toBe(field.acres);
    // A conversion is whole-field: the requested acreage is echoed, not staged.
    const requested = energyConversionQuote(state, field.id, 'solar', 1);
    expect(requested.acres).toBe(field.acres);
    expect(requested.requestedAcres).toBe(1);
    expect(requested.capitalCents).toBe(field.acres * 900_000);
    expect(requested.affordable).toBe(false);
    expect(requested.paybackBasis).toBe('catalog');

    const observation = buildObservation(state, { seed: 'solar-readiness' });
    const quotes = observation.diversified?.energyQuotes ?? [];
    const solar = quotes.find(
      (quote) => quote.fieldId === field.id && quote.technology === 'solar',
    );
    expect(solar?.minStageAcres).toBe(1);
    expect(solar?.minCapitalCents).toBe(900_000);
    expect(solar?.affordableAcres).toBeGreaterThanOrEqual(1);
    expect(solar?.leaseCapitalCents).toBe(0);
    expect(solar?.financingModes).toContain('lease');

    const status = findTool('get_enterprise_status')!.invoke(state, {});
    const economics = status.data?.['energyEconomics'] as Record<
      string,
      Record<string, unknown>
    >;
    const stagedQuote = economics['solar']?.['stagedQuote'] as
      | Record<string, unknown>
      | undefined;
    expect(stagedQuote?.['minStageAcres']).toBe(1);
    expect(stagedQuote?.['minCapitalCents']).toBe(900_000);
  });

  test('F-03 a mid-season site is priced on its actual operating-day solar window', () => {
    const base = openState(100_000_000);
    const installed = taxDay(base, 200);
    const converted = convertFieldToEnergy(
      installed,
      installed.fields[0]?.id ?? 'F-001',
      'solar',
      installed.clock,
      1,
    );
    if (!converted.ok) throw new Error('conversion failed');
    const daily = (day: number) => day;
    const settled = settleEnergyContracts(
      converted.state,
      { ...installed.clock, day: ENERGY_SETTLEMENT_DAYS },
      { solarMjSeasonTotal: 66_795, dailySolarMj: daily },
    );
    expect(settled.ok).toBe(true);
    if (!settled.ok) return;
    const expectedWindow = ((200 + 365) * (365 - 200 + 1)) / 2;
    const site = settled.state.extendedSystems?.diversified?.energySites[0];
    expect(site?.lastSettledSolarMjTotal).toBe(expectedWindow);
    const totals = settled.data?.['siteSolarMjTotals'] as
      | readonly { siteId: string; solarMjTotal: number }[]
      | undefined;
    expect(totals?.[0]?.solarMjTotal).toBe(expectedWindow);
    // The old prorated full-year total would have been far larger.
    expect(expectedWindow).toBeLessThan(66_795 * 0.9);
  });

  test('F-04 the energy profit lever disappears once no field is convertible', () => {
    const fresh = openState();
    expect(
      opportunityAvailabilityReport(fresh).find((row) => row.id === 'energy')
        ?.available,
    ).toBe(true);
    const allConverted: FarmState = {
      ...fresh,
      fields: fresh.fields.map((field) => ({
        ...field,
        cropStand: undefined,
        energyUse: {
          technology: 'solar' as const,
          installedYearIndex: 0,
          installedDay: 1,
        },
      })),
    };
    expect(
      opportunityAvailabilityReport(allConverted).find(
        (row) => row.id === 'energy',
      )?.available,
    ).toBe(false);
    const lever = visibleProfitOpportunities(allConverted).find(
      (row) => row.id === 'energy',
    );
    expect(lever).toBeUndefined();
    // A zero-cash farm still has a reachable hosted-lease path.
    const zeroCash = { ...fresh, finance: { ...fresh.finance, cashCents: 0 } };
    expect(
      opportunityAvailabilityReport(zeroCash).find((row) => row.id === 'energy')
        ?.available,
    ).toBe(true);
  });

  test('F-05 get_field_status publishes the energy seam after conversion', async () => {
    const state = openState(100_000_000);
    const fieldId = state.fields[0]?.id ?? 'F-001';
    const converted = convertFieldToEnergy(
      state,
      fieldId,
      'solar',
      state.clock,
      1,
    );
    if (!converted.ok) throw new Error('conversion failed');
    const run = await createRun({ seed: 'solar-field-status' });
    const session = createSession({ ...run, state: converted.state });
    const result = await toolCall(session, 'get_field_status', {
      field_ids: [fieldId],
    });
    expect(result.code).toBe('OK');
    const rows = result.data?.['fields'] as readonly Record<string, unknown>[];
    const row = rows?.[0];
    expect(row?.['energyUse']).toBeDefined();
    expect((row?.['energyUse'] as { technology?: string })?.technology).toBe(
      'solar',
    );
    expect(row?.['energySiteId']).toBe(
      converted.state.extendedSystems?.diversified?.energySites[0]?.id,
    );
    expect(row?.['energyEnablingTool']).toBe('get_enterprise_status');
  });

  test('F-06 the solar prompt lens prices real regime-driven settlement, not a proxy', () => {
    const spec = lensCounterfactualSpec('solar-radiation-generation-farmer');
    expect(spec.proxy).toBeUndefined();
    expect(spec.seam).toContain('settle_energy_contracts');
    const state = openState();
    const carefulNav = computeNav(spec.transform(state, 'careful')).total;
    const controlNav = computeNav(spec.transform(state, 'control')).total;
    expect(carefulNav).toBeGreaterThan(controlNav);
  });

  test('F-07 grid-down settlement retains metered export and reports it stranded', () => {
    const state = withGrid(openState(200_000_000), false);
    const converted = convertFieldToEnergy(
      state,
      state.fields[0]?.id ?? 'F-001',
      'solar',
      state.clock,
      1,
    );
    if (!converted.ok) throw new Error('conversion failed');
    const settled = settleEnergyContracts(
      converted.state,
      { ...state.clock, day: ENERGY_SETTLEMENT_DAYS },
      { solarMjSeasonTotal: 5_600 },
    );
    expect(settled.ok).toBe(true);
    if (!settled.ok) return;
    expect(settled.data?.['gridDown']).toBe(true);
    expect(Number(settled.data?.['exportStrandedKwh'])).toBeGreaterThan(0);
    // The kWh stay on the meter for later settlement rather than vanishing.
    const meter = settled.state.extendedSystems?.power?.exportMeterKwh ?? 0;
    expect(meter).toBe(Number(settled.data?.['exportKwh']));
    expect(powerExportQuoteCents(settled.state).gridDown).toBe(true);
    const refused = settlePowerExport(settled.state, settled.state.clock);
    expect(refused.ok).toBe(false);
  });

  test('F-08 observation stops quoting fields already converted', () => {
    const state = openState(200_000_000);
    const fieldId = state.fields[0]?.id ?? 'F-001';
    const converted = convertFieldToEnergy(
      state,
      fieldId,
      'solar',
      state.clock,
      1,
    );
    if (!converted.ok) throw new Error('conversion failed');
    const observation = buildObservation(converted.state, {
      seed: 'solar-readiness',
    });
    const quotes = observation.diversified?.energyQuotes ?? [];
    expect(quotes.some((quote) => quote.fieldId === fieldId)).toBe(false);
  });

  test('F-09 paybackBasis distinguishes advisory from metered payback', () => {
    expect(energyPaybackYears('solar')).toBe(7.5);
    const state = openState(200_000_000);
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const quote = energyConversionQuote(state, field.id, 'solar');
    expect(quote.paybackBasis).toBe('catalog');
    const converted = convertFieldToEnergy(
      state,
      field.id,
      'solar',
      state.clock,
      1,
    );
    if (!converted.ok) throw new Error('conversion failed');
    expect(converted.data?.['paybackBasis']).toBe('catalog');
    const preStatus = findTool('get_enterprise_status')!.invoke(
      converted.state,
      {},
    );
    const preEconomics = preStatus.data?.['energyEconomics'] as Record<
      string,
      Record<string, unknown>
    >;
    expect(preEconomics['solar']?.['paybackBasis']).toBe('catalog');
    const settled = settleEnergyContracts(
      converted.state,
      { ...state.clock, day: ENERGY_SETTLEMENT_DAYS },
      { solarMjSeasonTotal: 5_600 },
    );
    if (!settled.ok) throw new Error('settlement failed');
    const postStatus = findTool('get_enterprise_status')!.invoke(
      settled.state,
      {},
    );
    const postEconomics = postStatus.data?.['energyEconomics'] as Record<
      string,
      Record<string, unknown>
    >;
    expect(postEconomics['solar']?.['paybackBasis']).toBe('metered');
  });

  test('F-10 solar forecast error is independent of the temperature draw', () => {
    let independent = false;
    for (let index = 0; index < 32 && !independent; index += 1) {
      const seed = `solar-forecast-${index}`;
      const forecast = forecastWeather(seed, 120, 2, 118);
      const truth = dailyWeather(seed, 120);
      const tNoise = forecast.tMaxC - truth.tMaxC;
      const solarError = forecast.solarMj - truth.solarMj;
      if (Math.abs(solarError - tNoise * 0.3) > 0.05) independent = true;
    }
    expect(independent).toBe(true);
    const narrow = forecastWeatherWithConfidence('solar-band', 120, 1, 119);
    const wide = forecastWeatherWithConfidence('solar-band', 120, 7, 113);
    expect(
      wide.confidence.solarMj.p90 - wide.confidence.solarMj.p10,
    ).toBeGreaterThan(
      narrow.confidence.solarMj.p90 - narrow.confidence.solarMj.p10,
    );
  });

  test('F-11 settlement points the agent at the export credit tool', async () => {
    const state = openState(200_000_000);
    const converted = convertFieldToEnergy(
      state,
      state.fields[0]?.id ?? 'F-001',
      'solar',
      state.clock,
      1,
    );
    if (!converted.ok) throw new Error('conversion failed');
    const dueState = taxDay(converted.state, ENERGY_SETTLEMENT_DAYS);
    const run = await createRun({ seed: 'solar-export-hint' });
    const session = createSession({ ...run, state: dueState });
    const result = await toolCall(session, 'settle_energy_contracts', {});
    expect(result.code).toBe('OK');
    expect(Number(result.data?.['exportKwh'])).toBeGreaterThan(0);
    expect(result.data?.['enablingTool']).toBe('sell_power_export');
    expect(Number(result.data?.['exportCreditQuoteCents'])).toBeGreaterThan(0);
  });

  test('G-02.3 get_weather_forecast defaults days to 1 when omitted', async () => {
    const run = await createRun({ seed: 'solar-forecast-default' });
    const session = createSession(run);
    const result = await toolCall(session, 'get_weather_forecast', {});
    expect(result.code).toBe('OK');
    expect(result.data?.['requestedDays']).toBe(1);
    const forecasts = result.data?.['forecasts'] as
      | readonly unknown[]
      | undefined;
    expect(forecasts?.length).toBe(1);
  });

  test('G-04.4 plant_field refuses a converted field with FIELD_IS_ENERGY_SITE', () => {
    const state = openState(200_000_000);
    const fieldId = state.fields[0]?.id ?? 'F-001';
    const converted = convertFieldToEnergy(
      state,
      fieldId,
      'solar',
      state.clock,
      1,
    );
    if (!converted.ok) throw new Error('conversion failed');
    const planted = findTool('plant_field')!.invoke(converted.state, {
      fieldId,
      crop: 'corn',
      seed_units: 1,
    });
    expect(planted.code).toBe('FIELD_IS_ENERGY_SITE');
  });
});
