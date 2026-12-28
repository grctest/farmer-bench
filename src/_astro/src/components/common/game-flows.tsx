import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { money } from '@/lib/format';
import {
  type MoneyState,
  Receipt,
  type ReceiptRow,
  type Tone,
} from './game-ui';

// @lat: [[web-client#Web client#Components#Game Flow Widgets]]
const TONE_TEXT: Record<Tone, string> = {
  info: 'text-foreground',
  success: 'text-success',
  warning: 'text-warning',
  danger: 'text-destructive',
  muted: 'text-muted-foreground',
};

const TONE_LABEL: Record<Tone, { readonly text: string; readonly icon: string }> =
  {
    info: { text: 'info', icon: 'ℹ' },
    success: { text: 'pass', icon: '✓' },
    warning: { text: 'warning', icon: '!' },
    danger: { text: 'blocked', icon: '×' },
    muted: { text: 'muted', icon: '·' },
  };

const STATE_LABEL: Record<MoneyState, string> = {
  estimate: 'estimate',
  settled: 'settled',
  range: 'range',
};

const STATE_CHIP: Record<MoneyState, string> = {
  estimate: 'bg-muted text-muted-foreground',
  settled: 'bg-success/15 text-foreground',
  range: 'bg-warning/20 text-foreground',
};

export interface PreviewLine {
  readonly label: string;
  readonly value: ReactNode;
  readonly tone?: Tone;
  readonly state?: MoneyState;
}

export function PreviewPanel({
  title = 'Preview',
  state = 'estimate',
  lines,
  note,
  footer,
  emptyLabel = 'Nothing to preview yet.',
}: {
  title?: string;
  state?: MoneyState;
  lines: readonly PreviewLine[];
  note?: string;
  footer?: ReactNode;
  emptyLabel?: string;
}) {
  const estimated = state === 'estimate';
  return (
    <section
      aria-label={title}
      className={`rounded-lg border p-3 ${
        estimated ? 'border-dashed bg-muted/20' : 'bg-card'
      }`}
    >
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-sm font-semibold">{title}</h3>
        <span
          className={`rounded px-1.5 py-0.5 text-[10px] uppercase tracking-wide ${STATE_CHIP[state]}`}
        >
          {STATE_LABEL[state]}
        </span>
      </header>
      {lines.length === 0 ? (
        <p className="mt-1 text-xs text-muted-foreground">{emptyLabel}</p>
      ) : (
        <dl className="mt-1 space-y-0.5 text-xs">
          {lines.map((line, index) => (
            <div
              key={`${line.label}-${index}`}
              className="flex items-baseline justify-between gap-3"
            >
              <dt className="text-muted-foreground">{line.label}</dt>
              <dd
                className={`text-right tabular-nums ${
                  line.tone === undefined ? '' : TONE_TEXT[line.tone]
                }`}
              >
                {line.value}
                {line.tone === undefined ? null : (
                  <span className="ml-1 inline-flex items-center gap-0.5 text-[10px] uppercase text-muted-foreground">
                    <span aria-hidden="true">{TONE_LABEL[line.tone].icon}</span>
                    {TONE_LABEL[line.tone].text}
                  </span>
                )}
                {line.state === undefined ? null : (
                  <span className="ml-1 text-[10px] uppercase text-muted-foreground">
                    {STATE_LABEL[line.state]}
                  </span>
                )}
              </dd>
            </div>
          ))}
        </dl>
      )}
      {note === undefined ? null : (
        <p className="mt-1 text-[11px] text-muted-foreground">{note}</p>
      )}
      {footer === undefined ? null : <div className="mt-2">{footer}</div>}
    </section>
  );
}

export function SettlementTicket({
  state = 'estimate',
  subtitle,
  rows,
  netCents,
  netLabel = 'Net settlement',
}: {
  state?: MoneyState;
  subtitle?: string;
  rows: readonly ReceiptRow[];
  netCents: number;
  netLabel?: string;
}) {
  return (
    <section aria-label="Settlement ticket">
      <Receipt
        title="Settlement ticket"
        {...(subtitle === undefined ? {} : { subtitle })}
        rows={[
          ...rows,
          { label: netLabel, value: money(netCents), kind: 'total' },
        ]}
        footer={
          <span
            className={`text-[10px] uppercase tracking-wide ${
              state === 'settled' ? 'text-success' : 'text-muted-foreground'
            }`}
          >
            {state === 'settled' ? 'settled' : 'estimate - not a promise'}
          </span>
        }
      />
    </section>
  );
}

export interface MarketQuote {
  readonly productId: string;
  readonly priceCents: number;
  readonly changeCents?: number;
}

export interface MarketHolding {
  readonly quantity: number;
  readonly unit: string;
  readonly valueCents: number;
}

export function MarketBoard({
  prices,
  inventory,
  onSell,
  title = 'Market board',
}: {
  prices: readonly MarketQuote[];
  inventory: ReadonlyMap<string, MarketHolding>;
  onSell?: (productId: string) => void;
  title?: string;
}) {
  return (
    <div>
      <h3 className="mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
        {title}
      </h3>
      {prices.length === 0 ? (
        <p className="text-xs text-muted-foreground">No prices reported yet.</p>
      ) : (
        <ul className="space-y-0.5 text-xs">
          {prices.map((price) => {
            const lot = inventory.get(price.productId);
            return (
              <li
                key={price.productId}
                className="flex flex-wrap items-baseline gap-2"
              >
                <span className="font-mono">{price.productId}</span>
                <span className="tabular-nums">{money(price.priceCents)}</span>
                {price.changeCents === undefined ? null : (
                  <span
                    className={
                      price.changeCents >= 0
                        ? 'text-success'
                        : 'text-destructive'
                    }
                  >
                    {price.changeCents >= 0 ? '+' : ''}
                    {money(price.changeCents)}
                  </span>
                )}
                {lot === undefined ? null : (
                  <span className="text-muted-foreground">
                    {lot.quantity} {lot.unit} · {money(lot.valueCents)}
                  </span>
                )}
                {lot === undefined || onSell === undefined ? null : (
                  <button
                    type="button"
                    className="ml-auto rounded border px-1.5 py-0.5 hover:bg-muted"
                    onClick={() => onSell(price.productId)}
                  >
                    Sell
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export type WizardStage = 'step' | 'preview' | 'receipt';

export interface WizardStep {
  readonly id: string;
  readonly label: string;
}

export function ActionWizard({
  title,
  ariaLabel,
  steps,
  activeStep,
  stage,
  children,
  preview,
  receipt,
  onBack,
  onNext,
  onConfirm,
  onClose,
  canNext = true,
  canConfirm = true,
  busy = false,
  nextLabel = 'Review',
  nextBlockedReason,
  confirmLabel = 'Confirm',
  closeLabel = 'Done',
}: {
  title?: string;
  ariaLabel?: string;
  steps: readonly WizardStep[];
  activeStep: number;
  stage: WizardStage;
  children: ReactNode;
  preview?: ReactNode;
  receipt?: ReactNode;
  onBack?: () => void;
  onNext?: () => void;
  onConfirm?: () => void;
  onClose?: () => void;
  canNext?: boolean;
  canConfirm?: boolean;
  busy?: boolean;
  nextLabel?: string;
  /** Why the Next button is disabled, shown beside it on the step. */
  nextBlockedReason?: string;
  confirmLabel?: string;
  closeLabel?: string;
}) {
  return (
    <section
      aria-label={ariaLabel ?? title ?? 'Guided steps'}
      className="flex flex-col gap-3 rounded-lg border bg-card p-3"
    >
      <header className="space-y-1">
        {title === undefined ? null : (
          <h3 className="text-sm font-semibold">{title}</h3>
        )}
        <ol className="flex flex-wrap gap-1" aria-label="Steps">
          {steps.map((step, index) => {
            const done = stage === 'receipt' || index < activeStep;
            const current = stage !== 'receipt' && index === activeStep;
            return (
              <li
                key={step.id}
                aria-current={current ? 'step' : undefined}
                className={`rounded px-1.5 py-0.5 text-[10px] uppercase tracking-wide ${
                  done
                    ? 'bg-success/15 text-foreground'
                    : current
                      ? 'bg-primary/15 text-foreground'
                      : 'bg-muted text-muted-foreground'
                }`}
              >
                {index + 1}. {step.label}
              </li>
            );
          })}
        </ol>
      </header>

      <div className="min-h-0 flex-1">
        {stage === 'step' ? children : null}
        {stage === 'preview' ? preview : null}
        {stage === 'receipt' ? receipt : null}
      </div>

      <footer className="sticky bottom-0 -mx-3 -mb-3 flex flex-wrap items-center gap-2 border-t bg-card px-3 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        {onBack === undefined ||
        stage === 'receipt' ||
        (stage === 'step' && activeStep === 0) ? null : (
          <Button
            size="sm"
            variant="outline"
            className="min-h-11"
            onClick={onBack}
          >
            Back
          </Button>
        )}
        {stage === 'step' && onNext !== undefined ? (
          <Button
            size="sm"
            className="min-h-11"
            onClick={onNext}
            disabled={!canNext}
          >
            {nextLabel}
          </Button>
        ) : null}
        {stage === 'step' &&
        onNext !== undefined &&
        !canNext &&
        nextBlockedReason !== undefined ? (
          <span className="text-[11px] text-muted-foreground">
            {nextBlockedReason}
          </span>
        ) : null}
        {stage === 'preview' && onConfirm !== undefined ? (
          <Button
            size="sm"
            className="min-h-11"
            onClick={onConfirm}
            disabled={busy || !canConfirm}
            autoFocus
          >
            {busy ? 'Working…' : confirmLabel}
          </Button>
        ) : null}
        {stage === 'receipt' && onClose !== undefined ? (
          <Button
            size="sm"
            variant="outline"
            className="min-h-11"
            onClick={onClose}
            autoFocus
          >
            {closeLabel}
          </Button>
        ) : null}
      </footer>
    </section>
  );
}
