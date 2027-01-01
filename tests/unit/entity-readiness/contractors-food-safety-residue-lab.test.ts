/** Acceptance regressions for the food-safety residue-lab entity-readiness fixes (FSL-01..FSL-10). */
import '../../../src/farmbench/runner/tool-validation.ts';
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { donationOutletDecision } from '../../../src/farmbench/engine/community.ts';
import { inspectionLotteryNight } from '../../../src/farmbench/engine/finance/compliance-night.ts';
import {
  apiarySaleBlocked,
  lotConsumptionBlock,
  RESIDUE_TEST_FEE_CENTS,
  type ResidueTestResult,
} from '../../../src/farmbench/engine/food-safety.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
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
import {
  isDomainRejectionCode,
  isKnownToolCode,
} from '../../../src/farmbench/tools/tool-codes.ts';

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

  test('positive: an active withdrawal is screened at residue risk and can fail a traceable lot', async () => {
    const state = withHerd(
      withLots(await base(), [milkLot('M-02', 10, undefined, 'H-DAIRY')]),
      dairyHerd(100),
    );
    const run = invoke('run_residue_test', state, {
      lotId: 'M-02',
      testKind: 'antibiotic-screen',
    });
    expect(run.code).toBe('OK');
    expect(dataOf(run)['withdrawalActive']).toBe(true);
    expect(dataOf(run)['feePosted']).toBe(true);
    const result = dataOf(run)['result'] as ResidueTestResult;
    expect(result.passed).toBe(false);
    expect(result.reason).toBe('RESIDUE');
    expect(result.riskPct).toBe(65);
    expect(result.fineCents).toBe(30_000);
    expect(() => assertStateInvariants(run.state)).not.toThrow();
  });

  test('positive: an active withdrawal screen records the failing result and fine', async () => {
    const state = withHerd(
      withLots(await base(), [milkLot('M-05', 10, undefined, 'H-DAIRY')]),
      dairyHerd(100),
    );
    const run = invoke('run_residue_test', state, {
      lotId: 'M-05',
      testKind: 'antibiotic-screen',
    });
    expect(run.code).toBe('OK');
    expect(dataOf(run)['withdrawalActive']).toBe(true);
    expect(dataOf(run)['fineCents']).toBe(30_000);
    const persisted = (
      run.state.inventory.find((lot) => lot.id === 'M-05') as {
        residueTestResult?: ResidueTestResult;
      }
    ).residueTestResult;
    expect(persisted?.passed).toBe(false);
    expect(persisted?.reason).toBe('RESIDUE');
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
      retest: true,
    });
    expect(run.code).toBe('OK');
    expect(dataOf(run)['alreadyTested']).toBe(false);
    expect(dataOf(run)['reTest']).toBe(true);
    expect(dataOf(run)['feePosted']).toBe(true);
    expect((dataOf(run)['result'] as ResidueTestResult).passed).toBe(true);
    const lot = run.state.inventory.find(
      (candidate) => candidate.id === 'M-09',
    ) as (InventoryLotState & { residueTestRetests?: number }) | undefined;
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
    const nothingQueued = invoke('cancel_residue_test', state, {
      lotId: 'M-04',
    });
    expect(nothingQueued.code).toBe('OK');
    expect(dataOf(nothingQueued)['pendingScreen']).toBe(false);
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

  test('negative: insufficient cash accrues the fine to accounts payable once', async () => {
    const state = withLots(await base(), [milkLot('M-23', 10, result(false))]);
    const cash = accountBalanceCents(state.ledger, 'cash');
    const drained = postLedgerEntry(state.ledger, state.clock, 'test drain', [
      { accountId: 'labor', direction: 'debit', amountCents: cash },
      { accountId: 'cash', direction: 'credit', amountCents: cash },
    ]);
    const poor: FarmState = {
      ...state,
      ledger: drained,
      finance: { ...state.finance, cashCents: 0 },
    };
    const sold = invoke('sell_product', poor, { product: 'milk', quantity: 1 });
    expect(sold.code).toBe('RESIDUE_REJECTED');
    expect(dataOf(sold)['finePosted']).toBe(true);
    expect(dataOf(sold)['fineDeferredCents']).toBe(30_000);
    expect(
      sold.state.extendedSystems?.marketSalePaths?.residueFinePosted,
    ).toBeDefined();
    expect(accountBalanceCents(sold.state.ledger, 'accounts_payable')).toBe(
      30_000,
    );
    const second = invoke('sell_product', sold.state, {
      product: 'milk',
      quantity: 1,
    });
    expect(second.code).toBe('RESIDUE_REJECTED');
    expect(dataOf(second)['finePosted']).toBe(false);
    expect(accountBalanceCents(second.state.ledger, 'accounts_payable')).toBe(
      30_000,
    );
    expect(() => assertStateInvariants(sold.state)).not.toThrow();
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
          origin: { apiaryId: 'C-03', day: 1, yearIndex: 0 },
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

  test('negative: an unrelated clean lot pass cannot clear another colony', async () => {
    const state: FarmState = {
      ...(await base()),
      apiary: [colony('C-03', true)],
    };
    const foreignLot: FarmState = {
      ...state,
      inventory: [
        ...state.inventory,
        {
          id: 'H-OTHER',
          productId: 'honey_extracted',
          quantity: 1,
          unit: 'lb',
          valueCents: 100,
          origin: { apiaryId: 'C-99', day: 1, yearIndex: 0 },
          residueTestResult: result(true),
        },
      ],
    };
    const attempted = invoke('clear_honey_residue', foreignLot, {
      colonyId: 'C-03',
      verified: true,
    });
    expect(attempted.code).toBe('VALIDATION_ERROR');
    expect(
      honeyTradeBlocked(attempted.state, 'honey_extracted'),
    ).not.toBeNull();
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

describe('FSL-11 report-completion regressions', () => {
  test('LAB-C1: RESIDUE_HOLD_ACTIVE is a registered domain rejection code', async () => {
    expect(isKnownToolCode('RESIDUE_HOLD_ACTIVE')).toBe(true);
    expect(isDomainRejectionCode('RESIDUE_HOLD_ACTIVE')).toBe(true);
    const state = withLots(await base(), [milkLot('M-70', 10, result(false))]);
    const failedLot = state.inventory.find(
      (candidate) => candidate.id === 'M-70',
    );
    expect(failedLot).toBeDefined();
    const block = lotConsumptionBlock(failedLot!, state.clock);
    expect(block?.code).toBe('RESIDUE_HOLD_ACTIVE');
  });

  test('LAB-C2: harvested honey carries apiary lineage and sells end to end', async () => {
    const established = invoke('manage_bees', await base(), {
      action: 'establish',
    });
    expect(established.code).toBe('OK');
    const evening: FarmState = {
      ...established.state,
      clock: { ...established.state.clock, phase: 'evening' },
      apiary: established.state.apiary.map((entry) => ({
        ...entry,
        colony: { ...entry.colony, honeyKg: 5 },
      })),
    };
    const harvested = invoke('manage_bees', evening, { action: 'harvest' });
    expect(harvested.code).toBe('OK');
    const lot = harvested.state.inventory.find(
      (candidate) => candidate.productId === 'honey_extracted',
    );
    expect(lot).toBeDefined();
    const sold = invoke('sell_product', harvested.state, {
      product: 'honey_extracted',
      quantity: 1,
    });
    expect(sold.code).toBe('OK');
  });

  test('LAB-H3: a tainted colony harvest is refused and a bare empty hive cannot clear', async () => {
    const tainted: FarmState = {
      ...(await base()),
      clock: { ...(await base()).clock, phase: 'evening' },
      apiary: [colony('C-10', true, 5)],
    };
    const harvest = invoke('manage_bees', tainted, { action: 'harvest' });
    expect(harvest.code).toBe('HONEY_RESIDUE_VIOLATION');
    expect(dataOf(harvest)['enablingTool']).toBe('clear_honey_residue');

    const bareEmpty: FarmState = {
      ...(await base()),
      apiary: [colony('C-11', true, 0)],
    };
    const refused = invoke('clear_honey_residue', bareEmpty, {
      colonyId: 'C-11',
    });
    expect(refused.code).toBe('VALIDATION_ERROR');
  });

  test('LAB-H3: disposing a failed honey lot records colony disposal and clears', async () => {
    const failed = result(false);
    const state: FarmState = {
      ...(await base()),
      apiary: [colony('C-12', true, 0)],
      inventory: [
        ...(await base()).inventory,
        {
          id: 'H-12',
          productId: 'honey_extracted',
          quantity: 2,
          unit: 'lb',
          valueCents: 1_000,
          origin: { apiaryId: 'C-12', day: 1, yearIndex: 0 },
          residueTestResult: failed,
        },
      ],
    };
    const disposed = invoke('dispose_residue_failed_lot', state, {
      lotId: 'H-12',
    });
    expect(disposed.code).toBe('OK');
    const cleared = invoke('clear_honey_residue', disposed.state, {
      colonyId: 'C-12',
    });
    expect(cleared.code).toBe('OK');
  });

  test('LAB-M1: testKind screens only its own hazard', async () => {
    const state = withHerd(
      withLots(await base(), [milkLot('M-80', 10, undefined, 'H-DAIRY')]),
      dairyHerd(100),
    );
    const residue = invoke('run_residue_test', state, {
      lotId: 'M-80',
      testKind: 'antibiotic-screen',
    });
    const residueResult = dataOf(residue)['result'] as ResidueTestResult;
    expect(['RESIDUE', 'OK']).toContain(residueResult.reason);
    expect(residueResult.riskPct).toBe(65);
    const foreign = invoke('run_residue_test', state, {
      lotId: 'M-80',
      testKind: 'foreign-matter',
    });
    const foreignResult = dataOf(foreign)['result'] as ResidueTestResult;
    expect(foreignResult.reason).toBe('OK');
    expect(foreignResult.passed).toBe(true);
    expect(foreignResult.riskPct).toBe(0);
  });

  test('LAB-M2: a replayed failed screen returns the persisted result without a fee', async () => {
    const failed = result(false);
    const state = withLots(await base(), [milkLot('M-81', 10, failed)]);
    const replay = invoke('run_residue_test', state, {
      lotId: 'M-81',
      testKind: 'antibiotic-screen',
    });
    expect(replay.code).toBe('OK');
    expect(dataOf(replay)['alreadyTested']).toBe(true);
    expect(dataOf(replay)['feePosted']).toBe(false);
    expect(dataOf(replay)['reTest']).toBeUndefined();
    expect(replay.state).toBe(state);
  });

  test('LAB-M3: the lab fee is published by both read tools', async () => {
    const state = withLots(await base(), [milkLot('M-82', 10)]);
    const foodSafety = invoke('get_food_safety_status', state, {});
    expect(dataOf(foodSafety)['residueTestFeeCents']).toBe(
      RESIDUE_TEST_FEE_CENTS,
    );
    const residueStatus = invoke('get_residue_status', state, {
      productId: 'milk',
    });
    expect(dataOf(residueStatus)['residueTestFeeCents']).toBe(
      RESIDUE_TEST_FEE_CENTS,
    );
  });

  test('LAB-M4: clear_honey_residue emits a registered enabling tool', async () => {
    const state: FarmState = {
      ...(await base()),
      apiary: [colony('C-13', true, 0)],
      inventory: [
        ...(await base()).inventory,
        {
          id: 'H-13',
          productId: 'honey_extracted',
          quantity: 1,
          unit: 'lb',
          valueCents: 100,
          origin: { apiaryId: 'C-13', day: 1, yearIndex: 0 },
          residueTestResult: result(true),
        },
      ],
    };
    const cleared = invoke('clear_honey_residue', state, { colonyId: 'C-13' });
    expect(cleared.code).toBe('OK');
    const enabling = dataOf(cleared)['enablingTool'];
    expect(typeof enabling).toBe('string');
    expect(findTool(enabling as string)).toBeDefined();
  });

  test('LAB-M6: donation refuses withdrawal-active milk', async () => {
    const state = withHerd(
      withLots(await base(), [milkLot('M-83', 10, undefined, 'H-DAIRY')]),
      dairyHerd(100),
    );
    const lot = state.inventory.find((candidate) => candidate.id === 'M-83');
    expect(lot).toBeDefined();
    const decision = donationOutletDecision(state, lot!);
    expect(decision.allowed).toBe(false);
  });

  test('LAB-M7: a paid residue failure is inspected once and the lottery skips it', async () => {
    const state = withLots(await base(), [milkLot('M-84', 10, result(false))]);
    const sold = invoke('sell_product', state, {
      product: 'milk',
      quantity: 1,
    });
    expect(sold.code).toBe('RESIDUE_REJECTED');
    const violations = sold.state.extendedSystems?.compliance?.violations ?? [];
    const residueViolation = violations.find(
      (entry) => entry.kind === 'residue_test',
    );
    expect(residueViolation?.inspected).toBe(true);
    const postingsBefore = sold.state.ledger.postings.length;
    const night = inspectionLotteryNight(sold.state, {
      clock: sold.state.clock,
      seed: SEED,
      inspectionProbability: 1,
    });
    expect(night.ledger.postings.length).toBe(postingsBefore);
  });
});
