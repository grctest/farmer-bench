/** Sales-readiness v2: opening book basis, sale gates and pre-sale projection. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  accountBalanceCents,
  assertLedgerBalanced,
} from '../../../src/farmbench/engine/ledger.ts';
import {
  auctionSettlement,
  fullConditionValueCents,
} from '../../../src/farmbench/engine/machinery.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

/** New dispatcher session for a fixed seed. */
async function newSession(seed: string) {
  return createSession(await createRun({ seed }));
}

describe('used-equipment sale v2', () => {
  test('selling an opening machine cannot consume another machine book basis', async () => {
    const session = await newSession('used-sale-cross-asset');
    const bought = await invokeTool(session, 'buy_machine', {
      equipmentId: 'subsoiler',
      used: true,
    });
    expect(bought.code).toBe('OK');
    const boughtData = bought.data as {
      machineId: string;
      purchaseCostCents: number;
    };
    expect(boughtData.purchaseCostCents).toBe(472_500);

    const opening = session.run.state.machinery.machines.find(
      (machine) => machine.machineId === 'combine_class7',
    );
    if (opening === undefined) throw new Error('missing opening combine');
    const openingBasis = fullConditionValueCents(opening);

    const openingSale = await invokeTool(session, 'sell_machine', {
      machineId: opening.machineId,
    });
    expect(openingSale.code).toBe('OK');
    expect(openingSale.data).toMatchObject({
      bookValueCents: openingBasis,
      gainCents: 0,
      lossCents: Math.max(
        0,
        openingBasis -
          (openingSale.data as { proceedsCents: number }).proceedsCents,
      ),
    });
    expect(accountBalanceCents(session.run.state.ledger, 'equipment')).toBe(
      472_500 - openingBasis,
    );

    const boughtSale = await invokeTool(session, 'sell_machine', {
      machineId: boughtData.machineId,
    });
    expect(boughtSale.code).toBe('OK');
    expect((boughtSale.data as { bookValueCents: number }).bookValueCents).toBe(
      472_500,
    );
    expect(accountBalanceCents(session.run.state.ledger, 'equipment')).toBe(
      -openingBasis,
    );
    assertLedgerBalanced(session.run.state.ledger);
  });

  test('sell_machine refuses undelivered orders and machines in repair', async () => {
    const session = await newSession('used-sale-gates');
    const cashBefore = session.run.state.finance.cashCents;
    const ordered = await invokeTool(session, 'buy_machine', {
      equipmentId: 'subsoiler',
    });
    expect(ordered.code).toBe('OK');
    const orderedData = ordered.data as {
      machineId: string;
      delivered: boolean;
      leadTimeDays: number;
    };
    expect(orderedData.delivered).toBe(false);
    expect(orderedData.leadTimeDays).toBeGreaterThan(0);
    const cashAfterOrder = session.run.state.finance.cashCents;

    const undeliveredSale = await invokeTool(session, 'sell_machine', {
      machineId: orderedData.machineId,
    });
    expect(undeliveredSale.code).toBe('MACHINE_NOT_DELIVERED');
    expect(undeliveredSale.data).toMatchObject({
      machineId: orderedData.machineId,
      enablingTool: 'cancel_machine_order',
    });
    expect(session.run.state.finance.cashCents).toBe(cashAfterOrder);
    expect(
      session.run.state.machinery.machines.some(
        (machine) => machine.machineId === orderedData.machineId,
      ),
    ).toBe(true);

    const damaged = session.run.state.machinery.machines.find(
      (machine) => machine.machineId === 'combine_class7',
    );
    if (damaged === undefined) throw new Error('missing opening combine');
    const repaired = await invokeTool(session, 'repair_machine', {
      machineId: damaged.machineId,
      conditionGain: 20,
    });
    expect(repaired.code).toBe('OK');
    const inRepair = session.run.state.machinery.machines.find(
      (machine) => machine.machineId === damaged.machineId,
    );
    if (inRepair === undefined) throw new Error('missing repaired machine');
    expect(inRepair.outOfService).toBe(true);
    expect(inRepair.readyTick ?? 0).toBeGreaterThan(
      session.run.state.clock.ticks,
    );

    const repairSale = await invokeTool(session, 'sell_machine', {
      machineId: damaged.machineId,
    });
    expect(repairSale.code).toBe('MACHINE_IN_REPAIR');
    expect(repairSale.data).toMatchObject({
      machineId: damaged.machineId,
      readyTick: inRepair.readyTick ?? 0,
      enablingTool: 'get_machinery_status',
    });
    expect(session.run.state.finance.cashCents).toBeLessThan(cashBefore);
    expect(
      session.run.state.machinery.machines.some(
        (machine) => machine.machineId === damaged.machineId,
      ),
    ).toBe(true);
  });

  test('pre-sale observation and status project the settled quote, net and book basis', async () => {
    const session = await newSession('used-sale-observe');
    const observation = buildObservation(session.run.state);
    const slice = observation.sales?.assetSales;
    if (slice === undefined) throw new Error('missing assetSales slice');
    expect(slice.machinesDropped).toBe(
      session.run.state.machinery.machines.length - slice.machines.length,
    );
    expect(slice.enablingTool).toBe('get_machinery_status');

    const row = slice.machines.find(
      (machine) => machine.machineId === 'combine_class7',
    );
    if (row === undefined) throw new Error('missing combine row');
    const machine = session.run.state.machinery.machines.find(
      (candidate) => candidate.machineId === 'combine_class7',
    );
    if (machine === undefined) throw new Error('missing combine machine');
    expect(row.condition).toBe(machine.condition);
    expect(row.bookCents).toBe(fullConditionValueCents(machine));
    expect(row.netProceedsCents).toBe(
      auctionSettlement(row.quoteCents).netCents,
    );
    expect(row.gainCents).toBe(
      Math.max(0, row.netProceedsCents - row.bookCents),
    );
    expect(row.lossCents).toBe(
      Math.max(0, row.bookCents - row.netProceedsCents),
    );

    const status = await invokeTool(session, 'get_machinery_status', {});
    expect(status.code).toBe('OK');
    const statusMachine = (
      status.data as {
        machines: {
          machineId: string;
          bookValueCents: number;
          saleQuoteCents: number;
          netSaleProceedsCents: number;
          estimatedGainCents: number;
          estimatedLossCents: number;
        }[];
      }
    ).machines.find((candidate) => candidate.machineId === 'combine_class7');
    if (statusMachine === undefined) throw new Error('missing status row');
    expect(statusMachine.bookValueCents).toBe(row.bookCents);
    expect(statusMachine.saleQuoteCents).toBe(row.quoteCents);
    expect(statusMachine.netSaleProceedsCents).toBe(row.netProceedsCents);
    expect(statusMachine.estimatedGainCents).toBe(row.gainCents);
    expect(statusMachine.estimatedLossCents).toBe(row.lossCents);

    const sold = await invokeTool(session, 'sell_machine', {
      machineId: 'combine_class7',
    });
    expect(sold.code).toBe('OK');
    expect(sold.data).toMatchObject({
      proceedsCents: statusMachine.netSaleProceedsCents,
      grossCents: statusMachine.saleQuoteCents,
      bookValueCents: statusMachine.bookValueCents,
      gainCents: statusMachine.estimatedGainCents,
      lossCents: statusMachine.estimatedLossCents,
    });
    assertLedgerBalanced(session.run.state.ledger);
  });
});
