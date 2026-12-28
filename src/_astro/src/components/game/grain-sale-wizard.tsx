import { useReducer, useState } from 'react';
import { ChoreWizard } from '@/components/common/chore-wizard';
import { SettlementTicket } from '@/components/common/game-flows';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { SaleableLotView } from '@/game/desk-views';
import {
  estimateSale,
  type GrainMoistureGate,
  grainSaleGate,
} from '@/game/sale-estimate';
import type { GameActionView } from '@/game/types';
import { initialWizard, wizardReducer } from '@/game/wizard';
import { money, titleCase } from '@/lib/format';
import { SaleGateBanner } from './sale-gate-banner';

// @lat: [[web-client#Web client#Components#Grain sale wizard]]
const CHANNEL = /^sell_(spot|direct|product)$/;

/** Names the sale family so a flower or livestock lot is never "Sell grain". */
function saleFamily(lot: SaleableLotView | undefined): string {
  if (lot === undefined) return 'grain';
  const crop = lot.cropId.toLowerCase();
  if (
    /flower|bouquet|tulip|rose|dahlia|lily/.test(crop) ||
    /bunch|stem/.test(lot.unit)
  ) {
    return 'flowers';
  }
  // Crop identity decides before the unit does: a pound of dry beans or a
  // hundredweight of potatoes is still a crop, not livestock.
  if (
    /cattle|pig|hog|sheep|herd|milk|egg|wool|honey|chicken|goat|livestock/.test(
      crop,
    )
  ) {
    return 'livestock';
  }
  if (lot.unit === 'bu') return 'grain';
  if (lot.cropId.length > 0) return lot.cropId.replace(/_/g, ' ');
  if (/head|kg|lb|cwt|dozen|gallon|litre|liter|hundredweight/.test(lot.unit)) {
    return 'livestock';
  }
  return 'grain';
}

export function GrainSaleWizard({
  lots,
  actions,
  counterparties = [],
  moistureGates,
  onOpenAction,
  onClose,
}: {
  lots: readonly SaleableLotView[];
  actions: readonly GameActionView[];
  moistureGates?: ReadonlyMap<string, GrainMoistureGate>;
  counterparties?: readonly {
    readonly counterpartyId: string;
    readonly band: string;
    readonly score: number;
    readonly priceMultiplier: number;
  }[];
  onOpenAction: (id: string, prefill?: Record<string, unknown>) => void;
  onClose: () => void;
}) {
  const [state, dispatch] = useReducer(wizardReducer, initialWizard(2));
  const [lotId, setLotId] = useState<string | undefined>(lots[0]?.lotId);
  const [actionId, setActionId] = useState<string | undefined>();
  const [counterpartyId, setCounterpartyId] = useState<string | undefined>();
  const [quantityText, setQuantityText] = useState<string | undefined>();
  const lot = lots.find((entry) => entry.lotId === lotId);
  const selectedCounterparty = counterparties.find(
    (entry) => entry.counterpartyId === counterpartyId,
  );
  const allChannels = actions.filter((entry) => CHANNEL.test(entry.toolName));
  const channels = allChannels.filter((entry) => entry.available);
  const action = channels.find((entry) => entry.id === actionId) ?? channels[0];
  const quantity = (() => {
    if (lot === undefined) return undefined;
    if (quantityText === undefined) return lot.quantity;
    const parsed = Number(quantityText);
    if (!Number.isFinite(parsed) || parsed <= 0 || parsed > lot.quantity) {
      return undefined;
    }
    return Math.round(parsed * 100) / 100;
  })();
  const estimate =
    lot === undefined
      ? undefined
      : estimateSale(lot, quantity, selectedCounterparty?.priceMultiplier);
  const remainder =
    lot === undefined || quantity === undefined
      ? undefined
      : Math.round((lot.quantity - quantity) * 100) / 100;
  const quantityValid = lot === undefined || quantity !== undefined;

  const confirm = (): void => {
    if (lot === undefined || action === undefined || quantity === undefined) {
      return;
    }
    const prefill: Record<string, unknown> = {};
    const pick = (pattern: RegExp, value: unknown): void => {
      const key = action.propertyKeys.find((entry) => pattern.test(entry));
      if (key !== undefined) prefill[key] = value;
    };
    pick(/^(lot_id|lotId|inventory_lot_id)$/, lot.lotId);
    pick(/^(crop|crop_id|cropId)$/, lot.cropId);
    pick(/^(quantity|qty|quantity_units)$/, quantity);
    onOpenAction(action.id, prefill);
    onClose();
  };

  return (
    <ChoreWizard
      title={`Sell ${saleFamily(lot)}`}
      steps={[
        { id: 'lot', label: 'Lot' },
        { id: 'channel', label: 'Channel' },
      ]}
      activeStep={state.step}
      stage={state.stage}
      onNext={() => dispatch('next')}
      onBack={() => dispatch('back')}
      onConfirm={confirm}
      onClose={onClose}
      canNext={
        state.step === 0
          ? lot !== undefined && quantityValid
          : action !== undefined
      }
      confirmLabel="Open sale form"
      closeLabel="Close"
      preview={
        estimate === undefined ? (
          <p className="text-sm text-muted-foreground">Pick a lot first.</p>
        ) : (
          <div className="space-y-2">
            <p className="rounded border border-dashed p-1.5 text-[11px] text-muted-foreground">
              Harvest is not money: this ticket is the net a sale would pay
              after basis, grade and fees, not cash already earned.
            </p>
            <SettlementTicket
              subtitle={`${titleCase(lot?.cropId ?? '')} · ${quantity ?? lot?.quantity ?? ''} ${lot?.unit ?? ''} via ${action?.label ?? 'sale'}`}
              rows={estimate.rows}
              netCents={estimate.netCents}
            />
            <table className="w-full text-[11px]">
              <caption className="pb-1 text-left text-[10px] uppercase tracking-wide text-muted-foreground">
                Price ladder
              </caption>
              <thead>
                <tr className="text-left text-muted-foreground">
                  {estimate.ladder.map((row) => (
                    <th
                      key={row.label}
                      scope="col"
                      className="pr-2 font-medium"
                    >
                      {row.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr className="tabular-nums">
                  {estimate.ladder.map((row) => (
                    <td key={row.label} className="pr-2">
                      {row.value}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
            <p className="text-[11px] text-muted-foreground">
              Estimate only: final grade, dockage and fees settle on the
              {saleFamily(lot) === 'grain' ? ' elevator ticket' : ' settlement ticket'}.
            </p>
            {lot === undefined ? null : (
              <SaleGateBanner
                gate={grainSaleGate(lot, moistureGates?.get(lot.cropId))}
                actions={actions}
                onOpenAction={onOpenAction}
                title={`Sale gate · ${lot.lotId}`}
              />
            )}
          </div>
        )
      }
    >
      {state.step === 0 ? (
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">
            Pick the lot to sell. Quality and the engine quote come from the
            market projection.
          </p>
          {lots.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Nothing to sell yet. Harvest, milk or finish an animal, and the
              lot will appear here.
            </p>
          ) : (
            <ul className="space-y-0.5">
              {lots.map((entry) => (
                <li key={entry.lotId}>
                  <button
                    type="button"
                    aria-pressed={entry.lotId === lotId}
                    onClick={() => {
                      setLotId(entry.lotId);
                      setQuantityText(undefined);
                    }}
                    className="flex w-full flex-wrap items-baseline gap-2 rounded px-2 py-1 text-left text-xs hover:bg-muted aria-pressed:bg-muted"
                  >
                    <span>{titleCase(entry.cropId)}</span>
                    <span className="font-mono text-[10px] text-muted-foreground">
                      {entry.lotId}
                    </span>
                    <span className="tabular-nums">
                      {entry.quantity} {entry.unit}
                    </span>
                    <span className="text-muted-foreground">
                      {entry.grade ?? 'ungraded'}
                    </span>
                    {entry.pledged === true && entry.lienReleased !== true ? (
                      <Badge variant="destructive">
                        lien held
                        {entry.lienTool === undefined
                          ? ''
                          : ` · ${titleCase(entry.lienTool.replaceAll('_', ' '))}`}
                      </Badge>
                    ) : entry.lienReleased === true ? (
                      <Badge variant="secondary">lien released</Badge>
                    ) : null}
                    <span className="ml-auto tabular-nums">
                      {money(entry.netQuoteCentsPerUnit)}/{entry.unit}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {lot === undefined ? null : (
            <div className="space-y-1 pt-1">
              <label className="block text-[10px] uppercase tracking-wide text-muted-foreground">
                Quantity ({lot.unit})
                <input
                  type="number"
                  min={0}
                  max={lot.quantity}
                  step="any"
                  aria-label={`Quantity to sell in ${lot.unit}`}
                  className="mt-0.5 w-full rounded border bg-background px-2 py-1 text-xs normal-case tracking-normal"
                  value={quantityText ?? String(lot.quantity)}
                  onChange={(event) => setQuantityText(event.target.value)}
                />
              </label>
              {quantity === undefined ? (
                <p className="text-[11px] text-destructive">
                  Enter a quantity above 0 and no more than {lot.quantity}{' '}
                  {lot.unit}.
                </p>
              ) : remainder === undefined || remainder <= 0 ? null : (
                <p className="text-[11px] text-muted-foreground">
                  Leaves {remainder} {lot.unit} in storage.
                </p>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">
            Pick a sale channel. The next screen is an estimate; the engine
            ticket settles after delivery.
          </p>
          <p className="text-[11px] text-muted-foreground">
            The engine prices the lot from its quality and standing. A price
            field you type is ignored.
          </p>
          {allChannels.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No sale channel is available right now.
            </p>
          ) : (
            <div className="flex flex-wrap gap-1">
              {allChannels.map((channel) => (
                <Button
                  key={channel.id}
                  size="sm"
                  variant={channel.id === action?.id ? 'default' : 'outline'}
                  aria-pressed={channel.id === action?.id}
                  disabled={!channel.available}
                  title={
                    channel.available
                      ? undefined
                      : (channel.reason ?? 'Unavailable this phase')
                  }
                  onClick={() => setActionId(channel.id)}
                >
                  {channel.label}
                  {channel.available ? '' : ' · unavailable'}
                </Button>
              ))}
            </div>
          )}
          {channels.length === 0 && allChannels.length > 0 ? (
            <p className="text-[11px] text-muted-foreground">
              Every channel is closed right now
              {allChannels[0]?.reason === undefined
                ? '.'
                : `: ${allChannels[0].reason}`}
            </p>
          ) : null}
          {counterparties.length === 0 ? null : (
            <div className="text-xs">
              <p className="mb-1 text-[10px] uppercase text-muted-foreground">
                Counterparties
              </p>
              <ul className="flex flex-wrap gap-1">
                {counterparties.map((entry) => (
                  <li key={entry.counterpartyId}>
                    <button
                      type="button"
                      title={entry.counterpartyId}
                      aria-pressed={entry.counterpartyId === counterpartyId}
                      onClick={() =>
                        setCounterpartyId(
                          entry.counterpartyId === counterpartyId
                            ? undefined
                            : entry.counterpartyId,
                        )
                      }
                      className="rounded border px-1.5 py-0.5 text-[11px] hover:bg-muted aria-pressed:bg-muted"
                    >
                      {titleCase(entry.counterpartyId.replaceAll('_', ' '))}{' '}
                      {entry.band} · {entry.score} · ×
                      {Math.round(entry.priceMultiplier * 100) / 100}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </ChoreWizard>
  );
}
