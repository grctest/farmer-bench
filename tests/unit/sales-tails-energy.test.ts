/** Seeded energy/byproduct tail counterfactuals: meter, catalog prices, gates. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  BIOGAS_REVENUE_IS_FLAT,
  byproductSaleGate,
  energyWeatherSeedForState,
} from '../../src/farmbench/engine/diversified-enterprises.ts';
import {
  catalogPowerPrices,
  creditStandalonePowerSurplus,
  installGenerator,
  POWER_BUY_CENTS_PER_KWH,
  POWER_EXPORT_CENTS_PER_KWH,
  powerExportQuoteCents,
  reportGridOutage,
  settlePowerExport,
  standalonePowerSurplusKwh,
} from '../../src/farmbench/engine/power-system.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { computeNav } from '../../src/farmbench/engine/scoring.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';

// @lat: [[unit#Unit test suite#sales-tails-energy]]
const catalog = await loadCatalogBundle();

function meteredState(kwh: number): FarmState {
  const base = installGenerator(buildStartingState(catalog), 20, 100);
  return creditStandalonePowerSurplus(base, kwh);
}

describe('sales tails: energy and byproducts', () => {
  test('a standalone surplus path is capacity-bound and grid-gated', () => {
    const base = installGenerator(buildStartingState(catalog), 20, 100);
    expect(standalonePowerSurplusKwh(base, 100)).toBe(100);
    expect(standalonePowerSurplusKwh(base, 10_000)).toBe(480);
    const metered = creditStandalonePowerSurplus(base, 100);
    expect(metered.extendedSystems?.power?.exportMeterKwh).toBe(100);
    const outage = reportGridOutage(base, 2);
    if (!outage.ok) throw new Error(outage.code);
    expect(standalonePowerSurplusKwh(outage.state, 100)).toBe(0);
    expect(creditStandalonePowerSurplus(outage.state, 100)).toBe(outage.state);
  });

  test('export settlement uses catalog prices instead of caller marks', () => {
    const state = meteredState(100);
    const defaultQuote = powerExportQuoteCents(state);
    expect(defaultQuote.tariffCentsPerKwh).toBe(POWER_EXPORT_CENTS_PER_KWH);
    expect(defaultQuote.buyCentsPerKwh).toBe(POWER_BUY_CENTS_PER_KWH);
    const catalogQuote = powerExportQuoteCents(state, {
      exportCentsPerKwh: 12,
      buyCentsPerKwh: 9,
    });
    expect(catalogQuote.creditCents).toBe(1_200);
    expect(catalogQuote.buyCentsPerKwh).toBe(9);
    expect(
      catalogPowerPrices({ exportCentsPerKwh: -1 }).exportCentsPerKwh,
    ).toBe(POWER_EXPORT_CENTS_PER_KWH);

    const settled = settlePowerExport(state, state.clock, {
      exportCentsPerKwh: 12,
    });
    expect(settled.ok).toBe(true);
    if (!settled.ok) return;
    expect(settled.data.creditCents).toBe(1_200);
    expect(settled.state.finance.cashCents).toBe(
      state.finance.cashCents + 1_200,
    );
    expect(settled.state.extendedSystems?.power?.exportMeterKwh).toBe(0);
    expect(settlePowerExport(settled.state, settled.state.clock).ok).toBe(
      false,
    );
  });

  test('metered export is a NAV receivable until settlePowerExport posts cash', () => {
    const base = installGenerator(buildStartingState(catalog), 20, 100);
    const metered = creditStandalonePowerSurplus(base, 100_000);
    expect(metered.extendedSystems?.power?.exportMeterKwh).toBe(480);
    expect(metered.finance.cashCents).toBe(base.finance.cashCents);
    const quote = powerExportQuoteCents(metered);
    expect(quote.creditCents).toBeGreaterThan(0);
    expect(computeNav(metered).receivables).toBe(
      computeNav(base).receivables + quote.creditCents,
    );
    const settled = settlePowerExport(metered, metered.clock);
    if (!settled.ok) throw new Error(settled.code);
    expect(settled.state.finance.cashCents).toBe(
      metered.finance.cashCents + quote.creditCents,
    );
    expect(computeNav(settled.state).total).toBe(computeNav(metered).total);
  });

  test('weather seed dependency is published from run config', () => {
    const base = buildStartingState(catalog);
    const seeded: FarmState = {
      ...base,
      runConfig: { ...(base.runConfig ?? {}), weatherSeed: 'sales-tails-seed' },
    };
    expect(energyWeatherSeedForState(seeded)).toBe('sales-tails-seed');
    expect(energyWeatherSeedForState(base).length).toBeGreaterThan(0);
  });

  test('seed and digestate lots honestly reject sale', () => {
    expect(BIOGAS_REVENUE_IS_FLAT).toBe(true);
    const seedGate = byproductSaleGate('seed-corn');
    expect(seedGate.code).toBe('NOT_SELLABLE');
    expect(seedGate.enablingTool).toBe('order_input');
    const digestateGate = byproductSaleGate('digestate');
    expect(digestateGate.code).toBe('NOT_SELLABLE');
    expect(digestateGate.enablingTool).toBe('apply_digestate');
    expect(byproductSaleGate('corn').code).toBe('OK');
  });
});
