/**
 * Fixed-seed dispatcher probe for the used-equipment sale loop.
 * One createRun({seed:'1'}) and two sell_machine calls; no ticks, no tests.
 * Run: bun prompt_results/agent-sales-readiness-v2/48-used-equipment-sale-farmer/probes/probe-sell-machine.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { accountBalanceCents } from '../../../../src/farmbench/engine/ledger.ts';
import {
  dealerRepairQuoteCents,
  fullConditionValueCents,
  machineAgeYears,
  machineBookValueCents,
  machineSaleQuoteCents,
  repairValueGainCents,
  resaleValueAtCondition,
  realisticResaleValueCents,
} from '../../../../src/farmbench/engine/machinery.ts';
import { computeNav } from '../../../../src/farmbench/engine/scoring.ts';
import type { MachineState } from '../../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);
const s0 = session.run.state;
const nav0 = computeNav(s0);
const equipment0 = accountBalanceCents(s0.ledger, 'equipment');

const ranked = [...s0.machinery.machines].sort(
  (left, right) => right.resaleValueCents - left.resaleValueCents,
);
const machineA = ranked[0] as MachineState;
const machineB = ranked[1] as MachineState;
const probeMachine = ranked[2] as MachineState;

/** Everything an agent can read about one machine before a sale. */
function record(machine: MachineState) {
  return {
    machineId: machine.machineId,
    condition: machine.condition,
    engineHours: machine.engineHours,
    acquisition:
      machine.acquisitionYearIndex === undefined
        ? null
        : `${machine.acquisitionYearIndex}:${machine.acquisitionDay}`,
    fullConditionValueCents: fullConditionValueCents(machine),
    atConditionCents: resaleValueAtCondition(machine, machine.condition),
    realisticNoAsOf: realisticResaleValueCents(machine, machine.condition),
    realisticAsOfClock: realisticResaleValueCents(
      machine,
      machine.condition,
      s0.clock,
    ),
    saleQuoteNoAsOf: machineSaleQuoteCents(machine),
    saleQuoteAsOfClock: machineSaleQuoteCents(machine, s0.clock),
    bookValueCents: machineBookValueCents(machine, equipment0),
    storedResaleValueCents: machine.resaleValueCents,
  };
}

const machineABefore = record(machineA);
// Forged caller price: must be ignored and echoed.
const saleA = await invokeTool(session, 'sell_machine', {
  machineId: machineA.machineId,
  priceCents: 999_999_999,
});
const s1 = session.run.state;
const nav1 = computeNav(s1);
const equipment1 = accountBalanceCents(s1.ledger, 'equipment');

const saleB = await invokeTool(session, 'sell_machine', {
  machineId: machineB.machineId,
});
const s2 = session.run.state;
const nav2 = computeNav(s2);
const equipment2 = accountBalanceCents(s2.ledger, 'equipment');

// Age-basis split: a persisted acquisition stamp makes the calendar age
// authoritative for as-of-clock quotes while no-asOf reads keep the hours proxy.
const stamped: MachineState = {
  ...probeMachine,
  acquisitionYearIndex: 0,
  acquisitionDay: 1,
};

// Undelivered sale: order kit with a lead time, then sell it before delivery.
const bought = await invokeTool(session, 'buy_machine', {
  equipmentId: 'subsoiler',
});
const s3 = session.run.state;
const boughtData = bought.data as { machineId?: string; delivered?: boolean };
const undeliveredId = boughtData.machineId;
const undeliveredMachine = s3.machinery.machines.find(
  (machine) => machine.machineId === undeliveredId,
);
const soldUndelivered =
  undeliveredId === undefined
    ? undefined
    : await invokeTool(session, 'sell_machine', { machineId: undeliveredId });
const s4 = session.run.state;

console.log(
  JSON.stringify(
    {
      seed: '1',
      opening: {
        navTotalCents: nav0.total,
        navMachineryCents: nav0.machinery,
        cashCents: s0.finance.cashCents,
        equipmentLedgerCents: equipment0,
        machineCount: s0.machinery.machines.length,
      },
      machineA: machineABefore,
      saleA: {
        code: saleA.code,
        status: saleA.status,
        data: saleA.data,
      },
      afterA: {
        navTotalCents: nav1.total,
        navMachineryCents: nav1.machinery,
        cashCents: s1.finance.cashCents,
        equipmentLedgerCents: equipment1,
        machineCount: s1.machinery.machines.length,
      },
      saleB: {
        machineId: machineB.machineId,
        code: saleB.code,
        data: saleB.data,
      },
      afterB: {
        navTotalCents: nav2.total,
        navMachineryCents: nav2.machinery,
        cashCents: s2.finance.cashCents,
        equipmentLedgerCents: equipment2,
      },
      ageBasisProbe: {
        machineId: stamped.machineId,
        condition: stamped.condition,
        engineHours: stamped.engineHours,
        stampedAcquisition: '0:1',
        hoursProxyAgeYears: machineAgeYears(stamped.engineHours),
        calendarAgeYears:
          s0.clock.yearIndex - 0 + (s0.clock.day - 1) / 365 >= 1 ? 1 : 0,
        quoteNoAsOf: machineSaleQuoteCents(stamped),
        quoteAsOfClock: machineSaleQuoteCents(stamped, s0.clock),
      },
      conditionLadderOnA: [100, 75, 50, 25, 0].map((condition) => ({
        condition,
        quoteCents: resaleValueAtCondition(machineA, condition),
      })),
      repairEconomicsOnA: [20, 40].map((gain) => ({
        conditionGain: gain,
        dealerRepairQuoteCents: dealerRepairQuoteCents(machineA, gain, false),
        resaleGainCents: repairValueGainCents(machineA, gain),
      })),
      bookValueAtNegativeEquipmentLedger: {
        purchaseCostCents: 900000,
        equipmentLedgerCents: equipment2,
        bookValueCents: machineBookValueCents(
          { ...probeMachine, purchaseCostCents: 900000 },
          equipment2,
        ),
      },
      undeliveredSale: {
        buyCode: bought.code,
        machineId: undeliveredId ?? null,
        deliveredAtBuyResult: boughtData.delivered === true,
        stillUndeliveredAtSaleTime:
          undeliveredMachine === undefined
            ? null
            : (undeliveredMachine.availableYearIndex ?? 0) * 365 +
                (undeliveredMachine.availableDay ?? 0) >
              s0.clock.yearIndex * 365 + s0.clock.day,
        availableYearIndex: undeliveredMachine?.availableYearIndex ?? null,
        availableDay: undeliveredMachine?.availableDay ?? null,
        sellCode: soldUndelivered?.code ?? null,
        sellData: soldUndelivered?.data ?? null,
        machineCountAfter: s4.machinery.machines.length,
        cashAfter: s4.finance.cashCents,
      },
    },
    null,
    2,
  ),
);
