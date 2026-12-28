import { useReducer, useState } from 'react';
import type { TurnContext } from '@/api/types.ts';
import { ChoreWizard } from '@/components/common/chore-wizard';
import { PreviewPanel } from '@/components/common/game-flows';
import { Input } from '@/components/ui/input';
import { valueAddedDesk } from '@/game/desk-views';
import { asRecord } from '@/game/format';
import {
  batchPreview,
  compareStrip,
  lineAccepts,
  processingInputs,
} from '@/game/processing-plan';
import type { GameActionView } from '@/game/types';
import { initialWizard, wizardReducer } from '@/game/wizard';
import { money } from '@/lib/format';

// @lat: [[web-client#Web client#Components#Processing batch wizard]]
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
  const lines = valueAddedDesk(context)?.lines ?? [];
  const hasLines = lines.length > 0;
  const allLots = processingInputs(context.records);
  const firstLine = lines[0];
  const firstLots =
    firstLine === undefined
      ? allLots
      : allLots.filter((entry) => lineAccepts(firstLine, entry.productId));
  const firstLot = firstLots[0];
  const firstMax =
    firstLot?.unit === 'kg' && firstLine !== undefined
      ? firstLot.quantity === undefined
        ? firstLine.remainingKg
        : Math.min(firstLot.quantity, firstLine.remainingKg)
      : firstLot?.quantity;
  const [state, dispatch] = useReducer(
    wizardReducer,
    initialWizard(hasLines ? 4 : 3),
  );
  const [lineId, setLineId] = useState<string | undefined>(firstLine?.id);
  const [lotId, setLotId] = useState<string | undefined>(firstLot?.id);
  const [quantityText, setQuantityText] = useState(
    firstMax === undefined ? '' : String(firstMax),
  );
  const line = lines.find((entry) => entry.id === lineId) ?? firstLine;
  const lots =
    line === undefined
      ? allLots
      : allLots.filter((entry) => lineAccepts(line, entry.productId));
  const lot = lots.find((entry) => entry.id === lotId) ?? lots[0];
  const record = context.records.find((entry) => entry.id === lot?.id);
  const fields = asRecord(record?.fields);
  const action =
    actions.find((entry) => entry.toolName === 'process_value_added_batch') ??
    [...actions]
      .filter((entry) =>
        PROCESS_ACTION.test(`${entry.toolName} ${entry.label}`),
      )
      .sort(
        (left, right) => Number(right.available) - Number(left.available),
      )[0];
  const lotIsKg = lot?.unit === 'kg';
  const lotKg = lotIsKg ? lot?.quantity : undefined;
  const maxQuantity =
    lot === undefined
      ? undefined
      : lotIsKg && line !== undefined
        ? lot.quantity === undefined
          ? line.remainingKg
          : Math.min(lot.quantity, line.remainingKg)
        : lot.quantity;
  const quantity = Number(quantityText);
  const quantityValid =
    quantityText.trim() !== '' &&
    Number.isFinite(quantity) &&
    quantity >= 1 &&
    (maxQuantity === undefined || quantity <= maxQuantity);
  const preview = batchPreview({
    lotKg: lotIsKg ? quantity : undefined,
    lotProductId: lot?.productId,
    ...(lot?.quantity === undefined ? {} : { lotQuantity: quantity }),
    ...(lot?.unit === undefined ? {} : { lotUnit: lot.unit }),
    line,
  });
  const compare = compareStrip(
    lotIsKg ? quantity : undefined,
    lot?.productId,
    lines,
  );
  const saleableLot = context.desks?.sales?.saleableLots?.find(
    (entry) => entry.lotId === lot?.id,
  );
  const sellRaw = (() => {
    const quote = saleableLot?.netQuoteCentsPerUnit;
    const lotQuantity = lot?.quantity;
    if (quote === undefined || lotQuantity === undefined) return undefined;
    return {
      quoteCentsPerUnit: quote,
      totalCents: Math.round(lotQuantity * quote),
      unit: saleableLot?.unit ?? lot?.unit,
    };
  })();
  const canNext =
    state.step === 0
      ? true
      : state.step === 1
        ? lot !== undefined
        : state.step === 2
          ? quantityValid
          : true;

  const selectLine = (id: string): void => {
    setLineId(id);
    const nextLine = lines.find((entry) => entry.id === id);
    const nextLot = allLots.find((entry) =>
      lineAccepts(
        nextLine ?? { inputProductId: '', inputAliases: [] },
        entry.productId,
      ),
    );
    const nextMax =
      nextLot?.unit === 'kg' && nextLine !== undefined
        ? nextLot.quantity === undefined
          ? nextLine.remainingKg
          : Math.min(nextLot.quantity, nextLine.remainingKg)
        : nextLot?.quantity;
    setLotId(nextLot?.id);
    setQuantityText(nextMax === undefined ? '' : String(nextMax));
  };

  const selectLot = (id: string): void => {
    setLotId(id);
    const next = lots.find((entry) => entry.id === id);
    const nextMax =
      next?.unit === 'kg' && line !== undefined
        ? Math.min(next.quantity ?? 0, line.remainingKg)
        : next?.quantity;
    setQuantityText(nextMax === undefined ? '' : String(nextMax));
  };

  const confirm = (): void => {
    if (action === undefined || lot === undefined || !quantityValid) return;
    const prefill: Record<string, unknown> = {};
    const pick = (pattern: RegExp, value: unknown): void => {
      const key = action.propertyKeys.find((entry) => pattern.test(entry));
      if (key !== undefined) prefill[key] = value;
    };
    if (line !== undefined) pick(/^line(_id|Id)?$/, line.id);
    pick(/lot|input|product/i, lot.id);
    // process_value_added_batch has no quantity argument: it consumes the lot
    // up to remaining capacity. Prefilling one would promise a control the
    // engine ignores.
    if (action.toolName !== 'process_value_added_batch') {
      pick(/quantity|qty/i, quantity);
    }
    onOpenAction(action.id, prefill);
    onClose();
  };

  const lineStep = (
    <div className="space-y-1">
      <p className="text-xs text-muted-foreground">
        Pick the line that will run the batch.
      </p>
      {hasLines ? (
        <ul className="space-y-0.5">
          {lines.map((entry) => (
            <li key={entry.id}>
              <button
                type="button"
                aria-pressed={entry.id === line?.id}
                onClick={() => selectLine(entry.id)}
                className="flex w-full flex-wrap items-baseline gap-2 rounded px-2 py-1 text-left text-xs hover:bg-muted aria-pressed:bg-muted"
              >
                <span className="font-medium">{entry.label}</span>
                <span className="text-muted-foreground">{entry.kind}</span>
                <span className="ml-auto tabular-nums">
                  {entry.remainingKg} kg left today
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">
          No processing lines are built yet - the batch will use the first
          available processing action.
        </p>
      )}
    </div>
  );

  const lotStep = (
    <div className="space-y-1">
      <p className="text-xs text-muted-foreground">
        {line === undefined
          ? 'Pick the lot, batch or product to process.'
          : `Lots ${line.label} accepts.`}
      </p>
      {lots.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {line === undefined
            ? 'No raw lots available - harvest or buy first.'
            : `No raw lot matches ${line.label} - harvest or buy ${line.inputProductId} first.`}
        </p>
      ) : (
        <ul className="space-y-0.5">
          {lots.map((entry) => (
            <li key={entry.id}>
              <button
                type="button"
                aria-pressed={entry.id === lot?.id}
                onClick={() => selectLot(entry.id)}
                className="flex w-full flex-wrap items-baseline gap-2 rounded px-2 py-1 text-left text-xs hover:bg-muted aria-pressed:bg-muted"
              >
                <span className="font-mono">{entry.id}</span>
                <span>{entry.productId ?? 'product'}</span>
                {entry.grade === undefined ? null : (
                  <span className="text-muted-foreground">{entry.grade}</span>
                )}
                {entry.quantity === undefined ? null : (
                  <span className="tabular-nums">
                    {entry.quantity} {entry.unit ?? ''}
                  </span>
                )}
                {entry.daysHeld === undefined ? null : (
                  <span className="text-muted-foreground">
                    held {entry.daysHeld} d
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
  );

  const previewPanel = (
    <PreviewPanel
      state="estimate"
      lines={[
        ...(line === undefined
          ? []
          : [
              {
                label: 'Line',
                value: `${line.label} · ${line.remainingKg} / ${line.capacityKgPerDay} kg left today`,
              },
            ]),
        ...preview.lines.map((entry) => ({
          label: entry.label,
          value: entry.value,
          ...(entry.tone === undefined ? {} : { tone: entry.tone }),
        })),
        ...(compare.length <= 1
          ? []
          : [
              {
                label: 'Which earns more?',
                value: compare
                  .map(
                    (row) =>
                      `${row.label} ${money(row.grossCents)} (${row.shelfLifeDays} d)`,
                  )
                  .join(' vs '),
                tone: 'muted' as const,
              },
            ]),
        sellRaw === undefined
          ? {
              label: 'Sell raw instead',
              value: 'market quote not published for this lot',
              tone: 'muted' as const,
            }
          : {
              label: 'Sell raw instead',
              value: `${money(sellRaw.totalCents)} at ${money(sellRaw.quoteCentsPerUnit)}/${sellRaw.unit ?? 'unit'}`,
              tone: 'muted' as const,
            },
      ]}
      note="The processing form opens with this line and lot. The engine settles yield, grade and value when the batch runs."
      footer={
        preview.warnings.length === 0 ? null : (
          <div className="space-y-1 text-[11px]">
            {preview.warnings.map((warning) => (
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
    <ChoreWizard
      roundsLeft={context.session.roundsLeft}
      title="Processing batch"
      steps={
        hasLines
          ? [
              { id: 'line', label: 'Line' },
              { id: 'input', label: 'Input' },
              { id: 'quantity', label: 'Quantity' },
              { id: 'review', label: 'Review' },
            ]
          : [
              { id: 'input', label: 'Input' },
              { id: 'quantity', label: 'Quantity' },
              { id: 'review', label: 'Review' },
            ]
      }
      activeStep={state.step}
      stage={state.stage}
      onNext={() => dispatch('next')}
      onBack={() => dispatch('back')}
      {...(action === undefined ? {} : { onConfirm: confirm })}
      onClose={onClose}
      canNext={canNext}
      nextLabel={state.step === (hasLines ? 3 : 2) ? 'Preview' : 'Next'}
      confirmLabel="Open processing form"
      closeLabel="Close"
      preview={previewPanel}
    >
      {state.step === (hasLines ? 0 : -1) ? lineStep : null}
      {state.step === (hasLines ? 1 : 0) ? lotStep : null}
      {state.step === (hasLines ? 2 : 1) ? (
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">
            How much of {lot?.id ?? 'the lot'} goes into the batch?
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
          {line === undefined ? null : (
            <p className="text-[11px] text-muted-foreground">
              {line.remainingKg} kg left today on {line.label}
              {lotIsKg
                ? ' - the amount is capped at the remaining capacity.'
                : ` - ${lot?.unit ?? 'lot'} lots are converted to kg by the engine and capped at the remaining capacity.`}
            </p>
          )}
          {quantityValid ? null : (
            <p className="text-[11px] text-destructive">
              Enter a quantity between 1 and {maxQuantity ?? 'the lot quantity'}
              .
            </p>
          )}
        </div>
      ) : null}
      {state.step === (hasLines ? 3 : 2) ? (
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">
            Review the batch before opening the processing form.
          </p>
          {previewPanel}
        </div>
      ) : null}
    </ChoreWizard>
  );
}
