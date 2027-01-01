/** Id allocators must clear every persisted reference, not just live collections. */
import { describe, expect, test } from 'bun:test';
import type { FieldId } from '../../../src/farmbench/core/ids.ts';
import { nextFieldId, nextMachineId } from '../../../src/farmbench/core/ids.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-engine#Engine unit tests#id-allocator-high-water]]
describe('shared id allocators', () => {
  test('machine ids clear live machines and embedded loan references', () => {
    expect(nextMachineId({ machinery: { machines: [] } })).toBe('M-001');
    expect(
      nextMachineId({
        machinery: { machines: [{ machineId: 'M-2' }, { machineId: 'M-4' }] },
      }),
    ).toBe('M-005');
    expect(
      nextMachineId({
        machinery: { machines: [] },
        finance: { termLoans: [{ id: 'equipment-loan-M-7-1' }] },
      }),
    ).toBe('M-008');
    expect(
      nextMachineId({
        machinery: { machines: [{ machineId: 'M-2' }] },
        finance: { termLoans: [{ id: 'equipment-loan-M-005-1' }] },
      }),
    ).toBe('M-006');
    expect(
      nextMachineId({
        machinery: { machines: [] },
        extendedSystems: { machineIdHighWater: 9 },
      }),
    ).toBe('M-010');
    expect(
      nextMachineId({
        machinery: { machines: [] },
        notices: [
          {
            id: 'NOTICE-LEASE-EXPIRED-0-1-M-011',
            message: 'Leased machine M-011 returned at expiry',
          },
        ],
      }),
    ).toBe('M-012');
  });

  test('machine ids clear terminal work-order and scheduled references', () => {
    expect(
      nextMachineId({
        machinery: { machines: [] },
        workOrders: [{ machineId: null, lastMachineId: 'M-3' }],
      }),
    ).toBe('M-004');
    expect(
      nextMachineId({
        machinery: { machines: [] },
        scheduled: [{ id: 'LEASE-M-5-2', productId: 'M-5' }],
      }),
    ).toBe('M-006');
  });

  test('field ids clear live fields and persisted lease references', () => {
    expect(nextFieldId({ fields: [{ id: 'F-001' }] })).toBe('F-002' as FieldId);
    expect(nextFieldId({ fields: [{ id: 'F-001' }, { id: 'F-003' }] })).toBe(
      'F-004' as FieldId,
    );
    expect(
      nextFieldId({
        fields: [{ id: 'F-001' }],
        leases: {
          agreements: [{ leaseId: 'LEASE-1', pastureFieldId: 'F-004' }],
        },
      }),
    ).toBe('F-005' as FieldId);
    expect(
      nextFieldId({
        fields: [{ id: 'F-001' }],
        leases: { agreements: [{ leaseId: 'LEASE-1', parcelId: 'F-006' }] },
        workOrders: [{ fieldId: 'F-008' }],
      }),
    ).toBe('F-009' as FieldId);
  });
});

describe('id allocation across a sell/re-buy pivot', () => {
  test('selling the highest machine never re-mints its id or aliases its loan', async () => {
    const session = createSession(
      await createRun({ seed: 'id-high-water-machine' }),
    );
    const first = await invokeTool(session, 'buy_machine', {
      equipmentId: 'skid_loader_bucket',
      financed: true,
    });
    expect(first.code).toBe('OK');
    const firstData = first.data as {
      machineId: string;
      financing: { loanId: string };
    };
    const firstMachineId = firstData.machineId;
    const firstLoanId = firstData.financing.loanId;
    expect(firstLoanId).toBe(`equipment-loan-${firstMachineId}-1`);

    const sold = await invokeTool(session, 'sell_machine', {
      machineId: firstMachineId,
    });
    expect(sold.code).toBe('OK');
    expect(
      session.run.state.machinery.machines.some(
        (machine) => machine.machineId === firstMachineId,
      ),
    ).toBe(false);
    // The terminal loan record keeps citing the sold machine.
    expect(
      (session.run.state.finance.termLoans ?? []).some(
        (loan) => loan.id === firstLoanId,
      ),
    ).toBe(true);

    const second = await invokeTool(session, 'buy_machine', {
      equipmentId: 'subsoiler',
      financed: true,
    });
    expect(second.code).toBe('OK');
    const secondData = second.data as {
      machineId: string;
      financing: { loanId: string };
    };
    expect(secondData.machineId).not.toBe(firstMachineId);
    expect(secondData.machineId).toBe('M-002');
    expect(secondData.financing.loanId).toBe(
      `equipment-loan-${secondData.machineId}-2`,
    );

    const cancelled = await invokeTool(session, 'cancel_machine_order', {
      machineId: secondData.machineId,
    });
    expect(cancelled.code).toBe('OK');
    const cancelledData = cancelled.data as { loanId: string | null };
    // The old loan's prefix must not match the new machine.
    expect(cancelledData.loanId).toBe(secondData.financing.loanId);
    expect(cancelledData.loanId).not.toBe(firstLoanId);
    expect(
      (session.run.state.finance.termLoans ?? []).some(
        (loan) => loan.id === firstLoanId,
      ),
    ).toBe(true);
    expect(() => assertStateInvariants(session.run.state)).not.toThrow();
  });

  test('a field id referenced by a lease is never reissued', async () => {
    const session = createSession(
      await createRun({ seed: 'id-high-water-field' }),
    );
    const openingFieldId = session.run.state.fields[0]?.id;
    expect(openingFieldId).toBe('F-001');

    const bought = await invokeTool(session, 'buy_land', {
      parcelId: 'crp_ready_strip_35',
    });
    expect(bought.code).toBe('OK');
    const boughtFieldId = (bought.data as { fieldId: string }).fieldId;
    expect(boughtFieldId).toBe('F-002');

    const grazed = await invokeTool(session, 'lease_pasture', {
      fieldId: boughtFieldId,
      acres: 10,
      rateCentsPerAcre: 10_000,
    });
    expect(grazed.code).toBe('OK');

    const sold = await invokeTool(session, 'sell_land', {
      parcelId: 'crp_ready_strip_35',
    });
    expect(sold.code).toBe('OK');
    expect(
      session.run.state.fields.some((field) => field.id === boughtFieldId),
    ).toBe(false);
    expect(
      (session.run.state.leases?.agreements ?? []).some(
        (lease) => lease.pastureFieldId === boughtFieldId,
      ),
    ).toBe(true);

    const rebought = await invokeTool(session, 'buy_land', {
      parcelId: 'crp_ready_strip_35',
    });
    expect(rebought.code).toBe('OK');
    const reboughtFieldId = (rebought.data as { fieldId: string }).fieldId;
    expect(reboughtFieldId).not.toBe(boughtFieldId);
    expect(reboughtFieldId).toBe('F-003');
  });
});
