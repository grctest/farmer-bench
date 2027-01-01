/** Reschedule or cancel a booked processor pickup before the truck rolls. */

import { uniqueNoticeId } from '../../core/ids.ts';
import { postLedgerEntry } from '../../engine/ledger.ts';
import {
  DEFAULT_PROCESSOR_ID,
  processorCapacityForState,
  processorDailyCapacity,
  releaseProcessorSlotBooking,
  withProcessorSlotBooking,
} from '../../engine/livestock-processing.ts';
import type { FarmState } from '../../engine/state/types.ts';
import {
  asRecord,
  numberArg,
  stringArg,
  stringArgAny,
  type ToolInvocationContext,
  type ToolInvocationResult,
} from '../registry-types.ts';

const MAX_PICKUP_LOOKAHEAD_DAYS = 730;

/** Reschedules or cancels a booked `kind:'processing'` scheduled pickup. */
export function managePickup(
  state: FarmState,
  args: unknown,
  context?: ToolInvocationContext,
): ToolInvocationResult {
  const input = asRecord(args);
  const action = stringArg(input, 'action');
  const id = stringArgAny(input, 'id', 'pickupId', 'pickup_id');
  const slotProcessorId =
    context?.catalog?.markets.processors?.[0]?.id ?? DEFAULT_PROCESSOR_ID;
  if (id.length === 0) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        field: 'id',
        reason: 'a scheduled processor pickup id is required',
      },
    };
  }
  const itemIndex = state.scheduled.findIndex(
    (candidate) => candidate.id === id && candidate.kind === 'processing',
  );
  if (itemIndex < 0) {
    return {
      state,
      code: 'UNKNOWN_ID',
      data: { id, entityType: 'scheduled_pickup' },
    };
  }
  const item = state.scheduled[itemIndex];
  if (item === undefined) {
    return {
      state,
      code: 'UNKNOWN_ID',
      data: { id, entityType: 'scheduled_pickup' },
    };
  }
  if (action === 'reschedule_pickup') {
    const rawDay = input['pickupDay'] ?? input['pickup_day'];
    if (
      typeof rawDay !== 'number' ||
      !Number.isSafeInteger(rawDay) ||
      rawDay < 1
    ) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: {
          field: 'pickupDay',
          pickupDay: rawDay ?? null,
          earliestDay: state.clock.day,
        },
      };
    }
    const hasPickupYear =
      input['pickupYearIndex'] !== undefined ||
      input['pickup_year_index'] !== undefined;
    const pickupYearIndex = hasPickupYear
      ? numberArg(input, 'pickupYearIndex', Number.NaN)
      : state.clock.yearIndex;
    const maxPickupDay = hasPickupYear ? 365 : MAX_PICKUP_LOOKAHEAD_DAYS;
    const requestedOrdinal = hasPickupYear
      ? (pickupYearIndex - state.clock.yearIndex) * 365 + rawDay
      : rawDay;
    if (
      !Number.isSafeInteger(pickupYearIndex) ||
      pickupYearIndex < state.clock.yearIndex ||
      rawDay > maxPickupDay ||
      requestedOrdinal < state.clock.day ||
      requestedOrdinal > MAX_PICKUP_LOOKAHEAD_DAYS
    ) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: {
          pickupDay: rawDay,
          pickupYearIndex: hasPickupYear ? pickupYearIndex : null,
          earliestDay: state.clock.day,
          allowedDays: `1-${maxPickupDay}`,
        },
      };
    }
    const dueYearIndex =
      state.clock.yearIndex + Math.floor((requestedOrdinal - 1) / 365);
    const dueDay = ((requestedOrdinal - 1) % 365) + 1;
    // Move the slot booking with the pickup: the old day is released and the
    // new day must have capacity, so rescheduling cannot overbook a pickup day.
    const pickupHead = item.quantity ?? 0;
    const oldYearIndex = item.dueYearIndex ?? state.clock.yearIndex;
    const released = releaseProcessorSlotBooking(
      state,
      slotProcessorId,
      oldYearIndex,
      item.dueDay,
      pickupHead,
    );
    let nextLedger = released.ledger;
    const nextUsage = released.usage;
    if (pickupHead > 0) {
      const intermediate: FarmState = {
        ...state,
        extendedSystems: {
          ...state.extendedSystems,
          ...(nextLedger === undefined
            ? {}
            : { processorSlotLedger: nextLedger }),
          ...(nextUsage === undefined
            ? {}
            : { processorDeliveryUsage: nextUsage }),
        },
      };
      const capacity =
        dueYearIndex === state.clock.yearIndex && dueDay === state.clock.day
          ? processorCapacityForState(intermediate).dailyCapacityHead
          : processorDailyCapacity({
              herdHeads: intermediate.livestock.map((herd) => herd.head),
            }).dailyCapacityHead;
      const booking = withProcessorSlotBooking(
        intermediate,
        slotProcessorId,
        dueYearIndex,
        dueDay,
        pickupHead,
        capacity,
      );
      if (!booking.ok) {
        return {
          state,
          code: 'NO_DELIVERY_SLOT',
          data: {
            id: item.id,
            pickupDay: rawDay,
            dueDay,
            dueYearIndex,
            head: pickupHead,
            dailyCapacityHead: capacity,
            enablingTool: 'get_processor_queue',
          },
        };
      }
      nextLedger = booking.ledger;
    }
    const extendedSystemsChanged =
      nextLedger !== state.extendedSystems?.processorSlotLedger ||
      nextUsage !== state.extendedSystems?.processorDeliveryUsage;
    const notice = {
      id: uniqueNoticeId(
        `NOTICE-PICKUP-RESCHEDULE-${item.id}-${state.clock.yearIndex}-${state.clock.day}`,
        state.notices,
      ),
      day: state.clock.day,
      yearIndex: state.clock.yearIndex,
      phase: state.clock.phase,
      code: 'PROCESSOR_PICKUP_RESCHEDULED',
      message: `Processor pickup ${item.id} rescheduled to day ${dueDay} (year ${dueYearIndex})`,
    };
    return {
      state: {
        ...state,
        ...(extendedSystemsChanged
          ? {
              extendedSystems: {
                ...state.extendedSystems,
                ...(nextLedger === undefined
                  ? {}
                  : { processorSlotLedger: nextLedger }),
                ...(nextUsage === undefined
                  ? {}
                  : { processorDeliveryUsage: nextUsage }),
              },
            }
          : {}),
        scheduled: state.scheduled.map((candidate, index) =>
          index === itemIndex
            ? { ...candidate, dueDay, dueYearIndex }
            : candidate,
        ),
        notices: [...state.notices, notice],
      },
      code: 'OK',
      data: {
        id: item.id,
        action,
        previousDueDay: item.dueDay,
        previousDueYearIndex: item.dueYearIndex ?? state.clock.yearIndex,
        dueDay,
        dueYearIndex,
        amountCents: item.amountCents ?? null,
        pickupMissCount: item.pickupMissCount ?? 0,
        missedPickupCents: item.missedPickupCents ?? 0,
        pickupSlotHead: pickupHead,
      },
    };
  }
  if (action === 'cancel_pickup') {
    const headAlreadyRemoved = item.headAlreadyRemoved ?? 0;
    if (headAlreadyRemoved > 0) {
      return {
        state,
        code: 'PICKUP_HEAD_REMOVED',
        data: {
          id: item.id,
          headAlreadyRemoved,
          reason:
            'live head already left the herd for this pickup; a processor delivery cannot be cancelled',
          enablingTool: 'sell_product',
        },
      };
    }
    const amountCents = item.amountCents ?? 0;
    const bookValueCents = item.inventoryBookValueCents ?? 0;
    const marginCents = amountCents - bookValueCents;
    const cancelledSlot = releaseProcessorSlotBooking(
      state,
      slotProcessorId,
      item.dueYearIndex ?? state.clock.yearIndex,
      item.dueDay,
      item.quantity ?? 0,
    );
    const entries = [];
    if (amountCents > 0) {
      entries.push({
        accountId: 'receivables',
        direction: 'credit' as const,
        amountCents,
      });
    }
    if (bookValueCents > 0) {
      entries.push({
        accountId: 'inventory',
        direction: 'debit' as const,
        amountCents: bookValueCents,
      });
    }
    if (marginCents > 0) {
      entries.push({
        accountId: 'livestock_sales',
        direction: 'debit' as const,
        amountCents: marginCents,
      });
    }
    if (marginCents < 0) {
      entries.push({
        accountId: 'losses',
        direction: 'credit' as const,
        amountCents: -marginCents,
      });
    }
    const ledger =
      entries.length === 0
        ? state.ledger
        : postLedgerEntry(
            state.ledger,
            state.clock,
            `Cancel processor pickup ${item.id}`,
            entries,
            `PROCESSOR-PICKUP-CANCEL:${item.id}`,
          );
    const restoredQuantity = item.quantity ?? 0;
    const restoredInventory =
      item.soldProductId !== undefined &&
      item.inventoryUnit !== undefined &&
      restoredQuantity > 0
        ? [
            ...state.inventory,
            {
              id: `INV-RESTORE-${item.id}`,
              productId: item.soldProductId,
              quantity: restoredQuantity,
              unit: item.inventoryUnit,
              valueCents: bookValueCents,
            },
          ]
        : state.inventory;
    const notice = {
      id: uniqueNoticeId(
        `NOTICE-PICKUP-CANCEL-${item.id}-${state.clock.yearIndex}-${state.clock.day}`,
        state.notices,
      ),
      day: state.clock.day,
      yearIndex: state.clock.yearIndex,
      phase: state.clock.phase,
      code: 'PROCESSOR_PICKUP_CANCELLED',
      message: `Processor pickup ${item.id} cancelled; ${amountCents}c receivable reversed`,
    };
    return {
      state: {
        ...state,
        ...(cancelledSlot.ledger ===
          state.extendedSystems?.processorSlotLedger &&
        cancelledSlot.usage === state.extendedSystems?.processorDeliveryUsage
          ? {}
          : {
              extendedSystems: {
                ...state.extendedSystems,
                ...(cancelledSlot.ledger === undefined
                  ? {}
                  : { processorSlotLedger: cancelledSlot.ledger }),
                ...(cancelledSlot.usage === undefined
                  ? {}
                  : { processorDeliveryUsage: cancelledSlot.usage }),
              },
            }),
        ledger,
        inventory: restoredInventory,
        scheduled: state.scheduled.filter((_, index) => index !== itemIndex),
        notices: [...state.notices, notice],
      },
      code: 'OK',
      data: {
        id: item.id,
        action,
        reversedReceivableCents: amountCents,
        restoredInventoryQuantity:
          item.soldProductId === undefined ? 0 : restoredQuantity,
        restoredProductId: item.soldProductId ?? null,
        restoredUnit: item.inventoryUnit ?? null,
        note:
          item.soldProductId === undefined
            ? 'no inventory lot provenance was stored for this pickup; receivable reversed only'
            : 'receivable reversed and sold inventory restored',
      },
    };
  }
  return {
    state,
    code: 'VALIDATION_ERROR',
    data: {
      action,
      allowedActions: ['reschedule_pickup', 'cancel_pickup'],
    },
  };
}
