/** Defines agent tools for transporting, storing, and moving farm inventory. */
import { mycotoxinRiskIndex } from '../../engine/drying.ts';
import {
  elevatorDryingFeeCents,
  elevatorScaleShrink,
} from '../../engine/elevator.ts';
import { accountBalanceCents, post } from '../../engine/ledger.ts';
import { gradeDiscountCents } from '../../engine/market-sale-paths.ts';
import {
  createMarketState,
  marketPrice,
  sellSpotLot,
} from '../../engine/markets.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArgAny,
} from '../registry-types.ts';
import { createOperationWorkOrder } from '../registry-work-orders.ts';

/** Provisional daily receiving capacity (bu/day) per elevator destination. */
export const ELEVATOR_DAILY_BU_CAP = 5000;

/** Provisional elevator handling fee (cents/bu) charged on haul delivery. */
export const ELEVATOR_HANDLING_CENTS_PER_BU = 3;

function bookedDeliveryBu(
  state: Parameters<typeof createOperationWorkOrder>[0],
  dest: string,
  dueDay: number,
  dueYearIndex: number,
): number {
  return state.scheduled
    .filter(
      (item) =>
        item.kind === 'delivery' &&
        item.productId === dest &&
        item.dueDay === dueDay &&
        (item.dueYearIndex ?? state.clock.yearIndex) === dueYearIndex,
    )
    .reduce((total, item) => total + (item.quantity ?? 0), 0);
}

export const logisticsToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 18,
    tool: {
      name: 'haul_load',
      domain: 'logistics',
      action: 'haul',
      phase: 'M/A/E',
      description:
        'Haul a grain lot to elevator storage. Requires a same-day delivery booking (schedule_delivery) covering the bushels; posts a handling fee and moves grain into elevator storage for settle_elevator.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const field = state.fields.find((item) => item.id === fieldId);
        if (field === undefined) {
          return { state, code: 'UNKNOWN_FIELD', data: { fieldId } };
        }
        const lotId = stringArgAny(input, 'lotId', 'lot_id');
        const lot =
          lotId.length > 0
            ? state.inventory.find((candidate) => candidate.id === lotId)
            : state.inventory.find(
                (candidate) =>
                  candidate.unit === 'bu' && candidate.quantity > 0,
              );
        if (lot === undefined) {
          return { state, code: 'UNKNOWN_LOT', data: { lotId } };
        }
        if (lot.unit !== 'bu') {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              lotId: lot.id,
              unit: lot.unit,
              reason: 'elevator hauling handles bushel grain lots only',
            },
          };
        }
        const bushelsValue = input.bushels ?? input.qty ?? input.quantity;
        const bushels =
          typeof bushelsValue === 'number' ? bushelsValue : lot.quantity;
        if (
          !Number.isFinite(bushels) ||
          bushels <= 0 ||
          bushels > lot.quantity + 1e-9
        ) {
          return {
            state,
            code: 'INSUFFICIENT_INVENTORY',
            data: { lotId: lot.id, bushels, available: lot.quantity },
          };
        }
        const dest = stringArgAny(input, 'dest', 'destination') || 'elevator';
        const booked = bookedDeliveryBu(
          state,
          dest,
          state.clock.day,
          state.clock.yearIndex,
        );
        if (booked < bushels - 1e-9) {
          return {
            state,
            code: 'SLOT_REQUIRED',
            data: {
              dest,
              bushels,
              booked,
              reason:
                'haul requires a same-day delivery booking covering the bushels (schedule_delivery)',
            },
          };
        }
        // Consume delivery bookings covering today's haul.
        let remaining = bushels;
        const scheduled = state.scheduled
          .map((item) => {
            if (
              remaining <= 1e-9 ||
              item.kind !== 'delivery' ||
              item.productId !== dest ||
              item.dueDay !== state.clock.day ||
              (item.dueYearIndex ?? state.clock.yearIndex) !==
                state.clock.yearIndex
            ) {
              return item;
            }
            const take = Math.min(item.quantity ?? 0, remaining);
            remaining -= take;
            return { ...item, quantity: (item.quantity ?? 0) - take };
          })
          .filter(
            (item) => item.kind !== 'delivery' || (item.quantity ?? 0) > 1e-9,
          );
        const bookedState = { ...state, scheduled };
        return createOperationWorkOrder(
          bookedState,
          'haul',
          { ...input, fieldId },
          {
            kind: 'haul_grain',
            lotId: lot.id,
            bushels,
            dest,
          },
        );
      },
    },
  },
  {
    order: 53,
    tool: {
      name: 'schedule_delivery',
      domain: 'logistics',
      action: 'schedule_delivery',
      phase: 'M/A/E',
      description:
        'Book elevator receiving capacity for a delivery day (provisional 5,000 bu/day/destination). Overbooked days return SLOT_FULL with the next available day.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const dest = stringArgAny(input, 'dest', 'destination') || 'elevator';
        const dueDay = numberArg(input, 'deliveryDay', state.clock.day);
        if (!Number.isInteger(dueDay) || dueDay < 1 || dueDay > 365) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { deliveryDay: dueDay },
          };
        }
        const bushels = numberArg(input, 'bushels', numberArg(input, 'qty', 0));
        if (!Number.isFinite(bushels) || bushels <= 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { bushels },
          };
        }
        const dueYearIndex =
          dueDay < state.clock.day
            ? state.clock.yearIndex + 1
            : state.clock.yearIndex;
        const already = bookedDeliveryBu(state, dest, dueDay, dueYearIndex);
        if (already + bushels > ELEVATOR_DAILY_BU_CAP + 1e-9) {
          let nextAvailableDay: number | null = null;
          for (let offset = 1; offset <= 8; offset += 1) {
            const day = ((dueDay - 1 + offset) % 365) + 1;
            const year =
              dueDay - 1 + offset >= 365 ? dueYearIndex + 1 : dueYearIndex;
            if (
              bookedDeliveryBu(state, dest, day, year) + bushels <=
              ELEVATOR_DAILY_BU_CAP + 1e-9
            ) {
              nextAvailableDay = day;
              break;
            }
          }
          return {
            state,
            code: 'SLOT_FULL',
            data: {
              dest,
              deliveryDay: dueDay,
              bushels,
              booked: already,
              capacityBu: ELEVATOR_DAILY_BU_CAP,
              nextAvailableDay,
            },
          };
        }
        const item = {
          id: `DELIVERY-${state.scheduled.length + 1}`,
          dueDay,
          dueYearIndex,
          kind: 'delivery',
          amountCents: null,
          productId: dest,
          quantity: bushels,
          unit: 'bu',
        };
        return {
          state: { ...state, scheduled: [...state.scheduled, item] },
          code: 'OK',
          data: item,
        };
      },
    },
  },
  {
    order: 54,
    tool: {
      name: 'settle_elevator',
      domain: 'logistics',
      action: 'settle_elevator',
      phase: 'M/A/E',
      description:
        'Settle an elevator ticket: pass lot_id for a hauled lot (applies drying, shrink, grade and mycotoxin dockage at the market price), or quantityBu/priceCentsPerBu for the legacy calculator.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const lotId = stringArgAny(input, 'lotId', 'lot_id', 'ticketId');
        if (lotId.length === 0) {
          const amount =
            numberArg(input, 'quantityBu', 0) *
              numberArg(input, 'priceCentsPerBu', 0) -
            numberArg(input, 'discountCents', 0) -
            numberArg(input, 'dryingCents', 0);
          return {
            state,
            code: 'OK',
            data: { settlementCents: amount, calculator: true },
          };
        }
        const lotIndex = state.inventory.findIndex(
          (candidate) => candidate.id === lotId,
        );
        const lot = state.inventory[lotIndex];
        if (lot === undefined) {
          return { state, code: 'UNKNOWN_LOT', data: { lotId } };
        }
        if (lot.storageStructureId !== 'elevator') {
          return {
            state,
            code: 'NOT_AT_ELEVATOR',
            data: {
              lotId,
              reason:
                'elevator settlement requires hauled grain (haul_load first)',
            },
          };
        }
        const cropId = lot.productId;
        const market = state.market ?? createMarketState();
        const marketCrop = cropId === 'corn_early' ? 'corn' : cropId;
        const quoted = numberArg(input, 'priceCentsPerBu', 0);
        const price =
          quoted > 0 ? quoted : (marketPrice(market, marketCrop) ?? 0);
        if (!(price > 0)) {
          return {
            state,
            code: 'INVALID_SALE',
            data: { crop: cropId, reason: 'no elevator price available' },
          };
        }
        const quantity = Math.min(
          lot.quantity,
          numberArg(input, 'quantityBu', lot.quantity),
        );
        const handlingProfile = context?.catalog?.grainHandling.profiles.find(
          (profile) =>
            profile.crop_id === cropId || profile.crop_id === marketCrop,
        );
        const dryingGate = handlingProfile?.elevator_drying_gate_pct;
        const moisturePct =
          typeof lot.moisturePct === 'number' ? lot.moisturePct : null;
        const dryingFeeCents =
          moisturePct !== null &&
          typeof dryingGate === 'number' &&
          moisturePct > dryingGate
            ? elevatorDryingFeeCents(quantity, moisturePct, dryingGate, 8)
            : 0;
        const shrinkRate =
          handlingProfile?.elevator_shrink_pct_per_moisture_point;
        const settlement =
          moisturePct !== null && typeof dryingGate === 'number'
            ? elevatorScaleShrink(
                quantity,
                moisturePct,
                dryingGate,
                shrinkRate === null || shrinkRate === undefined
                  ? null
                  : (shrinkRate.min + shrinkRate.max) / 2,
              )
            : {
                grossQuantityBu: quantity,
                paidQuantityBu: quantity,
                shrinkQuantityBu: 0,
                shrinkPct: 0,
              };
        const risk = mycotoxinRiskIndex(
          moisturePct ?? 14,
          20,
          lot.wetHoldingHours ?? 0,
        );
        const suspect = risk >= 50;
        const effectiveGrade = suspect ? 'sample' : (lot.grade ?? 'US No. 1');
        const gradeDiscount = gradeDiscountCents(
          effectiveGrade,
          price,
          settlement.paidQuantityBu,
        );
        const sale = sellSpotLot(
          state,
          lot.id,
          cropId,
          quantity,
          price,
          state.clock,
          dryingFeeCents,
          settlement.paidQuantityBu,
          `Elevator settlement: ${lot.id}`,
          'cash',
        );
        const discountedRevenue = Math.max(
          0,
          sale.revenueCents - gradeDiscount,
        );
        const adjustment = sale.revenueCents - discountedRevenue;
        let ledger = sale.state.ledger;
        let cashCents = accountBalanceCents(ledger, 'cash');
        if (adjustment > 0) {
          ledger = post(ledger, state.clock, `Grade dockage: ${lot.id}`, [
            { accountId: 'cash', direction: 'credit', amountCents: adjustment },
            {
              accountId: 'marketing',
              direction: 'debit',
              amountCents: adjustment,
            },
          ]);
          cashCents = accountBalanceCents(ledger, 'cash');
        }
        return {
          state: {
            ...sale.state,
            ledger,
            finance: { ...sale.state.finance, cashCents },
          },
          code: 'OK',
          data: {
            lotId,
            quantity,
            paidQuantity: settlement.paidQuantityBu,
            priceCentsPerUnit: price,
            dryingFeeCents,
            shrinkQuantityBu: settlement.shrinkQuantityBu,
            grade: effectiveGrade,
            gradeDiscountCents: gradeDiscount,
            mycotoxinRisk: Math.round(risk),
            mycotoxinSuspect: suspect,
            revenueCents: discountedRevenue,
          },
        };
      },
    },
  },
];
