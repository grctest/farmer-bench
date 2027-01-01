/** Agent-readiness v6 tax-aware farmer findings TAX-AF-01..TAX-AF-11. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { CALIBRATED_TAX } from '../../../src/farmbench/engine/calibrated-finance.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import { noticeEnablingTool } from '../../../src/farmbench/engine/observe-alerts.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  applyPendingAssetSaleGains,
  applyTaxElection,
  capitalGainsAccountCents,
  postUnderpaymentPenalty,
  recordPurchaseBasis,
  TAX_FILED_PREFIX,
  TAX_FILING_WINDOW_START_DAY,
  TAX_QUARTERLY_DUE_DAYS,
  taxBasisKey,
  taxElectionState,
  taxYearPrepaidInputCents,
  validateTaxElection,
} from '../../../src/farmbench/engine/tax.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationContext } from '../../../src/farmbench/tools/registry-types.ts';

const catalog = await loadCatalogBundle();
const ctx = { catalog } as ToolInvocationContext;

function tool(name: string) {
  const found = findTool(name);
  if (found === undefined) throw new Error(`${name} is not registered`);
  return found;
}

function atDay(
  state: FarmState,
  day: number,
  yearIndex = state.clock.yearIndex,
): FarmState {
  return {
    ...state,
    clock: {
      ...state.clock,
      day,
      yearIndex,
      ticks: yearIndex * 1460 + (day - 1) * 4 + 3,
      phase: 'night',
    },
  };
}

function withIncome(state: FarmState, amountCents: number): FarmState {
  const ledger = postLedgerEntry(
    state.ledger,
    state.clock,
    'Test crop income',
    [
      { accountId: 'cash', direction: 'debit', amountCents },
      { accountId: 'crop_sales', direction: 'credit', amountCents },
    ],
  );
  return { ...state, ledger };
}

function withPrepaidInput(state: FarmState, amountCents: number): FarmState {
  const ledger = postLedgerEntry(
    state.ledger,
    state.clock,
    'Order input seed',
    [
      { accountId: 'prepaid_expenses', direction: 'debit', amountCents },
      { accountId: 'cash', direction: 'credit', amountCents },
    ],
  );
  return { ...state, ledger };
}

// @lat: [[unit-engine#Engine unit tests#tax]]
describe('TAX-AF-01 section 179 is year-scoped', () => {
  test('a year-0 purchase is not expensed again in year 1', () => {
    const base = buildStartingState(catalog);
    const year0 = recordPurchaseBasis(
      { ...base, clock: { ...base.clock, yearIndex: 0 } },
      'tractor-a',
      50_000_000,
      0,
    );
    const year1Before = { ...year0, clock: { ...base.clock, yearIndex: 1 } };
    expect(taxElectionState(year1Before).eligibleSpendCents).toBe(0);
    expect(taxElectionState(year1Before).expensingDeductionCents).toBe(0);
    const year1 = recordPurchaseBasis(year1Before, 'tractor-b', 20_000_000, 1);
    expect(taxElectionState(year1).eligibleSpendCents).toBe(20_000_000);
    expect(taxElectionState(year1).expensingDeductionCents).toBe(20_000_000);
  });
});

describe('TAX-AF-02 provider schema exposes tax what-if inputs', () => {
  test('get_tax_forms, get_tax_status and set_tax_election advertise handler keys', () => {
    const properties = (name: string) =>
      new Set(
        Object.keys(
          (tool(name).inputSchema?.['properties'] as Record<string, unknown>) ??
            {},
        ),
      );
    const forms = properties('get_tax_forms');
    for (const key of [
      'assetClass',
      'assetId',
      'method',
      'rateBps',
      'assetCostCents',
      'expensingLimitCents',
      'deductionsCents',
    ]) {
      expect(forms.has(key)).toBe(true);
    }
    expect(properties('get_tax_status').has('rateBps')).toBe(true);
    const election = properties('set_tax_election');
    for (const key of [
      'assetClass',
      'assetId',
      'method',
      'expensingLimitCents',
      'assetCostCents',
    ]) {
      expect(election.has(key)).toBe(true);
    }
  });

  test('get_tax_forms rateBps what-if changes the returned tax due', () => {
    const state = withIncome(buildStartingState(catalog), 1_000_000);
    const result = tool('get_tax_forms').invoke(state, { rateBps: 2500 }, ctx);
    expect(result.code).toBe('OK');
    const form = result.data['form'] as { taxDueCents: number };
    expect(form.taxDueCents).toBe(250_000);
  });
});

describe('TAX-AF-03 per-asset expense-versus-depreciate election', () => {
  test('method=depreciate uses MACRS and no section 179; expense uses section 179', () => {
    const base = buildStartingState(catalog);
    const bought = recordPurchaseBasis(base, 'machine-x', 50_000_000);
    const depreciated = tool('set_tax_election').invoke(
      bought,
      { assetId: 'machine-x', method: 'depreciate', assetClass: 'machinery' },
      ctx,
    );
    expect(depreciated.code).toBe('OK');
    const depElection = taxElectionState(depreciated.state);
    expect(depElection.expensingDeductionCents).toBe(0);
    expect(depElection.depreciationCents).toBeGreaterThan(0);

    const expensed = tool('set_tax_election').invoke(
      bought,
      { assetId: 'machine-x', method: 'expense' },
      ctx,
    );
    expect(expensed.code).toBe('OK');
    expect(taxElectionState(expensed.state).expensingDeductionCents).toBe(
      50_000_000,
    );
  });

  test('electing an asset with no basis is NO_BASIS and writes no marker', () => {
    const base = buildStartingState(catalog);
    const result = tool('set_tax_election').invoke(
      base,
      { assetId: 'ghost-asset', method: 'expense' },
      ctx,
    );
    expect(result.code).toBe('NO_BASIS');
    expect(result.state).toBe(base);
  });

  test('a valid expensing limit is honoured and an invalid cost is rejected', () => {
    const bought = recordPurchaseBasis(
      buildStartingState(catalog),
      'machine-x',
      50_000_000,
    );
    const capped = validateTaxElection(bought, {
      expensingLimitCents: 10_000_000,
    });
    expect(capped.ok).toBe(true);
    expect(capped.election.expensingDeductionCents).toBe(10_000_000);
    const tooHigh = validateTaxElection(bought, {
      expensingLimitCents: CALIBRATED_TAX.section179CapCents + 1,
    });
    expect(tooHigh.ok).toBe(false);
    expect(tooHigh.violations).toContain('EXPENSING_ABOVE_CAP');
  });
});

describe('TAX-AF-04 / TAX-AF-10 machine and structure disposal parity', () => {
  test('a long-held machine sale reaches capital-gain treatment', () => {
    const base = buildStartingState(catalog);
    const seedMachine = base.machinery.machines[0];
    if (seedMachine === undefined) throw new Error('missing machine');
    const machine = {
      ...seedMachine,
      purchaseCostCents: 1_000,
      condition: 100,
    };
    let state: FarmState = {
      ...base,
      machinery: {
        ...base.machinery,
        machines: [machine, ...base.machinery.machines.slice(1)],
      },
    };
    state = recordPurchaseBasis(
      { ...state, clock: { ...state.clock, yearIndex: 0, day: 1, ticks: 0 } },
      machine.machineId,
      100_000,
    );
    const sold = tool('sell_machine').invoke(
      state,
      { machineId: machine.machineId },
      ctx,
    );
    expect(sold.code).toBe('OK');
    const memo = sold.state.ledger.postings
      .map((posting) => posting.memo)
      .find((text) => text.startsWith('Equipment sale '));
    expect(memo).toBe(`Equipment sale ${machine.machineId}`);
    const longHeld = atDay(sold.state, 30, 2);
    const processed = applyPendingAssetSaleGains(longHeld, longHeld.clock);
    expect(capitalGainsAccountCents(processed)).toBeGreaterThan(0);
    expect(
      processed.notices.some(
        (notice) => notice.code === 'CAPITAL_GAIN_RECORDED',
      ),
    ).toBe(true);
  });

  test('a same-season machine sale stays ordinary income', () => {
    const base = buildStartingState(catalog);
    const seedMachine = base.machinery.machines[0];
    if (seedMachine === undefined) throw new Error('missing machine');
    const machine = {
      ...seedMachine,
      purchaseCostCents: 1_000,
      condition: 100,
    };
    let state: FarmState = {
      ...base,
      machinery: {
        ...base.machinery,
        machines: [machine, ...base.machinery.machines.slice(1)],
      },
    };
    const purchased = postLedgerEntry(
      state.ledger,
      { day: 1, phase: 'morning', ticks: 0 },
      `Equipment purchase ${machine.machineId}`,
      [
        { accountId: 'equipment', direction: 'debit', amountCents: 100_000 },
        { accountId: 'cash', direction: 'credit', amountCents: 100_000 },
      ],
    );
    state = recordPurchaseBasis(
      {
        ...state,
        ledger: purchased,
        clock: {
          ...state.clock,
          day: 100,
          ticks: (100 - 1) * 4,
          phase: 'morning',
        },
      },
      machine.machineId,
      100_000,
    );
    const sold = tool('sell_machine').invoke(
      state,
      { machineId: machine.machineId },
      ctx,
    );
    expect(sold.code).toBe('OK');
    const processed = applyPendingAssetSaleGains(sold.state, sold.state.clock);
    expect(capitalGainsAccountCents(processed)).toBe(0);
    expect(
      processed.notices.some((notice) => notice.code === 'BASIS_MISSING'),
    ).toBe(false);
  });

  test('building a structure records its tax basis', () => {
    const base = buildStartingState(catalog);
    const built = tool('build_structure').invoke(
      base,
      { structureKind: 'grain_bin_hopper', capacityBu: 1_000 },
      ctx,
    );
    expect(built.code).toBe('OK');
    const structureId = String(built.data['structureId']);
    const costCents = Number(built.data['costCents']);
    expect(built.state.programsState?.funds[taxBasisKey(structureId)]).toBe(
      costCents,
    );
  });
});

describe('TAX-AF-06 underpayment penalty uses the quarterly schedule', () => {
  test('unpaid quarterly estimates post a penalty even when the return balances', () => {
    let state = withIncome(buildStartingState(catalog), 1_000_000);
    state = atDay(state, TAX_FILING_WINDOW_START_DAY);
    const filed = tool('file_tax_return').invoke(state, {}, ctx);
    expect(filed.code).toBe('OK');
    const night = { ...filed.state, clock: { ...filed.state.clock, day: 301 } };
    const penalised = postUnderpaymentPenalty(night, night.clock);
    expect(
      penalised.notices.some(
        (notice) => notice.code === 'UNDERPAYMENT_PENALTY',
      ),
    ).toBe(true);
    expect(accountBalanceCents(penalised.ledger, 'taxes')).toBeGreaterThan(
      accountBalanceCents(filed.state.ledger, 'taxes'),
    );
  });

  test('paying each quarterly installment posts no penalty', () => {
    const base = buildStartingState(catalog);
    let state = withIncome(base, 1_000_000);
    for (const dueDay of TAX_QUARTERLY_DUE_DAYS) {
      state = atDay(state, dueDay);
      const paid = tool('pay_estimated_tax').invoke(
        state,
        { amountCents: 50_000 },
        ctx,
      );
      expect(paid.code).toBe('OK');
      state = paid.state;
    }
    const filed = tool('file_tax_return').invoke(state, {}, ctx);
    expect(filed.code).toBe('OK');
    const night = atDay(filed.state, 361);
    const settled = postUnderpaymentPenalty(night, night.clock);
    expect(
      settled.notices.some((notice) => notice.code === 'UNDERPAYMENT_PENALTY'),
    ).toBe(false);
  });

  test('the filing marker persists the caller-claimed deduction separately', () => {
    let state = withIncome(buildStartingState(catalog), 1_000_000);
    state = atDay(state, TAX_FILING_WINDOW_START_DAY);
    const filed = tool('file_tax_return').invoke(
      state,
      { deductionsCents: 400_000 },
      ctx,
    );
    expect(filed.code).toBe('OK');
    const marker = (filed.state.programsState?.applications ?? []).find(
      (entry) => entry.startsWith(TAX_FILED_PREFIX),
    );
    expect(marker).toBeDefined();
    expect(marker?.split(':')[5]).toBe('400000');
  });
});

describe('TAX-AF-07 tax notices resolve to enabling tools', () => {
  test('every tax/property notice code maps to a registered tool', () => {
    for (const code of [
      'PROPERTY_TAX_ACCRUED',
      'PROPERTY_TAX_INSTALLMENT_DUE',
      'TAX_AUDIT',
      'TAX_AUDIT_WAIVED',
      'TAX_EXTENSION_FILED',
      'TAX_DEPRECIATION_POSTED',
      'UNDERPAYMENT_PENALTY',
      'CAPITAL_GAIN_RECORDED',
      'BASIS_MISSING',
      'ESTIMATED_TAX_PAYMENT_DUE',
    ]) {
      const enablingTool = noticeEnablingTool(code);
      expect(enablingTool).toBeDefined();
      expect(findTool(enablingTool ?? '')).toBeDefined();
    }
  });

  test('get_tax_status description states the filing window and enabling tools', () => {
    const description = tool('get_tax_status').description;
    expect(description).toContain('day 300');
    expect(description).toContain('file_tax_return');
    expect(description).toContain('pay_estimated_tax');
  });
});

describe('TAX-AF-08 year-end tool hygiene', () => {
  test('close_period refuses mid-year and get_balance_sheet echoes ignoredArgs', () => {
    const base = buildStartingState(catalog);
    expect(tool('close_period').invoke(base, {}, ctx).code).toBe(
      'PRECONDITION_FAILED',
    );
    const sheet = tool('get_balance_sheet').invoke(base, { foo: 1 }, ctx);
    expect(sheet.code).toBe('OK');
    expect(sheet.data['ignoredArgs']).toEqual(['foo']);
  });
});

describe('TAX-AF-09 qualified farmer test is non-degenerate', () => {
  test('capital-gains-only income is not qualified; ordinary income is', () => {
    const base = buildStartingState(catalog);
    const gainsOnly: FarmState = {
      ...base,
      programsState: {
        applications: [],
        funds: { capital_gains: 1_000_000 },
      },
    };
    expect(taxElectionState(gainsOnly).qualifiedFarmer).toBe(false);
    const ordinary = withIncome(base, 1_000_000);
    expect(taxElectionState(ordinary).qualifiedFarmer).toBe(true);
  });
});

describe('TAX-AF-11 prepaid-input deduction tracks actual prepaid spend', () => {
  test('no prepaid inputs means no prepaid deduction', () => {
    const state = withIncome(buildStartingState(catalog), 1_000_000);
    const election = taxElectionState(state);
    expect(election.prepaidInputSpentCents).toBe(0);
    expect(election.prepaidInputCapCents).toBe(0);
  });

  test('a prepaid order funds the deduction, clamped by the percentage ceiling', () => {
    const base = buildStartingState(catalog);
    const withOrder = withPrepaidInput(withIncome(base, 1_000_000), 20_000);
    expect(taxYearPrepaidInputCents(withOrder)).toBe(20_000);
    const election = taxElectionState(withOrder);
    expect(election.prepaidInputCapCents).toBe(20_000);
    expect(election.prepaidInputLimitCents).toBe(500_000);

    const lowIncome = withPrepaidInput(withIncome(base, 30_000), 20_000);
    const clamped = taxElectionState(lowIncome);
    expect(clamped.prepaidInputCapCents).toBe(15_000);
    expect(clamped.prepaidInputLimitCents).toBe(15_000);
  });
});

describe('TAX-AF-05 accountant consultation does not forge filing markers', () => {
  test('tax previews stay off the applications seam', () => {
    const base = buildStartingState(catalog);
    const withBasis = recordPurchaseBasis(base, 'tractor-1', 1_000_000);
    const consultationKeys = (
      withBasis.programsState?.applications ?? []
    ).filter(
      (entry) =>
        entry.startsWith('tax_filed:') || entry.startsWith('tax_election:'),
    );
    expect(consultationKeys).toEqual([]);
    const elected = applyTaxElection(withBasis, withBasis.clock, {
      assetClass: 'machinery',
    });
    expect(elected.code).toBe('OK');
    expect(
      elected.state.programsState?.applications.some((entry) =>
        entry.startsWith('tax_election:0:'),
      ),
    ).toBe(true);
  });
});
