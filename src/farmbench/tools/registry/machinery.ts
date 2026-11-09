/** Defines agent tools for acquiring, operating, repairing, and fueling machinery. */
import { bookContractor } from '../../engine/contractor-capacity.ts';
import { applyCropWorkOrderCompletion } from '../../engine/crop-operations.ts';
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
          // Financing funds the purchase: credit loan proceeds so the buy is
          // cash-neutral (plus debt), instead of requiring cash AND adding debt.
          fundedState = {
            ...fundedState,
            finance: {
              ...fundedState.finance,
              cashCents: fundedState.finance.cashCents + costCents,
            },
          };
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
            machinery: { machines: [...posted.machinery.machines, machine] },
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
    order: 46.5,
    tool: {
      name: 'repair_structure',
      domain: 'machinery',
      action: 'repair_structure',
      phase: 'M/A/E',
      description:
        'Repair a farm structure (barn, shed, bin, fence, water system) toward full condition at resale-proportional cost.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const structureId =
          stringArg(input, 'structureId') || stringArg(input, 'structure_id');
        const index = state.structures.findIndex(
          (item) => item.id === structureId,
        );
        if (index < 0) {
          return { state, code: 'UNKNOWN_STRUCTURE', data: { structureId } };
        }
        const structure = state.structures[index];
        if (structure === undefined) {
          return { state, code: 'UNKNOWN_STRUCTURE', data: { structureId } };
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
          structure.condition + conditionGain,
        );
        const gainApplied = repairedCondition - structure.condition;
        if (gainApplied <= 0) {
          return {
            state,
            code: 'STRUCTURE_AT_FULL_CONDITION',
            data: { structureId },
          };
        }
        const costCents = Math.max(
          1,
          Math.round((structure.resaleValueCents * gainApplied) / 100),
        );
        if (costCents > state.finance.cashCents) {
          return { state, code: 'INSUFFICIENT_CASH', data: { costCents } };
        }
        const structures = [...state.structures];
        structures[index] = {
          ...structure,
          condition: repairedCondition,
        };
        const posted = applyEffects(state, [
          {
            type: 'post',
            memo: `Structure repair ${structureId}`,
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
          state: { ...posted, structures },
          code: 'OK',
          data: { structureId, condition: repairedCondition, costCents },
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
        'Lease catalog equipment for 12 months: first month due now, machine injected immediately, 11 monthly payments scheduled.',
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
        const monthlyCents = equipment.lease_cents_per_month;
        if (monthlyCents === null || monthlyCents === undefined) {
          return {
            state,
            code: 'LEASE_UNAVAILABLE',
            data: { equipmentId, reason: 'no lease price published' },
          };
        }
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
        if (state.finance.cashCents < monthlyCents) {
          return {
            state,
            code: 'INSUFFICIENT_CASH',
            data: { requiredCents: monthlyCents },
          };
        }
        const posted = applyEffects(state, [
          {
            type: 'post',
            memo: `Equipment lease ${equipment.id} (month 1/12)`,
            entries: [
              {
                accountId: 'rent',
                direction: 'debit',
                amountCents: monthlyCents,
              },
              {
                accountId: 'cash',
                direction: 'credit',
                amountCents: monthlyCents,
              },
            ],
          },
        ]);
        // Schedule months 2-12 at 30-day intervals.
        let dueYearIndex = state.clock.yearIndex;
        let dueDay = state.clock.day;
        const scheduled = [...state.scheduled];
        for (let m = 2; m <= 12; m += 1) {
          dueDay += 30;
          while (dueDay > 365) {
            dueDay -= 365;
            dueYearIndex += 1;
          }
          scheduled.push({
            id: `LEASE-${machineId}-${m}`,
            dueDay,
            dueYearIndex,
            kind: 'lease_payment',
            amountCents: monthlyCents,
            productId: machineId,
            quantity: m,
            unit: 'month',
          });
        }
        const expiryYearIndex = dueYearIndex;
        const expiryDay = dueDay;
        const machine = {
          machineId,
          equipmentId: equipment.id,
          purchaseCostCents: 0,
          condition: 100,
          engineHours: 0,
          lastServiceEngineHours: 0,
          maintenanceScheduled: false,
          resaleValueCents: 0,
        };
        return {
          state: {
            ...posted,
            machinery: { machines: [...posted.machinery.machines, machine] },
            scheduled,
          },
          code: 'OK',
          data: {
            ...machine,
            leased: true,
            monthlyCents,
            termMonths: 12,
            leaseExpiryYearIndex: expiryYearIndex,
            leaseExpiryDay: expiryDay,
          },
        };
      },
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
      description:
        'Book regional contractor capacity (combine_harvest/spraying/hauling/tiling/baling/trucking) for a field; capacity-checked via the contractor market, work recorded as a completed contractor order with real field effect for harvest/spray.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const service =
          stringArg(input, 'service') || stringArg(input, 'operation');
        const fieldId =
          stringArg(input, 'fieldId') || stringArg(input, 'field_id');
        // Legacy cash-sink path (acres + rateCentsPerAcre, no service/field).
        if (service.length === 0) {
          const acres = numberArg(input, 'acres', 0);
          const rate = numberArg(input, 'rateCentsPerAcre', 0);
          if (
            !Number.isSafeInteger(acres) ||
            acres <= 0 ||
            !Number.isSafeInteger(rate) ||
            rate <= 0
          ) {
            return { state, code: 'VALIDATION_ERROR', data: { acres, rate } };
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
            data: { acres, rate, costCents, legacy: true },
          };
        }
        const validServices = [
          'combine_harvest',
          'spraying',
          'hauling',
          'tiling',
          'baling',
          'trucking',
        ];
        if (!validServices.includes(service)) {
          return {
            state,
            code: 'UNKNOWN_SERVICE',
            data: { service, validServices },
          };
        }
        const field = state.fields.find((f) => f.id === fieldId);
        if (field === undefined) {
          return { state, code: 'UNKNOWN_FIELD', data: { fieldId } };
        }
        const acresValue = input.acres;
        const acres = acresValue === undefined ? field.acres : acresValue;
        if (typeof acres !== 'number' || acres <= 0 || acres > field.acres) {
          return {
            state,
            code: 'CAPACITY_EXCEEDED',
            data: { acres, fieldAcres: field.acres },
          };
        }
        const seed =
          typeof context?.seed === 'string' ? context.seed : 'farmbench';
        const weekIndex = Math.floor((state.clock.day - 1) / 7);
        const crewDays = Math.max(1, Math.ceil(acres / 10));
        const booking = bookContractor({
          seed,
          service: service as never,
          weekIndex,
          crewDays,
        });
        if (!booking.ok) {
          return {
            state,
            code: 'CONTRACTOR_UNAVAILABLE',
            data: {
              service,
              weekIndex,
              nextAvailableWeek: booking.nextAvailableWeek ?? null,
            },
          };
        }
        const ratePerAcre = Math.ceil(booking.booking.rateCents / 10);
        const costCents = ratePerAcre * acres;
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
        const opMap: Record<string, string> = {
          combine_harvest: 'harvest',
          spraying: 'spray',
          hauling: 'haul',
          tiling: 'till',
          baling: 'bale_straw',
          trucking: 'haul',
        };
        const operation = opMap[service] ?? 'haul';
        // Real field effect for harvest/spray via contractor equipment.
        let next: typeof state = state;
        let effectNote = 'recorded';
        if (
          operation === 'harvest' &&
          field.cropStand !== undefined &&
          field.cropStand.stage === 'mature'
        ) {
          const crops = context?.catalog?.crops;
          if (crops !== undefined) {
            const syntheticOrder = {
              id: `WO-CONTRACTOR-HARVEST`,
              operation: 'harvest' as const,
              fieldId: field.id,
              acres: field.acres,
              machineId: 'CONTRACTOR',
              operatorId: 'CONTRACTOR',
              priority: 0,
              createdTick: state.clock.ticks,
              dueDay: null,
              status: 'complete' as const,
              progressPct: 100,
              totalDistanceKm: 0,
              remainingDistanceKm: 0,
              areaRateAcH: 0,
              startedTick: state.clock.ticks,
              lastProgressTick: state.clock.ticks,
              pausedReason: null,
              pausedDay: null,
              effectData: {
                kind: 'harvest_crop' as const,
                cropId: field.cropStand.cropId,
              },
            };
            next = applyCropWorkOrderCompletion(
              next,
              syntheticOrder,
              crops,
              next.clock,
              context?.catalog?.grainHandling,
              typeof context?.seed === 'string' ? context.seed : undefined,
            );
          }
          effectNote = 'harvested';
        } else if (operation === 'spray') {
          effectNote = 'spray_applied';
        }
        const ledger = post(
          next.ledger,
          next.clock,
          `Contractor ${service} ${field.id}`,
          [
            {
              accountId: 'contractor_expense',
              direction: 'debit',
              amountCents: costCents,
            },
            { accountId: 'cash', direction: 'credit', amountCents: costCents },
          ],
        );
        const orderId = `WO-${String(next.workOrders.length + 1).padStart(3, '0')}-C`;
        const contractorOrder = {
          id: orderId,
          operation: operation as never,
          fieldId: field.id,
          acres,
          machineId: 'CONTRACTOR',
          operatorId: 'CONTRACTOR',
          priority: 0,
          createdTick: next.clock.ticks,
          dueDay: null,
          status: 'complete' as const,
          progressPct: 100,
          totalDistanceKm: 0,
          remainingDistanceKm: 0,
          areaRateAcH: 0,
          startedTick: next.clock.ticks,
          lastProgressTick: next.clock.ticks,
          pausedReason: null,
          pausedDay: null,
        };
        return {
          state: {
            ...next,
            finance: {
              ...next.finance,
              cashCents: next.finance.cashCents - costCents,
            },
            ledger,
            workOrders: [...next.workOrders, contractorOrder],
          },
          code: 'OK',
          data: {
            service,
            fieldId: field.id,
            acres,
            costCents,
            ratePerAcre,
            weekIndex,
            effect: effectNote,
            booking: {
              crewDays,
              quotedRateCents: booking.booking.quotedRateCents,
            },
          },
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
