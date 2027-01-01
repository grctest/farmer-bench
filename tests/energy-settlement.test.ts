import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../src/farmbench/catalog/loader.ts';
import { PHASES_PER_DAY } from '../src/farmbench/core/calendar.ts';
import {
  buildDigester,
  convertFieldToEnergy,
  DIGESTATE_KG_PER_HEAD_PER_SEASON,
  DIGESTER_ANNUAL_REVENUE_CENTS,
  DIGESTER_CAPITAL_CENTS,
  DIGESTER_FEEDSTOCK_KG_PER_HEAD_PER_SEASON,
  DIVERSIFIED_DECOMMISSION_SHARE,
  diversifiedDecommissionLiabilityCents,
  ENERGY_SETTLEMENT_DAYS,
  ENERGY_WIND_REFERENCE_MS,
  settleBiogasRevenue,
  settleEnergyContracts,
} from '../src/farmbench/engine/diversified-enterprises.ts';
import { accountBalanceCents } from '../src/farmbench/engine/ledger.ts';
import { buildStartingState } from '../src/farmbench/engine/scenario.ts';
import { assertDiversifiedState } from '../src/farmbench/engine/state/invariants-extra.ts';
import type { FarmState } from '../src/farmbench/engine/state/types.ts';
import { findTool } from '../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();

function fundedState(head = 150): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    finance: { ...base.finance, cashCents: 500_000_000 },
    livestock: base.livestock.map((herd) => ({
      ...herd,
      head,
      manureKg: head * DIGESTER_FEEDSTOCK_KG_PER_HEAD_PER_SEASON,
    })),
    fields: base.fields.map(({ cropStand: _cropStand, ...field }) => field),
    runConfig: { ...base.runConfig, weatherSeed: 'energy-settlement-seed' },
  };
}

function openField(state: FarmState): string {
  return state.fields[0]?.id ?? 'F-001';
}

function installedDigester(): FarmState {
  const state = fundedState();
  const built = buildDigester(state, state.clock);
  if (!built.ok) throw new Error('digester build failed');
  return built.state;
}

// @lat: [[enterprise-economics#Enterprise economics#Ancillary income]]
describe('energy settlement: decommission liability', () => {
  test('build stamps the published digester liability and the invariant accepts it', () => {
    const state = fundedState();
    const built = buildDigester(state, state.clock);
    expect(built.ok).toBe(true);
    if (!built.ok) return;
    const expected = Math.round(
      DIGESTER_CAPITAL_CENTS * DIVERSIFIED_DECOMMISSION_SHARE,
    );
    expect(expected).toBe(200_000);
    expect(built.data?.['decommissionLiabilityCents']).toBe(expected);
    const digester = built.state.extendedSystems?.diversified?.digesters[0];
    expect(digester?.decommissionLiabilityCents).toBe(expected);
    expect(diversifiedDecommissionLiabilityCents(built.state)).toBe(expected);
    expect(accountBalanceCents(built.state.ledger, 'accounts_payable')).toBe(
      expected,
    );
    expect(() => assertDiversifiedState(built.state)).not.toThrow();
    expect(buildDigester(built.state, state.clock).ok).toBe(false);
  });

  test('retiring a digester discharges the liability once and reports cash paid', () => {
    const built = installedDigester();
    const retire = findTool('retire_enterprise');
    expect(retire).toBeDefined();
    const retired = retire!.invoke(built, { target: 'digester' });
    expect(retired.code).toBe('OK');
    expect(
      (retired.data as Record<string, unknown>)[
        'releasedDecommissionLiabilityCents'
      ],
    ).toBe(200_000);
    expect(
      (retired.data as Record<string, unknown>)['decommissionCashPaidCents'],
    ).toBe(200_000);
    expect(
      (retired.data as Record<string, unknown>)['unpaidDecommissionCents'],
    ).toBe(0);
    expect(accountBalanceCents(retired.state.ledger, 'accounts_payable')).toBe(
      0,
    );
    expect(diversifiedDecommissionLiabilityCents(retired.state)).toBe(0);
    expect(() => assertDiversifiedState(retired.state)).not.toThrow();
    expect(retire!.invoke(retired.state, { target: 'digester' }).code).toBe(
      'NOT_FOUND',
    );
  });
});

// @lat: [[tests/unit#Automation and energy readiness fixes#Energy export meter durability and settlement gates]]
describe('energy settlement: one canonical export handler', () => {
  test('both names preserve ALREADY_SETTLED on a second same-year claim', () => {
    const state = fundedState();
    const metered: FarmState = {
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
    const canonicalTool = findTool('sell_power_export');
    const aliasTool = findTool('settle_power_export');
    expect(canonicalTool).toBeDefined();
    expect(aliasTool).toBeDefined();
    const first = canonicalTool!.invoke(metered, { priceCents: 1 });
    expect(first.code).toBe('OK');
    expect((first.data as Record<string, unknown>)['canonicalTool']).toBe(
      'sell_power_export',
    );
    expect((first.data as Record<string, unknown>)['ignoredArgs']).toEqual([
      'priceCents',
    ]);

    const power = first.state.extendedSystems?.power;
    expect(power).toBeDefined();
    const reMettered: FarmState = {
      ...first.state,
      extendedSystems: {
        ...first.state.extendedSystems,
        power: { ...power!, exportMeterKwh: 1_000 },
      },
    };
    const aliasSecond = aliasTool!.invoke(reMettered, {});
    const canonicalSecond = canonicalTool!.invoke(reMettered, {});
    expect(aliasSecond.code).toBe('ALREADY_SETTLED');
    expect(canonicalSecond.code).toBe('ALREADY_SETTLED');
    expect((aliasSecond.data as Record<string, unknown>)['aliasOf']).toBe(
      'sell_power_export',
    );
    expect(aliasSecond.state).toBe(reMettered);
    expect(canonicalSecond.state).toBe(reMettered);
  });
});

// @lat: [[tests/unit#Automation and energy readiness fixes#Energy weather and annual settlement readouts]]
describe('energy settlement: wind multiplier readout and regime ordering', () => {
  test('status exposes a persisted, invariant-bounded wind multiplier', () => {
    const state = fundedState();
    const converted = convertFieldToEnergy(
      state,
      openField(state),
      'wind',
      state.clock,
      1,
    );
    if (!converted.ok) throw new Error('conversion failed');
    const bounded = settleEnergyContracts(
      converted.state,
      { ...state.clock, day: ENERGY_SETTLEMENT_DAYS },
      {
        windMultiplier: 99,
      },
    );
    expect(bounded.ok).toBe(true);
    if (!bounded.ok) return;
    const site = bounded.state.extendedSystems?.diversified?.energySites[0];
    expect(site?.lastSettledWindMultiplier).toBe(2);
    expect(() => assertDiversifiedState(bounded.state)).not.toThrow();
    const status = findTool('get_enterprise_status')!.invoke(bounded.state, {});
    const sites = (status.data as Record<string, unknown>)[
      'energySiteStatus'
    ] as readonly Record<string, unknown>[];
    expect(sites).toHaveLength(1);
    expect(sites[0]?.['lastSettledWindMultiplier']).toBe(2);
    expect(sites[0]?.['energyWindReferenceMs']).toBe(ENERGY_WIND_REFERENCE_MS);
  });

  test('wet, cool, drought and heat regimes order wind generation as published', () => {
    const state = fundedState();
    const converted = convertFieldToEnergy(
      state,
      openField(state),
      'wind',
      state.clock,
      1,
    );
    if (!converted.ok) throw new Error('conversion failed');
    const settleTool = findTool('settle_energy_contracts');
    expect(settleTool).toBeDefined();
    const generation = (kind: string): number => {
      const regimeState: FarmState = {
        ...converted.state,
        clock: {
          ...converted.state.clock,
          day: ENERGY_SETTLEMENT_DAYS,
          ticks: (ENERGY_SETTLEMENT_DAYS - 1) * PHASES_PER_DAY,
        },
        climate: {
          ...state.climate,
          regime: {
            id: `R-${kind}`,
            regimeId: kind,
            kind: kind as 'wet' | 'cool' | 'drought' | 'neutral' | 'heat',
            startedYearIndex: 0,
            startedDay: 1,
            endsYearIndex: 2,
            endsDay: 365,
            severity: 1,
          },
        },
      };
      const result = settleTool!.invoke(regimeState, {});
      expect(result.code).toBe('OK');
      return Number(
        (result.data as Record<string, unknown>)['kwhGenerated'] ?? 0,
      );
    };
    const wet = generation('wet');
    const cool = generation('cool');
    const drought = generation('drought');
    const neutral = generation('neutral');
    const heat = generation('heat');
    expect(wet).toBeGreaterThan(cool);
    expect(cool).toBeGreaterThan(drought);
    expect(drought).toBeGreaterThan(heat);
    expect(neutral).toBeGreaterThan(heat);
  });
});

// @lat: [[tests/unit#Final energy guards and coproduct reporting]]
describe('energy settlement: digestate cost basis', () => {
  test('settlement posts a matching production cost instead of free coproduct income', () => {
    const built = installedDigester();
    const due = {
      ...built,
      clock: { ...built.clock, day: ENERGY_SETTLEMENT_DAYS },
    };
    const settled = settleBiogasRevenue(due, due.clock);
    expect(settled.ok).toBe(true);
    if (!settled.ok) return;
    const head = built.livestock.reduce((total, herd) => total + herd.head, 0);
    const valueCents = head * DIGESTATE_KG_PER_HEAD_PER_SEASON * 2;
    const costCents = head * DIGESTATE_KG_PER_HEAD_PER_SEASON * 1;
    expect(accountBalanceCents(settled.state.ledger, 'other_income')).toBe(
      DIGESTER_ANNUAL_REVENUE_CENTS + valueCents,
    );
    expect(settled.revenueCents).toBe(DIGESTER_ANNUAL_REVENUE_CENTS);
    expect(settled.data?.['netCashCents']).toBe(
      DIGESTER_ANNUAL_REVENUE_CENTS - valueCents - costCents,
    );
    expect(settled.data?.['digestateProductionCostCents']).toBe(valueCents);
    expect(
      settled.state.ledger.postings.some(
        (posting) =>
          posting.memo === 'Digestate production cost basis' &&
          posting.entries.some(
            (entry) =>
              entry.accountId === 'fertilizer' &&
              entry.direction === 'debit' &&
              entry.amountCents === valueCents,
          ),
      ),
    ).toBe(true);
    const toolResult = findTool('settle_biogas_revenue')!.invoke(due, {});
    expect(toolResult.code).toBe('OK');
    expect((toolResult.data as Record<string, unknown>)['flatCashCents']).toBe(
      DIGESTER_ANNUAL_REVENUE_CENTS,
    );
    expect(
      (toolResult.data as Record<string, unknown>)['digestateCoproductCents'],
    ).toBeGreaterThan(0);
  });
});
