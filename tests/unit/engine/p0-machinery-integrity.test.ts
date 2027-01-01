/** P0 machinery integrity: one condition application, real book basis, wired helpers, age and reserve. */
import '../../../src/farmbench/runner/tool-validation.ts';
import { describe, expect, test } from 'bun:test';
import {
  buyMachine,
  leaseMachineCostCents,
  sellMachine,
} from '../../../src/farmbench/engine/equipment-acquisition.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  accountBalanceCents,
  assertLedgerBalanced,
} from '../../../src/farmbench/engine/ledger.ts';
import {
  AUCTION_RELIST_COST_CENTS,
  auctionRealisedGrossCents,
  dealerRepairQuoteCents,
  fullConditionValueCents,
  machineAgeYears,
  machineSaleQuoteCents,
  repairQuoteCents,
  resaleValueAtCondition,
  USED_MACHINE_SALE_HAIRCUT_PCT,
} from '../../../src/farmbench/engine/machinery.ts';
import {
  cleanSprayer,
  hygieneFor,
  recordSprayResidue,
  registerSprayer,
} from '../../../src/farmbench/engine/sprayer-hygiene.ts';
import { appraisalResaleCents } from '../../../src/farmbench/engine/transaction-friction.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-engine#Engine unit tests#p0-machinery-integrity]]
/** New dispatcher session. */
async function newSession(seed: string) {
  return createSession(await createRun({ seed }));
}

/** Find a machine by id in a session. */
function machineById(
  session: Awaited<ReturnType<typeof newSession>>,
  machineId: string,
) {
  return session.run.state.machinery.machines.find(
    (machine) => machine.machineId === machineId,
  );
}

describe('P0 machinery integrity', () => {
  test('sell_machine applies condition once through the canonical basis', async () => {
    const session = await newSession('p0-single-condition');
    const machine = session.run.state.machinery.machines[0];
    if (machine === undefined) throw new Error('missing opening machine');
    const basis = resaleValueAtCondition(machine, machine.condition);
    const expectedQuote = appraisalResaleCents({
      appraisalCents: basis,
      engineHours: Math.max(0, machine.engineHours ?? 0),
      ageYears: machineAgeYears(machine.engineHours),
      haircutPct: USED_MACHINE_SALE_HAIRCUT_PCT,
    });
    expect(machine.resaleValueCents).toBe(expectedQuote);
    expect(machineSaleQuoteCents(machine)).toBe(expectedQuote);
    const doubleScaled = Math.round(
      machine.resaleValueCents * (machine.condition / 100) * 0.75,
    );
    expect(expectedQuote).not.toBe(doubleScaled);

    const sold = await invokeTool(session, 'sell_machine', {
      machineId: machine.machineId,
    });
    expect(sold.code).toBe('OK');
    const data = sold.data as {
      grossCents: number;
      conditionAppliedCents: number;
    };
    expect(data.grossCents).toBe(expectedQuote);
    expect(data.conditionAppliedCents).toBe(basis);
  });

  test('opening machine disposal has a nonzero book basis and an equipment credit', async () => {
    const session = await newSession('p0-opening-book');
    const machine = session.run.state.machinery.machines[0];
    if (machine === undefined) throw new Error('missing opening machine');
    expect(machine.purchaseCostCents).toBeUndefined();
    const equipmentBefore = accountBalanceCents(
      session.run.state.ledger,
      'equipment',
    );
    const sold = await invokeTool(session, 'sell_machine', {
      machineId: machine.machineId,
    });
    expect(sold.code).toBe('OK');
    const data = sold.data as {
      bookValueCents: number;
      proceedsCents: number;
      gainCents: number;
      lossCents: number;
    };
    expect(data.bookValueCents).toBe(fullConditionValueCents(machine));
    expect(data.bookValueCents).toBeGreaterThan(0);
    expect(data.gainCents).toBe(
      Math.max(0, data.proceedsCents - data.bookValueCents),
    );
    expect(data.lossCents).toBe(
      Math.max(0, data.bookValueCents - data.proceedsCents),
    );
    expect(accountBalanceCents(session.run.state.ledger, 'equipment')).toBe(
      equipmentBefore - data.bookValueCents,
    );
    assertLedgerBalanced(session.run.state.ledger);
  });

  test('a sprayer with residue cannot be sold until it is cleaned, and its hygiene record leaves with the sale', async () => {
    const run = await createRun({ seed: 'p0-sprayer-sale' });
    const sprayer = run.state.machinery.machines.find(
      (machine) => machine.equipmentId?.includes('sprayer') === true,
    );
    if (sprayer === undefined) throw new Error('missing opening sprayer');
    const registered = registerSprayer(
      run.state,
      sprayer.machineId,
      run.state.clock,
    );
    if (!registered.ok) throw new Error('register failed');
    const dirty = recordSprayResidue(
      registered.state,
      sprayer.machineId,
      'herbicide-broadleaf',
      run.state.clock,
    );
    const refused = await invokeTool(
      createSession({ ...run, state: dirty }),
      'sell_machine',
      { machineId: sprayer.machineId },
    );
    expect(refused.code).toBe('PRECONDITION_FAILED');
    expect(refused.data).toMatchObject({
      enablingTool: 'manage_sprayer clean',
      residueProductId: 'herbicide-broadleaf',
    });

    const cleaned = cleanSprayer(dirty, sprayer.machineId, dirty.clock);
    if (!cleaned.ok) throw new Error('clean failed');
    const cleanSession = createSession({ ...run, state: cleaned.state });
    const sold = await invokeTool(cleanSession, 'sell_machine', {
      machineId: sprayer.machineId,
    });
    expect(sold.code).toBe('OK');
    expect(
      hygieneFor(cleanSession.run.state)?.machines.some(
        (record) => record.machineId === sprayer.machineId,
      ),
    ).toBe(false);
  });

  test('documented acquisition helpers own the live asset and quote paths', async () => {
    const session = await newSession('p0-helper-wire');
    const beforeBuy = session.run.state;
    const bought = await invokeTool(session, 'buy_machine', {
      equipmentId: 'subsoiler',
      used: true,
    });
    expect(bought.code).toBe('OK');
    const boughtData = bought.data as {
      machineId: string;
      purchasePriceCents: number;
    };
    const acquiredMachine = machineById(session, boughtData.machineId);
    if (acquiredMachine === undefined)
      throw new Error('missing bought machine');
    const viaBuyHelper = buyMachine(
      beforeBuy,
      acquiredMachine,
      boughtData.purchasePriceCents,
      { cashAlreadyPosted: true },
    );
    expect(session.run.state.machinery.machines).toEqual(
      viaBuyHelper.machinery.machines,
    );

    const beforeSell = session.run.state;
    const sold = await invokeTool(session, 'sell_machine', {
      machineId: boughtData.machineId,
    });
    expect(sold.code).toBe('OK');
    const viaSellHelper = sellMachine(beforeSell, boughtData.machineId, 0, {
      cashAlreadyPosted: true,
    });
    expect(session.run.state.machinery.machines).toEqual(
      viaSellHelper.machinery.machines,
    );

    const lease = await invokeTool(session, 'lease_machine', {
      equipmentId: 'subsoiler',
    });
    expect(lease.code).toBe('OK');
    const leaseData = lease.data as {
      monthlyCents: number;
      totalLeaseCents: number;
    };
    expect(leaseData.totalLeaseCents).toBe(
      leaseMachineCostCents(leaseData.monthlyCents, 12),
    );

    const field = session.run.state.fields[0];
    if (field === undefined) throw new Error('missing opening field');
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        inventory: [
          ...session.run.state.inventory,
          {
            id: 'L-P0-HIRE',
            productId: 'corn',
            quantity: 1_000,
            unit: 'bu',
            valueCents: 460_000,
          },
        ],
      },
    };
    const hire = await invokeTool(session, 'hire_contractor', {
      service: 'trucking',
      fieldId: field.id,
      acres: 3,
      lotId: 'L-P0-HIRE',
      bushels: 100,
    });
    expect(['OK', 'CONTRACTOR_UNAVAILABLE'].includes(hire.code)).toBe(true);
    if (hire.code === 'OK') {
      const hireData = hire.data as {
        costCents: number;
        ratePerAcre: number;
        acres: number;
      };
      expect(hireData.costCents).toBe(
        Math.round(hireData.ratePerAcre * hireData.acres),
      );
      expect(hireData.costCents).toBeGreaterThan(0);
    }
  });

  test('age and hours depreciate both sale and auction quotes', async () => {
    const session = await newSession('p0-age');
    const machine = session.run.state.machinery.machines[0];
    if (machine === undefined) throw new Error('missing opening machine');
    const youngQuote = machineSaleQuoteCents(machine);
    const aged = {
      ...machine,
      engineHours: 5000,
      acquisitionYearIndex: session.run.state.clock.yearIndex - 5,
      acquisitionDay: session.run.state.clock.day,
    };
    const oldQuote = machineSaleQuoteCents(aged);
    expect(machineAgeYears(aged.engineHours)).toBeGreaterThan(
      machineAgeYears(machine.engineHours),
    );
    expect(oldQuote).toBeLessThan(youngQuote);

    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        machinery: {
          machines: session.run.state.machinery.machines.map((candidate) =>
            candidate.machineId === machine.machineId ? aged : candidate,
          ),
        },
      },
    };
    const sold = await invokeTool(session, 'sell_machine', {
      machineId: machine.machineId,
    });
    expect(sold.code).toBe('OK');
    expect((sold.data as { grossCents: number }).grossCents).toBe(oldQuote);

    const hammerInput = {
      bookCents: fullConditionValueCents(machine),
      condition: machine.condition,
      seed: 'p0-age',
      yearIndex: session.run.state.clock.yearIndex,
      day: session.run.state.clock.day,
      machineId: machine.machineId,
    };
    expect(
      auctionRealisedGrossCents({ ...hammerInput, engineHours: 5000 })
        .grossCents,
    ).toBeLessThan(
      auctionRealisedGrossCents({ ...hammerInput, engineHours: 0 }).grossCents,
    );
  });

  test('failed auction reserve blocks settlement and the relist fee is charged', async () => {
    const session = await newSession('p0-reserve');
    const bought = await invokeTool(session, 'buy_machine', {
      equipmentId: 'subsoiler',
      used: true,
    });
    expect(bought.code).toBe('OK');
    const machineId = (bought.data as { machineId: string }).machineId;
    const machine = machineById(session, machineId);
    if (machine === undefined) throw new Error('missing bought machine');
    const cashBefore = session.run.state.finance.cashCents;
    const listed = await invokeTool(session, 'list_machine_auction', {
      machineId,
      reservePriceCents: 50_000_000,
    });
    expect(listed.code).toBe('OK');
    const listingId = (listed.data as { listing: { id: string } }).listing.id;
    const failed = await invokeTool(session, 'settle_machine_auction', {
      listingId,
    });
    expect(failed.code).toBe('OK');
    expect(failed.data).toMatchObject({
      sold: false,
      reason: 'reserve_not_met',
      reserveMet: false,
      relistFeeCents: AUCTION_RELIST_COST_CENTS,
    });
    const failedData = failed.data as { bookCents: number };
    expect(failedData.bookCents).toBe(fullConditionValueCents(machine));
    expect(machineById(session, machineId)).toBeDefined();
    // The published failed-sale fee is posted by settlement; relisting is free.
    expect(session.run.state.finance.cashCents).toBe(
      cashBefore - AUCTION_RELIST_COST_CENTS,
    );

    const again = await invokeTool(session, 'settle_machine_auction', {
      listingId,
    });
    expect(again.code).toBe('NEEDS_RELIST');
    const relisted = await invokeTool(session, 'relist_machine_auction', {
      listingId,
      reservePriceCents: 1,
    });
    expect(relisted.code).toBe('OK');
    expect(session.run.state.finance.cashCents).toBe(
      cashBefore - AUCTION_RELIST_COST_CENTS,
    );
    const sold = await invokeTool(session, 'settle_machine_auction', {
      listingId,
    });
    expect(sold.code).toBe('OK');
    expect((sold.data as { sold: boolean }).sold).toBe(true);
    expect(machineById(session, machineId)).toBeUndefined();
    assertLedgerBalanced(session.run.state.ledger);
  });

  test('a failed reserve posts the flat fee once and a relisted failure cannot charge twice', async () => {
    const session = await newSession('p0-reserve-once');
    const bought = await invokeTool(session, 'buy_machine', {
      equipmentId: 'subsoiler',
      used: true,
    });
    expect(bought.code).toBe('OK');
    const machineId = (bought.data as { machineId: string }).machineId;
    const cashBefore = session.run.state.finance.cashCents;
    const feeExpenseBefore = accountBalanceCents(
      session.run.state.ledger,
      'contractor_expense',
    );
    const listed = await invokeTool(session, 'list_machine_auction', {
      machineId,
      reservePriceCents: 50_000_000,
    });
    expect(listed.code).toBe('OK');
    const listingId = (listed.data as { listing: { id: string } }).listing.id;

    const firstFailed = await invokeTool(session, 'settle_machine_auction', {
      listingId,
    });
    expect(firstFailed.code).toBe('OK');
    expect(firstFailed.data).toMatchObject({
      sold: false,
      relistFeeCents: AUCTION_RELIST_COST_CENTS,
      relistCostCents: AUCTION_RELIST_COST_CENTS,
    });
    // The only cash movement of a failed reserve is the one flat fee.
    expect(session.run.state.finance.cashCents).toBe(
      cashBefore - AUCTION_RELIST_COST_CENTS,
    );

    const relisted = await invokeTool(session, 'relist_machine_auction', {
      listingId,
      reservePriceCents: 50_000_000,
    });
    expect(relisted.code).toBe('OK');
    expect(session.run.state.finance.cashCents).toBe(
      cashBefore - AUCTION_RELIST_COST_CENTS,
    );

    const secondFailed = await invokeTool(session, 'settle_machine_auction', {
      listingId,
    });
    expect(secondFailed.code).toBe('OK');
    expect(secondFailed.data).toMatchObject({
      sold: false,
      relistFeeCents: 0,
      relistCostCents: AUCTION_RELIST_COST_CENTS,
    });
    expect(session.run.state.finance.cashCents).toBe(
      cashBefore - AUCTION_RELIST_COST_CENTS,
    );
    expect(
      accountBalanceCents(session.run.state.ledger, 'contractor_expense') -
        feeExpenseBefore,
    ).toBe(AUCTION_RELIST_COST_CENTS);
    assertLedgerBalanced(session.run.state.ledger);
  });

  test('dealer repair uses published quotes and reconciles its NAV delta', async () => {
    const session = await newSession('p0-repair-nav');
    const machine = session.run.state.machinery.machines[0];
    if (machine === undefined) throw new Error('missing opening machine');
    const repaired = await invokeTool(session, 'repair_machine', {
      machineId: machine.machineId,
      conditionGain: 20,
    });
    expect(repaired.code).toBe('OK');
    const data = repaired.data as {
      costCents: number;
      auditFullConditionQuoteCents: number;
      valueGainCents: number;
      netNavCents: number;
    };
    expect(data.auditFullConditionQuoteCents).toBe(
      repairQuoteCents(fullConditionValueCents(machine), 20, false),
    );
    expect(data.costCents).toBe(dealerRepairQuoteCents(machine, 20, false));
    expect(data.valueGainCents).toBeGreaterThan(0);
    expect(data.netNavCents).toBe(data.valueGainCents - data.costCents);
  });
});
