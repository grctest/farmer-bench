import { useReducer, useState } from 'react';
import { ActionWizard, SettlementTicket } from '@/components/common/game-flows';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { SaleableLotView } from '@/game/desk-views';
import { estimateSale } from '@/game/sale-estimate';
import type { GameActionView } from '@/game/types';
import { initialWizard, wizardReducer } from '@/game/wizard';
import { money } from '@/lib/format';

const CHANNEL = /^sell_(spot|direct|product)$/;

export function GrainSaleWizard({
  lots,
  actions,
  counterparties = [],
  onOpenAction,
  onClose,
}: {
  lots: readonly SaleableLotView[];
  actions: readonly GameActionView[];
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
  const lot = lots.find((entry) => entry.lotId === lotId);
  const channels = actions.filter(
    (entry) => CHANNEL.test(entry.toolName) && entry.available,
  );
  const action = channels.find((entry) => entry.id === actionId) ?? channels[0];
  const estimate = lot === undefined ? undefined : estimateSale(lot);

  const confirm = (): void => {
    if (lot === undefined || action === undefined) return;
    const prefill: Record<string, unknown> = {};
    const pick = (pattern: RegExp, value: unknown): void => {
      const key = action.propertyKeys.find((entry) => pattern.test(entry));
      if (key !== undefined) prefill[key] = value;
    };
    pick(/^(lot_id|lotId|inventory_lot_id)$/, lot.lotId);
    pick(/^(crop|crop_id|cropId)$/, lot.cropId);
    pick(/^(quantity|qty|quantity_units)$/, lot.quantity);
    onOpenAction(action.id, prefill);
    onClose();
  };

  return (
    <ActionWizard
      title="Sell grain"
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
      canNext={state.step === 0 ? lot !== undefined : action !== undefined}
      confirmLabel="Open sale form"
      closeLabel="Close"
      preview={
        estimate === undefined ? (
          <p className="text-sm text-muted-foreground">Pick a lot first.</p>
        ) : (
          <div className="space-y-2">
            <SettlementTicket
              subtitle={`${lot?.lotId ?? ''} via ${action?.label ?? 'sale'}`}
              rows={estimate.rows}
              netCents={estimate.netCents}
            />
            <p className="text-[11px] text-muted-foreground">
              Estimate only: final grade, dockage and fees settle on the
              elevator ticket.
            </p>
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
              No saleable lots in storage.
            </p>
          ) : (
            <ul className="space-y-0.5">
              {lots.map((entry) => (
                <li key={entry.lotId}>
                  <button
                    type="button"
                    aria-pressed={entry.lotId === lotId}
                    onClick={() => setLotId(entry.lotId)}
                    className="flex w-full flex-wrap items-baseline gap-2 rounded px-2 py-1 text-left text-xs hover:bg-muted aria-pressed:bg-muted"
                  >
                    <span className="font-mono">{entry.lotId}</span>
                    <span>{entry.cropId}</span>
                    <span className="tabular-nums">
                      {entry.quantity} {entry.unit}
                    </span>
                    <span className="text-muted-foreground">
                      {entry.grade ?? 'ungraded'}
                    </span>
                    <span className="ml-auto tabular-nums">
                      {money(entry.netQuoteCentsPerUnit)}/{entry.unit}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">
            Pick a sale channel. The next screen is an estimate; the engine
            ticket settles after delivery.
          </p>
          {channels.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No sale channel is available right now.
            </p>
          ) : (
            <div className="flex flex-wrap gap-1">
              {channels.map((channel) => (
                <Button
                  key={channel.id}
                  size="sm"
                  variant={channel.id === action?.id ? 'default' : 'outline'}
                  aria-pressed={channel.id === action?.id}
                  onClick={() => setActionId(channel.id)}
                >
                  {channel.label}
                </Button>
              ))}
            </div>
          )}
          {counterparties.length === 0 ? null : (
            <div className="text-xs">
              <p className="mb-1 text-[10px] uppercase text-muted-foreground">
                Counterparties
              </p>
              <ul className="flex flex-wrap gap-1">
                {counterparties.map((entry) => (
                  <li key={entry.counterpartyId}>
                    <Badge variant="outline" className="gap-1 font-normal">
                      <span className="font-mono">{entry.counterpartyId}</span>
                      {entry.band} · {entry.score} · ×
                      {Math.round(entry.priceMultiplier * 100) / 100}
                    </Badge>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </ActionWizard>
  );
}
