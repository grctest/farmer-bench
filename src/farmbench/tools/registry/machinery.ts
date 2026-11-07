/** Defines agent tools for acquiring, operating, repairing, and fueling machinery. */
import { applyEffects } from '../../engine/effects.ts';
import { issueTermLoan } from '../../engine/finance.ts';
import { accountBalanceCents, post } from '../../engine/ledger.ts';
import {
  machineHoursUntilService,
  machineMaintenanceCostCents,
  repairMachine,
} from '../../engine/machinery.ts';
import { boundMachineIds } from '../../engine/scheduler/work-orders.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArg,
} from '../registry-types.ts';

const PROVISIONAL_EQUIPMENT_LOAN_RATE_BPS = 800;
const PROVISIONAL_EQUIPMENT_LOAN_TERM_DAYS = 365;

export const machineryToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 43,
    tool: {
      name: 'get_machinery_status',
      domain: 'machinery',
      action: 'status',
      phase: '*',
      description:
        'Return machine condition, engine hours, out-of-service status, maintenance status, and hours until routine service is due.',
      invoke: (state) => ({
        state,
        code: 'OK',
        data: {
          machines: state.machinery.machines.map((machine) => ({
            machineId: machine.machineId,
            equipmentId: machine.equipmentId ?? null,
            condition: machine.condition,
            engineHours: machine.engineHours,
            outOfService: machine.outOfService === true,
            hoursUntilService: machineHoursUntilService(machine),
            maintenanceScheduled: machine.maintenanceScheduled === true,
          })),
        },
      }),
    },
  },
  {
    order: 44,
    tool: {
      name: 'buy_machine',
      domain: 'machinery',
      action: 'buy',
      phase: 'M/A/E',
      description:
        'Buy catalog-listed equipment, optionally with term financing.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const equipmentId = stringArg(input, 'equipmentId');
        const equipment = context?.catalog?.equipment.machines.find(
          (item) => item.id === equipmentId,
        );
        if (equipment === undefined) {
          return {
            state,
            code:
              context?.catalog === undefined
                ? 'CATALOG_UNAVAILABLE'
                : 'UNKNOWN_EQUIPMENT',
            data: { equipmentId },
          };
        }
        const costCents = equipment.purchase_price_cents;
        const requestedMachineId = stringArg(input, 'machineId');
        let nextMachineNumber = state.machinery.machines.length + 1;
        while (
          requestedMachineId.length === 0 &&
          state.machinery.machines.some(
            (item) => item.machineId === `M-${nextMachineNumber}`,
          )
        ) {
          nextMachineNumber += 1;
        }
        const machineId = requestedMachineId || `M-${nextMachineNumber}`;
        if (
          state.machinery.machines.some((item) => item.machineId === machineId)
        ) {
          return { state, code: 'DUPLICATE_MACHINE', data: { machineId } };
        }
        const financed = input.financed === true;
        let fundedState = state;
        let loanDue: {
          readonly dueYearIndex: number;
          readonly dueDay: number;
        } | null = null;
        if (financed) {
          const loanProduct = context?.catalog?.finance.loans.find(
            (item) => item.id === 'equipment_loan',
          );
          if (loanProduct === undefined) {
            return {
              state,
              code:
                context?.catalog === undefined
                  ? 'CATALOG_UNAVAILABLE'
                  : 'LOAN_PRODUCT_UNAVAILABLE',
              data: { productId: 'equipment_loan' },
            };
          }
          const outstandingTermLoans = (state.finance.termLoans ?? []).reduce(
            (total, loan) => total + loan.balanceCents,
            0,
          );
          if (outstandingTermLoans + costCents > loanProduct.max_cents) {
            return {
              state,
              code: 'LOAN_LIMIT_EXCEEDED',
              data: {
                productId: 'equipment_loan',
                limitCents: loanProduct.max_cents,
                outstandingCents: outstandingTermLoans,
                requestedCents: costCents,
              },
            };
          }
          const maturityTick =
            state.clock.yearIndex * 365 +
            state.clock.day +
            PROVISIONAL_EQUIPMENT_LOAN_TERM_DAYS;
          const dueYearIndex = Math.floor((maturityTick - 1) / 365);
          const dueDay = ((maturityTick - 1) % 365) + 1;
          const loanId = `equipment-loan-${machineId}`;
          fundedState = issueTermLoan(state, {
            id: loanId,
            balanceCents: costCents,
            annualInterestBps: PROVISIONAL_EQUIPMENT_LOAN_RATE_BPS,
            dueYearIndex,
            dueDay,
          });
          loanDue = { dueYearIndex, dueDay };
        }
        if (costCents > fundedState.finance.cashCents) {
          return {
            state,
            code: 'INSUFFICIENT_CASH',
            data: { costCents, financed },
          };
        }
        const machine = {
          machineId,
          equipmentId: equipment.id,
          purchaseCostCents: costCents,
          condition: 100,
          engineHours: 0,
          lastServiceEngineHours: 0,
          maintenanceScheduled: false,
          resaleValueCents: equipment.used_price_cents ?? 0,
        };
        const posted = applyEffects(fundedState, [
          {
            type: 'post',
            memo: `Equipment purchase ${equipment.id}`,
            entries: [
              {
                accountId: 'equipment',
                direction: 'debit',
                amountCents: costCents,
              },
              {
                accountId: 'cash',
                direction: 'credit',
                amountCents: costCents,
              },
            ],
          },
        ]);
        return {
          state: {
            ...posted,
            machinery: { machines: [...state.machinery.machines, machine] },
          },
          code: 'OK',
          data: {
            ...machine,
            purchasePriceCents: costCents,
            ...(loanDue === null
              ? {}
              : { financing: { productId: 'equipment_loan', ...loanDue } }),
          },
        };
      },
    },
  },
  {
    order: 45,
    tool: {
      name: 'sell_machine',
      domain: 'machinery',
      action: 'sell',
      phase: 'M/A/E',
      description: 'Sell a machine at its engine-calculated resale quote.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const machineId = stringArg(input, 'machineId');
        const machine = state.machinery.machines.find(
          (item) => item.machineId === machineId,
        );
        if (machine === undefined) {
          return { state, code: 'UNKNOWN_MACHINE', data: { machineId } };
        }
        if (boundMachineIds(state.workOrders).includes(machineId)) {
          return {
            state,
            code: 'MACHINE_IN_USE',
            data: { machineId },
          };
        }
        const proceeds = Math.round(
          machine.resaleValueCents * (machine.condition / 100) * 0.75,
        );
        const bookValue = Math.min(
          machine.purchaseCostCents ?? 0,
          Math.max(0, accountBalanceCents(state.ledger, 'equipment')),
        );
        const gainCents = Math.max(0, proceeds - bookValue);
        const lossCents = Math.max(0, bookValue - proceeds);
        const entries = [
          ...(proceeds > 0
            ? [
                {
                  accountId: 'cash',
                  direction: 'debit' as const,
                  amountCents: proceeds,
                },
              ]
            : []),
          ...(bookValue > 0
            ? [
                {
                  accountId: 'equipment',
                  direction: 'credit' as const,
                  amountCents: bookValue,
                },
              ]
            : []),
          ...(gainCents > 0
            ? [
                {
                  accountId: 'other_income',
                  direction: 'credit' as const,
                  amountCents: gainCents,
                },
              ]
            : []),
          ...(lossCents > 0
            ? [
                {
                  accountId: 'equipment_disposal_loss',
                  direction: 'debit' as const,
                  amountCents: lossCents,
                },
              ]
            : []),
        ];
        const posted =
          entries.length > 0
            ? applyEffects(state, [
                {
                  type: 'post',
                  memo: `Equipment sale ${machine.equipmentId ?? machineId}`,
                  entries,
                },
              ])
            : state;
        return {
          state: {
            ...posted,
            machinery: {
              machines: state.machinery.machines.filter(
                (item) => item.machineId !== machineId,
              ),
            },
          },
          code: 'OK',
          data: { machineId, proceedsCents: proceeds },
        };
      },
    },
  },
  {
    order: 46,
    tool: {
      name: 'repair_machine',
      domain: 'machinery',
      action: 'repair',
      phase: 'M/A/E',
      description: 'Repair a machine at its engine-calculated cost.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const machineId = stringArg(input, 'machineId');
        const index = state.machinery.machines.findIndex(
          (item) => item.machineId === machineId,
        );
        if (index < 0) {
          return { state, code: 'UNKNOWN_MACHINE', data: { machineId } };
        }
        const machine = state.machinery.machines[index];
        if (machine === undefined) {
          return { state, code: 'UNKNOWN_MACHINE', data: { machineId } };
        }
        const conditionGain = numberArg(input, 'conditionGain', 20);
        if (!Number.isFinite(conditionGain) || conditionGain <= 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { field: 'conditionGain' },
          };
        }
        const repairedCondition = Math.min(
          100,
          machine.condition + conditionGain,
        );
        const conditionGainApplied = repairedCondition - machine.condition;
        if (conditionGainApplied === 0 && machine.outOfService !== true) {
          return {
            state,
            code: 'MACHINE_AT_FULL_CONDITION',
            data: { machineId },
          };
        }
        const costCents = Math.max(
          1,
          Math.round((machine.resaleValueCents * conditionGainApplied) / 100),
        );
        if (costCents > state.finance.cashCents) {
          return { state, code: 'INSUFFICIENT_CASH', data: { costCents } };
        }
        const repaired = {
          ...repairMachine(machine, conditionGainApplied, costCents).machine,
          outOfService: false,
        };
        const machines = [...state.machinery.machines];
        machines[index] = repaired;
        const posted = applyEffects(state, [
          {
            type: 'post',
            memo: `Equipment repair ${machineId}`,
            entries: [
              {
                accountId: 'repairs',
                direction: 'debit',
                amountCents: costCents,
              },
              {
                accountId: 'cash',
                direction: 'credit',
                amountCents: costCents,
              },
            ],
          },
        ]);
        return {
          state: {
            ...posted,
            machinery: { machines },
          },
          code: 'OK',
          data: repaired,
        };
      },
    },
  },
  {
    order: 47,
    tool: {
      name: 'schedule_maintenance',
      domain: 'machinery',
      action: 'schedule_maintenance',
      phase: 'E',
      description:
        'Schedule routine machine service for the upcoming Night tick.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const machineId = stringArg(input, 'machineId');
        const index = state.machinery.machines.findIndex(
          (machine) => machine.machineId === machineId,
        );
        if (index < 0) {
          return { state, code: 'UNKNOWN_MACHINE', data: { machineId } };
        }
        const machine = state.machinery.machines[index];
        if (machine === undefined) {
          return { state, code: 'UNKNOWN_MACHINE', data: { machineId } };
        }
        if (machine.maintenanceScheduled === true) {
          return {
            state,
            code: 'MAINTENANCE_ALREADY_SCHEDULED',
            data: { machineId },
          };
        }
        const machines = [...state.machinery.machines];
        machines[index] = { ...machine, maintenanceScheduled: true };
        return {
          state: { ...state, machinery: { machines } },
          code: 'OK',
          data: {
            machineId,
            costCents: machineMaintenanceCostCents(machine),
            scheduledFor: 'night',
          },
        };
      },
    },
  },
  {
    order: 68,
    tool: {
      name: 'lease_machine',
      domain: 'machinery',
      action: 'lease',
      phase: 'M/A/E',
      description:
        'Leasing is unavailable until recurring lease terms are modeled.',
      invoke: (state) => ({
        state,
        code: 'UNSUPPORTED',
        data: { reason: 'recurring machinery lease payments are not modeled' },
      }),
    },
  },
  {
    order: 69,
    tool: {
      name: 'calibrate_equipment',
      domain: 'machinery',
      action: 'calibrate',
      phase: 'M/A/E',
      description: 'Calibrate equipment.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const machineId = stringArg(input, 'machineId');
        const machines = state.machinery.machines.map((machine) =>
          machine.machineId === machineId
            ? { ...machine, condition: Math.min(100, machine.condition + 1) }
            : machine,
        );
        return {
          state: { ...state, machinery: { machines } },
          code: 'OK',
          data: { machineId },
        };
      },
    },
  },
  {
    order: 72,
    tool: {
      name: 'hire_contractor',
      domain: 'machinery',
      action: 'hire_contractor',
      phase: 'M/A/E',
      description: 'Hire a contractor.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const acres = numberArg(input, 'acres', 0);
        const rate = numberArg(input, 'rateCentsPerAcre', 0);
        if (
          !Number.isSafeInteger(acres) ||
          acres <= 0 ||
          !Number.isSafeInteger(rate) ||
          rate <= 0
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { acres, rate },
          };
        }
        const costCents = acres * rate;
        if (state.finance.cashCents < costCents) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: {
              requiredCents: costCents,
              cashCents: state.finance.cashCents,
            },
          };
        }
        const ledger = post(state.ledger, state.clock, 'Hire contractor', [
          {
            accountId: 'contractor_expense',
            direction: 'debit',
            amountCents: costCents,
          },
          { accountId: 'cash', direction: 'credit', amountCents: costCents },
        ]);
        return {
          state: {
            ...state,
            finance: {
              ...state.finance,
              cashCents: state.finance.cashCents - costCents,
            },
            ledger,
          },
          code: 'OK',
          data: { acres, rate, costCents },
        };
      },
    },
  },
  {
    order: 73,
    tool: {
      name: 'refuel',
      domain: 'machinery',
      action: 'refuel',
      phase: 'M/A/E',
      description: 'Refuel a machine.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const machineId = stringArg(input, 'machineId');
        const litres = numberArg(input, 'litres', 0);
        if (!Number.isSafeInteger(litres) || litres <= 0) {
          return { state, code: 'VALIDATION_ERROR', data: { litres } };
        }
        const machine = state.machinery.machines.find(
          (candidate) => candidate.machineId === machineId,
        );
        if (machine === undefined) {
          return { state, code: 'UNKNOWN_ID', data: { machineId } };
        }
        const priceCentsPerLitre = 120;
        const costCents = litres * priceCentsPerLitre;
        if (state.finance.cashCents < costCents) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: {
              requiredCents: costCents,
              cashCents: state.finance.cashCents,
            },
          };
        }
        const lotId = `FUEL-${machineId}-${state.clock.yearIndex}-${state.clock.day}-${state.clock.phase}`;
        const inventory = [
          ...state.inventory,
          {
            id: lotId,
            productId: 'diesel',
            quantity: litres,
            unit: 'L',
            valueCents: costCents,
          },
        ];
        const ledger = post(state.ledger, state.clock, `Refuel ${machineId}`, [
          {
            accountId: 'fuel_expense',
            direction: 'debit',
            amountCents: costCents,
          },
          { accountId: 'cash', direction: 'credit', amountCents: costCents },
        ]);
        return {
          state: {
            ...state,
            inventory,
            finance: {
              ...state.finance,
              cashCents: state.finance.cashCents - costCents,
            },
            ledger,
          },
          code: 'OK',
          data: { machineId, litres, costCents },
        };
      },
    },
  },
];
