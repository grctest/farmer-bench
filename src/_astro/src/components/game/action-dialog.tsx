import { useEffect, useState } from 'react';
import type { PreviewResult, TurnResultView } from '@/api/types.ts';
import { ActionWizard, SettlementTicket } from '@/components/common/game-flows';
import { LedgerTable, RiskBadge } from '@/components/common/game-ui';
import { ErrorState } from '@/components/common/states';
import {
  OutcomeBanner,
  type TurnResultLike,
} from '@/components/game/outcome-banner';
import { Button } from '@/components/ui/button';
import { planGameAction } from '@/game/action-catalog';
import { glossaryTermsIn } from '@/game/glossary';
import {
  explainTicketLine,
  settlementPreview,
  ticketCheck,
  ticketWaterfall,
} from '@/game/settlement-preview';
import type { GameActionView, GameChoice, GameInput } from '@/game/types';
import { useFocusTrap } from '@/hooks/use-focus-trap';
import { money, shortHash } from '@/lib/format';

export function ActionDialog({
  action,
  choice,
  suggestions,
  preview,
  busy,
  devMode,
  onChange,
  onTarget,
  onPreview,
  onConfirm,
  onAddToPlan,
  planBlockedReason,
  error,
  lastResult,
  hint,
  onCancel,
  onManual,
  onOpenGlossary,
  onOpenTool,
}: {
  action: GameActionView;
  choice: GameChoice;
  suggestions: Record<string, number>;
  preview: readonly PreviewResult[];
  busy: boolean;
  devMode: boolean;
  onChange: (key: string, value: unknown) => void;
  onTarget: (targetId: string) => void;
  onPreview: () => void;
  onConfirm: () => void;
  onAddToPlan?: () => void;
  planBlockedReason?: string;
  error?: unknown;
  lastResult?: TurnResultView;
  hint?: string;
  onCancel: () => void;
  onManual?: () => void;
  onOpenGlossary?: (term: string) => void;
  onOpenTool?: (tool: string) => void;
}) {
  const dialogRef = useFocusTrap<HTMLDivElement>(true);
  const [stage, setStage] = useState<'step' | 'preview'>('step');
  useEffect(() => {
    setStage('step');
  }, [action.id]);
  const plan = planGameAction(action, choice);
  const errorOutcome = outcomeFromError(error);
  const requiredInputs = action.inputs.filter(
    (input) => input.optional !== true,
  );
  const optionalInputs = action.inputs.filter(
    (input) => input.optional === true,
  );
  const ready =
    (action.targetEntity === undefined || choice.targetId !== undefined) &&
    requiredInputs.every((input) => {
      if (input.allowEmpty === true) return true;
      const value = choice.values[input.key];
      return value !== undefined && value !== '';
    });
  const renderInput = (input: GameInput) => (
    <GameInputControl
      key={input.key}
      input={input}
      value={choice.values[input.key]}
      suggested={suggestions[input.key]}
      onChange={(value) => onChange(input.key, value)}
    />
  );
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-auto bg-black/30 p-4">
      <div
        ref={dialogRef}
        className="mt-10 w-full max-w-xl rounded-xl border bg-background p-4 shadow-xl"
        role="dialog"
        aria-modal="true"
        aria-label={action.label}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">{action.label}</h2>
            <p className="text-sm text-muted-foreground">
              {action.description}
            </p>
            {hint === undefined ? null : (
              <p className="mt-1 rounded border border-primary/30 bg-primary/5 px-2 py-1 text-xs">
                {hint}
              </p>
            )}
            {hint === undefined || onOpenGlossary === undefined ? null : (
              <div className="mt-1 flex flex-wrap gap-1">
                {glossaryTermsIn(hint).map((term) => (
                  <button
                    key={term.id}
                    type="button"
                    onClick={() => onOpenGlossary(term.term)}
                    className="rounded-full border px-1.5 py-0.5 text-[10px] hover:bg-muted"
                  >
                    ? {term.term}
                  </button>
                ))}
              </div>
            )}
          </div>
          <Button size="sm" variant="outline" onClick={onCancel}>
            Close
          </Button>
        </div>

        <div className="mt-4">
          <ActionWizard
            steps={[
              { id: 'details', label: 'Details' },
              { id: 'review', label: 'Review' },
            ]}
            activeStep={stage === 'step' ? 0 : 1}
            stage={stage}
            busy={busy}
            canNext={ready}
            nextLabel="Review"
            confirmLabel="Do it"
            onNext={() => {
              setStage('preview');
              if (action.acceptsDryRun === false) return;
              onPreview();
            }}
            onBack={() => setStage('step')}
            onConfirm={onConfirm}
          >
            <div className="space-y-3">
              {action.targets.length === 0 ? null : (
                <div className="text-sm">
                  <span className="mb-1 block text-muted-foreground">
                    {action.targetEntity === 'herd' ? 'Herd' : 'Field'}
                  </span>
                  <select
                    aria-label="Target"
                    className="w-full rounded border bg-background px-2 py-1"
                    value={choice.targetId ?? ''}
                    onChange={(event) => onTarget(event.target.value)}
                  >
                    {action.targets.map((target) => (
                      <option key={target.id} value={target.id}>
                        {target.label}
                        {target.detail === undefined
                          ? ''
                          : ` · ${target.detail}`}
                      </option>
                    ))}
                  </select>
                  {action.targets.find(
                    (target) => target.id === choice.targetId,
                  )?.detail === undefined ? null : (
                    <p className="mt-1 text-xs text-muted-foreground">
                      {
                        action.targets.find(
                          (target) => target.id === choice.targetId,
                        )?.detail
                      }
                    </p>
                  )}
                </div>
              )}

              {requiredInputs.map(renderInput)}

              {optionalInputs.length === 0 ? null : (
                <details className="rounded border p-2">
                  <summary className="cursor-pointer text-sm text-muted-foreground">
                    More options ({optionalInputs.length})
                  </summary>
                  <div className="mt-2 space-y-3">
                    {optionalInputs.map(renderInput)}
                  </div>
                </details>
              )}

              <details className="rounded border p-2">
                <summary className="cursor-pointer text-sm text-muted-foreground">
                  Expert: extra arguments (JSON)
                </summary>
                <div className="mt-2">
                  <RawArgsEditor
                    value={choice.values['__raw']}
                    onChange={(value) => onChange('__raw', value)}
                  />
                </div>
              </details>

              {action.inputs.length === 0 && action.targets.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No choices needed.
                </p>
              ) : null}

              {devMode ? (
                <details className="rounded border p-2">
                  <summary className="cursor-pointer text-xs text-muted-foreground">
                    Developer: underlying call
                  </summary>
                  <pre className="mt-1 max-h-40 overflow-auto text-[11px]">
                    {JSON.stringify(plan.calls, null, 2)}
                  </pre>
                </details>
              ) : null}

              <div className="flex flex-wrap gap-2">
                {onAddToPlan === undefined ? null : (
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={!ready || busy || planBlockedReason !== undefined}
                    title={planBlockedReason}
                    data-game-action="add-to-plan"
                    onClick={onAddToPlan}
                  >
                    Add to plan
                  </Button>
                )}
                {onManual === undefined ? null : (
                  <Button size="sm" variant="ghost" onClick={onManual}>
                    Advanced: manual mode
                  </Button>
                )}
              </div>
            </div>
            preview=
            {
              <div className="space-y-2">
                {preview.length === 0 ? (
                  <p className="text-[11px] text-muted-foreground">
                    {action.acceptsDryRun === false
                      ? 'This tool does not accept a dry run, so there is no preview. Confirming will act on the farm.'
                      : 'No preview was returned; nothing has changed yet.'}
                  </p>
                ) : (
                  <ul className="space-y-1">
                    {preview.map((result, index) => (
                      <li key={`${result.name}-${index}`} className="space-y-1">
                        <OutcomeBanner
                          result={result}
                          onOpenTool={onOpenTool}
                        />
                        <p className="text-[11px] text-muted-foreground">
                          {result.stateChanged
                            ? result.changedSections.length === 0
                              ? 'This action would change farm state.'
                              : `Would change: ${result.changedSections.join(', ')}`
                            : 'Nothing has changed yet.'}
                        </p>
                        {result.previewDigest === undefined ? null : (
                          <p className="font-mono text-[10px] text-muted-foreground">
                            State{' '}
                            {result.stateHashBefore === undefined ||
                            result.stateHashBefore === result.previewDigest
                              ? ''
                              : `${shortHash(result.stateHashBefore)} → `}
                            {shortHash(result.previewDigest)}
                            {result.stateHashBefore !== undefined &&
                            result.stateHashBefore === result.previewDigest
                              ? ' · before = after'
                              : ''}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
                {preview.map((result, index) => {
                  const ticket = settlementPreview(result.details);
                  const waterfall = ticketWaterfall(result.details);
                  const check = ticketCheck(result.details);
                  const math = Object.keys(result.details ?? {})
                    .map((key) => [key, explainTicketLine(key)] as const)
                    .filter(
                      (entry): entry is readonly [string, string] =>
                        entry[1] !== undefined,
                    );
                  if (
                    ticket === undefined &&
                    waterfall.length === 0 &&
                    math.length === 0
                  ) {
                    return null;
                  }
                  return (
                    <div key={`${result.name}-${index}`} className="space-y-1">
                      {ticket === undefined ? null : (
                        <SettlementTicket
                          subtitle={result.name}
                          rows={ticket.rows}
                          netCents={ticket.netCents}
                        />
                      )}
                      {waterfall.length === 0 ? null : (
                        <LedgerTable
                          title={`${result.name} line items`}
                          rows={waterfall.map((line) =>
                            line.direction === 'memo'
                              ? {
                                  label: line.label,
                                  note: `${money(line.cents)} · memo, not cash`,
                                }
                              : {
                                  label: line.label,
                                  ...(line.direction === 'debit'
                                    ? { debitCents: Math.abs(line.cents) }
                                    : { creditCents: line.cents }),
                                  ...(line.runningCents === undefined
                                    ? {}
                                    : { balanceCents: line.runningCents }),
                                },
                          )}
                        />
                      )}
                      {check === undefined || check.matches ? null : (
                        <div
                          role="alert"
                          className="rounded border border-warning/50 bg-warning/10 p-2 text-[11px]"
                        >
                          <span className="flex flex-wrap items-baseline gap-2">
                            <RiskBadge level="medium" />
                            <span className="font-medium">
                              Ticket lines do not add up
                            </span>
                          </span>
                          <p className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 tabular-nums">
                            <span>
                              Lines:{' '}
                              <span className="font-mono">
                                {money(check.componentsCents)}
                              </span>
                            </span>
                            <span>
                              Net:{' '}
                              <span className="font-mono">
                                {money(check.netCents)}
                              </span>
                            </span>
                            <span>
                              Difference:{' '}
                              <span className="font-mono">
                                {money(check.differenceCents)}
                              </span>
                            </span>
                          </p>
                          <p className="mt-1 text-muted-foreground">
                            Request review before confirming.
                          </p>
                        </div>
                      )}
                      {math.length === 0 ? null : (
                        <details className="text-[11px]">
                          <summary className="cursor-pointer text-muted-foreground">
                            Show the math
                          </summary>
                          <ul className="mt-1 space-y-0.5">
                            {math.map(([key, explanation]) => (
                              <li key={key}>
                                <span className="font-mono">{key}</span>:{' '}
                                {explanation}
                              </li>
                            ))}
                          </ul>
                        </details>
                      )}
                    </div>
                  );
                })}
                {lastResult === undefined ? null : (
                  <section className="space-y-1" aria-label="Turn result">
                    <OutcomeBanner
                      result={lastResult}
                      onOpenTool={onOpenTool}
                    />
                    {lastResult.results.map((result, index) => (
                      <OutcomeBanner
                        key={`${result.name ?? 'action'}-${index}`}
                        result={result}
                        onOpenTool={onOpenTool}
                      />
                    ))}
                  </section>
                )}
                {errorOutcome === undefined ? (
                  <ErrorState error={error} />
                ) : (
                  <OutcomeBanner
                    result={errorOutcome}
                    onOpenTool={onOpenTool}
                  />
                )}
              </div>
            }
          </ActionWizard>
        </div>
      </div>
    </div>
  );
}

function outcomeFromError(error: unknown): TurnResultLike | undefined {
  if (typeof error !== 'object' || error === null) return undefined;
  const record = error as Record<string, unknown>;
  const code = typeof record['code'] === 'string' ? record['code'] : undefined;
  if (code === undefined) return undefined;
  const message =
    typeof record['message'] === 'string' ? record['message'] : undefined;
  const rawDetails = record['details'];
  const details =
    typeof rawDetails === 'object' && rawDetails !== null
      ? (rawDetails as Record<string, string | number | boolean>)
      : undefined;
  return {
    ok: false,
    code,
    ...(message === undefined ? {} : { message }),
    ...(details === undefined ? {} : { details }),
  };
}

function RawArgsEditor({
  value,
  onChange,
}: {
  value: unknown;
  onChange: (value: unknown) => void;
}) {
  const serialized = JSON.stringify(value ?? {}, null, 2);
  const [text, setText] = useState(serialized);
  const [error, setError] = useState<string | undefined>(undefined);
  useEffect(() => {
    setText((current) => (current === serialized ? current : serialized));
  }, [serialized]);
  return (
    <div className="space-y-1">
      <textarea
        aria-label="Extra arguments JSON"
        className="min-h-20 w-full rounded border bg-background p-2 font-mono text-xs"
        value={text}
        onChange={(event) => {
          const next = event.target.value;
          setText(next);
          try {
            onChange(next.trim() === '' ? undefined : JSON.parse(next));
            setError(undefined);
          } catch {
            setError('Invalid JSON; the value is kept in the editor only.');
          }
        }}
      />
      {error === undefined ? null : (
        <p className="text-xs text-destructive">{error}</p>
      )}
    </div>
  );
}

function GameInputControl({
  input,
  value,
  suggested,
  onChange,
}: {
  input: GameInput;
  value: unknown;
  suggested?: number;
  onChange: (value: unknown) => void;
}) {
  if (input.kind === 'select') {
    return (
      <div className="text-sm">
        <span className="mb-1 block text-muted-foreground">{input.label}</span>
        <select
          aria-label={input.label}
          className="w-full rounded border bg-background px-2 py-1"
          value={value === undefined ? '' : String(value)}
          onChange={(event) => onChange(event.target.value)}
        >
          {input.allowEmpty === true ? <option value="">Auto</option> : null}
          {(input.options ?? []).map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        {input.hint === undefined ? null : (
          <p className="text-xs text-muted-foreground">{input.hint}</p>
        )}
        {(() => {
          const selected = (input.options ?? []).find(
            (option) => option.value === String(value),
          );
          return selected?.detail === undefined ? null : (
            <p className="text-xs text-muted-foreground">{selected.detail}</p>
          );
        })()}
      </div>
    );
  }
  if (input.kind === 'boolean') {
    return (
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={value === true}
          onChange={(event) => onChange(event.target.checked)}
        />
        {input.label}
      </label>
    );
  }
  if (input.kind === 'number') {
    return (
      <div className="text-sm">
        <span className="mb-1 block text-muted-foreground">{input.label}</span>
        <input
          type="number"
          aria-label={input.label}
          className="w-full rounded border bg-background px-2 py-1"
          min={input.min}
          max={input.max}
          step={input.step}
          value={typeof value === 'number' ? value : ''}
          onChange={(event) =>
            onChange(
              event.target.value === ''
                ? undefined
                : Number(event.target.value),
            )
          }
        />
        {input.hint === undefined ? null : (
          <p className="text-xs text-muted-foreground">{input.hint}</p>
        )}
        {input.step === 1 &&
        typeof value === 'number' &&
        !Number.isInteger(value) ? (
          <p role="alert" className="text-xs text-warning">
            This field stores whole units only - {value} would be refused.
            Round it to {Math.round(value)} or enter a whole number.
          </p>
        ) : null}
        {suggested === undefined ? null : (
          <button
            type="button"
            className="text-xs text-primary underline-offset-2 hover:underline"
            onClick={() => onChange(suggested)}
          >
            Use suggested {suggested}
          </button>
        )}
      </div>
    );
  }
  return (
    <div className="text-sm">
      <span className="mb-1 block text-muted-foreground">{input.label}</span>
      <input
        aria-label={input.label}
        className="w-full rounded border bg-background px-2 py-1"
        value={typeof value === 'string' ? value : ''}
        onChange={(event) => onChange(event.target.value)}
      />
      {input.hint === undefined ? null : (
        <p className="text-xs text-muted-foreground">{input.hint}</p>
      )}
    </div>
  );
}
