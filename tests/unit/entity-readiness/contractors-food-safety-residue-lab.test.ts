/** Acceptance regressions for the food-safety residue-lab entity-readiness fixes (FSL-01..FSL-10). */
import '../../../src/farmbench/runner/tool-validation.ts';
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  apiarySaleBlocked,
  RESIDUE_TEST_FEE_CENTS,
  type ResidueTestResult,
} from '../../../src/farmbench/engine/food-safety.ts';
import { livestockResidueTest } from '../../../src/farmbench/engine/livestock-sale-gate.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  environmentalQualityBreakdown,
  RESIDUE_NAV_FAIL_WRITE_DOWN_CENTS,
  RESIDUE_NAV_PASS_CREDIT_CENTS,
} from '../../../src/farmbench/engine/scoring.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type {
  FarmState,
  HerdState,
  InventoryLotState,
} from '../../../src/farmbench/engine/state/types.ts';
import { honeyTradeBlocked } from '../../../src/farmbench/tools/livestock/registry-apiary-harvest.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#contractors-food-safety-residue-lab]]
const SEED = 'contractors-food-safety-residue-lab';
const CATALOG = await loadCatalogBundle();

async function base(): Promise<FarmState> {
  return buildStartingState(CATALOG);
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): ToolInvocationResult {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { seed: SEED, catalog: CATALOG });
}

function dataOf(result: ToolInvocationResult): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function withLots(
  state: FarmState,
  lots: readonly InventoryLotState[],
): FarmState {
  return { ...state, inventory: [...state.inventory, ...lots] };
}

function milkLot(
  id: string,
  quantity: number,
  result?: ResidueTestResult,
  originHerdId = 'H-001',
): InventoryLotState {
  return {
    id,
    productId: 'milk',
    quantity,
    unit: 'lb',
    valueCents: 4200,
    origin: { herdId: originHerdId, day: 1, yearIndex: 0 },
    ...(result === undefined ? {} : { residueTestResult: result }),
  };
}

function result(
  passed: boolean,
  reason: ResidueTestResult['reason'] = passed ? 'OK' : 'RESIDUE',
): ResidueTestResult {
  return {
    tested: true,
    passed,
    reason,
    riskPct: passed ? 0 : 65,
    fineCents: passed ? 0 : 30_000,
  };
}

function withHerd(state: FarmState, herd: HerdState): FarmState {
  return { ...state, livestock: [...state.livestock, herd] };
}

function treatedHerd(
  id: string,
  speciesId: string,
  withdrawalTicks = 100,
): HerdState {
  return {
    id,
    speciesId,
    head: 1,
    valueCents: 100_000,
    treatments: [
      {
        id: `T-${id}`,
        groupId: id,
        product: 'antibiotic',
        startedTick: 0,
        withdrawalTicks,
      },
    ],
  };
}

function dairyHerd(withdrawalTicks = 0): HerdState {
  const herd: HerdState = {
    id: 'H-DAIRY',
    speciesId: 'dairy_cow',
    head: 1,
    valueCents: 100_000,
  };
  return withdrawalTicks > 0
    ? treatedHerd(herd.id, herd.speciesId, withdrawalTicks)
    : herd;
}

function colony(
  id: string,
  chemicalResidueViolation: boolean,
  honeyKg = 5,
): FarmState['apiary'][number] {
  return {
    colony: {
      id,
      healthPct: 100,
      population: 10_000,
      honeyKg,
      miteLevel: 0,
      chemicalResidueViolation,
    },
    valueCents: 10_000,
    honeyWithdrawalUntilTick: 0,
  };
}

describe('FSL-01 residue-lab service', () => {
  test('positive: a fixed-seed run buys one result, posts one fee, and the sale consumes it', async () => {
    const state = withLots(await base(), [milkLot('M-01', 10)]);
    const run = invoke('run_residue_test', state, {
      lotId: 'M-01',
      testKind: 'antibiotic-screen',
      sampleId: 'S-01',
    });
    expect(run.code).toBe('OK');
    expect(dataOf(run)['feePosted']).toBe(true);
    expect(dataOf(run)['feeCents']).toBe(RESIDUE_TEST_FEE_CENTS);
    const persisted = (
      run.state.inventory.find((lot) => lot.id === 'M-01') as {
        residueTestResult?: ResidueTestResult;
      }
    ).residueTestResult;
    expect(persisted?.tested).toBe(true);

    const again = invoke('run_residue_test', run.state, {
      lotId: 'M-01',
      testKind: 'antibiotic-screen',
    });
    expect(again.code).toBe('OK');
    expect(dataOf(again)['alreadyTested']).toBe(true);
    expect(dataOf(again)['feePosted']).toBe(false);
    expect(again.state.ledger.postings.length).toBe(
      run.state.ledger.postings.length,
    );

    const sold = invoke('sell_product', again.state, {
      product: 'milk',
      quantity: 5,
    });
    expect(sold.code).toBe('OK');
    expect(dataOf(sold)['residueTested']).toBe(true);
    expect(() => assertStateInvariants(sold.state)).not.toThrow();
  });

  test('negative: active withdrawal rejects the screen without a fee', async () => {
    const state = withHerd(
      withLots(await base(), [milkLot('M-02', 10, undefined, 'H-DAIRY')]),
      dairyHerd(100),
    );
    const run = invoke('run_residue_test', state, {
      lotId: 'M-02',
      testKind: 'antibiotic-screen',
    });
    expect(run.code).toBe('WITHDRAWAL_ACTIVE');
    expect(dataOf(run)['feePosted']).toBe(false);
    expect(run.state.ledger.postings.length).toBe(state.ledger.postings.length);
  });

  test('negative: active withdrawal names the cause, enabling tool and days remaining', async () => {
    const state = withHerd(
      withLots(await base(), [milkLot('M-05', 10, undefined, 'H-DAIRY')]),
      dairyHerd(100),
    );
    const run = invoke('run_residue_test', state, {
      lotId: 'M-05',
      testKind: 'antibiotic-screen',
    });
    expect(run.code).toBe('WITHDRAWAL_ACTIVE');
    expect(dataOf(run)['herdId']).toBe('H-DAIRY');
    expect(dataOf(run)['enablingTool']).toBe('manage_livestock action:inspect');
    expect(dataOf(run)['daysRemaining']).toBe(25);
    expect(dataOf(run)['withdrawalTicksRemaining']).toBe(100);
    expect(dataOf(run)['treatmentProduct']).toBe('antibiotic');
    expect(
      (dataOf(run)['withdrawalCause'] as Record<string, unknown>)['product'],
    ).toBe('antibiotic');
    expect(run.state.inventory).toEqual(state.inventory);
    expect(run.state.ledger.postings.length).toBe(state.ledger.postings.length);
  });

  test('positive: a lapsed withdrawal lets the lab charge and record a result', async () => {
    const state = withHerd(
      withLots(await base(), [milkLot('M-06', 10, undefined, 'H-DAIRY')]),
      dairyHerd(4),
    );
    const lapsed: FarmState = {
      ...state,
      clock: { ...state.clock, ticks: 4 },
    };
    const run = invoke('run_residue_test', lapsed, {
      lotId: 'M-06',
      testKind: 'antibiotic-screen',
    });
    expect(run.code).toBe('OK');
    expect(dataOf(run)['feePosted']).toBe(true);
    expect(dataOf(run)['feeCents']).toBe(RESIDUE_TEST_FEE_CENTS);
    const persisted = (
      run.state.inventory.find((lot) => lot.id === 'M-06') as {
        residueTestResult?: ResidueTestResult;
      }
    ).residueTestResult;
    expect(persisted?.tested).toBe(true);
  });

  test('negative: a quarantined source herd refuses the screen before any fee', async () => {
    const state = withHerd(
      withLots(await base(), [milkLot('M-07', 10, undefined, 'H-DAIRY')]),
      {
        ...dairyHerd(),
        disease: {
          pathogen: 'brucellosis',
          severity: 0.2,
          daysRemaining: 5,
          quarantined: true,
        },
      },
    );
    const run = invoke('run_residue_test', state, {
      lotId: 'M-07',
      testKind: 'antibiotic-screen',
    });
    expect(run.code).toBe('QUARANTINE_BLOCK');
    expect(dataOf(run)['enablingTool']).toBe(
      'manage_livestock action:standstill_status',
    );
    expect(run.state.ledger.postings.length).toBe(state.ledger.postings.length);
  });

  test('negative: caller-supplied result and fee arguments are ignored', async () => {
    const state = withLots(await base(), [milkLot('M-03', 10)]);
    const run = invoke('run_residue_test', state, {
      lotId: 'M-03',
      testKind: 'foreign-matter',
      passed: true,
      result: 'OK',
      outcome: 'passed',
      feeCents: 0,
      fineCents: 0,
    });
    expect(run.code).toBe('OK');
    expect(dataOf(run)['ignoredArgs']).toEqual(
      expect.arrayContaining([
        'passed',
        'result',
        'outcome',
        'feeCents',
        'fineCents',
      ]),
    );
    expect(dataOf(run)['feeCents']).toBe(RESIDUE_TEST_FEE_CENTS);
    expect(dataOf(run)['feePosted']).toBe(true);
    expect(dataOf(run)['fineCents']).toBe(
      (dataOf(run)['result'] as ResidueTestResult).fineCents,
    );
  });

  test('negative: a residue failure that already used its one re-test is replayed', async () => {
    const positive = result(false);
    const state = withLots(await base(), [
      { ...milkLot('M-08', 10, positive), residueTestRetests: 1 },
    ]);
    const run = invoke('run_residue_test', state, {
      lotId: 'M-08',
      testKind: 'foreign-matter',
    });
    expect(run.code).toBe('OK');
    expect(dataOf(run)['alreadyTested']).toBe(true);
    expect(dataOf(run)['reTestExhausted']).toBe(true);
    expect(dataOf(run)['feePosted']).toBe(false);
    expect((dataOf(run)['result'] as ResidueTestResult).passed).toBe(false);
    expect(run.state).toBe(state);
    const persisted = (
      state.inventory.find((lot) => lot.id === 'M-08') as {
        residueTestResult?: ResidueTestResult;
      }
    ).residueTestResult;
    expect(persisted).toEqual(positive);
  });

  test('H-01: a residue-failed lot may be re-screened once after the withdrawal clears', async () => {
    const failed = result(false);
    const state = withLots(await base(), [milkLot('M-09', 10, failed)]);
    const run = invoke('run_residue_test', state, {
      lotId: 'M-09',
      testKind: 'antibiotic-screen',
    });
    expect(run.code).toBe('OK');
    expect(dataOf(run)['alreadyTested']).toBe(false);
    expect(dataOf(run)['reTest']).toBe(true);
    expect(dataOf(run)['feePosted']).toBe(true);
    expect((dataOf(run)['result'] as ResidueTestResult).passed).toBe(true);
    const lot = run.state.inventory.find((candidate) => candidate.id === 'M-09') as
      | (InventoryLotState & { residueTestRetests?: number })
      | undefined;
    expect(lot?.residueTestRetests).toBe(1);
    expect(lot?.residueTestResult?.passed).toBe(true);

    // A second attempt now replays the new result and charges no fee.
    const again = invoke('run_residue_test', run.state, {
      lotId: 'M-09',
      testKind: 'antibiotic-screen',
    });
    expect(again.code).toBe('OK');
    expect(dataOf(again)['alreadyTested']).toBe(true);
    expect(dataOf(again)['feePosted']).toBe(false);
    expect(again.state).toBe(run.state);
    expect(() => assertStateInvariants(run.state)).not.toThrow();
  });

  test('negative: cancel is non-destructive with UNKNOWN_LOT / ALREADY_TESTED', async () => {
    const state = withLots(await base(), [milkLot('M-04', 10)]);
    expect(
      invoke('cancel_residue_test', state, { lotId: 'MISSING' }).code,
    ).toBe('UNKNOWN_LOT');
    expect(invoke('cancel_residue_test', state, { lotId: 'M-04' }).code).toBe(
      'UNKNOWN_LOT',
    );
    const run = invoke('run_residue_test', state, {
      lotId: 'M-04',
      testKind: 'antibiotic-screen',
    });
    const cancel = invoke('cancel_residue_test', run.state, { lotId: 'M-04' });
    expect(cancel.code).toBe('ALREADY_TESTED');
    expect(cancel.state.inventory).toEqual(run.state.inventory);
  });
});

describe('FSL-02 multi-lot residue gate', () => {
  test('positive: a residue-failed lot can be lawfully disposed while a passed lot is refused', async () => {
    const state = withLots(await base(), [
      milkLot('M-FAIL', 10, result(false)),
      milkLot('M-PASS', 10, result(true), 'H-002'),
    ]);
    const refused = invoke('dispose_residue_failed_lot', state, {
      lotId: 'M-PASS',
    });
    expect(refused.code).toBe('VALIDATION_ERROR');
    expect(refused.state.inventory.some((lot) => lot.id === 'M-PASS')).toBe(
      true,
    );

    const disposed = invoke('dispose_residue_failed_lot', state, {
      lotId: 'M-FAIL',
    });
    expect(disposed.code).toBe('OK');
    expect(disposed.state.inventory.some((lot) => lot.id === 'M-FAIL')).toBe(
      false,
    );
    expect(dataOf(disposed)['writtenOffCents']).toBe(4200);
  });

  test('positive: a contaminated second lot rejects a sale spanning both lots', async () => {
    const state = withLots(await base(), [
      milkLot('M-10', 10, result(true)),
      milkLot('M-11', 10, result(false)),
    ]);
    const sold = invoke('sell_product', state, {
      product: 'milk',
      quantity: 15,
    });
    expect(sold.code).toBe('RESIDUE_REJECTED');
    expect(dataOf(sold)['failedLotIds']).toContain('M-11');
    expect(dataOf(sold)['lotId']).toBe('M-11');
    expect(sold.state.inventory).toEqual(state.inventory);
  });

  test('negative: a single clean lot still settles and the shared helper agrees', async () => {
    const state = withLots(await base(), [milkLot('M-12', 10, result(true))]);
    const sold = invoke('sell_product', state, {
      product: 'milk',
      quantity: 5,
    });
    expect(sold.code).toBe('OK');
    const helper = livestockResidueTest({
      state,
      productId: 'milk',
      lots: state.inventory.filter((lot) => lot.productId === 'milk'),
      seed: SEED,
    });
    expect(helper.passed).toBe(true);
  });

  test('negative: the shared gate reports a failing non-first lot', async () => {
    const state = withLots(await base(), [
      milkLot('M-13', 10, result(true)),
      milkLot('M-14', 10, result(false)),
    ]);
    const helper = livestockResidueTest({
      state,
      productId: 'milk',
      lots: state.inventory.filter((lot) => lot.productId === 'milk'),
      seed: SEED,
    });
    expect(helper.passed).toBe(false);
    expect(helper.reason).toBe('RESIDUE');
  });
});

describe('FSL-03 once-only residue fine', () => {
  test('positive: two failed attempts post one fine and one violation row', async () => {
    const state = withLots(await base(), [milkLot('M-20', 10, result(false))]);
    const first = invoke('sell_product', state, {
      product: 'milk',
      quantity: 1,
    });
    expect(first.code).toBe('RESIDUE_REJECTED');
    expect(dataOf(first)['finePosted']).toBe(true);
    const second = invoke('sell_product', first.state, {
      product: 'milk',
      quantity: 1,
    });
    expect(second.code).toBe('RESIDUE_REJECTED');
    expect(dataOf(second)['finePosted']).toBe(false);
    expect(second.state.ledger.postings.length).toBe(
      first.state.ledger.postings.length,
    );
    const violations = (
      second.state.extendedSystems?.compliance?.violations ?? []
    ).filter((violation) => violation.kind === 'residue_test');
    expect(violations.length).toBe(1);
    expect(() => assertStateInvariants(second.state)).not.toThrow();
  });

  test('negative: a new lot in the same year can still be fined', async () => {
    const first = invoke(
      'sell_product',
      withLots(await base(), [milkLot('M-21', 10, result(false))]),
      { product: 'milk', quantity: 1 },
    );
    const freshLotState: FarmState = {
      ...first.state,
      inventory: [
        ...first.state.inventory.filter((lot) => lot.id !== 'M-21'),
        milkLot('M-22', 10, result(false)),
      ],
    };
    const next = invoke('sell_product', freshLotState, {
      product: 'milk',
      quantity: 1,
    });
    expect(dataOf(next)['finePosted']).toBe(true);
  });

  test('negative: insufficient cash posts no fine and leaves no marker', async () => {
    const state = withLots(await base(), [milkLot('M-23', 10, result(false))]);
    const poor: FarmState = {
      ...state,
      finance: { ...state.finance, cashCents: 0 },
    };
    const sold = invoke('sell_product', poor, { product: 'milk', quantity: 1 });
    expect(sold.code).toBe('RESIDUE_REJECTED');
    expect(dataOf(sold)['finePosted']).toBe(false);
    expect(
      sold.state.extendedSystems?.marketSalePaths?.residueFinePosted,
    ).toBeUndefined();
  });
});

describe('FSL-04 product-matched withdrawal preview', () => {
  test('positive: a treated sheep does not make milk preview fail', async () => {
    const state = withHerd(
      withLots(await base(), [milkLot('M-30', 10)]),
      treatedHerd('H-SHEEP', 'sheep'),
    );
    const preview = invoke('get_residue_status', state, { productId: 'milk' });
    expect(preview.code).toBe('OK');
    const rows = (dataOf(preview)['results'] ?? []) as readonly {
      result: ResidueTestResult;
    }[];
    expect(rows.every((row) => row.result.riskPct === 0)).toBe(true);
    expect(dataOf(preview)['failedLotIds']).toEqual([]);
  });

  test('negative: a treated dairy cow matches the milk preview', async () => {
    const state = withHerd(
      withLots(await base(), [milkLot('M-31', 10, undefined, 'H-DAIRY')]),
      dairyHerd(100),
    );
    const preview = invoke('get_residue_status', state, { productId: 'milk' });
    const rows = (dataOf(preview)['results'] ?? []) as readonly {
      result: ResidueTestResult;
    }[];
    expect(rows.length).toBe(1);
    expect(rows[0]?.result.riskPct).toBe(65);
  });
});

describe('FSL-05 milk_test residue readout', () => {
  test('positive: a treated dairy herd reports REQUIRED risk', async () => {
    const state = withHerd(await base(), dairyHerd(100));
    const lab = invoke('milk_test', state, { herdId: 'H-DAIRY' });
    expect(lab.code).toBe('OK');
    expect(dataOf(lab)['residueScreen']).toBe('REQUIRED');
    expect(dataOf(lab)['residueRiskPct']).toBe(65);
    expect(dataOf(lab)['residueEnablingTool']).toBe('get_residue_status');
  });

  test('negative: an untreated herd reports a clear screen', async () => {
    const lab = invoke('milk_test', await base(), { herdId: 'H-001' });
    expect(lab.code).toBe('VALIDATION_ERROR');
    const dairy = invoke('milk_test', withHerd(await base(), dairyHerd()), {
      herdId: 'H-DAIRY',
    });
    expect(dairy.code).toBe('OK');
    expect(dataOf(dairy)['residueScreen']).toBe('CLEAR');
    expect(dataOf(dairy)['residueRiskPct']).toBe(0);
  });
});

describe('FSL-06 apiary residue block and clearance', () => {
  test('positive: a forced-treated colony blocks honey with a distinct code', async () => {
    const state: FarmState = {
      ...(await base()),
      apiary: [colony('C-01', true)],
    };
    expect(apiarySaleBlocked(state, 'honey_extracted')).toBe(true);
    const blocked = honeyTradeBlocked(state, 'honey_extracted');
    expect(blocked?.code).toBe('HONEY_RESIDUE_VIOLATION');
    expect(dataOf(blocked as ToolInvocationResult)['enablingTool']).toContain(
      'clear_honey_residue',
    );
  });

  test('negative: the market sale outlet reports the same residue code', async () => {
    const state: FarmState = {
      ...(await base()),
      apiary: [colony('C-04', true)],
    };
    const sold = invoke('sell_product', state, {
      product: 'honey_extracted',
      quantity: 1,
    });
    expect(sold.code).toBe('HONEY_RESIDUE_VIOLATION');
  });

  test('negative: a clean colony still sells honey and cannot be cleared', async () => {
    const state: FarmState = {
      ...(await base()),
      apiary: [colony('C-02', false)],
    };
    expect(honeyTradeBlocked(state, 'honey_extracted')).toBeNull();
    const cleared = invoke('clear_honey_residue', state, { colonyId: 'C-02' });
    expect(cleared.code).toBe('VALIDATION_ERROR');
  });

  test('positive: a persisted passing re-sample clears the block across outlets', async () => {
    const state: FarmState = {
      ...(await base()),
      apiary: [colony('C-03', true)],
    };
    const unverified = invoke('clear_honey_residue', state, {
      colonyId: 'C-03',
      verified: true,
    });
    expect(unverified.code).toBe('VALIDATION_ERROR');
    expect(
      honeyTradeBlocked(unverified.state, 'honey_extracted'),
    ).not.toBeNull();
    const resampled: FarmState = {
      ...state,
      inventory: [
        ...state.inventory,
        {
          id: 'H-03',
          productId: 'honey_extracted',
          quantity: 1,
          unit: 'lb',
          valueCents: 100,
          residueTestResult: result(true),
        },
      ],
    };
    const cleared = invoke('clear_honey_residue', resampled, {
      colonyId: 'C-03',
      verified: true,
    });
    expect(cleared.code).toBe('OK');
    expect(honeyTradeBlocked(cleared.state, 'honey_extracted')).toBeNull();
    expect(() => assertStateInvariants(cleared.state)).not.toThrow();
  });
});

describe('FSL-07 raw lot lineage gate', () => {
  test('positive: an untraceable raw lot is rejected before any residue draw', async () => {
    const untraceable: InventoryLotState = {
      id: 'M-40',
      productId: 'milk',
      quantity: 10,
      unit: 'lb',
      valueCents: 4200,
    };
    const sold = invoke('sell_product', withLots(await base(), [untraceable]), {
      product: 'milk',
      quantity: 1,
    });
    expect(sold.code).toBe('TRACEABILITY_INCOMPLETE');
    expect(
      sold.state.inventory.find((candidate) => candidate.id === 'M-40')
        ?.quantity,
    ).toBe(10);
    expect(sold.state.finance.cashCents).toBe((await base()).finance.cashCents);
  });

  test('negative: a lineaged lot is judged by the persisted residue result', async () => {
    const state = withLots(await base(), [milkLot('M-41', 10, result(false))]);
    const sold = invoke('sell_product', state, {
      product: 'milk',
      quantity: 1,
    });
    expect(sold.code).toBe('RESIDUE_REJECTED');
  });
});

describe('FSL-09 persisted residue seam invariants', () => {
  test('positive: a well-formed result and hold survive invariant checks', async () => {
    const state = withLots(await base(), [
      {
        ...milkLot('M-50', 10, result(true)),
        lotHoldUntilTick: 0,
      },
    ]);
    expect(() => assertStateInvariants(state)).not.toThrow();
  });

  test('negative: a forged reason or negative hold is rejected', async () => {
    const forged = withLots(await base(), [
      {
        ...milkLot('M-51', 10),
        residueTestResult: {
          tested: true,
          passed: true,
          reason: 'FORGED',
          riskPct: 0,
          fineCents: 0,
        } as unknown as ResidueTestResult,
      },
    ]);
    expect(() => assertStateInvariants(forged)).toThrow(/reason is invalid/);
    const badHold = withLots(await base(), [
      { ...milkLot('M-52', 10), lotHoldUntilTick: -1 },
    ]);
    expect(() => assertStateInvariants(badHold)).toThrow(/lotHoldUntilTick/);
  });
});

describe('FSL-10 residue NAV bucket', () => {
  test('positive: passing lots add credit and a failed unsold lot writes down', async () => {
    const clean = withLots(await base(), [milkLot('M-60', 10, result(true))]);
    const failed = withLots(await base(), [milkLot('M-61', 10, result(false))]);
    expect(environmentalQualityBreakdown(clean).residueComplianceCents).toBe(
      RESIDUE_NAV_PASS_CREDIT_CENTS,
    );
    expect(environmentalQualityBreakdown(failed).residueComplianceCents).toBe(
      -RESIDUE_NAV_FAIL_WRITE_DOWN_CENTS,
    );
  });

  test('negative: absent residue state leaves the bucket neutral', async () => {
    expect(
      environmentalQualityBreakdown(await base()).residueComplianceCents,
    ).toBe(0);
  });
});
