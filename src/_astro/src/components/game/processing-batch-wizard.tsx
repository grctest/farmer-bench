import { useReducer, useState } from 'react';
import type { TurnContext } from '@/api/types.ts';
import { ActionWizard, PreviewPanel } from '@/components/common/game-flows';
import { Input } from '@/components/ui/input';
import { asRecord } from '@/game/format';
import { processingInputs, processingPlan } from '@/game/processing-plan';
import type { GameActionView } from '@/game/types';
import { initialWizard, wizardReducer } from '@/game/wizard';
import { money } from '@/lib/format';

const PROCESS_ACTION = /process|batch|packag|milk|slaughter|value|postharvest/i;

export function ProcessingBatchWizard({
  context,
  actions,
  onOpenAction,
  onClose,
}: {
  context: TurnContext;
  actions: readonly GameActionView[];
  onOpenAction: (id: string, prefill?: Record<string, unknown>) => void;
  onClose: () => void;
}) {
  const [state, dispatch] = useReducer(wizardReducer, initialWizard(3));
  const lots = processingInputs(context.records);
  const [lotId, setLotId] = useState<string | undefined>(lots[0]?.id);
  const [quantityText, setQuantityText] = useState<string>(
    lots[0]?.quantity === undefined ? '1' : String(lots[0].quantity),
  );
  const lot = lots.find((entry) => entry.id === lotId);
  const record = context.records.find((entry) => entry.id === lotId);
  const fields = asRecord(record?.fields);
  const action = [...actions]
    .filter((entry) => PROCESS_ACTION.test(`${entry.toolName} ${entry.label}`))
    .sort((left, right) => Number(right.available) - Number(left.available))[0];
  const plan = processingPlan({
    lot,
    fields,
    ...(action === undefined ? {} : { action }),
  });
  const maxQuantity = lot?.quantity;
  const quantity = Number(quantityText);
  const quantityValid =
    quantityText.trim() !== '' &&
    Number.isFinite(quantity) &&
    quantity >= 1 &&
    (maxQuantity === undefined || quantity <= maxQuantity);
  const canNext =
    state.step === 0
      ? lot !== undefined
      : state.step === 1
        ? quantityValid
        : true;

  const selectLot = (id: string): void => {
    setLotId(id);
    const next = lots.find((entry) => entry.id === id);
    setQuantityText(next?.quantity === undefined ? '1' : String(next.quantity));
  };

  const confirm = (): void => {
    if (action === undefined || lot === undefined || !quantityValid) return;
    const prefill: Record<string, unknown> = {};
    const pick = (pattern: RegExp, value: unknown): void => {
      const key = action.propertyKeys.find((entry) => pattern.test(entry));
      if (key !== undefined) prefill[key] = value;
    };
    pick(/lot|input|product/i, lot.id);
    pick(/quantity|qty/i, quantity);
    onOpenAction(action.id, prefill);
    onClose();
  };

  const preview = (
    <PreviewPanel
      state="estimate"
      lines={plan.lines.map((line) => ({
        label: line.label,
        value: line.value,
        ...(line.tone === undefined ? {} : { tone: line.tone }),
      }))}
      note="The processing form opens with this lot and quantity. The engine settles yield, grade and value when the batch runs."
      footer={
        plan.warnings.length === 0 ? null : (
          <div className="space-y-1 text-[11px]">
            {plan.warnings.map((warning) => (
              <p key={warning} className="text-destructive">
                {warning}
              </p>
            ))}
          </div>
        )
      }
    />
  );

  return (
    <ActionWizard
      title="Processing batch"
      steps={[
        { id: 'input', label: 'Input' },
        { id: 'quantity', label: 'Quantity' },
        { id: 'review', label: 'Review' },
      ]}
      activeStep={state.step}
      stage={state.stage}
      onNext={() => dispatch('next')}
      onBack={() => dispatch('back')}
      {...(action === undefined ? {} : { onConfirm: confirm })}
      onClose={onClose}
      canNext={canNext}
      nextLabel={state.step === 2 ? 'Preview' : 'Next'}
      confirmLabel="Open processing form"
      closeLabel="Close"
      preview={preview}
    >
      {state.step === 0 ? (
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">
            Pick the lot, batch or product to process.
          </p>
          {lots.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No processing records are available.
            </p>
          ) : (
            <ul className="space-y-0.5">
              {lots.map((entry) => (
                <li key={entry.id}>
                  <button
                    type="button"
                    aria-pressed={entry.id === lotId}
                    onClick={() => selectLot(entry.id)}
                    className="flex w-full flex-wrap items-baseline gap-2 rounded px-2 py-1 text-left text-xs hover:bg-muted aria-pressed:bg-muted"
                  >
                    <span className="font-mono">{entry.id}</span>
                    <span>{entry.productId ?? 'product'}</span>
                    {entry.grade === undefined ? null : (
                      <span className="text-muted-foreground">
                        {entry.grade}
                      </span>
                    )}
                    {entry.quantity === undefined ? null : (
                      <span className="tabular-nums">
                        {entry.quantity} {entry.unit ?? ''}
                      </span>
                    )}
                    <span className="ml-auto tabular-nums">
                      {money(entry.valueCents)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : state.step === 1 ? (
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">
            Pick how much of {lot?.id ?? 'the lot'} goes into the batch.
          </p>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span>Quantity</span>
            <Input
              type="number"
              min={1}
              max={maxQuantity}
              step="any"
              aria-label="Batch quantity"
              className="w-28"
              value={quantityText}
              onChange={(event) => setQuantityText(event.target.value)}
            />
            {lot?.unit === undefined ? null : (
              <span className="text-muted-foreground">{lot.unit}</span>
            )}
            {maxQuantity === undefined ? null : (
              <span className="text-muted-foreground">
                of {maxQuantity} available
              </span>
            )}
          </div>
          {quantityValid ? null : (
            <p className="text-[11px] text-destructive">
              Enter a quantity between 1 and {maxQuantity ?? 'the lot quantity'}
              .
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">
            Review the batch before opening the processing form.
          </p>
          {preview}
        </div>
      )}
    </ActionWizard>
  );
}
