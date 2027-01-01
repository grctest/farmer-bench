/** Regressions for the agent-readiness v6 supplier-standing-shock-hedger-farmer findings. */
import { describe, expect, test } from 'bun:test';
import { supplierHoldOnRecord } from '../../src/farmbench/engine/credit.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import {
  inputSupplierSettlementKey,
  withSupplierSettlementStanding,
} from '../../src/farmbench/engine/input-supplier-standing.ts';
import {
  COUNTERPARTY,
  getInputSupplierReputationScore,
  recordInputSupplierStanding,
} from '../../src/farmbench/engine/reputation.ts';
import type {
  FarmState,
  SupplyShockRecordState,
} from '../../src/farmbench/engine/state/types.ts';
import {
  advanceSupplyShocks,
  createSupplyShockRecord,
  rationedSupplyQuantity,
  supplyShockRationingPct,
  supplyShockSubstitutes,
} from '../../src/farmbench/engine/supply-shocks.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

const tool = (
  name: string,
  state: FarmState,
  args: unknown,
  catalog: unknown,
) => {
  const definition = findTool(name);
  if (definition === undefined) throw new TypeError(`${name} is missing`);
  return definition.invoke(state, args, { catalog });
};

async function fundedRun(seed: string, difficulty?: 'standard' | 'hard') {
  const run = await createRun({
    seed,
    ...(difficulty === undefined ? {} : { difficulty }),
  });
  return {
    ...run,
    state: {
      ...run.state,
      finance: { ...run.state.finance, cashCents: 10_000_000 },
    },
  };
}

describe('SSH-01 rationed supply recovers a share of the shortfall', () => {
  test('substitute recovery cannot cancel rationing', () => {
    expect(
      rationedSupplyQuantity({
        desiredQuantity: 100,
        rationingPct: 75,
        substitutes: ['manure'],
      }),
    ).toEqual({
      availableQuantity: 87.5,
      shortfallQuantity: 12.5,
      substituteUsed: true,
    });
    expect(
      rationedSupplyQuantity({
        desiredQuantity: 100,
        rationingPct: 100,
        substitutes: ['manure'],
      }),
    ).toEqual({
      availableQuantity: 100,
      shortfallQuantity: 0,
      substituteUsed: false,
    });
  });

  test('an order under a substitute-bearing shock still reports a shortfall', async () => {
    const run = await fundedRun('ssh-01-order');
    const definition = run.catalog.supplyShocks?.shocks.find(
      (shock) => shock.id === 'shock-fertilizer-spike',
    );
    if (definition === undefined) throw new Error('missing fertilizer shock');
    const record = createSupplyShockRecord({
      id: 'SS-FERT-SSH01',
      definition,
      clock: { yearIndex: run.state.clock.yearIndex, day: run.state.clock.day },
      seed: run.seed,
    });
    const shocked: FarmState = {
      ...run.state,
      supplyShocks: { records: [record] },
    };
    const result = tool(
      'order_input',
      shocked,
      { product: 'fertilizer-n', quantity: 100 },
      run.catalog,
    );
    expect(result.code).toBe('PARTIAL_FILL');
    const data = result.data as Record<string, unknown>;
    expect(data['substituteUsed']).toBe(true);
    expect(data['fulfilledQuantity']).toBeLessThan(100);
    expect((data['shortfallQuantity'] as number) > 0).toBe(true);
  });
});

describe('SSH-02 supplier standing scales with settled value', () => {
  test('a 1-cent settled order earns no standing', async () => {
    const run = await createRun({ seed: 'ssh-02-delta' });
    const small = withSupplierSettlementStanding(
      run.state,
      'PO-SMALL',
      1,
      'coop_standard',
    );
    expect(small.delta).toBe(0);
    expect(getInputSupplierReputationScore(small.state, 'coop_standard')).toBe(
      50,
    );
    expect(small.state.programsState?.applications ?? []).toContain(
      inputSupplierSettlementKey('PO-SMALL'),
    );
    const large = withSupplierSettlementStanding(
      run.state,
      'PO-LARGE',
      1_000_000,
      'coop_standard',
    );
    expect(large.delta).toBe(2);
    expect(getInputSupplierReputationScore(large.state, 'coop_standard')).toBe(
      52,
    );
  });
});

describe('SSH-03 get_credit_status exposes supplier holds', () => {
  test('a held supplier reports SUPPLIER_HOLD on what-if supplier credit', async () => {
    const run = await createRun({ seed: 'ssh-03-hold' });
    const held: FarmState = {
      ...run.state,
      programsState: {
        applications: ['supplier_hold:SUP-1'],
        funds: run.state.programsState?.funds ?? {},
      },
    };
    const result = tool(
      'get_credit_status',
      held,
      { whatIf: true, product: 'supplier_credit', supplierId: 'SUP-1' },
      run.catalog,
    );
    expect(result.code).toBe('OK');
    const data = result.data as Record<string, unknown>;
    expect(data['approved']).toBe(false);
    expect(data['availabilityReason']).toBe('SUPPLIER_HOLD');
    expect(data['supplierHold']).toBe(true);
    expect(data['enablingTool']).toBe('clear_supplier_hold');

    const cleared: FarmState = {
      ...held,
      programsState: {
        applications: ['supplier_payment_reinstated:SUP-1'],
        funds: held.programsState?.funds ?? {},
      },
    };
    const reopened = tool(
      'get_credit_status',
      cleared,
      { whatIf: true, product: 'supplier_credit', supplierId: 'SUP-1' },
      run.catalog,
    );
    const reopenedData = reopened.data as Record<string, unknown>;
    expect(reopenedData['supplierHold']).toBe(false);
    expect(reopenedData['approved']).toBe(true);
  });
});

describe('SSH-04 a supplier hold blocks ordinary order_input', () => {
  test('held supplier rejects procurement until cleared', async () => {
    const run = await fundedRun('ssh-04-order');
    const held: FarmState = {
      ...run.state,
      programsState: {
        applications: ['supplier_hold:coop_standard'],
        funds: run.state.programsState?.funds ?? {},
      },
    };
    const before = held.ledger.postings.length;
    const blocked = tool(
      'order_input',
      held,
      { product: 'seed-corn', quantity: 1 },
      run.catalog,
    );
    expect(blocked.code).toBe('SUPPLIER_HOLD');
    expect((blocked.data as Record<string, unknown>)['enablingTool']).toBe(
      'clear_supplier_hold',
    );
    expect(blocked.state.ledger.postings.length).toBe(before);
    expect(blocked.state.scheduled.length).toBe(held.scheduled.length);

    const cleared = tool(
      'clear_supplier_hold',
      held,
      { supplierId: 'coop_standard', reinstate: true },
      run.catalog,
    );
    expect(cleared.code).toBe('OK');
    const ordered = tool(
      'order_input',
      cleared.state,
      { product: 'seed-corn', quantity: 1 },
      run.catalog,
    );
    expect(ordered.code).toBe('OK');
  });
});

describe('SSH-05 shock rationing respects affectedProductIds', () => {
  test('a SKU-scoped shock rations only its listed product', async () => {
    const run = await createRun({ seed: 'ssh-05-scope' });
    const definition = run.catalog.supplyShocks?.shocks.find(
      (shock) => shock.category === 'fertilizer',
    );
    if (definition === undefined) throw new Error('missing fertilizer shock');
    const record: SupplyShockRecordState = createSupplyShockRecord({
      id: 'SS-FERT-SKU',
      definition: { ...definition, rationing_pct: 50, substitutes: ['manure'] },
      clock: { yearIndex: 0, day: 10 },
      seed: run.seed,
      affectedProductIds: ['fertilizer-n'],
    });
    expect(
      supplyShockRationingPct([record], 'fertilizer', 'fertilizer-n'),
    ).toBe(50);
    expect(
      supplyShockRationingPct([record], 'fertilizer', 'fertilizer-p'),
    ).toBe(100);
    expect(
      supplyShockSubstitutes([record], 'fertilizer', 'fertilizer-n'),
    ).toEqual(['manure']);
    expect(
      supplyShockSubstitutes([record], 'fertilizer', 'fertilizer-p'),
    ).toEqual([]);
  });
});

describe('SSH-06 supply-shock frequency follows difficulty', () => {
  test('hard tier rolls a definition the standard tier does not', async () => {
    const standard = await createRun({ seed: 'ssh06-0' });
    const hard = await createRun({ seed: 'ssh06-0', difficulty: 'hard' });
    const baseDefinition = standard.catalog.supplyShocks?.shocks[0];
    if (baseDefinition === undefined)
      throw new Error('missing shock definition');
    const definition = {
      ...baseDefinition,
      id: 'test-shock-frequency',
      annual_probability: 0.6,
      affected_product_categories: [baseDefinition.category],
    };
    const clock = { yearIndex: 0, day: 1 };
    const standardResult = advanceSupplyShocks({
      state: {
        ...standard.state,
        supplyShocks: { records: [] },
      },
      clock,
      definitions: [definition],
      seed: 'ssh06-0',
    });
    const hardResult = advanceSupplyShocks({
      state: {
        ...hard.state,
        supplyShocks: { records: [] },
      },
      clock,
      definitions: [definition],
      seed: 'ssh06-0',
    });
    expect(standardResult.started).toHaveLength(0);
    expect(hardResult.started).toHaveLength(1);
  });
});

describe('SSH-07 per-supplier standing writes only its own key', () => {
  test('two suppliers do not aggregate into the shared key', async () => {
    const run = await createRun({ seed: 'ssh-07-keys' });
    const afterA = recordInputSupplierStanding(
      run.state,
      5,
      'test order',
      'coop_standard',
    );
    expect(
      afterA.reputation?.counterparties[COUNTERPARTY.inputSupplier]?.score,
    ).toBe(50);
    expect(getInputSupplierReputationScore(afterA, 'coop_standard')).toBe(55);
    expect(getInputSupplierReputationScore(afterA, 'chemical_dealer')).toBe(50);
    const afterBoth = recordInputSupplierStanding(
      afterA,
      5,
      'test order',
      'chemical_dealer',
    );
    expect(
      afterBoth.reputation?.counterparties[COUNTERPARTY.inputSupplier]?.score,
    ).toBe(50);
    expect(getInputSupplierReputationScore(afterBoth, 'coop_standard')).toBe(
      55,
    );
    expect(getInputSupplierReputationScore(afterBoth, 'chemical_dealer')).toBe(
      55,
    );
  });
});

describe('SSH-08 a bare global hold can be cleared by supplierId', () => {
  test('supplier-scoped clear removes the bare blocking marker', async () => {
    const run = await createRun({ seed: 'ssh-08-bare' });
    const state: FarmState = {
      ...run.state,
      finance: { ...run.state.finance, cashCents: 10_000_000 },
      programsState: {
        applications: ['supplier_hold'],
        funds: run.state.programsState?.funds ?? {},
      },
    };
    expect(
      supplierHoldOnRecord(state.programsState?.applications ?? [], 'SUP-1'),
    ).toBe(true);
    const cleared = tool(
      'clear_supplier_hold',
      state,
      { supplierId: 'SUP-1', reinstate: true },
      run.catalog,
    );
    expect(cleared.code).toBe('OK');
    const applications = cleared.state.programsState?.applications ?? [];
    expect(supplierHoldOnRecord(applications, 'SUP-1')).toBe(false);
    expect(applications.includes('supplier_hold')).toBe(false);
  });
});
