import { sortBy } from 'remeda';
import type { ReceiptRow } from '@/components/common/game-ui';
import { money } from '@/lib/format';
import type { ElevatorView, SaleableLotView } from './desk-views';

// @lat: [[web-client#Web client#Game logic#Haul plan]]
export type DeliveryStage = 'schedule' | 'haul' | 'settle' | 'done' | 'unknown';

/** Which link of Book → Haul → Settle comes next for a delivery row. */
export function deliveryStage(status: string | undefined): DeliveryStage {
  if (status === undefined) return 'unknown';
  if (/settled|paid|closed|complete/i.test(status)) return 'done';
  if (/haul|deliver|truck|in.?transit|received/i.test(status)) return 'settle';
  if (/book|schedul|reserv|confirm/i.test(status)) return 'haul';
  return 'unknown';
}

export const DELIVERY_ACTION: Record<
  Exclude<DeliveryStage, 'unknown' | 'done'>,
  string
> = {
  schedule: 'schedule-delivery',
  haul: 'haul-load',
  settle: 'settle-elevator',
};

export interface HaulEstimate {
  readonly rows: readonly ReceiptRow[];
  readonly netCents: number;
  readonly dryingOffer?: string;
}

/**
 * Estimate-only ticket: quantity x net quote minus the published handling fee.
 * Drying is offered as the engine's own moisture dock, never an invented rate.
 */
export function haulEstimate(input: {
  readonly lot: SaleableLotView;
  readonly quantity?: number;
  readonly handlingCentsPerBu?: number;
}): HaulEstimate {
  const quantity = input.quantity ?? input.lot.quantity;
  const grossCents = Math.round(quantity * input.lot.netQuoteCentsPerUnit);
  const handlingCents =
    input.handlingCentsPerBu === undefined
      ? undefined
      : Math.round(quantity * input.handlingCentsPerBu);
  const netCents = grossCents - (handlingCents ?? 0);
  const rows: ReceiptRow[] = [
    { label: 'Quantity', value: `${quantity} ${input.lot.unit}` },
    {
      label: 'Net quote',
      value: `${money(input.lot.netQuoteCentsPerUnit)}/${input.lot.unit}`,
    },
    { label: 'Gross estimate', value: money(grossCents), kind: 'credit' },
    ...(handlingCents === undefined
      ? []
      : [
          {
            label: 'Handling',
            value: `-${money(handlingCents)}`,
            kind: 'debit' as const,
          },
        ]),
  ];
  const dryingOffer =
    input.lot.moistureDiscountCents === undefined ||
    input.lot.moistureDiscountCents === null
      ? undefined
      : `Dry first: the ticket docks ${money(input.lot.moistureDiscountCents)} for moisture.`;
  return {
    rows,
    netCents,
    ...(dryingOffer === undefined ? {} : { dryingOffer }),
  };
}

export type DestinationStatus = 'open' | 'nearly-full' | 'full';

export interface DestinationSlotRow {
  readonly slotId: string;
  readonly elevatorId: string;
  readonly day: number;
  readonly capacityUnits: number;
  readonly bookedUnits: number;
  readonly farmBookedUnits: number;
  readonly availableUnits: number;
  readonly fillPct: number;
  readonly status: DestinationStatus;
  readonly statusLabel: 'Open' | 'Nearly full' | 'Full today';
  /** Per-owner pooled bookings behind the slot total. */
  readonly owners?: readonly {
    readonly ownerId: string;
    readonly bookedUnits: number;
  }[];
}

export interface DestinationUnpublished {
  readonly field: string;
  readonly reason: string;
}

export interface DestinationBoardView {
  readonly capacityUnits?: number;
  readonly bookedUnits?: number;
  readonly availableUnits?: number;
  readonly fillPct?: number;
  readonly capacityWords?: string;
  readonly queueDays?: number;
  readonly handlingCentsPerBu?: number;
  readonly freightCentsPerKm?: number;
  readonly queueCostCentsPerHour?: number;
  readonly rows: readonly DestinationSlotRow[];
  /** Total receiving days published before the board's own row cap. */
  readonly totalRows: number;
  readonly notPublished: readonly DestinationUnpublished[];
}

const STATUS_LABEL: Readonly<
  Record<DestinationStatus, DestinationSlotRow['statusLabel']>
> = {
  open: 'Open',
  'nearly-full': 'Nearly full',
  full: 'Full today',
};

/** Presentation band: the engine's own capacity and bookings set the status. */
const NEARLY_FULL_PCT = 80;

function destinationStatus(
  availableUnits: number,
  fillPct: number,
): DestinationStatus {
  if (availableUnits <= 0) return 'full';
  return fillPct >= NEARLY_FULL_PCT ? 'nearly-full' : 'open';
}

const MATRIX_NOT_PUBLISHED: readonly DestinationUnpublished[] = [
  {
    field: 'Destination net estimates',
    reason:
      'The elevator ranking tool ranks each buyer by net revenue after basis, premium, drying, freight and queue cost, but its result is not projected into the turn context.',
  },
  {
    field: 'Per-buyer receiving capacity',
    reason:
      'The context publishes the shared elevator slots; each buyer has its own receiving band inside the elevator ranking tool.',
  },
  {
    field: 'Buyer distance and terms',
    reason:
      'Haul distances, moisture discounts and grade discounts are computed inside the elevator matrix tool and are not part of the observation.',
  },
];

/**
 * Destination board from the published elevator slice: shared receiving days
 * with capacity, bookings and status. The ranked net matrix is named as not
 * published instead of being reconstructed from market prices.
 */
export function destinationBoard(
  elevator: ElevatorView | undefined,
): DestinationBoardView {
  const notPublished: DestinationUnpublished[] = [...MATRIX_NOT_PUBLISHED];
  if (elevator === undefined) {
    return { rows: [], totalRows: 0, notPublished };
  }
  const capacityUnits = elevator.capacityUnits;
  const bookedUnits = elevator.bookedUnits;
  if (capacityUnits === undefined) {
    notPublished.push({
      field: 'capacityUnits',
      reason: 'the elevator slice publishes no pooled capacity',
    });
  }
  if (bookedUnits === undefined) {
    notPublished.push({
      field: 'bookedUnits',
      reason: 'the elevator slice publishes no pooled booking count',
    });
  }
  // The pooled summary counts NPC bookings only; the farm's own reservations
  // are per slot, so they are subtracted here to keep the free figure honest.
  const farmReservedUnits = elevator.slots.reduce(
    (total, slot) => total + (slot.farmBookedUnits ?? 0),
    0,
  );
  const committedUnits =
    bookedUnits === undefined ? undefined : bookedUnits + farmReservedUnits;
  const availableUnits =
    capacityUnits === undefined || committedUnits === undefined
      ? undefined
      : Math.max(0, capacityUnits - committedUnits);
  const fillPct =
    capacityUnits === undefined ||
    capacityUnits <= 0 ||
    committedUnits === undefined
      ? undefined
      : Math.round((committedUnits / capacityUnits) * 100);
  const slots = elevator.slots.map((slot): DestinationSlotRow => {
    const farmBookedUnits = slot.farmBookedUnits ?? 0;
    const available =
      slot.availableUnits ??
      Math.max(0, slot.capacityUnits - slot.bookedUnits - farmBookedUnits);
    const rowFill =
      slot.capacityUnits > 0
        ? Math.round(
            ((slot.capacityUnits - available) / slot.capacityUnits) * 100,
          )
        : 0;
    const status = destinationStatus(available, rowFill);
    return {
      slotId: slot.slotId,
      elevatorId: slot.elevatorId,
      day: slot.day,
      capacityUnits: slot.capacityUnits,
      bookedUnits: slot.bookedUnits,
      farmBookedUnits,
      availableUnits: available,
      fillPct: rowFill,
      status,
      statusLabel: STATUS_LABEL[status],
      ...(slot.owners === undefined || slot.owners.length === 0
        ? {}
        : {
            owners: slot.owners.map((owner) => ({
              ownerId: owner.ownerId,
              bookedUnits: owner.bookedUnits,
            })),
          }),
    };
  });
  const allRows = sortBy(slots, (left) => left.day);
  const rows = allRows.slice(0, 7);
  return {
    ...(capacityUnits === undefined ? {} : { capacityUnits }),
    ...(bookedUnits === undefined ? {} : { bookedUnits }),
    ...(availableUnits === undefined ? {} : { availableUnits }),
    ...(fillPct === undefined ? {} : { fillPct }),
    ...(capacityUnits === undefined || committedUnits === undefined
      ? {}
      : {
          capacityWords: `${committedUnits.toLocaleString()} of ${capacityUnits.toLocaleString()} bu committed - ${(availableUnits ?? 0).toLocaleString()} bu free in the slot window`,
        }),
    ...(elevator.queueDays === undefined
      ? {}
      : { queueDays: elevator.queueDays }),
    ...(elevator.handlingCentsPerBu === undefined
      ? {}
      : { handlingCentsPerBu: elevator.handlingCentsPerBu }),
    ...(elevator.freightCentsPerKm === undefined
      ? {}
      : { freightCentsPerKm: elevator.freightCentsPerKm }),
    ...(elevator.queueCostCentsPerHour === undefined
      ? {}
      : { queueCostCentsPerHour: elevator.queueCostCentsPerHour }),
    rows,
    totalRows: allRows.length,
    notPublished,
  };
}
