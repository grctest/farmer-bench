/** Machinery logistics tools: fuel logistics and calibration ritual (09 gaps). */
import { uniqueNoticeId } from '../../core/ids.ts';
import {
  CALIBRATION_INTERVAL_DAYS,
  CALIBRATION_KINDS,
  CALIBRATION_WORKER_HOURS,
} from '../../engine/calibration.ts';
import {
  DIESEL_PRICE_CENTS_PER_L,
  FUEL_DELIVERY_FEE_CENTS_PER_L,
  fuelBulkDiscountRate,
  fuelDeliveryCostCents,
} from '../../engine/fuel-pricing.ts';
import { updateWorkerDay } from '../../engine/labor.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import {
  dayOrdinal,
  daysUntilFreezingSeason,
  defaultFuelCapacityL,
  dieselQuoteCentsPerL,
  ELEVATOR_PUMP_PREMIUM_CENTS_PER_L,
  FUEL_TANK_RESERVE_L,
  refuelTank,
  withRecomputedResale,
  YARD_TANK_CAPACITY_L,
} from '../../engine/machinery.ts';
import {
  MACHINE_LAY_UP_COST_CENTS,
  MACHINE_LAY_UP_NOTICE,
} from '../../engine/machinery-system.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArg,
  stringArgAny,
} from '../registry-types.ts';

// @lat: [[tool-plumbing#Tool plumbing#Machinery and operations tools]]
/** Shared calibrate tool entry constant used across machinery logistics calculations. */
export const calibrateToolEntry: OrderedToolDefinition = {
  order: 69,
  tool: {
    name: 'calibrate_equipment',
    domain: 'machinery',
    action: 'calibrate',
    phase: 'M/A/E',
    description:
      'Calibrate equipment. Pass kind (planter/sprayer/combine/tyres) for the season-start ritual: it stamps the calibration debit and consumes worker-hours through the labour path (optional workerId, default W-owner); without a kind the legacy +1 condition touch-up applies.',
    invoke: (state, args) => {
      const input = asRecord(args);
      const machineId = stringArg(input, 'machineId');
      const kindRaw = stringArg(input, 'kind');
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
      if (kindRaw.length === 0) {
        const machines = state.machinery.machines.map((candidate) =>
          candidate.machineId === machineId
            ? withRecomputedResale(candidate, candidate.condition + 1)
            : candidate,
        );
        return {
          state: { ...state, machinery: { machines } },
          code: 'OK',
          data: { machineId },
        };
      }
      if (
        !CALIBRATION_KINDS.includes(
          kindRaw as (typeof CALIBRATION_KINDS)[number],
        )
      ) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            field: 'kind',
            kind: kindRaw,
            validKinds: CALIBRATION_KINDS,
          },
        };
      }
      const kind = kindRaw as (typeof CALIBRATION_KINDS)[number];
      // Worker hours through the existing labour path: a named
      // hired hand accrues pay + fatigue for the ritual; the owner default
      // is unpriced but recorded. Unknown or unavailable hands fail closed.
      const workerIdRaw = stringArgAny(
        input,
        'workerId',
        'worker_id',
        'operatorId',
        'operator',
      );
      const workerHours = CALIBRATION_WORKER_HOURS[kind];
      let labour = state.labour;
      let labourPayCents = 0;
      const labourWorkerId = workerIdRaw.length === 0 ? 'W-owner' : workerIdRaw;
      if (workerIdRaw.length > 0 && workerIdRaw !== 'W-owner') {
        const found = state.labour?.workers.find(
          (candidate) => candidate.id === workerIdRaw,
        );
        if (found === undefined) {
          return {
            state,
            code: 'NO_OPERATOR',
            data: { workerId: workerIdRaw },
          };
        }
        if (
          !found.employed ||
          found.injury !== undefined ||
          found.fatigue >= 90
        ) {
          return {
            state,
            code: 'OPERATOR_EXHAUSTED',
            data: { workerId: workerIdRaw },
          };
        }
        const updated = updateWorkerDay(found, {
          hoursWorked: workerHours,
          overtimeAllowed: true,
          overtimeMultiplier: 1.5,
        });
        labourPayCents = updated.payAccruedCents - found.payAccruedCents;
        if (labour !== undefined) {
          labour = {
            ...labour,
            workers: labour.workers.map((candidate) =>
              candidate.id === found.id ? updated : candidate,
            ),
          };
        }
      }
      const stamped = {
        ...machine,
        calibrationDays: {
          ...(machine.calibrationDays ?? {}),
          [kind]: dayOrdinal(state.clock.yearIndex, state.clock.day),
        },
      };
      const machines = [...state.machinery.machines];
      machines[index] = stamped;
      const nextDueOrdinal =
        dayOrdinal(state.clock.yearIndex, state.clock.day) +
        CALIBRATION_INTERVAL_DAYS[kind];
      return {
        state: {
          ...state,
          machinery: { machines },
          ...(labour === undefined ? {} : { labour }),
        },
        code: 'OK',
        data: {
          machineId,
          kind,
          workerHours,
          labour: {
            workerId: labourWorkerId,
            hours: workerHours,
            payCents: labourPayCents,
          },
          calibratedDay: state.clock.day,
          calibratedYearIndex: state.clock.yearIndex,
          nextDueDay: ((nextDueOrdinal - 1) % 365) + 1,
          nextDueYearIndex: Math.floor((nextDueOrdinal - 1) / 365),
        },
      };
    },
  },
};

/** Shared refuel tool entry constant used across machinery logistics calculations. */
export const refuelToolEntry: OrderedToolDefinition = {
  order: 73,
  tool: {
    name: 'refuel',
    domain: 'machinery',
    action: 'refuel',
    phase: 'M/A/E',
    description:
      'Refuel a machine from the 2,000 L yard tank (next-morning delivery when the yard runs short) or the elevator pump at a premium. Yard deliveries earn bulk tiers (2% from 500 L, 5% from 1,000 L). Winter grade protects cold starts.',
    invoke: (state, args, context) => {
      const input = asRecord(args);
      const machineId = stringArg(input, 'machineId');
      const litres = numberArg(input, 'litres', 0);
      if (!Number.isSafeInteger(litres) || litres <= 0) {
        return { state, code: 'VALIDATION_ERROR', data: { litres } };
      }
      const source = stringArg(input, 'source') || 'yard';
      if (source !== 'yard' && source !== 'pump') {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: { field: 'source', source },
        };
      }
      const grade = stringArg(input, 'grade') || 'summer';
      if (grade !== 'summer' && grade !== 'winter') {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: { field: 'grade', grade },
        };
      }
      // One shared quote for every diesel path: catalog base when published,
      // then the fuel supply-shock multiplier and the macro coupling used by
      // placeInputOrder. The published 120c/L base is only the fallback.
      const dieselCentsPerL = dieselQuoteCentsPerL({
        catalogProduct: context?.catalog?.products.products.find(
          (product) => product.id === 'diesel',
        ),
        supplyShocks: state.supplyShocks,
        market: state.market,
        yearIndex: state.clock.yearIndex,
        day: state.clock.day,
      });
      // Yard-tank restock without a machine: next-morning diesel delivery.
      if (machineId.length === 0) {
        return orderYardFuel(state, litres, dieselCentsPerL);
      }
      const index = state.machinery.machines.findIndex(
        (candidate) => candidate.machineId === machineId,
      );
      if (index < 0) {
        return { state, code: 'UNKNOWN_ID', data: { machineId } };
      }
      const machine = state.machinery.machines[index];
      if (machine === undefined) {
        return { state, code: 'UNKNOWN_ID', data: { machineId } };
      }
      const capacity =
        machine.fuelCapacityL ??
        catalogFuelCapacity(context, machine.equipmentId) ??
        defaultFuelCapacityL();
      const tankBefore = machine.fuelTankL ?? 0;
      const space = capacity - tankBefore;
      // A winter-grade request may swap the existing load even when the tank
      // is full: the pumped litres replace summer diesel so cold starts are
      // protected, leaving the tank at its current (full) level. Summer fuel
      // still fails closed with TANK_FULL when there is no room to top up.
      const winterSwap = grade === 'winter' && space <= 0;
      if (space <= 0 && !winterSwap) {
        return {
          state,
          code: 'TANK_FULL',
          data: { machineId, fuelTankL: tankBefore, capacity },
        };
      }
      const fill = winterSwap
        ? Math.min(litres, capacity)
        : Math.min(litres, space);
      if (source === 'pump') {
        const costCents =
          fill * (dieselCentsPerL + ELEVATOR_PUMP_PREMIUM_CENTS_PER_L);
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
          `Refuel ${machineId} (pump)`,
          [
            {
              accountId: 'fuel_expense',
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
        const machines = [...state.machinery.machines];
        machines[index] = {
          ...machine,
          fuelCapacityL: capacity,
          fuelTankL:
            Math.round(
              refuelTank(
                0,
                winterSwap ? tankBefore : tankBefore + fill,
                capacity,
              ) * 100,
            ) / 100,
          winterDiesel: grade === 'winter',
        };
        const tankAfter = machines[index]?.fuelTankL ?? tankBefore;
        return {
          state: {
            ...state,
            ledger,
            finance: {
              ...state.finance,
              cashCents: state.finance.cashCents - costCents,
            },
            machinery: { machines },
          },
          code: 'OK',
          data: {
            machineId,
            litres: fill,
            costCents,
            source,
            grade,
            fuelTankL: tankAfter,
            fuelReserveL: FUEL_TANK_RESERVE_L,
            usableL: Math.max(
              0,
              Math.round((tankAfter - FUEL_TANK_RESERVE_L) * 100) / 100,
            ),
            effectiveCentsPerL:
              fill > 0 ? Math.round((costCents / fill) * 100) / 100 : 0,
            ledgerPostingId: ledger.postings.at(-1)?.id ?? null,
            winterDiesel: grade === 'winter',
          },
        };
      }
      // Yard source: draw the tank down FIFO, then schedule next-morning
      // delivery for any shortfall.
      const yardStock = yardDieselLitres(state);
      const fromYard = Math.min(fill, yardStock);
      const shortfall = fill - fromYard;
      const pendingIncoming = pendingFuelLitres(state);
      const yardAfter = yardStock - fromYard;
      if (
        yardAfter + pendingIncoming + shortfall >
        YARD_TANK_CAPACITY_L + 1e-9
      ) {
        return {
          state,
          code: 'TANK_CAPACITY',
          data: {
            capacityL: YARD_TANK_CAPACITY_L,
            onHandL: yardStock,
            incomingL: pendingIncoming,
            requestedL: litres,
          },
        };
      }
      const deliveryCost = fuelDeliveryCostCents(shortfall, dieselCentsPerL);
      if (state.finance.cashCents < deliveryCost) {
        return {
          state,
          code: 'INSUFFICIENT_FUNDS',
          data: {
            requiredCents: deliveryCost,
            cashCents: state.finance.cashCents,
          },
        };
      }
      const { inventory, consumedValueCents } = consumeDiesel(
        state.inventory,
        fromYard,
      );
      let next: typeof state = {
        ...state,
        inventory,
        machinery: {
          machines: state.machinery.machines.map((candidate, candidateIndex) =>
            candidateIndex === index
              ? {
                  ...candidate,
                  fuelCapacityL: capacity,
                  fuelTankL:
                    Math.round(
                      refuelTank(
                        0,
                        winterSwap ? tankBefore : tankBefore + fromYard,
                        capacity,
                      ) * 100,
                    ) / 100,
                  ...(fromYard > 0 || winterSwap
                    ? { winterDiesel: grade === 'winter' }
                    : {}),
                }
              : candidate,
          ),
        },
      };
      if (consumedValueCents > 0) {
        const ledger = postLedgerEntry(
          next.ledger,
          next.clock,
          `Refuel ${machineId} (yard)`,
          [
            {
              accountId: 'fuel_expense',
              direction: 'debit',
              amountCents: consumedValueCents,
            },
            {
              accountId: 'inventory',
              direction: 'credit',
              amountCents: consumedValueCents,
            },
          ],
        );
        next = { ...next, ledger };
      }
      let delivery: {
        readonly id: string;
        readonly dueDay: number;
        readonly dueYearIndex: number;
        readonly litres: number;
        readonly costCents: number;
      } | null = null;
      if (shortfall > 0) {
        const order = scheduleFuelDelivery(
          next,
          shortfall,
          machineId,
          dieselCentsPerL,
        );
        next = order.state;
        delivery = order.delivery;
      }
      const tankAfter = next.machinery.machines[index]?.fuelTankL ?? null;
      const postedCostCents = consumedValueCents + (delivery?.costCents ?? 0);
      return {
        state: next,
        code: 'OK',
        data: {
          machineId,
          litres: fromYard,
          costCents: postedCostCents,
          source,
          grade,
          yardDrawnL: fromYard,
          delivery,
          quotedDeliveryCents: delivery?.costCents ?? 0,
          consumedBookCents: consumedValueCents,
          effectiveCentsPerL:
            fromYard > 0
              ? Math.round((consumedValueCents / fromYard) * 100) / 100
              : 0,
          ledgerPostingId:
            next.ledger.postings.at(-1)?.id ??
            state.ledger.postings.at(-1)?.id ??
            null,
          fuelReserveL: FUEL_TANK_RESERVE_L,
          usableL:
            tankAfter === null
              ? 0
              : Math.max(
                  0,
                  Math.round((tankAfter - FUEL_TANK_RESERVE_L) * 100) / 100,
                ),
          fuelTankL: tankAfter,
          winterDiesel: next.machinery.machines[index]?.winterDiesel === true,
        },
      };
    },
  },
};

/* ---------------- 09 fuel-logistics helpers (module scope) ---------------- */

type MachineryFarmState = import('../../engine/state/types.ts').FarmState;

/** Yard diesel on hand in litres across all diesel lots. */
function yardDieselLitres(
  state: Pick<MachineryFarmState, 'inventory'>,
): number {
  return state.inventory
    .filter((lot) => lot.productId === 'diesel')
    .reduce((total, lot) => total + lot.quantity, 0);
}

/** Diesel litres already inbound on scheduled fuel deliveries. */
function pendingFuelLitres(
  state: Pick<MachineryFarmState, 'scheduled'>,
): number {
  return state.scheduled
    .filter((item) => item.kind === 'fuel_delivery')
    .reduce((total, item) => total + (item.quantity ?? 0), 0);
}

/** Next-morning arrival for a fuel order placed now. */
function nextMorning(
  yearIndex: number,
  day: number,
): { readonly dueYearIndex: number; readonly dueDay: number } {
  if (day >= 365) return { dueYearIndex: yearIndex + 1, dueDay: 1 };
  return { dueYearIndex: yearIndex, dueDay: day + 1 };
}

/** Catalog tank size for an equipment id, if the catalog is available. */
function catalogFuelCapacity(
  context:
    | {
        readonly catalog?: {
          readonly equipment: {
            readonly machines: readonly {
              readonly id: string;
              readonly kind: string;
              readonly fuel_capacity_l: number | null;
            }[];
          };
        };
      }
    | undefined,
  equipmentId: string | undefined,
): number | null {
  if (equipmentId === undefined) return null;
  const entry = context?.catalog?.equipment.machines.find(
    (item) => item.id === equipmentId,
  );
  if (entry === undefined) return null;
  return entry.fuel_capacity_l ?? defaultFuelCapacityL(entry.kind);
}

/** Schedules a prepaid next-morning yard delivery, returning the new state. */
function scheduleFuelDelivery(
  state: MachineryFarmState,
  litres: number,
  machineId: string,
  dieselCentsPerL: number = DIESEL_PRICE_CENTS_PER_L,
): {
  readonly state: MachineryFarmState;
  readonly delivery: {
    readonly id: string;
    readonly dueDay: number;
    readonly dueYearIndex: number;
    readonly litres: number;
    readonly costCents: number;
    readonly discountRate: number;
    readonly discountCents: number;
  };
} {
  const { dueYearIndex, dueDay } = nextMorning(
    state.clock.yearIndex,
    state.clock.day,
  );
  const grossCents = litres * (dieselCentsPerL + FUEL_DELIVERY_FEE_CENTS_PER_L);
  const costCents = fuelDeliveryCostCents(litres, dieselCentsPerL);
  const discountRate = fuelBulkDiscountRate(litres);
  const id = uniqueNoticeId(
    `FUEL-${machineId}-${state.clock.ticks}`,
    state.scheduled,
  );
  const lotId = uniqueNoticeId(
    `FUEL-LOT-${state.clock.ticks}-${machineId}`,
    state.inventory,
  );
  const ledger = postLedgerEntry(
    state.ledger,
    state.clock,
    `Order fuel delivery ${id}`,
    [
      {
        accountId: 'prepaid_expenses',
        direction: 'debit',
        amountCents: costCents,
      },
      { accountId: 'cash', direction: 'credit', amountCents: costCents },
    ],
  );
  return {
    state: {
      ...state,
      ledger,
      finance: {
        ...state.finance,
        cashCents: state.finance.cashCents - costCents,
      },
      scheduled: [
        ...state.scheduled,
        {
          id,
          dueDay,
          dueYearIndex,
          kind: 'fuel_delivery',
          amountCents: costCents,
          productId: 'diesel',
          quantity: litres,
          unit: 'L',
          inventoryLotId: lotId,
          supplierId: 'fuel-depot',
        },
      ],
    },
    delivery: {
      id,
      dueDay,
      dueYearIndex,
      litres,
      costCents,
      discountRate,
      discountCents: grossCents - costCents,
    },
  };
}

/** Yard-tank restock path for refuel without a machine id. */
function orderYardFuel(
  state: MachineryFarmState,
  litres: number,
  dieselCentsPerL: number = DIESEL_PRICE_CENTS_PER_L,
): {
  readonly state: MachineryFarmState;
  readonly code: string;
  readonly data: unknown;
} {
  const onHand = yardDieselLitres(state);
  const incoming = pendingFuelLitres(state);
  if (onHand + incoming + litres > YARD_TANK_CAPACITY_L + 1e-9) {
    return {
      state,
      code: 'TANK_CAPACITY',
      data: {
        capacityL: YARD_TANK_CAPACITY_L,
        onHandL: onHand,
        incomingL: incoming,
        requestedL: litres,
      },
    };
  }
  const costCents = fuelDeliveryCostCents(litres, dieselCentsPerL);
  if (state.finance.cashCents < costCents) {
    return {
      state,
      code: 'INSUFFICIENT_FUNDS',
      data: { requiredCents: costCents, cashCents: state.finance.cashCents },
    };
  }
  const { state: next, delivery } = scheduleFuelDelivery(
    state,
    litres,
    'YARD',
    dieselCentsPerL,
  );
  return {
    state: next,
    code: 'OK',
    data: {
      machineId: null,
      litres: 0,
      costCents: delivery.costCents,
      discountRate: delivery.discountRate,
      discountCents: delivery.discountCents,
      source: 'delivery',
      grade: 'summer',
      delivery,
      yardCapacityL: YARD_TANK_CAPACITY_L,
      yardOnHandL: onHand,
    },
  };
}

/** Draws diesel FIFO from yard lots, returning remaining lots and book value. */
function consumeDiesel(
  inventory: MachineryFarmState['inventory'],
  litres: number,
): {
  readonly inventory: MachineryFarmState['inventory'];
  readonly consumedValueCents: number;
} {
  let remaining = litres;
  let consumedValueCents = 0;
  const next: MachineryFarmState['inventory'][number][] = [];
  for (const lot of inventory) {
    if (lot.productId !== 'diesel' || remaining <= 1e-9) {
      next.push(lot);
      continue;
    }
    const take = Math.min(lot.quantity, remaining);
    remaining -= take;
    const takenValue =
      lot.quantity <= 1e-9
        ? 0
        : lot.quantity <= take + 1e-9
          ? lot.valueCents
          : Math.round((lot.valueCents * take) / lot.quantity);
    consumedValueCents += takenValue;
    if (lot.quantity - take > 1e-9) {
      next.push({
        ...lot,
        quantity: lot.quantity - take,
        valueCents: lot.valueCents - takenValue,
      });
    }
  }
  return { inventory: next, consumedValueCents };
}

/** Authoritative winter lay-up setter: posts the storage cost and stamps the protective seam. */
export const layUpToolEntry: OrderedToolDefinition = {
  order: 72.8,
  tool: {
    name: 'lay_up_machine',
    domain: 'machinery',
    action: 'lay_up_machine',
    phase: 'M/A/E',
    description:
      'Fog and store one machine for the winter. Posts the storage-prep cost and stamps laidUp for this crop year so overnight cold-soak cannot damage it.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        machineId: { type: 'string' },
      },
    },
    invoke: (state, args) => {
      const input = asRecord(args);
      const machineId = stringArgAny(input, 'machineId', 'machine_id');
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
      if (
        machine.laidUp === true &&
        machine.layUpYearIndex === state.clock.yearIndex
      ) {
        return {
          state,
          code: 'ALREADY_LAID_UP',
          data: { machineId, layUpYearIndex: machine.layUpYearIndex },
        };
      }
      if (state.finance.cashCents < MACHINE_LAY_UP_COST_CENTS) {
        return {
          state,
          code: 'INSUFFICIENT_FUNDS',
          data: { requiredCents: MACHINE_LAY_UP_COST_CENTS },
        };
      }
      const ledger = postLedgerEntry(
        state.ledger,
        state.clock,
        `Winter lay-up ${machineId}`,
        [
          {
            accountId: 'repairs',
            direction: 'debit',
            amountCents: MACHINE_LAY_UP_COST_CENTS,
          },
          {
            accountId: 'cash',
            direction: 'credit',
            amountCents: MACHINE_LAY_UP_COST_CENTS,
          },
        ],
      );
      const machines = [...state.machinery.machines];
      machines[index] = {
        ...machine,
        laidUp: true,
        layUpRequested: true,
        layUpYearIndex: state.clock.yearIndex,
        layUpDay: state.clock.day,
      };
      return {
        state: {
          ...state,
          ledger,
          finance: {
            ...state.finance,
            cashCents: accountBalanceCents(ledger, 'cash'),
          },
          machinery: { machines },
          notices: [
            ...state.notices,
            {
              id: uniqueNoticeId(
                `NOTICE-LAY-UP-TOOL-${state.clock.yearIndex}-${state.clock.day}-${machineId}`,
                state.notices,
              ),
              day: state.clock.day,
              yearIndex: state.clock.yearIndex,
              phase: state.clock.phase,
              code: MACHINE_LAY_UP_NOTICE,
              message: `Machine ${machineId} stored for winter (${MACHINE_LAY_UP_COST_CENTS} cents)`,
            },
          ],
        },
        code: 'OK',
        data: {
          machineId,
          costCents: MACHINE_LAY_UP_COST_CENTS,
          layUpDay: state.clock.day,
          daysUntilFreeze: daysUntilFreezingSeason(state.clock.day),
        },
      };
    },
  },
};
