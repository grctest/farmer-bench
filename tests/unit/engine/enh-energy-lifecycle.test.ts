/** Energy lifecycle: one kWh authority, once-keyed settlement and decommission. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  buildDigester,
  convertFieldToEnergy,
  DIGESTER_CAPITAL_CENTS,
  DIGESTER_FEEDSTOCK_KG_PER_HEAD_PER_SEASON,
  DIVERSIFIED_DECOMMISSION_SHARE,
  DIVERSIFIED_RESALE_SHARE,
  digesterNavDeltaCents,
  diversifiedDecommissionLiabilityCents,
  ENERGY_CONTRACTED_FLOOR_SHARE,
  ENERGY_ECONOMICS,
  ENERGY_GRID_EXPORT_SHARE,
  ENERGY_SETTLEMENT_DAYS,
  energySettlementOnceKey,
  settleBiogasRevenue,
  settleEnergyContracts,
} from '../../../src/farmbench/engine/diversified-enterprises.ts';
import {
  accountBalanceCents,
  assertLedgerBalanced,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import {
  powerExportSettlementOnceKey,
  settlePowerExport,
} from '../../../src/farmbench/engine/power-system.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { computeNav } from '../../../src/farmbench/engine/scoring.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();

interface LooseToolResult {
  readonly code: string;
  readonly state: FarmState;
  readonly data?: Record<string, unknown>;
}

function dataOf(result: { readonly data?: unknown }): Record<string, unknown> {
  return (result.data ?? {}) as Record<string, unknown>;
}

/** Funded state with crop-free fields and ample cash. */
function funded(): FarmState {
  const base = buildStartingState(catalog);
  const ledger = postLedgerEntry(base.ledger, base.clock, 'test funding', [
    { accountId: 'cash', direction: 'debit', amountCents: 100_000_000 },
    {
      accountId: 'owner_equity',
      direction: 'credit',
      amountCents: 100_000_000,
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
    runConfig: { ...base.runConfig, weatherSeed: 'energy-lifecycle-seed' },
  };
}

function openField(state: FarmState): string {
  return state.fields[0]?.id ?? 'F-001';
}

function convertedSolar(acres = 1): {
  readonly before: FarmState;
  readonly after: FarmState;
  readonly siteId: string;
  readonly siteAcres: number;
} {
  const before = funded();
  const result = convertFieldToEnergy(
    before,
    openField(before),
    'solar',
    before.clock,
    acres,
  );
  if (!result.ok) throw new TypeError('energy conversion failed');
  const siteId =
    result.state.extendedSystems?.diversified?.energySites[0]?.id ?? '';
  const siteAcres =
    result.state.extendedSystems?.diversified?.energySites[0]?.acres ?? 0;
  return { before, after: result.state, siteId, siteAcres };
}

function postingsWithOncePrefix(
  state: FarmState,
  prefix: string,
): readonly { readonly onceKey?: string }[] {
  return state.ledger.postings.filter((posting) =>
    posting.onceKey?.startsWith(prefix),
  );
}

/** Clock at the published annual settlement day. */
function dueClock(state: FarmState): FarmState['clock'] {
  return { ...state.clock, day: 365 };
}

// @lat: [[tests/unit#Automation and energy readiness fixes#Energy lifecycle once keys and decommission]]
// @lat: [[enterprise-economics#Enterprise economics#Diversified enterprises]]
describe('energy lifecycle: one settlement per site-year', () => {
  test('a metered site settles once per year and the replay posts nothing', () => {
    const { after } = convertedSolar();
    const clock = dueClock(after);
    const first = settleEnergyContracts(after, clock, {
      solarMjSeasonTotal: 1_000,
    });
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    const site = first.state.extendedSystems?.diversified?.energySites[0];
    expect(site?.lastSettledYearIndex).toBe(after.clock.yearIndex);
    const cashAfterFirst = first.state.finance.cashCents;

    const second = settleEnergyContracts(first.state, clock, {
      solarMjSeasonTotal: 1_000,
    });
    expect(second.ok).toBe(false);
    if (second.ok) return;
    expect(second.code).toBe('ALREADY_SETTLED');
    expect(
      postingsWithOncePrefix(first.state, 'energy-settlement:'),
    ).toHaveLength(1);
    expect(
      postingsWithOncePrefix(first.state, 'energy-settlement:')[0]?.onceKey ??
        '',
    ).toBe(energySettlementOnceKey(site!, first.state.clock.yearIndex));

    const nextYear: FarmState = {
      ...first.state,
      clock: {
        ...first.state.clock,
        yearIndex: first.state.clock.yearIndex + 1,
        day: 365,
      },
    };
    const third = settleEnergyContracts(nextYear, nextYear.clock, {
      solarMjSeasonTotal: 1_000,
    });
    expect(third.ok).toBe(true);
    if (!third.ok) return;
    expect(third.state.finance.cashCents).toBeGreaterThan(cashAfterFirst);
    expect(
      postingsWithOncePrefix(third.state, 'energy-settlement:'),
    ).toHaveLength(2);
  });

  test('the generation and export paths pay disjoint shares exactly once', () => {
    const { after } = convertedSolar();
    const settled = settleEnergyContracts(after, dueClock(after), {
      solarMjSeasonTotal: 1_000,
    });
    expect(settled.ok).toBe(true);
    if (!settled.ok) return;
    const data = settled.data as {
      readonly kwhGenerated: number;
      readonly contractedKwh: number;
      readonly exportKwh: number;
    };
    expect(data.exportKwh).toBe(
      Math.round(data.kwhGenerated * ENERGY_GRID_EXPORT_SHARE),
    );
    expect(data.contractedKwh + data.exportKwh).toBe(data.kwhGenerated);
    expect(settled.state.extendedSystems?.power?.exportMeterKwh).toBe(
      data.exportKwh,
    );

    const exported = settlePowerExport(settled.state, settled.state.clock);
    expect(exported.ok).toBe(true);
    if (!exported.ok) return;
    expect(exported.state.extendedSystems?.power?.exportMeterKwh).toBe(0);
    expect(
      postingsWithOncePrefix(exported.state, 'power-export-settlement:'),
    ).toHaveLength(1);
    const power = exported.state.extendedSystems?.power;
    expect(exported.data.creditCents).toBe(
      Math.round(data.exportKwh * exported.data.tariffCentsPerKwh),
    );
    expect(
      postingsWithOncePrefix(exported.state, 'power-export-settlement:')[0]
        ?.onceKey ?? '',
    ).toBe(
      powerExportSettlementOnceKey(
        exported.state.clock.yearIndex,
        power?.exportCreditSequence ?? 0,
      ),
    );

    const replay = settlePowerExport(exported.state, exported.state.clock);
    expect(replay.ok).toBe(false);
    if (replay.ok) return;
    expect(replay.code).toBe('NO_POWER_EXPORT');

    // A forged meter that re-exposes the same credit cannot pay again: the
    // ledger once key, not the ad-hoc meter stamp, refuses it.
    const {
      lastExportYearIndex: _lastYear,
      lastExportSequence: _lastSequence,
      ...forgedPower
    } = power!;
    const forged: FarmState = {
      ...exported.state,
      extendedSystems: {
        ...exported.state.extendedSystems,
        power: { ...forgedPower, exportMeterKwh: data.exportKwh },
      },
    };
    const forgedResult = settlePowerExport(forged, forged.clock);
    expect(forgedResult.ok).toBe(false);
    if (forgedResult.ok) return;
    expect(forgedResult.code).toBe('ALREADY_SETTLED');
  });

  test('the contracted floor prices the catalog contract, not caller generation', () => {
    const { after, siteAcres } = convertedSolar();
    const site = after.extendedSystems?.diversified?.energySites[0];
    expect(site?.annualRevenueCents).toBe(
      ENERGY_ECONOMICS.solar.annualRevenueCentsPerAcre * siteAcres,
    );
    const expectedFloor = Math.round(
      (site?.annualRevenueCents ?? 0) *
        ENERGY_CONTRACTED_FLOOR_SHARE *
        (1 - ENERGY_GRID_EXPORT_SHARE),
    );

    const failed = settleEnergyContracts(after, dueClock(after), {
      solarMjSeasonTotal: 0,
    });
    expect(failed.ok).toBe(true);
    if (!failed.ok) return;
    expect(failed.revenueCents).toBe(expectedFloor);

    const tiny = settleEnergyContracts(after, dueClock(after), {
      solarMjSeasonTotal: 1,
    });
    expect(tiny.ok).toBe(true);
    if (!tiny.ok) return;
    expect(tiny.revenueCents).toBeGreaterThanOrEqual(expectedFloor);

    const strong = settleEnergyContracts(after, dueClock(after), {
      solarMjSeasonTotal: 5_000,
    });
    expect(strong.ok).toBe(true);
    if (!strong.ok) return;
    expect(strong.revenueCents).toBeGreaterThan(failed.revenueCents);
  });
});

describe('energy lifecycle: decommission book, NAV and discharge', () => {
  test('one booking, one NAV read and one discharge at retirement', () => {
    const { before, after, siteId, siteAcres } = convertedSolar();
    const liability = Math.round(
      siteAcres *
        ENERGY_ECONOMICS.solar.capitalCentsPerAcre *
        DIVERSIFIED_DECOMMISSION_SHARE,
    );
    expect(
      accountBalanceCents(after.ledger, 'accounts_payable'),
    ).toBeGreaterThanOrEqual(liability);
    expect(diversifiedDecommissionLiabilityCents(after)).toBe(liability);
    expect(postingsWithOncePrefix(after, 'decommission-book:')).toHaveLength(1);

    // NAV prices the structure at its resale basis and the payable once.
    const navBefore = computeNav(before).total;
    const navAfterConversion = computeNav(after).total;
    const resale = Math.round(
      ENERGY_ECONOMICS.solar.capitalCentsPerAcre *
        DIVERSIFIED_RESALE_SHARE *
        siteAcres,
    );
    expect(navAfterConversion - navBefore).toBe(
      resale -
        ENERGY_ECONOMICS.solar.capitalCentsPerAcre * siteAcres -
        liability,
    );

    const replay = convertFieldToEnergy(
      after,
      openField(after),
      'solar',
      after.clock,
      1,
    );
    expect(replay.ok).toBe(false);

    const retire = findTool('retire_enterprise');
    expect(retire).toBeDefined();
    const retired = retire!.invoke(after, {
      target: 'energy',
    }) as unknown as LooseToolResult;
    expect(retired.code).toBe('OK');
    expect(dataOf(retired)['releasedDecommissionLiabilityCents']).toBe(
      liability,
    );
    expect(dataOf(retired)['decommissionCashPaidCents']).toBe(liability);
    expect(dataOf(retired)['unpaidDecommissionCents']).toBe(0);
    expect(accountBalanceCents(retired.state.ledger, 'accounts_payable')).toBe(
      accountBalanceCents(after.ledger, 'accounts_payable') - liability,
    );
    expect(diversifiedDecommissionLiabilityCents(retired.state)).toBe(0);
    expect(
      postingsWithOncePrefix(retired.state, 'decommission-discharge:'),
    ).toHaveLength(1);
    expect(
      retired.state.structures.some((structure) => structure.id === siteId),
    ).toBe(false);
    // Disposing at book value and discharging the payable is NAV neutral.
    expect(computeNav(retired.state).total).toBe(navAfterConversion);

    const again = retire!.invoke(retired.state, {
      target: 'energy',
    }) as unknown as LooseToolResult;
    expect(again.code).toBe('NOT_FOUND');
    expect(again.state.ledger.postings.length).toBe(
      retired.state.ledger.postings.length,
    );
    assertLedgerBalanced(retired.state.ledger);
  });

  test('a digester books and discharges its liability once and settles once a year', () => {
    const base = funded();
    const rich: FarmState = {
      ...base,
      livestock: base.livestock.map((herd) => ({
        ...herd,
        head: 150,
        manureKg: 150 * DIGESTER_FEEDSTOCK_KG_PER_HEAD_PER_SEASON,
      })),
    };
    const built = buildDigester(rich, rich.clock);
    expect(built.ok).toBe(true);
    if (!built.ok) return;
    const liability = Math.round(
      DIGESTER_CAPITAL_CENTS * DIVERSIFIED_DECOMMISSION_SHARE,
    );
    expect(diversifiedDecommissionLiabilityCents(built.state)).toBe(liability);
    expect(
      postingsWithOncePrefix(built.state, 'decommission-book:'),
    ).toHaveLength(1);
    const expectedNavDelta =
      Math.round(DIGESTER_CAPITAL_CENTS * DIVERSIFIED_RESALE_SHARE) -
      DIGESTER_CAPITAL_CENTS -
      liability;
    expect(digesterNavDeltaCents()).toBe(expectedNavDelta);

    const settled = settleBiogasRevenue(built.state, {
      ...built.state.clock,
      day: ENERGY_SETTLEMENT_DAYS,
    });
    expect(settled.ok).toBe(true);
    if (!settled.ok) return;
    const replay = settleBiogasRevenue(settled.state, {
      ...built.state.clock,
      day: ENERGY_SETTLEMENT_DAYS,
    });
    expect(replay.ok).toBe(false);
    if (replay.ok) return;
    expect(replay.code).toBe('ALREADY_SETTLED');
    expect(
      postingsWithOncePrefix(settled.state, 'biogas-settlement:'),
    ).toHaveLength(1);

    const retire = findTool('retire_enterprise')!;
    const retired = retire.invoke(settled.state, {
      target: 'digester',
    }) as unknown as LooseToolResult;
    expect(retired.code).toBe('OK');
    expect(accountBalanceCents(retired.state.ledger, 'accounts_payable')).toBe(
      accountBalanceCents(settled.state.ledger, 'accounts_payable') - liability,
    );
    expect(
      postingsWithOncePrefix(retired.state, 'decommission-discharge:'),
    ).toHaveLength(1);
    assertLedgerBalanced(retired.state.ledger);
  });
});
