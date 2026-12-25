/** Repair quote authority, persisted resume-on-repair (B489) and auction value authority. */
import { describe, expect, test } from 'bun:test';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  accountBalanceCents,
  assertLedgerBalanced,
} from '../../../src/farmbench/engine/ledger.ts';
import {
  auctionHammerWithReserve,
  auctionRealisedGrossCents,
  auctionSettlement,
  fullConditionValueCents,
  isPeakRepairSeason,
  machineBookValueCents,
  machineRepairQuote,
  machineSaleQuoteCents,
  realisticResaleValueCents,
  repairValueGainCents,
  resaleValueAtCondition,
} from '../../../src/farmbench/engine/machinery.ts';
import { createMachinerySystem } from '../../../src/farmbench/engine/machinery-system.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import {
  cancelWorkOrder,
  createWorkOrder,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-engine#Engine unit tests#enh-repair-quote-authority]]
/** New dispatcher session. */
async function newSession(seed: string) {
  return createSession(await createRun({ seed }));
}

type Session = Awaited<ReturnType<typeof newSession>>;

/** Machine by id in a session. */
function machineById(session: Session, machineId: string) {
  return session.run.state.machinery.machines.find(
    (machine) => machine.machineId === machineId,
  );
}

describe('repair quote authority', () => {
  test('the pre-repair quote equals the ledger posting after the repair', async () => {
    const session = await newSession('enh-repair-quote');
    const state = session.run.state;
    const machine =
      state.machinery.machines.find((candidate) => candidate.condition < 100) ??
      state.machinery.machines[0];
    if (machine === undefined) throw new Error('missing machine');
    const lot = state.inventory.find(
      (candidate) =>
        candidate.productId === 'spare-parts' && candidate.quantity >= 1,
    );
    if (lot === undefined) throw new Error('missing spare parts');
    const partsCents =
      lot.quantity <= 1
        ? lot.valueCents
        : Math.round(lot.valueCents / lot.quantity);
    const conditionGain = 12;
    const quote = machineRepairQuote({
      machine,
      conditionGain,
      express: false,
      partsInStock: true,
      peakSeason: isPeakRepairSeason(state.clock.day),
      vendor: 'yard',
      partsCents,
      resumeWorkOrderIds: [],
    });
    const cashBefore = state.finance.cashCents;
    const repairsBefore = accountBalanceCents(state.ledger, 'repairs');
    const partsValueBefore = state.inventory
      .filter((candidate) => candidate.productId === 'spare-parts')
      .reduce((sum, candidate) => sum + candidate.valueCents, 0);

    const result = await invokeTool(session, 'repair_machine', {
      machineId: machine.machineId,
      conditionGain,
      vendor: 'yard',
    });

    expect(result.code).toBe('OK');
    const data = result.data as {
      readonly repairQuote: ReturnType<typeof machineRepairQuote>;
      readonly costCents: number;
      readonly partsCostCents: number;
      readonly downtimeDays: number;
    };
    expect(data.repairQuote).toEqual(quote);
    expect(data.costCents).toBe(quote.labourCents);
    expect(data.partsCostCents).toBe(quote.partsCents);
    expect(data.downtimeDays).toBe(quote.days);
    expect(quote.totalCents).toBe(quote.partsCents + quote.labourCents);
    expect(quote.conditionAfter).toBe(
      Math.min(100, machine.condition + quote.conditionGainApplied),
    );
    expect(quote.resaleBeforeCents).toBe(
      realisticResaleValueCents(machine, machine.condition),
    );
    expect(quote.resaleAfterCents).toBe(
      realisticResaleValueCents(machine, quote.conditionAfter),
    );
    expect(quote.valueGainCents).toBe(
      repairValueGainCents(machine, quote.conditionGainApplied),
    );
    expect(quote.netNavCents).toBe(quote.valueGainCents - quote.totalCents);
    expect(cashBefore - session.run.state.finance.cashCents).toBe(
      quote.labourCents,
    );
    expect(
      accountBalanceCents(session.run.state.ledger, 'repairs') - repairsBefore,
    ).toBe(quote.totalCents);
    const partsValueAfter = session.run.state.inventory
      .filter((candidate) => candidate.productId === 'spare-parts')
      .reduce((sum, candidate) => sum + candidate.valueCents, 0);
    expect(partsValueBefore - partsValueAfter).toBe(quote.partsCents);
    assertLedgerBalanced(session.run.state.ledger);
  });

  test('a repair resumes exactly the persisted paused work orders', async () => {
    const repairedWithPausedOrder = async (
      seed: string,
      clearPersistedRecord: boolean,
    ) => {
      const session = await newSession(seed);
      const state = session.run.state;
      const machine =
        state.machinery.machines.find(
          (candidate) => candidate.condition < 100,
        ) ?? state.machinery.machines[0];
      if (machine === undefined) throw new Error('missing machine');
      const field = state.fields[0];
      if (field === undefined) throw new Error('missing field');
      const plan = planOperation(
        { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
        { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
      );
      const order = createWorkOrder({
        id: 'WO-RESUME-A',
        operation: 'till',
        fieldId: field.id,
        acres: field.acres,
        plan,
        createdTick: state.clock.ticks,
        machineId: machine.machineId,
        operatorId: 'W-owner',
      });
      session.run = {
        ...session.run,
        state: {
          ...state,
          workOrders: [
            ...state.workOrders,
            {
              ...order,
              status: 'paused_operator',
              pausedReason: 'machine breakdown',
              pausedDay: state.clock.day,
              pausedYearIndex: state.clock.yearIndex,
            },
          ],
        },
      };
      const repaired = await invokeTool(session, 'repair_machine', {
        machineId: machine.machineId,
        conditionGain: 10,
      });
      expect(repaired.code).toBe('OK');
      const afterRepair = machineById(session, machine.machineId);
      const persisted = afterRepair?.repairResumeWorkOrderIds;
      const readyTick = afterRepair?.readyTick;
      if (readyTick === undefined) throw new Error('missing ready tick');
      if (clearPersistedRecord) {
        session.run = {
          ...session.run,
          state: {
            ...session.run.state,
            machinery: {
              machines: session.run.state.machinery.machines.map((candidate) =>
                candidate.machineId === machine.machineId
                  ? { ...candidate, repairResumeWorkOrderIds: [] }
                  : candidate,
              ),
            },
          },
        };
      }
      const returned = createMachinerySystem().run(session.run.state, {
        completedClock: { ...session.run.state.clock, ticks: readyTick },
        seed,
      });
      return {
        persisted,
        order: returned.workOrders.find(
          (candidate) => candidate.id === 'WO-RESUME-A',
        ),
        machine: returned.machinery.machines.find(
          (candidate) => candidate.machineId === machine.machineId,
        ),
      };
    };

    const intact = await repairedWithPausedOrder('enh-repair-resume', false);
    expect(intact.persisted).toEqual(['WO-RESUME-A']);
    expect(intact.order?.status).toBe('active');
    expect(intact.machine?.outOfService).toBe(false);
    expect(intact.machine?.repairResumeWorkOrderIds).toBeUndefined();

    // Without the persisted record nothing is inferred from the paused order.
    const cleared = await repairedWithPausedOrder(
      'enh-repair-resume-cleared',
      true,
    );
    expect(cleared.persisted).toEqual(['WO-RESUME-A']);
    expect(cleared.order?.status).toBe('paused_operator');
    expect(cleared.machine?.outOfService).toBe(false);
  });

  test('a later repair rewrites the persisted resume list instead of keeping a stale one', async () => {
    const session = await newSession('enh-repair-resume-stale');
    const state = session.run.state;
    const machine =
      state.machinery.machines.find((candidate) => candidate.condition < 100) ??
      state.machinery.machines[0];
    if (machine === undefined) throw new Error('missing machine');
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const plan = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
    );
    const order = createWorkOrder({
      id: 'WO-RESUME-STALE',
      operation: 'till',
      fieldId: field.id,
      acres: field.acres,
      plan,
      createdTick: state.clock.ticks,
      machineId: machine.machineId,
      operatorId: 'W-owner',
    });
    session.run = {
      ...session.run,
      state: {
        ...state,
        workOrders: [
          ...state.workOrders,
          {
            ...order,
            status: 'paused_operator',
            pausedReason: 'machine breakdown',
            pausedDay: state.clock.day,
            pausedYearIndex: state.clock.yearIndex,
          },
        ],
      },
    };
    const first = await invokeTool(session, 'repair_machine', {
      machineId: machine.machineId,
      conditionGain: 10,
    });
    expect(first.code).toBe('OK');
    expect(
      machineById(session, machine.machineId)?.repairResumeWorkOrderIds,
    ).toEqual(['WO-RESUME-STALE']);
    const readyTick = machineById(session, machine.machineId)?.readyTick;
    if (readyTick === undefined) throw new Error('missing ready tick');
    // Cancel the paused order and move past the ready tick without running
    // the completion pass, then book another repair with nothing paused.
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: clockAtTick(readyTick),
        workOrders: session.run.state.workOrders.map((candidate) =>
          candidate.id === 'WO-RESUME-STALE'
            ? cancelWorkOrder(candidate, 'test')
            : candidate,
        ),
      },
    };
    const second = await invokeTool(session, 'repair_machine', {
      machineId: machine.machineId,
      conditionGain: 10,
    });
    expect(second.code).toBe('OK');
    expect(
      machineById(session, machine.machineId)?.repairResumeWorkOrderIds,
    ).toEqual([]);
  });

  test('a replayed repair does not post cash or consume parts twice', async () => {
    const session = await newSession('enh-repair-replay');
    const state = session.run.state;
    const machine =
      state.machinery.machines.find((candidate) => candidate.condition < 100) ??
      state.machinery.machines[0];
    if (machine === undefined) throw new Error('missing machine');

    const first = await invokeTool(session, 'repair_machine', {
      machineId: machine.machineId,
      conditionGain: 10,
    });
    expect(first.code).toBe('OK');
    const cashAfterFirst = session.run.state.finance.cashCents;
    const repairsAfterFirst = accountBalanceCents(
      session.run.state.ledger,
      'repairs',
    );
    // Re-issuing while the downtime is pending changes nothing.
    const retry = await invokeTool(session, 'repair_machine', {
      machineId: machine.machineId,
      conditionGain: 10,
    });
    expect(retry.code).toBe('REPAIR_ALREADY_PENDING');
    expect(session.run.state.finance.cashCents).toBe(cashAfterFirst);
    expect(accountBalanceCents(session.run.state.ledger, 'repairs')).toBe(
      repairsAfterFirst,
    );
    // Replaying the same settlement against the post-ledger state with the
    // pre-repair machine record is refused by the ledger once-key.
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        machinery: {
          machines: session.run.state.machinery.machines.map((candidate) =>
            candidate.machineId === machine.machineId ? machine : candidate,
          ),
        },
      },
    };
    const replay = await invokeTool(session, 'repair_machine', {
      machineId: machine.machineId,
      conditionGain: 10,
    });
    expect(replay.code).toBe('ALREADY_SETTLED');
    expect(session.run.state.finance.cashCents).toBe(cashAfterFirst);
    expect(accountBalanceCents(session.run.state.ledger, 'repairs')).toBe(
      repairsAfterFirst,
    );
  });

  test('auction settlement prices from the same value authority as NAV and resale', async () => {
    const session = await newSession('enh-auction-value');
    // A used purchase stamps a cost that differs from the full-condition
    // basis, so the assertions distinguish the auction authority from the
    // book-value mark instead of passing by coincidence.
    const bought = await invokeTool(session, 'buy_machine', {
      equipmentId: 'subsoiler',
      used: true,
    });
    expect(bought.code).toBe('OK');
    const boughtId = (bought.data as { machineId: string }).machineId;
    const state = session.run.state;
    const machine = machineById(session, boughtId);
    if (machine === undefined) throw new Error('missing machine');
    const bookCents = fullConditionValueCents(machine);
    expect(machineBookValueCents(machine)).not.toBe(bookCents);
    // NAV/resale scale the same stable full-condition basis by condition.
    expect(resaleValueAtCondition(machine, machine.condition)).toBe(
      Math.round(
        (bookCents * Math.max(0, Math.min(100, machine.condition))) / 100,
      ),
    );
    expect(machineSaleQuoteCents(machine, state.clock)).toBe(
      realisticResaleValueCents(machine, machine.condition, state.clock),
    );
    const hammerInput = {
      bookCents,
      condition: machine.condition,
      engineHours: machine.engineHours,
      seed: session.run.seed,
      yearIndex: state.clock.yearIndex,
      day: state.clock.day,
      machineId: machine.machineId,
      ...(machine.acquisitionYearIndex === undefined ||
      machine.acquisitionDay === undefined
        ? {}
        : {
            acquisitionYearIndex: machine.acquisitionYearIndex,
            acquisitionDay: machine.acquisitionDay,
          }),
    };
    const quoted = auctionRealisedGrossCents(hammerInput);
    const quotedWithReserve = auctionHammerWithReserve(hammerInput);
    expect(quotedWithReserve.grossCents).toBe(quoted.grossCents);
    expect(quotedWithReserve.reserveMet).toBe(true);

    const cashBefore = state.finance.cashCents;
    const listed = await invokeTool(session, 'list_machine_auction', {
      machineId: machine.machineId,
    });
    expect(listed.code).toBe('OK');
    const listingId = (listed.data as { listing: { id: string } }).listing.id;
    const settled = await invokeTool(session, 'settle_machine_auction', {
      listingId,
    });
    expect(settled.code).toBe('OK');
    const data = settled.data as {
      readonly sold: boolean;
      readonly bookCents: number;
      readonly grossCents: number;
      readonly noisePct: number;
      readonly proceedsCents: number;
    };
    expect(data.sold).toBe(true);
    expect(data.bookCents).toBe(bookCents);
    expect(data.bookCents).not.toBe(machineBookValueCents(machine));
    expect(data.grossCents).toBe(quoted.grossCents);
    expect(data.noisePct).toBe(quoted.noisePct);
    expect(data.proceedsCents).toBe(
      auctionSettlement(quoted.grossCents).netCents,
    );
    expect(session.run.state.finance.cashCents - cashBefore).toBe(
      data.proceedsCents,
    );
    assertLedgerBalanced(session.run.state.ledger);
  });
});
