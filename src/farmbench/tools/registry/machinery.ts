/** Defines agent tools for acquiring, operating, repairing, and fueling machinery. */

import { nextSequenceNumber } from '../../core/ids.ts';
import {
  bookContractor,
  CONTRACTOR_CANCELLATION_PCT,
  type ContractorService,
  cancellationPenaltyFromCostCents,
  contractorAdjustedRemainingPct,
  contractorQuotedRateCents,
  contractorWeekQuote,
  nextWeekWithCapacity,
} from '../../engine/contractor-capacity.ts';
import {
  COVENANT_COLLATERAL_SALE_MARKER,
  withCovenantCapex,
  withCovenantMarker,
} from '../../engine/credit.ts';
import { applyCropWorkOrderCompletion } from '../../engine/crop-completion.ts';
import { applyFieldOperationCompletion } from '../../engine/crop-operations.ts';
import { applyEffects } from '../../engine/effects.ts';
import {
  buyMachine,
  contractorHireCents,
  leaseMachineCostCents,
  sellMachine,
} from '../../engine/equipment-acquisition.ts';
import { issueTermLoan } from '../../engine/finance.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import { lienSaleGuard } from '../../engine/lender.ts';
import {
  applyMachineWear,
  auctionSettlement,
  coldStartFailureRisk,
  dayOrdinal,
  equipmentLeadTimeDays,
  factoryOptionsAdjustments,
  fullConditionValueCents,
  isFreezingSeason,
  machineAgeYears,
  machineBookValueCents,
  machineDelivered,
  machineFuelBurnL,
  machineGrounded,
  machineHoursUntilService,
  machineMaintenanceCostCents,
  machineSaleQuoteCents,
  resaleValueAtCondition,
  resolveFactoryOptions,
  USED_MACHINE_CONDITION,
} from '../../engine/machinery.ts';
import {
  adjustReputation,
  COUNTERPARTY,
  getCounterpartyReputation,
} from '../../engine/reputation.ts';
import { boundMachineIds } from '../../engine/scheduler/work-orders.ts';
import { FOUNDATION_BOUNDS } from '../../engine/state/foundation-seams.ts';
import type { FarmState } from '../../engine/state/types.ts';
import { weatherForRunDay } from '../../engine/weather.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArg,
  stringArgAny,
} from '../registry-types.ts';
import { auctionToolEntries } from './machinery-auction.ts';
import { configureMachineToolEntry } from './machinery-configure.ts';
import {
  calibrateToolEntry,
  layUpToolEntry,
  refuelToolEntry,
} from './machinery-logistics.ts';
import { repairToolEntries } from './machinery-repair.ts';

const PROVISIONAL_EQUIPMENT_LOAN_RATE_BPS = 800;
const PROVISIONAL_EQUIPMENT_LOAN_TERM_DAYS = 365;

/** Next unpadded machine id, derived from issued ids so selling cannot reuse one. */
function nextMachineId(
  machines: readonly { readonly machineId: string }[],
): string {
  return `M-${nextSequenceNumber(
    'machine',
    machines.map((machine) => machine.machineId),
  )}`;
}

const CONTRACTOR_SERVICES: readonly ContractorService[] = [
  'combine_harvest',
  'spraying',
  'hauling',
  'tiling',
  'baling',
  'trucking',
  'till',
  'plant',
  'drill',
];

/** Crew-days already booked on this farm for one contractor service week. */
function bookedCrewDaysForWeek(
  state: FarmState,
  service: string,
  weekIndex: number,
): number {
  return state.scheduled
    .filter(
      (item) =>
        item.kind === 'contractor_booking' &&
        item.productId === service &&
        Math.floor(((item.dueDay ?? 1) - 1) / 7) === weekIndex,
    )
    .reduce((total, item) => total + (item.quantity ?? 0), 0);
}

/** Agent-specific contractor capacity context derived from state. */
function contractorContext(
  state: FarmState,
  service: string,
  weekIndex: number,
): { bookedCrewDays: number; contractorScore: number } {
  return {
    bookedCrewDays: bookedCrewDaysForWeek(state, service, weekIndex),
    contractorScore: getCounterpartyReputation(state, 'contractor').score,
  };
}

/**
 * Parses factory option ids shared by the buy and lease path.
 * Options move price and stamped weight; unknown ids fail closed.
 */
function parseAcquisitionOptions(
  input: Record<string, unknown>,
):
  | { readonly ok: true; readonly ids: readonly string[] }
  | { readonly ok: false; readonly code: string; readonly data: unknown } {
  const raw = input['options'] ?? input['optionIds'] ?? input['option_ids'];
  if (raw === undefined) return { ok: true, ids: [] };
  if (
    !Array.isArray(raw) ||
    raw.length === 0 ||
    raw.length > 8 ||
    raw.some((entry) => typeof entry !== 'string' || entry.length === 0)
  ) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      data: { field: 'options', reason: 'options must be 1..8 option ids' },
    };
  }
  const ids = [...raw] as string[];
  try {
    resolveFactoryOptions(ids);
  } catch {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      data: { field: 'options', reason: 'unknown factory option' },
    };
  }
  return { ok: true, ids };
}

/** Depth of the undelivered queue after an acquisition. */
function deliveryQueuePosition(state: FarmState, leadTimeDays: number): number {
  const pending = state.machinery.machines.filter(
    (machine) =>
      !machineDelivered(machine, state.clock.yearIndex, state.clock.day),
  ).length;
  return pending + (leadTimeDays > 0 ? 1 : 0);
}

// @lat: [[tool-catalog#Tool catalog#Machinery and labor]]
// @lat: [[tool-domains#Tool domains#Registry groups]]
/** Shared machinery tool entries constant used across machinery calculations. */
export const machineryToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 43,
    tool: {
      name: 'get_machinery_status',
      domain: 'machinery',
      action: 'status',
      phase: '*',
      description:
        'Return machine condition, engine hours, out-of-service status, maintenance status, hours until service, and the regional contractor market quote for each service over the next eight weeks.',
      invoke: (state, _args, context) => {
        const seed = context?.seed ?? 'farmbench';
        let temperatureC: number | undefined;
        try {
          const weather = weatherForRunDay({
            seed,
            climate: state.climate,
            yearIndex: state.clock.yearIndex,
            day: state.clock.day,
          });
          temperatureC = (weather.tMinC + weather.tMaxC) / 2;
        } catch {
          temperatureC = undefined;
        }
        const freezing = isFreezingSeason(state.clock.day, temperatureC);
        const weekIndex = Math.floor((state.clock.day - 1) / 7);
        const quotes = CONTRACTOR_SERVICES.map((service) => {
          const base = contractorWeekQuote(seed, service, weekIndex);
          const remainingByWeek = Array.from({ length: 8 }, (_, offset) => {
            const quote = contractorWeekQuote(
              seed,
              service,
              weekIndex + offset,
            );
            return contractorAdjustedRemainingPct(
              quote,
              contractorContext(state, service, weekIndex + offset),
            );
          });
          const nextAvailableOffset = nextWeekWithCapacity(remainingByWeek, 0);
          const adjusted = remainingByWeek[0] ?? 0;
          return {
            ...base,
            remainingCapacityPct: adjusted,
            quotedRateCents:
              adjusted > 0
                ? contractorQuotedRateCents(base.baseRateCents, adjusted)
                : 0,
            nextAvailableWeek:
              nextAvailableOffset === null
                ? null
                : weekIndex + nextAvailableOffset,
          };
        });
        return {
          state,
          code: 'OK' as const,
          data: {
            contractor: { weekIndex, quotes },
            machines: state.machinery.machines.map((machine) => ({
              machineId: machine.machineId,
              equipmentId: machine.equipmentId ?? null,
              condition: machine.condition,
              engineHours: machine.engineHours,
              outOfService: machine.outOfService === true,
              hoursUntilService: machineHoursUntilService(machine),
              maintenanceScheduled: machine.maintenanceScheduled === true,
              grounded: machineGrounded(machine),
              delivered: machineDelivered(
                machine,
                state.clock.yearIndex,
                state.clock.day,
              ),
              availableDay: machine.availableDay ?? null,
              availableYearIndex: machine.availableYearIndex ?? null,
              readyTick: machine.readyTick ?? null,
              partsStatus: machine.partsStatus ?? null,
              repairTimeDays: machine.repairTimeDays ?? null,
              repairVendor: machine.repairVendor ?? null,
              fuelTankL: machine.fuelTankL ?? null,
              fuelCapacityL: machine.fuelCapacityL ?? null,
              winterDiesel: machine.winterDiesel === true,
              inFuelRegime: machine.fuelTankL !== undefined,
              setupHint:
                machine.fuelTankL === undefined
                  ? 'refuel to enter the fuel/cold regime before winter work'
                  : null,
              freezing,
              freezingBasis:
                temperatureC === undefined ? 'calendar' : 'temperature',
              coldStartRiskPct:
                machine.coldStartRiskPct ??
                coldStartFailureRisk(machine.winterDiesel !== true, freezing),
              laidUp: machine.laidUp === true,
              layUpYearIndex: machine.layUpYearIndex ?? null,
              layUpDay: machine.layUpDay ?? null,
              mudWorkHours: machine.mudWorkHours ?? 0,
              weatherWearDeltaPct: machine.weatherWearDeltaPct ?? 0,
              floodSafe: machine.floodSafe === true,
              calibrationDays: machine.calibrationDays ?? {},
              attachmentId: machine.attachmentId ?? null,
              headerId: machine.headerId ?? null,
              resaleValueCents: machine.resaleValueCents,
              fullConditionValueCents: fullConditionValueCents(machine),
              bookValueCents: machineBookValueCents(machine),
              saleQuoteCents: machineSaleQuoteCents(machine),
              estimatedAgeYears: machineAgeYears(machine.engineHours),
              conditionAtResaleCents: resaleValueAtCondition(
                machine,
                machine.condition,
              ),
            })),
          },
        };
      },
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
        'Buy catalog-listed equipment, optionally with term financing. New large/specialist kit carries the catalog lead time (used listings deliver immediately). Factory options (no_till_coulter, precision_seed_meter, lime_spreader_kit, wheel_ballast_package, guidance_rtk_kit) add to the purchase price and stamp weight for planting compaction; the queue position on the order record shows the delivery queue depth.',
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
        // Used-market immediacy: used listings mint at ~52.5% of
        // new with a pre-worn condition and arrive the same tick.
        const used = input['used'] === true;
        const usedPrice = equipment.used_price_cents;
        if (used && (usedPrice === null || usedPrice === undefined)) {
          return {
            state,
            code: 'USED_UNAVAILABLE',
            data: { equipmentId },
          };
        }
        // Factory options: unknown ids fail closed; the price
        // folds into the purchase and the weight stamps the planting seam.
        const parsedOptions = parseAcquisitionOptions(input);
        if (!parsedOptions.ok) {
          return { state, code: parsedOptions.code, data: parsedOptions.data };
        }
        const optionsAdjust =
          parsedOptions.ids.length > 0
            ? factoryOptionsAdjustments(parsedOptions.ids)
            : { weightKg: 0, priceCents: 0 };
        const costCents =
          (used ? (usedPrice as number) : equipment.purchase_price_cents) +
          optionsAdjust.priceCents;
        const leadTimeDays = used ? 0 : equipmentLeadTimeDays(equipment);
        const requestedMachineId = stringArg(input, 'machineId');
        const machineId =
          requestedMachineId || nextMachineId(state.machinery.machines);
        if (
          state.machinery.machines.some((item) => item.machineId === machineId)
        ) {
          return { state, code: 'DUPLICATE_MACHINE', data: { machineId } };
        }
        const financed = input['financed'] === true;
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
          // Financing funds the purchase: issueTermLoan already credits the
          // loan proceeds to cash via the ledger, and the purchase posting
          // below debits it back — cash-neutral (plus debt) with no manual
          // top-up. (A bare finance.cashCents bump here would be dead code:
          // every ledger post recomputes cashCents from the ledger, so only
          // posted entries move cash. Verified by the financed-purchase
          // conservation test.)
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
        // Delivery date: ordering a class-9 in October means it arrives for
        // next year, not October. Used kit is yard-immediate.
        const availableOrdinal =
          dayOrdinal(state.clock.yearIndex, state.clock.day) + leadTimeDays;
        const availableYearIndex = Math.floor((availableOrdinal - 1) / 365);
        const availableDay = ((availableOrdinal - 1) % 365) + 1;
        const machine = {
          machineId,
          equipmentId: equipment.id,
          purchaseCostCents: costCents,
          condition: used ? USED_MACHINE_CONDITION : 100,
          engineHours: used ? 2000 : 0,
          lastServiceEngineHours: used ? 2000 : 0,
          maintenanceScheduled: false,
          fullConditionValueCents: used
            ? (equipment.used_price_cents ?? costCents)
            : costCents,
          resaleValueCents: Math.round(
            ((used ? (equipment.used_price_cents ?? costCents) : costCents) *
              (used ? USED_MACHINE_CONDITION : 100)) /
              100,
          ),
          ...(optionsAdjust.weightKg > 0
            ? {
                configure: {
                  implementWeightKg: optionsAdjust.weightKg,
                },
              }
            : {}),
          ...(leadTimeDays > 0
            ? {
                leadTimeDays,
                orderedYearIndex: state.clock.yearIndex,
                orderedDay: state.clock.day,
                availableYearIndex: availableYearIndex,
                availableDay: availableDay,
              }
            : {}),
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
        const acquired = buyMachine(posted, machine, costCents, {
          cashAlreadyPosted: true,
        });
        return {
          state: withCovenantCapex(acquired, costCents),
          code: 'OK',
          data: {
            ...machine,
            purchasePriceCents: costCents,
            used,
            leadTimeDays,
            delivered: leadTimeDays === 0,
            queuePosition: deliveryQueuePosition(state, leadTimeDays),
            ...(parsedOptions.ids.length > 0
              ? {
                  optionsApplied: [...parsedOptions.ids],
                  optionsPriceCents: optionsAdjust.priceCents,
                }
              : {}),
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
      description:
        'Sell a machine at its engine-calculated resale quote, net of the 3% auction commission and flat transport cost.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const machineId = stringArg(input, 'machineId');
        const machine = state.machinery.machines.find(
          (item) => item.machineId === machineId,
        );
        if (machine === undefined) {
          return { state, code: 'UNKNOWN_MACHINE', data: { machineId } };
        }
        const lien = lienSaleGuard(
          state.programsState?.applications ?? [],
          machineId,
        );
        if (!lien.allowed) {
          return {
            state: withCovenantMarker(state, COVENANT_COLLATERAL_SALE_MARKER),
            code: 'SALE_REQUIRES_LIEN_RELEASE',
            data: {
              machineId,
              reason: lien.reason,
              enablingTool: 'release_lien',
            },
          };
        }
        if (boundMachineIds(state.workOrders).includes(machineId)) {
          return {
            state,
            code: 'MACHINE_IN_USE',
            data: { machineId },
          };
        }
        // Canonical engine quote: condition is applied once by the shared
        // resale helper, age/hours depreciate through the published appraisal
        // math, and the retained 0.75 haircut is charged there. The handler no
        // longer squares condition by multiplying resaleValueCents again.
        const grossCents = machineSaleQuoteCents(machine);
        // Auction economics: the yard-counted gross is optimistic;
        // settlement nets the 3% commission and transport maths.
        const settlement = auctionSettlement(grossCents);
        const proceeds = settlement.netCents;
        const bookValue = machineBookValueCents(
          machine,
          accountBalanceCents(state.ledger, 'equipment'),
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
        // The acquisition helper owns the asset removal; the ledger posting
        // above already moved cash, so the helper must not move it twice.
        const sold = sellMachine(posted, machineId, proceeds, {
          cashAlreadyPosted: true,
        });
        return {
          state: sold,
          code: 'OK',
          data: {
            machineId,
            proceedsCents: proceeds,
            grossCents: settlement.grossCents,
            commissionCents: settlement.commissionCents,
            transportCents: settlement.transportCents,
            bookValueCents: bookValue,
            fullConditionValueCents: fullConditionValueCents(machine),
            conditionAppliedCents: resaleValueAtCondition(
              machine,
              machine.condition,
            ),
            ageYears: machineAgeYears(machine.engineHours),
            gainCents,
            lossCents,
          },
        };
      },
    },
  },
  ...auctionToolEntries,
  ...repairToolEntries,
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
  configureMachineToolEntry,
  {
    order: 68,
    tool: {
      name: 'lease_machine',
      domain: 'machinery',
      action: 'lease',
      phase: 'M/A/E',
      description:
        'Lease catalog equipment for 12 months: first month due now, 11 monthly payments scheduled. Large/specialist kit observes the catalog lead time before delivery. Factory options spread evenly across the 12 payments and stamp weight for planting compaction.',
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
        const baseMonthlyCents = equipment.lease_cents_per_month;
        if (baseMonthlyCents === null || baseMonthlyCents === undefined) {
          return {
            state,
            code: 'LEASE_UNAVAILABLE',
            data: { equipmentId, reason: 'no lease price published' },
          };
        }
        const parsedOptions = parseAcquisitionOptions(input);
        if (!parsedOptions.ok) {
          return { state, code: parsedOptions.code, data: parsedOptions.data };
        }
        const optionsAdjust =
          parsedOptions.ids.length > 0
            ? factoryOptionsAdjustments(parsedOptions.ids)
            : { weightKg: 0, priceCents: 0 };
        const monthlyCents =
          baseMonthlyCents +
          (optionsAdjust.priceCents > 0
            ? Math.ceil(optionsAdjust.priceCents / 12)
            : 0);
        const requestedMachineId = stringArg(input, 'machineId');
        const machineId =
          requestedMachineId || nextMachineId(state.machinery.machines);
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
        for (let monthNumber = 2; monthNumber <= 12; monthNumber += 1) {
          dueDay += 30;
          while (dueDay > 365) {
            dueDay -= 365;
            dueYearIndex += 1;
          }
          scheduled.push({
            id: `LEASE-${machineId}-${monthNumber}`,
            dueDay,
            dueYearIndex,
            kind: 'lease_payment',
            amountCents: monthlyCents,
            productId: machineId,
            quantity: monthNumber,
            unit: 'month',
          });
        }
        const expiryYearIndex = dueYearIndex;
        const expiryDay = dueDay;
        const leadTimeDays = equipmentLeadTimeDays(equipment);
        const availableOrdinal =
          dayOrdinal(state.clock.yearIndex, state.clock.day) + leadTimeDays;
        const machine = {
          machineId,
          equipmentId: equipment.id,
          purchaseCostCents: 0,
          condition: 100,
          engineHours: 0,
          lastServiceEngineHours: 0,
          maintenanceScheduled: false,
          resaleValueCents: 0,
          fullConditionValueCents: 0,
          ...(optionsAdjust.weightKg > 0
            ? {
                configure: {
                  implementWeightKg: optionsAdjust.weightKg,
                },
              }
            : {}),
          ...(leadTimeDays > 0
            ? {
                leadTimeDays,
                orderedYearIndex: state.clock.yearIndex,
                orderedDay: state.clock.day,
                availableYearIndex: Math.floor((availableOrdinal - 1) / 365),
                availableDay: ((availableOrdinal - 1) % 365) + 1,
              }
            : {}),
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
            totalLeaseCents: leaseMachineCostCents(monthlyCents, 12),
            termMonths: 12,
            leadTimeDays,
            delivered: leadTimeDays === 0,
            queuePosition: deliveryQueuePosition(state, leadTimeDays),
            ...(parsedOptions.ids.length > 0
              ? {
                  optionsApplied: [...parsedOptions.ids],
                  optionsPriceCents: optionsAdjust.priceCents,
                }
              : {}),
            leaseExpiryYearIndex: expiryYearIndex,
            leaseExpiryDay: expiryDay,
          },
        };
      },
    },
  },
  calibrateToolEntry,
  {
    order: 71.9,
    tool: {
      name: 'get_contractor_market',
      domain: 'machinery',
      action: 'get_contractor_market',
      phase: '*',
      description:
        'Read the published regional contractor market: eight weeks of crew-day capacity, quoted rates and the next week with room for every service. Does not book or spend cash.',
      invoke: (state, _args, context) => {
        const seed =
          typeof context?.seed === 'string' ? context.seed : 'farmbench';
        const weekCount = 8;
        const firstWeek = Math.floor((state.clock.day - 1) / 7);
        const quotes = CONTRACTOR_SERVICES.map((service) => {
          const weeks = Array.from({ length: weekCount }, (_unused, offset) =>
            contractorWeekQuote(seed, service, firstWeek + offset),
          );
          const next = nextWeekWithCapacity(
            weeks.map((quote) => quote.remainingCapacityPct),
            0,
          );
          return {
            service,
            weeks,
            nextWeekWithCapacity: next === null ? null : firstWeek + next,
          };
        });
        return {
          state,
          code: 'OK',
          data: {
            firstWeek,
            weekCount,
            quotes,
            contractorScore: getCounterpartyReputation(state, 'contractor')
              .score,
            cancellationPct: CONTRACTOR_CANCELLATION_PCT,
          },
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
        'Book regional contractor capacity (combine_harvest/spraying/hauling/tiling/baling/trucking/till/plant/drill) for a field; capacity-checked via the contractor market, work recorded as a completed contractor order with real field effect for harvest/spray/till (plant/drill immediate use records the pass — real planting goes through the plant work path with seed). Pass startDay (or bookOnly) to lock a future window with written spec terms (boundary, grade, dates, rate) under the documented 25% cancellation term instead of immediate use.',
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
          const costCents = contractorHireCents(acres, rate);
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
          const ledger = postLedgerEntry(
            state.ledger,
            state.clock,
            'Hire contractor',
            [
              {
                accountId: 'contractor_expense',
                direction: 'debit',
                amountCents: costCents,
              },
              {
                accountId: 'cash',
                direction: 'credit',
                amountCents: costCents,
              },
            ],
          );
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
          'till',
          'plant',
          'drill',
        ];
        if (!validServices.includes(service)) {
          return {
            state,
            code: 'UNKNOWN_SERVICE',
            data: { service, validServices },
          };
        }
        const bookOnly =
          input['bookOnly'] === true || input['book_only'] === true;
        const startDayRaw = input['startDay'] ?? input['start_day'];
        if (!bookOnly && startDayRaw === undefined) {
          const immediateEnabling: Record<string, string> = {
            spraying: 'spray_field',
            plant: 'plant_field',
            drill: 'plant_field',
          };
          const enablingTool = immediateEnabling[service];
          if (enablingTool !== undefined) {
            return {
              state,
              code: 'ENABLING_TOOL_REQUIRED',
              data: {
                service,
                enablingTool,
                reason:
                  'immediate contractor use records no field effect; book a window and call the enabling tool',
              },
            };
          }
        }
        const field = state.fields.find((field) => field.id === fieldId);
        if (field === undefined) {
          return { state, code: 'UNKNOWN_FIELD', data: { fieldId } };
        }
        if (field.energyUse !== undefined) {
          return { state, code: 'FIELD_IS_ENERGY_SITE', data: { fieldId } };
        }
        const acresValue = input['acres'];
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
        // Spec'd future booking: locks a window with written terms instead of
        // burning capacity now. The booking holds no cash; cancelling it (or
        // leaving it unused) collects the documented 25% penalty via
        // cancel_contractor_booking.
        if (bookOnly || startDayRaw !== undefined) {
          const boundaryId = stringArgAny(input, 'boundaryId', 'boundary_id');
          if (boundaryId.length > 64) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: { field: 'boundaryId', reason: 'max 64 chars' },
            };
          }
          const grade = stringArg(input, 'grade');
          if (grade.length > 64) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: { field: 'grade', reason: 'max 64 chars' },
            };
          }
          const startDay =
            startDayRaw === undefined ? state.clock.day : startDayRaw;
          if (
            typeof startDay !== 'number' ||
            !Number.isSafeInteger(startDay) ||
            startDay < 1 ||
            startDay > 365
          ) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: { field: 'startDay', reason: 'day must be 1..365' },
            };
          }
          const endDayRaw = input['endDay'] ?? input['end_day'];
          const endDay =
            endDayRaw === undefined ? Math.min(365, startDay + 7) : endDayRaw;
          if (
            typeof endDay !== 'number' ||
            !Number.isSafeInteger(endDay) ||
            endDay < startDay ||
            endDay > 365
          ) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: {
                field: 'endDay',
                reason: 'end day must be within startDay..365',
              },
            };
          }
          const cancellationRaw =
            input['cancellationPct'] ?? input['cancellation_pct'];
          if (
            cancellationRaw !== undefined &&
            cancellationRaw !== CONTRACTOR_CANCELLATION_PCT
          ) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: {
                field: 'cancellationPct',
                reason: 'the published cancellation term is 25%',
                documentedCancellationPct: CONTRACTOR_CANCELLATION_PCT,
              },
            };
          }
          const existingBookings = state.scheduled.filter(
            (item) => item.kind === 'contractor_booking',
          );
          if (existingBookings.length >= FOUNDATION_BOUNDS.maxContractorTerms) {
            return {
              state,
              code: 'BOOKING_LIMIT_EXCEEDED',
              data: { max: FOUNDATION_BOUNDS.maxContractorTerms },
            };
          }
          const startWeek = Math.floor((startDay - 1) / 7);
          const crewDays = Math.max(1, Math.ceil(acres / 10));
          const future = bookContractor({
            seed,
            service: service as ContractorService,
            weekIndex: startWeek,
            crewDays,
            ...contractorContext(state, service, startWeek),
          });
          if (!future.ok) {
            return {
              state,
              code: 'CONTRACTOR_UNAVAILABLE',
              data: {
                service,
                weekIndex: startWeek,
                nextAvailableWeek: future.nextAvailableWeek ?? null,
              },
            };
          }
          const quotedRatePerAcre = Math.ceil(future.booking.rateCents / 10);
          const rateRaw = input['rateCentsPerAcre'] ?? input['rate'];
          const ratePerAcre =
            rateRaw === undefined ? quotedRatePerAcre : rateRaw;
          if (
            typeof ratePerAcre !== 'number' ||
            !Number.isSafeInteger(ratePerAcre) ||
            ratePerAcre < quotedRatePerAcre
          ) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: {
                field: 'rateCentsPerAcre',
                reason: 'offered rate must cover the quoted market rate',
                quotedRatePerAcre,
              },
            };
          }
          const lockedCostCents = ratePerAcre * acres;
          const dueYearIndex =
            startDay < state.clock.day
              ? state.clock.yearIndex + 1
              : state.clock.yearIndex;
          const bookingPrefix = `CONTRACTOR-${service}-${startDay}-`;
          const usedBookingIds = new Set(
            existingBookings.map((item) => item.id),
          );
          let bookingSequence = 1;
          while (usedBookingIds.has(`${bookingPrefix}${bookingSequence}`)) {
            bookingSequence += 1;
          }
          const bookingId = `${bookingPrefix}${bookingSequence}`;
          const startQuote = contractorWeekQuote(
            seed,
            service as ContractorService,
            startWeek,
          );
          const bookingItem = {
            id: bookingId,
            dueDay: startDay,
            dueYearIndex,
            kind: 'contractor_booking',
            amountCents: lockedCostCents,
            productId: service,
            quantity: crewDays,
            unit: 'crew-days',
            supplierId: fieldId,
          };
          return {
            state: {
              ...state,
              scheduled: [...state.scheduled, bookingItem],
            },
            code: 'OK',
            data: {
              booked: true,
              bookingId,
              service,
              fieldId,
              acres,
              ...(boundaryId.length === 0 ? {} : { boundaryId }),
              ...(grade.length === 0 ? {} : { grade }),
              startDay,
              endDay,
              dueYearIndex,
              crewDays,
              quotedRatePerAcre,
              ratePerAcre,
              lockedCostCents,
              weekIndex: startWeek,
              remainingCapacityPct: contractorAdjustedRemainingPct(
                startQuote,
                contractorContext(state, service, startWeek),
              ),
              cancellationPct: CONTRACTOR_CANCELLATION_PCT,
              cancellationPenaltyCents:
                cancellationPenaltyFromCostCents(lockedCostCents),
            },
          };
        }
        const weekIndex = Math.floor((state.clock.day - 1) / 7);
        const crewDays = Math.max(1, Math.ceil(acres / 10));
        const booking = bookContractor({
          seed,
          service: service as ContractorService,
          weekIndex,
          crewDays,
          ...contractorContext(state, service, weekIndex),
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
          till: 'till',
          plant: 'plant',
          drill: 'plant',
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
              id: 'WO-CONTRACTOR-HARVEST',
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
              pausedYearIndex: null,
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
        } else if (operation === 'till') {
          // Real tillage effect through the existing till work path (no
          // second contractor model): residue, compaction relief, plough
          // flag and failed-stand clearing ride applyFieldOperationCompletion.
          const syntheticTill = {
            id: 'WO-CONTRACTOR-TILL',
            operation: 'till' as const,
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
            pausedYearIndex: null,
          };
          next = applyFieldOperationCompletion(next, syntheticTill, next.clock);
          effectNote = 'tilled';
        } else if (operation === 'plant') {
          // plant/drill immediate use records the pass; real planting with
          // seed identity goes through the plant work path (book the window
          // with startDay/bookOnly, then plant with seed).
          effectNote =
            service === 'drill' ? 'drilled_recorded' : 'planted_recorded';
        }
        const ledger = postLedgerEntry(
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
        const workMachine = next.machinery.machines.find((candidate) => {
          return (
            candidate.condition > 0 &&
            !candidate.outOfService &&
            !machineGrounded(candidate) &&
            machineDelivered(candidate, next.clock.yearIndex, next.clock.day)
          );
        });
        let chargedLedger = ledger;
        let fuelCents = 0;
        let wearHours = 0;
        let machines = next.machinery.machines;
        if (workMachine !== undefined) {
          wearHours = Math.max(1, Math.ceil(acres / 5));
          const worn = applyMachineWear(workMachine, {
            hours: wearHours,
            wearFactor: 0.5,
          });
          machines = machines.map((candidate) =>
            candidate.machineId === workMachine.machineId ? worn : candidate,
          );
          fuelCents = Math.max(
            1,
            Math.round(machineFuelBurnL(wearHours, 6) * 100),
          );
          chargedLedger = postLedgerEntry(
            chargedLedger,
            next.clock,
            `Contractor fuel ${service} ${field.id}`,
            [
              { accountId: 'fuel', direction: 'debit', amountCents: fuelCents },
              {
                accountId: 'cash',
                direction: 'credit',
                amountCents: fuelCents,
              },
            ],
          );
        }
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
          pausedYearIndex: null,
        };
        return {
          state: adjustReputation(
            {
              ...next,
              finance: {
                ...next.finance,
                cashCents: accountBalanceCents(chargedLedger, 'cash'),
              },
              ledger: chargedLedger,
              machinery: { ...next.machinery, machines },
              workOrders: [...next.workOrders, contractorOrder],
            },
            COUNTERPARTY.contractor,
            2,
            'contractor job honoured',
          ),
          code: 'OK',
          data: {
            service,
            fieldId: field.id,
            acres,
            costCents,
            ratePerAcre,
            weekIndex,
            effect: effectNote,
            fuelCents,
            wearHours,
            machineId: workMachine?.machineId ?? null,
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
    order: 72.5,
    tool: {
      name: 'cancel_contractor_booking',
      domain: 'machinery',
      action: 'cancel_booking',
      phase: 'M/A/E',
      description:
        'Cancel a locked contractor booking; collects the documented 25% cancellation penalty on the locked cost.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const bookingId = stringArgAny(input, 'bookingId', 'booking_id', 'id');
        const index = state.scheduled.findIndex(
          (item) => item.id === bookingId && item.kind === 'contractor_booking',
        );
        if (index < 0) {
          return { state, code: 'UNKNOWN_BOOKING', data: { bookingId } };
        }
        const item = state.scheduled[index];
        if (item === undefined) {
          return { state, code: 'UNKNOWN_BOOKING', data: { bookingId } };
        }
        const lockedCostCents = item.amountCents ?? 0;
        const penaltyCents = cancellationPenaltyFromCostCents(lockedCostCents);
        if (penaltyCents > state.finance.cashCents) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: { requiredCents: penaltyCents },
          };
        }
        const ledger = postLedgerEntry(
          state.ledger,
          state.clock,
          `Contractor cancellation ${bookingId}`,
          [
            {
              accountId: 'contractor_expense',
              direction: 'debit',
              amountCents: penaltyCents,
            },
            {
              accountId: 'cash',
              direction: 'credit',
              amountCents: penaltyCents,
            },
          ],
        );
        return {
          state: adjustReputation(
            {
              ...state,
              finance: {
                ...state.finance,
                cashCents: state.finance.cashCents - penaltyCents,
              },
              ledger,
              scheduled: state.scheduled.filter(
                (_, scheduledIndex) => scheduledIndex !== index,
              ),
            },
            COUNTERPARTY.contractor,
            -3,
            'contractor booking cancelled',
          ),
          code: 'OK',
          data: {
            bookingId,
            service: item.productId ?? null,
            fieldId: item.supplierId ?? null,
            lockedCostCents,
            penaltyCents,
            cancellationPct: CONTRACTOR_CANCELLATION_PCT,
          },
        };
      },
    },
  },
  refuelToolEntry,
  layUpToolEntry,
];
