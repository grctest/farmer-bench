/** Acceptance regressions for the final energy and coproduct findings. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { CALIBRATED_PROGRAMS } from '../../src/farmbench/engine/calibrated-finance.ts';
import {
  DIGESTER_ANNUAL_REVENUE_CENTS,
  DIGESTER_FEEDSTOCK_KG_PER_HEAD_PER_SEASON,
  ENERGY_SETTLEMENT_DAYS,
} from '../../src/farmbench/engine/diversified-enterprises.ts';
import { crpPaymentDay } from '../../src/farmbench/engine/finance/transfers-night.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const seed = 'final-finance-energy';

function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

/** Farm state with a credited, grid-up export meter. */
function metered(): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    extendedSystems: {
      ...base.extendedSystems,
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
}

// @lat: [[tests/unit#Final energy guards and coproduct reporting]]
describe('final energy: export payout honours the lien release', () => {
  for (const toolName of [
    'sell_power_export',
    'settle_power_export',
  ] as const) {
    test(`${toolName} refuses a pledged site until the lien is released`, () => {
      const tool = findTool(toolName);
      if (tool === undefined) throw new Error(`missing tool ${toolName}`);
      const pledged: FarmState = {
        ...metered(),
        programsState: {
          applications: ['collateral_pledge:power_export'],
          funds: {},
        },
      };
      const blocked = tool.invoke(pledged, {}, { catalog, seed });
      expect(blocked.code).toBe('SALE_REQUIRES_LIEN_RELEASE');
      expect(dataOf(blocked)['enablingTool']).toBe('pay_off_lien');
      expect(blocked.state).toBe(pledged);

      const released: FarmState = {
        ...pledged,
        programsState: {
          applications: [
            'collateral_pledge:power_export',
            'lien_release:power_export',
          ],
          funds: {},
        },
      };
      const paid = tool.invoke(released, {}, { catalog, seed });
      expect(paid.code).toBe('OK');
      expect(paid.state.finance.cashCents).toBe(
        released.finance.cashCents + 8000,
      );
      expect(paid.state.extendedSystems?.power?.exportMeterKwh ?? 0).toBe(0);
    });
  }
});

describe('final energy: digester status and coproduct reporting', () => {
  test('enterprise status discloses the herd gate, flat revenue and enabling tool', () => {
    const result = findTool('get_enterprise_status')!.invoke(
      buildStartingState(catalog),
      {},
      { catalog, seed },
    );
    const status = dataOf(result)['digesterStatus'] as Record<string, unknown>;
    expect(status['requiredHead']).toBe(100);
    expect(status['herdHead']).toBe(
      buildStartingState(catalog).livestock.reduce(
        (total, herd) => total + herd.head,
        0,
      ),
    );
    expect(status['flatRevenue']).toBe(true);
    expect(status['enablingTool']).toBe('buy_livestock');
    expect(status['digestateLots']).toEqual([]);
    const advisory = dataOf(result)['standalonePowerSurplus'] as Record<
      string,
      unknown
    >;
    expect(advisory['advisory']).toBe(false);
    expect(advisory['enablingTool']).toBe('meter_standalone_generation');
    expect(advisory['creditTool']).toBe('sell_power_export');
  });

  test('biogas settlement publishes flat cash and coproduct inventory separately', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      clock: { ...base.clock, day: ENERGY_SETTLEMENT_DAYS },
      livestock: base.livestock.map((herd) => ({
        ...herd,
        head: 100,
        manureKg: 100 * DIGESTER_FEEDSTOCK_KG_PER_HEAD_PER_SEASON,
      })),
    };
    const built = findTool('build_digester')!.invoke(
      state,
      {},
      { catalog, seed },
    );
    expect(built.code).toBe('OK');
    const settled = findTool('settle_biogas_revenue')!.invoke(
      built.state,
      {},
      { catalog, seed },
    );
    expect(settled.code).toBe('OK');
    const data = dataOf(settled);
    expect(data['revenueCents']).toBe(DIGESTER_ANNUAL_REVENUE_CENTS);
    expect(data['flatCashCents']).toBe(DIGESTER_ANNUAL_REVENUE_CENTS);
    expect(data['grossRevenueCents']).toBe(DIGESTER_ANNUAL_REVENUE_CENTS);
    expect(data['coproductInventoryCents']).toBeGreaterThan(0);
    expect(data['digestateCoproductCents']).toBe(
      data['coproductInventoryCents'],
    );
    expect(data['netCashCents']).toBe(
      DIGESTER_ANNUAL_REVENUE_CENTS -
        Number(data['digestateValueCents']) -
        Number(data['digestateCostCents']),
    );
  });
});

describe('final energy: guards and calibrated CRP terms', () => {
  test('digestate guard codes stay inside the registered tool vocabulary', () => {
    const base = buildStartingState(catalog);
    const withDigester = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        diversified: {
          ...(base.extendedSystems?.diversified ?? {
            events: [],
            energySites: [],
          }),
          digesters: [
            {
              id: 'DIG-TEST',
              installedYearIndex: base.clock.yearIndex,
              installedDay: base.clock.day,
              capitalCents: 1000,
              annualRevenueCents: 1_000_000,
            },
          ],
        },
      } as unknown as FarmState['extendedSystems'],
    } as unknown as FarmState;
    const result = findTool('apply_digestate')!.invoke(
      withDigester,
      { fieldId: base.fields[0]?.id ?? 'F-001' },
      { catalog, seed },
    );
    expect(['INVENTORY_SHORT', 'ALREADY_APPLIED']).toContain(result.code);
  });

  test('a digestate lot is not sellable through the specialty outlet', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      inventory: [
        {
          id: 'DIGESTATE-TEST',
          productId: 'digestate',
          unit: 'kg',
          quantity: 100,
          valueCents: 200,
        },
      ],
    };
    const result = findTool('settle_specialty_contract')!.invoke(
      state,
      { lotId: 'DIGESTATE-TEST', quantity: 100 },
      { catalog, seed },
    );
    expect(result.code).toBe('NOT_SELLABLE');
    expect(dataOf(result)['enablingTool']).toBe('apply_digestate');
    expect(result.state).toBe(state);
  });

  test('the CRP payment day is derived from the calibrated payment month', () => {
    expect(CALIBRATED_PROGRAMS.crp.paymentMonth).toBe(10);
    expect(crpPaymentDay()).toBe(
      Math.round(((CALIBRATED_PROGRAMS.crp.paymentMonth - 1) / 12) * 365) + 1,
    );
  });
});
