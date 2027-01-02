/** W2 finance regressions: caps, projection honesty, state seeding and tax close. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  COMMERCIAL_CREDIT_MAX_CENTS,
  COMMERCIAL_DENIAL_PREFIX,
  CREDIT_DISBURSEMENT_KIND,
  CREDIT_RATING_PREFIX,
  commercialDenialOnRecord,
} from '../../src/farmbench/engine/credit.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import {
  applyPendingLandSaleGains,
  capitalGainsAccountCents,
  landBasisKey,
} from '../../src/farmbench/engine/tax.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';
import type { ToolInvocationContext } from '../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit#Unit test suite#w2-finance]]
const catalog = await loadCatalogBundle();

function requireTool(name: string) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`${name} is not registered`);
  return tool;
}

function closeState() {
  const base = buildStartingState(catalog);
  return {
    ...base,
    clock: { ...base.clock, day: 300 },
  };
}

describe('w2 finance', () => {
  test('LE-03: an oversized commercial loan is capped by a finite maxCents', () => {
    expect(Number.isFinite(COMMERCIAL_CREDIT_MAX_CENTS)).toBe(true);
    const base = buildStartingState(catalog);
    const machineId = base.machinery?.machines?.[0]?.machineId;
    if (machineId === undefined) throw new Error('no starting machine');
    const state = {
      ...base,
      finance: {
        ...base.finance,
        cashCents: Math.max(base.finance.cashCents, 200_000_000),
      },
    };
    const result = requireTool('request_credit').invoke(state, {
      product: 'equipment_term',
      amountCents: 900_000_000,
      rating: 'A',
      collateralId: machineId,
    });
    expect(result.code).toBe('OK');
    const data = result.data as Record<string, unknown>;
    expect(data['capCents']).toBe(COMMERCIAL_CREDIT_MAX_CENTS);
    expect(data['cappedFromCents']).toBe(900_000_000);
    expect(data['amountCents']).toBe(
      COMMERCIAL_CREDIT_MAX_CENTS -
        Math.round(COMMERCIAL_CREDIT_MAX_CENTS * 0.2),
    );
    const scheduled = result.state.scheduled.find(
      (item) => item.id === data['scheduledId'],
    );
    expect(scheduled?.amountCents).toBe(data['amountCents']);
  });

  test('LM-8: the projected balance discloses a payables-only basis', () => {
    const result = requireTool('project_cash_flow').invoke(
      buildStartingState(catalog),
      {},
    );
    expect(result.code).toBe('OK');
    const data = result.data as Record<string, unknown>;
    expect(data['basis']).toBe('payables_only');
    expect(data['receivablesModeled']).toBe(false);
    expect(data['historicalLedgerCashFlow']).toBeDefined();
    expect(data['projectedBalanceCents']).toBe(
      (data['cashOnHandCents'] as number) -
        (data['obligations'] as { totalCents: number }).totalCents,
    );
  });

  test('LM-12: credit status is seeded from state, overrides only under whatIf', () => {
    const base = buildStartingState(catalog);
    const applications = [
      `${CREDIT_RATING_PREFIX}C`,
      `${COMMERCIAL_DENIAL_PREFIX}equipment_term`,
    ];
    const state = {
      ...base,
      programsState: { applications, funds: {} },
      scheduled: [
        ...base.scheduled,
        {
          id: 'CRD-W2',
          kind: CREDIT_DISBURSEMENT_KIND,
          dueDay: 3,
          dueYearIndex: base.clock.yearIndex,
          amountCents: 7_000_000,
          productId: 'equipment_term',
          quantity: 1,
          unit: 'loan',
        },
      ],
    };
    expect(commercialDenialOnRecord(applications)).toBe(true);
    const seeded = requireTool('get_credit_status').invoke(state, {
      rating: 'A',
      product: 'government_direct',
      amountCents: 1,
    });
    expect(seeded.code).toBe('OK');
    const seededData = seeded.data as Record<string, unknown>;
    expect(seededData['whatIf']).toBe(false);
    expect(seededData['rating']).toBe('C');
    expect(seededData['product']).toBe('government_direct');
    expect(seededData['amountCents']).toBe(7_000_000);
    expect(seededData['ignoredArgs']).toContain('rating');

    const whatIf = requireTool('get_credit_status').invoke(state, {
      whatIf: true,
      rating: 'A',
      amountCents: 12_000_000,
    });
    const whatIfData = whatIf.data as Record<string, unknown>;
    expect(whatIfData['whatIf']).toBe(true);
    expect(whatIfData['rating']).toBe('A');
    expect(whatIfData['amountCents']).toBe(12_000_000);
  });

  test('TAX-7: filing is windowed and a second filing is ALREADY_FILED', () => {
    const tool = requireTool('file_tax_return');
    const early = tool.invoke(buildStartingState(catalog), {});
    expect(early.code).toBe('OUTSIDE_FILING_WINDOW');

    const first = tool.invoke(closeState(), {});
    expect(first.code).toBe('OK');
    const second = tool.invoke(first.state, {});
    expect(second.code).toBe('ALREADY_FILED');
  });

  test('TAX-8: unsupported deductions are assessed back tax plus 25%', () => {
    const state = closeState();
    const clean = requireTool('file_tax_return').invoke(state, {});
    expect(clean.code).toBe('OK');
    const result = requireTool('file_tax_return').invoke(state, {
      deductionsCents: 1_000_000,
    });
    expect(result.code).toBe('OK');
    const data = result.data as Record<string, unknown>;
    expect(data['violations']).toContain('UNSUPPORTED_DEDUCTIONS');
    expect(data['unsupportedDeductionsCents']).toBe(1_000_000);
    expect(data['unsupportedPenaltyCents']).toBe(250_000);
    expect(
      result.state.programsState?.applications.some((entry) =>
        entry.startsWith('tax_unsupported_deduction:'),
      ),
    ).toBe(true);
    expect(result.state.finance.cashCents).toBe(
      clean.state.finance.cashCents - 250_000,
    );
  });

  test('TAX-9: acquisition basis persists and the land gain is posted', () => {
    const base = buildStartingState(catalog);
    const seedParcel = base.land.parcels[0];
    if (seedParcel === undefined) throw new Error('missing starting parcel');
    const parcel = {
      ...seedParcel,
      parcelId: 'river_bottom_80',
      acres: 80,
      tenure: 'owned' as const,
      marketValueCents: 60_000_000,
    };
    const withLand = {
      ...base,
      land: { ...base.land, parcels: [parcel] },
    };
    const sold = requireTool('sell_land').invoke(
      withLand,
      { parcelId: 'river_bottom_80' },
      { catalog } as ToolInvocationContext,
    );
    expect(sold.code).toBe('OK');
    const sale = sold.data as Record<string, unknown>;
    const gain = sale['capitalGainCents'] as number;
    expect(gain).toBeGreaterThan(0);

    const processed = applyPendingLandSaleGains(sold.state, sold.state.clock);
    expect(capitalGainsAccountCents(processed)).toBe(gain);
    expect(
      processed.programsState?.funds?.[landBasisKey('river_bottom_80')],
    ).toBe(sale['costBasisCents'] as number);
    expect(
      processed.notices.some(
        (notice) => notice.code === 'CAPITAL_GAIN_RECORDED',
      ),
    ).toBe(true);
    const again = applyPendingLandSaleGains(processed, processed.clock);
    expect(capitalGainsAccountCents(again)).toBe(gain);
  });
});
