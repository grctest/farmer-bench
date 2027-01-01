/** Acceptance tests for cross-wave NAV buckets, crew-slot automation and lever routing. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  type AutomationAssetState,
  automationLabourHoursForState,
} from '../../src/farmbench/engine/automation-assets.ts';
import {
  addInfrastructureAsset,
  infrastructureRegistrationCostCents,
} from '../../src/farmbench/engine/infrastructure-assets.ts';
import { visibleProfitOpportunities } from '../../src/farmbench/engine/profit-opportunities.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { overheadReserveHoursForState } from '../../src/farmbench/engine/scheduler/capacity.ts';
import {
  assertNavBreakdownReconciles,
  computeDetailedNav,
  computeNav,
} from '../../src/farmbench/engine/scoring.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';

// @lat: [[unit#Unit test suite#crossfixes-scoring-scheduler]]
const catalog = await loadCatalogBundle();

describe('crossfix infrastructure NAV bucket', () => {
  test('registration is valued once and a failure writes NAV down once', () => {
    const base = buildStartingState(catalog);
    const before = computeNav(base);
    const registered = addInfrastructureAsset(base, {
      id: 'INFRA-CROSS-1',
      kind: 'culvert',
      conditionPct: 100,
      repairCostCents: 20_000,
    });
    const basis = infrastructureRegistrationCostCents('culvert');
    const after = computeNav(registered);
    expect(after.infrastructureAssetNavCents).toBe(
      (before.infrastructureAssetNavCents ?? 0) + basis,
    );
    expect(after.structures - before.structures).toBe(basis);
    expect(after.total - before.total).toBe(basis);
    assertNavBreakdownReconciles(after);

    const failed: FarmState = {
      ...registered,
      extendedSystems: {
        ...registered.extendedSystems,
        infrastructure: {
          assets:
            registered.extendedSystems?.infrastructure?.assets.map((asset) =>
              asset.id === 'INFRA-CROSS-1'
                ? { ...asset, failed: true, conditionPct: 85 }
                : asset,
            ) ?? [],
        },
      },
    };
    const written = computeNav(failed);
    const expected =
      (before.infrastructureAssetNavCents ?? 0) +
      Math.round(basis * 0.85) -
      20_000;
    expect(written.infrastructureAssetNavCents).toBe(expected);
    expect(written.total).toBeLessThan(after.total);
    assertNavBreakdownReconciles(written);
    expect(computeDetailedNav(failed).infrastructureAssetNavCents).toBe(
      expected,
    );
    expect(after.infrastructureAssetNavCents).toBeGreaterThan(0);
  });

  test('a farm without the seam stays exactly neutral', () => {
    const base = buildStartingState(catalog);
    const withoutSeam: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        infrastructure: { assets: [] },
      },
    };
    const nav = computeNav(withoutSeam);
    expect(nav.infrastructureAssetNavCents).toBe(0);
    assertNavBreakdownReconciles(nav);
  });
});

describe('crossfix crew-slot automation hook', () => {
  test('published net labour saving reduces the daily overhead reserve', () => {
    const base = buildStartingState(catalog);
    const herdId = base.livestock[0]?.id;
    const asset: AutomationAssetState = {
      id: 'AUTO-CROSS-1',
      kind: 'auto_feeder',
      ...(herdId === undefined ? {} : { linkedId: herdId }),
      installedYearIndex: 0,
      installedDay: 1,
      conditionPct: 100,
    };
    const automated: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        automationAssets: { assets: [asset] },
      },
      automation: {
        rules: [
          {
            id: 'RULE-CROSS-FEED',
            kind: 'auto_feeder',
            ...(herdId === undefined ? {} : { herdId }),
            assetId: 'AUTO-CROSS-1',
            enabled: true,
            createdYearIndex: 0,
            createdDay: 1,
          },
        ],
      },
    };
    const saved = automationLabourHoursForState(automated).netHoursSavedPerDay;
    expect(saved).toBeGreaterThan(0);
    const plainReserve = overheadReserveHoursForState(base);
    const automatedReserve = overheadReserveHoursForState(automated);
    expect(automatedReserve).toBeLessThan(plainReserve);
    const expectedReserve = Math.max(
      0.5,
      Math.round((plainReserve - saved) * 1000) / 1000,
    );
    expect(automatedReserve).toBe(expectedReserve);
  });
});

describe('crossfix power export lever routing', () => {
  test('a metered balance advertises the meter tool, an empty meter the contract tool', () => {
    const base = buildStartingState(catalog);
    const site = {
      id: 'ENERGY-CROSS-1',
      fieldId: base.fields[0]?.id ?? 'F-001',
      technology: 'solar' as const,
      acres: 1,
      installedYearIndex: 0,
      installedDay: 1,
      capitalCents: 1_000_000,
      annualRevenueCents: 0,
      decommissionLiabilityCents: 0,
    };
    const unmetered: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        diversified: { events: [], energySites: [site], digesters: [] },
      },
    };
    expect(
      visibleProfitOpportunities(unmetered).find(
        (item) => item.id === 'sell_power_export',
      )?.tool,
    ).toBe('settle_energy_contracts');
    const metered: FarmState = {
      ...unmetered,
      extendedSystems: {
        ...unmetered.extendedSystems,
        power: {
          gridUp: true,
          generatorKw: 0,
          generatorFuelL: 0,
          autoTransfer: false,
          outageDaysRemaining: 0,
          exportMeterKwh: 1000,
        },
      },
    };
    expect(
      visibleProfitOpportunities(metered).find(
        (item) => item.id === 'sell_power_export',
      )?.tool,
    ).toBe('sell_power_export');
  });
});
