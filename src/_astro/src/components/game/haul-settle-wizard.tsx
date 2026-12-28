import { useReducer, useState } from 'react';
import type { TurnContext } from '@/api/types.ts';
import { ChoreWizard } from '@/components/common/chore-wizard';
import { SettlementTicket } from '@/components/common/game-flows';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { salesDesk } from '@/game/desk-views';
import { DELIVERY_ACTION, deliveryStage, haulEstimate } from '@/game/haul-plan';
import { deliveryBookings } from '@/game/integrity-plan';
import { mixingWarning } from '@/game/lot-quality';
import type { GameActionView } from '@/game/types';
import { initialWizard, wizardReducer } from '@/game/wizard';
import { money, titleCase } from '@/lib/format';
import { DestinationBoard } from './destination-board';

// @lat: [[web-client#Web client#Components#Haul and settle wizard]]
export function HaulSettleWizard({
  context,
  actions,
  onOpenAction,
  onClose,
}: {
  context: TurnContext;
  actions: readonly GameActionView[];
  onOpenAction: (
    id: string,
    prefill?: Record<string, unknown>,
    targetId?: string,
  ) => void;
  onClose: () => void;
}) {
  const [state, dispatch] = useReducer(wizardReducer, initialWizard(2));
  const sales = salesDesk(context);
  const lots = sales?.saleableLots ?? [];
  const bookings = deliveryBookings(context.records);
  const [lotId, setLotId] = useState<string | undefined>(lots[0]?.lotId);
  const [bookingId, setBookingId] = useState<string | undefined>();
  const [quantityText, setQuantityText] = useState('');
  const lot = lots.find((entry) => entry.lotId === lotId) ?? lots[0];
  const booking = bookings.find((entry) => entry.id === bookingId);
  const stage = deliveryStage(booking?.status);
  const elevator = sales?.elevator;
  const receiverFreeUnits =
    elevator?.capacityUnits === undefined
      ? undefined
      : Math.max(0, elevator.capacityUnits - (elevator.bookedUnits ?? 0));
  const quantityCap =
    lot === undefined
      ? undefined
      : receiverFreeUnits === undefined
        ? lot.quantity
        : Math.min(lot.quantity, receiverFreeUnits);
  const rawQuantity =
    quantityText === ''
      ? (lot?.quantity ?? 0)
      : Math.max(0, Number(quantityText) || 0);
  const quantity =
    lot === undefined
      ? Math.floor(rawQuantity)
      : Math.min(quantityCap ?? lot.quantity, Math.floor(rawQuantity));
  const estimate =
    lot === undefined
      ? undefined
      : haulEstimate({
          lot,
          quantity,
          ...(elevator?.handlingCentsPerBu === undefined
            ? {}
            : { handlingCentsPerBu: elevator.handlingCentsPerBu }),
        });
  const mixing = lot === undefined ? undefined : mixingWarning(lot);
  const quantityValid =
    lot !== undefined && quantity > 0 && quantity <= lot.quantity;
  const bookingStatusUnknown = booking !== undefined && stage === 'unknown';
  const nextActionId =
    booking === undefined
      ? DELIVERY_ACTION.schedule
      : stage === 'done'
        ? DELIVERY_ACTION.settle
        : stage === 'unknown'
          ? undefined
          : DELIVERY_ACTION[stage];
  const action =
    nextActionId === undefined
      ? undefined
      : actions.find((entry) => entry.id === nextActionId);
  const canNext =
    state.step === 0
      ? lot !== undefined
      : action !== undefined && quantityValid;
  const rankAction = actions.find(
    (entry) => entry.toolName === 'get_elevator_matrix',
  );
  const rankLotKey = rankAction?.propertyKeys.find((entry) =>
    /^(lot_id|lotId|inventory_lot_id)$/.test(entry),
  );
  const rank = (rankLotId?: string): void => {
    if (rankAction === undefined) return;
    onOpenAction(
      rankAction.id,
      rankLotId === undefined || rankLotKey === undefined
        ? {}
        : { [rankLotKey]: rankLotId },
    );
  };

  const confirm = (): void => {
    if (action === undefined || lot === undefined) return;
    const prefill: Record<string, unknown> = {};
    const pick = (pattern: RegExp, value: unknown): void => {
      const key = action.propertyKeys.find((entry) => pattern.test(entry));
      if (key !== undefined) prefill[key] = value;
    };
    pick(/^(lot_id|lotId|inventory_lot_id)$/, lot.lotId);
    pick(/^(product_id|productId|product|crop|crop_id|cropId)$/, lot.cropId);
    pick(/^(quantity|qty|bushels|units)$/, quantity);
    pick(/^(day|delivery_day|deliveryDay)$/, booking?.dueDay);
    pick(/^(ticket_id|ticketId)$/, booking?.id);
    onOpenAction(action.id, prefill);
    dispatch('confirm');
  };

  return (
    <ChoreWizard
      roundsLeft={context.session.roundsLeft}
      title="Haul & settle"
      steps={[
        { id: 'lot', label: 'Lot' },
        { id: 'delivery', label: 'Delivery' },
      ]}
      activeStep={state.step}
      stage={state.stage}
      onNext={() => dispatch('next')}
      onBack={() => dispatch('back')}
      onConfirm={confirm}
      onClose={onClose}
      canNext={canNext}
      confirmLabel={action === undefined ? 'Open form' : action.label}
      closeLabel="Close"
      receipt={
        <div className="space-y-1 text-xs">
          <p className="font-medium">Haul form opened</p>
          <p className="text-muted-foreground">
            {lot === undefined
              ? 'No lot selected'
              : `${lot.cropId} · ${quantity ?? lot.quantity} ${lot.unit}`}
            {booking === undefined
              ? ''
              : ` · booking ${booking.id} on day ${booking.dueDay}`}
          </p>
          {booking === undefined ? null : (
            <p className="flex items-center gap-1 text-muted-foreground">
              <span aria-hidden="true">✓</span> Booking reference: {booking.id}
              {booking.dueDay === undefined
                ? ''
                : ` · day ${booking.dueDay}`}
            </p>
          )}
          {booking === undefined ? null : (() => {
            const deliveryStageValue = deliveryStage(booking.status);
            const hauled =
              deliveryStageValue === 'settle' ||
              deliveryStageValue === 'done';
            const settled = deliveryStageValue === 'done';
            return (
              <ul className="space-y-0.5 text-muted-foreground">
                <li>
                  <span aria-hidden="true">✓</span> Booked
                </li>
                <li>
                  <span aria-hidden="true">{hauled ? '✓' : '○'}</span> Hauled
                </li>
                <li>
                  <span aria-hidden="true">{settled ? '✓' : '○'}</span> Settled
                </li>
              </ul>
            );
          })()}
          <p className="text-muted-foreground">
            The engine settles the delivery and any penalty after the ticket is
            posted.
          </p>
          <p className="text-muted-foreground">
            {lot === undefined
              ? ''
              : `Bushels: ${quantity ?? lot.quantity} ${lot.unit}`}
            {estimate === undefined ? '' : ` · net ${money(estimate.netCents)}`}
            {booking?.truckId === undefined
              ? ''
              : ` · truck ${booking.truckId}`}
          </p>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              dispatch('restart');
              setBookingId(undefined);
              setQuantityText('');
            }}
          >
            Post another load
          </Button>
        </div>
      }
      preview={
        <div className="space-y-2">
          {estimate === undefined ? (
            <p className="text-sm text-muted-foreground">Pick a lot first.</p>
          ) : (
            <SettlementTicket
              subtitle={`${
                lot === undefined
                  ? 'no lot'
                  : `${titleCase(lot.cropId)} lot · ${lot.quantity} ${lot.unit}`
              } → ${
                booking === undefined
                  ? 'new delivery'
                  : `booking ${booking.status}${booking.dueDay === undefined ? '' : ` day ${booking.dueDay}`}`
              }`}
              rows={estimate.rows}
              netCents={estimate.netCents}
            />
          )}
          <ul className="space-y-0.5 text-[11px]">
            {estimate?.dryingOffer === undefined ? null : (
              <li className="text-warning">{estimate.dryingOffer}</li>
            )}
            {mixing === undefined ? null : (
              <li className="text-warning">{mixing}</li>
            )}
            {bookingStatusUnknown ? (
              <li className="text-warning">
                Booking status &ldquo;{booking?.status}&rdquo; is not
                recognised; check the booking before settling.
              </li>
            ) : null}
            <li className="text-muted-foreground">
              Next step:{' '}
              {action?.label ??
                'no matching elevator action is available right now'}
              {booking === undefined
                ? ' (Book delivery → Haul → Settle)'
                : ` (${stage})`}
            </li>
            {elevator === undefined ? null : (
              <li className="text-muted-foreground">
                Elevator queue{' '}
                {elevator.queueDays === undefined
                  ? 'not published'
                  : `${elevator.queueDays} days`}{' '}
                ·{' '}
                {elevator.bookedUnits === undefined ||
                elevator.capacityUnits === undefined
                  ? 'bookings not published'
                  : `${elevator.bookedUnits}/${elevator.capacityUnits} units booked`}
              </li>
            )}
          </ul>
        </div>
      }
    >
      {state.step === 0 ? (
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">
            Pick the lot to deliver. Quality comes from the market projection.
          </p>
          {lots.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No saleable lots in storage.
            </p>
          ) : (
            <ul className="space-y-0.5">
              {lots.map((entry) => (
                <li key={entry.lotId}>
                  <button
                    type="button"
                    title={entry.lotId}
                    aria-pressed={entry.lotId === lot?.lotId}
                    onClick={() => setLotId(entry.lotId)}
                    className="flex w-full flex-wrap items-baseline gap-2 rounded px-2 py-1 text-left text-xs hover:bg-muted aria-pressed:bg-muted"
                  >
                    <span className="font-medium">
                      {titleCase(entry.cropId)} lot
                    </span>
                    <span className="tabular-nums">
                      {entry.quantity} {entry.unit}
                    </span>
                    <span className="text-muted-foreground">
                      {entry.grade ?? 'ungraded'} ·{' '}
                      {entry.moisturePct === null
                        ? 'moisture ?'
                        : `${entry.moisturePct}%`}
                    </span>
                    <span className="ml-auto tabular-nums">
                      {money(entry.netQuoteCentsPerUnit)}/{entry.unit}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <DestinationBoard
            context={context}
            maxRows={3}
            {...(lot === undefined ? {} : { lotId: lot.lotId })}
            {...(rankAction === undefined ? {} : { onRank: rank })}
          />
        </div>
      ) : (
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">
            Continue an existing delivery or book a new one. The button opens
            the next link of the chain.
          </p>
          <label className="flex items-center gap-2 text-sm">
            Quantity
            <input
              type="number"
              aria-label="Quantity to deliver"
              min={0}
              max={quantityCap ?? lot?.quantity ?? undefined}
              step={1}
              value={
                quantityText === ''
                  ? (quantityCap ?? lot?.quantity ?? '')
                  : quantityText
              }
              onChange={(event) => setQuantityText(event.target.value)}
              className="w-28 rounded border bg-background px-2 py-1"
            />
            {lot === undefined ? null : (
              <span className="text-muted-foreground">{lot.unit}</span>
            )}
          </label>
          {quantityValid || lot === undefined ? null : (
            <p className="text-xs text-destructive">
              Quantity must be between 1 and {lot.quantity} {lot.unit}.
            </p>
          )}
          {receiverFreeUnits === undefined || lot === undefined ? null : (
            <p className="text-[11px] text-muted-foreground">
              Receiver free capacity: {receiverFreeUnits} {lot.unit}; the
              quantity is capped there.
            </p>
          )}
          {elevator?.queueDays === undefined &&
          elevator?.queueWaitHours === undefined ? null : (
            <div className="rounded border p-2 text-xs">
              <p className="font-medium">Delivery queue</p>
              <p className="text-muted-foreground">
                {elevator?.queueDays === undefined
                  ? ''
                  : `Queue ${elevator.queueDays} day${
                      elevator.queueDays === 1 ? '' : 's'
                    }`}
                {elevator?.queueDays === undefined ||
                elevator?.queueWaitHours === undefined
                  ? ''
                  : ' · '}
                {elevator?.queueWaitHours === undefined
                  ? ''
                  : `ETA ${elevator.queueWaitHours} h`}
              </p>
            </div>
          )}
          {bookings.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No delivery bookings yet; the form will book one.
            </p>
          ) : (
            <ul className="space-y-0.5">
              {bookings.map((entry) => {
                const entryStage = deliveryStage(entry.status);
                return (
                  <li key={entry.id}>
                    <button
                      type="button"
                      title={entry.id}
                      aria-pressed={entry.id === bookingId}
                      onClick={() => setBookingId(entry.id)}
                      className="flex w-full flex-wrap items-baseline gap-2 rounded px-2 py-1 text-left text-xs hover:bg-muted aria-pressed:bg-muted"
                    >
                      <span className="font-medium">Booking</span>
                      <Badge variant="outline">{entry.status}</Badge>
                      {entry.dueDay === undefined ? null : (
                        <span className="text-muted-foreground">
                          day {entry.dueDay}
                        </span>
                      )}
                      {entry.remainingUnits === undefined ? null : (
                        <span className="tabular-nums">
                          {entry.remainingUnits} left
                        </span>
                      )}
                      <span className="ml-auto text-muted-foreground">
                        next: {entryStage}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          <button
            type="button"
            aria-pressed={bookingId === undefined}
            onClick={() => setBookingId(undefined)}
            className="rounded border px-2 py-0.5 text-xs hover:bg-muted aria-pressed:bg-muted"
          >
            Book a new delivery
          </button>
          {action === undefined ? null : (
            <p className="text-[11px] text-muted-foreground">
              Next: {action.label} - {action.description}
            </p>
          )}
          {bookingStatusUnknown ? (
            <p className="text-xs text-warning">
              Booking status &ldquo;{booking?.status}&rdquo; is not recognised;
              check the booking before settling.
            </p>
          ) : null}
        </div>
      )}
    </ChoreWizard>
  );
}
