import { useEffect, useState } from 'react';
import type { PreviewResult, TurnContext, TurnResultView } from '@/api/types.ts';
import { ActionWizard, SettlementTicket } from '@/components/common/game-flows';
import { LedgerTable, RiskBadge } from '@/components/common/game-ui';
import { ErrorState } from '@/components/common/states';
import {
  OutcomeBanner,
  type TurnResultLike,
} from '@/components/game/outcome-banner';
import { Button } from '@/components/ui/button';
import {
  describeChoice,
  inputValueError,
  planGameAction,
} from '@/game/action-catalog';
import { actionSummaryLines } from '@/game/action-summary';
import { glossaryTermsIn } from '@/game/glossary';
import {
  explainTicketLine,
  settlementPathLabel,
  settlementPreview,
  ticketCheck,
  ticketWaterfall,
} from '@/game/settlement-preview';
import type {
  GameActionView,
  GameChoice,
  GameInput,
  GameOption,
} from '@/game/types';
import { useFocusTrap } from '@/hooks/use-focus-trap';
import { money, shortHash } from '@/lib/format';

export function ActionDialog({
  action,
  choice,
  suggestions,
  preview,
  busy,
  devMode,
  context,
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
  context?: TurnContext;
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
  const [touched, setTouched] = useState<ReadonlySet<string>>(new Set());
  const [addedKeys, setAddedKeys] = useState<ReadonlySet<string>>(new Set());
  const [argQuery, setArgQuery] = useState('');
  useEffect(() => {
    setStage('step');
    setTouched(new Set());
    setAddedKeys(new Set());
    setArgQuery('');
  }, [action.id]);
  const plan = planGameAction(action, choice);
  const errorOutcome = outcomeFromError(error);
  const requiredInputs = action.inputs.filter(
    (input) => input.optional !== true,
  );
  const optionalInputs = action.inputs.filter(
    (input) => input.optional === true,
  );
  const inputError = (input: GameInput): string | undefined =>
    inputValueError(input, choice.values[input.key]);
  const shownError = (input: GameInput): string | undefined => {
    const value = choice.values[input.key];
    const filled = value !== undefined && value !== '';
    return touched.has(input.key) || filled ? inputError(input) : undefined;
  };
  const ready =
    action.available &&
    (action.targetEntity === undefined || choice.targetId !== undefined) &&
    action.inputs.every((input) => inputError(input) === undefined);
  const summary = actionSummaryLines({ action, choice, context });
  const moreInputs = action.moreInputs ?? [];
  const addedInputs = moreInputs.filter((input) => addedKeys.has(input.key));
  const argNeedle = argQuery.trim().toLowerCase();
  const argMatches = moreInputs.filter(
    (input) =>
      !addedKeys.has(input.key) &&
      (argNeedle.length === 0 ||
        input.label.toLowerCase().includes(argNeedle) ||
        input.key.toLowerCase().includes(argNeedle) ||
        (input.hint ?? '').toLowerCase().includes(argNeedle)),
  );
  const argCandidates = argMatches.slice(0, 8);
  const renderInput = (input: GameInput) => (
    <GameInputControl
      key={input.key}
      input={input}
      value={choice.values[input.key]}
      suggested={suggestions[input.key]}
      error={shownError(input)}
      onChange={(value) => {
        setTouched((current) => new Set(current).add(input.key));
        onChange(input.key, value);
      }}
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
            <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
              {action.domain ?? 'tool'} ·{' '}
              {action.readOnly === true
                ? 'read-only'
                : 'changes farm state'}
            </p>
            <p className="text-sm text-muted-foreground">
              {action.description}
            </p>
            {action.available ? null : (
              <p className="mt-1 rounded border border-warning/50 bg-warning/10 px-2 py-1 text-xs">
                {action.reason ?? 'This action is not available right now.'}
              </p>
            )}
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
            <details className="mt-2 rounded border bg-muted/10 p-2 text-xs">
              <summary className="cursor-pointer text-muted-foreground">
                How this dialog works
              </summary>
              <ul className="mt-1 list-disc space-y-0.5 pl-4 text-muted-foreground">
                <li>
                  Fields marked * must be filled before Review. Fields marked
                  auto can stay blank and the farm binds a capable machine or
                  operator; optional fields stay blank unless you choose them.
                </li>
                <li>
                  {action.readOnly === true
                    ? 'This tool only reads the farm. It changes nothing.'
                    : action.acceptsDryRun === false
                      ? 'This tool cannot be previewed. Confirming acts on the farm immediately.'
                      : 'Review runs the action on an isolated copy and shows what would change. Nothing is committed until you confirm.'}
                </li>
                <li>
                  Add to plan queues this exact call without running it, so
                  several chores can go in one round.
                </li>
                {moreInputs.length === 0 ? null : (
                  <li>
                    Every remaining argument is reachable under More arguments
                    below the form.
                  </li>
                )}
              </ul>
            </details>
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
            confirmLabel={action.readOnly === true ? 'Run check' : 'Do it'}
            onNext={() => {
              setStage('preview');
              if (action.acceptsDryRun === false) return;
              onPreview();
            }}
            onBack={() => setStage('step')}
            onConfirm={onConfirm}
            preview={
              <div className="space-y-2">
                {(() => {
                  const summaryText = describeChoice(action, choice);
                  return summaryText.length === 0 ? null : (
                    <p className="rounded border bg-muted/20 px-2 py-1 text-xs text-muted-foreground">
                      {summaryText}
                    </p>
                  );
                })()}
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
                          subtitle={
                            settlementPathLabel(result.name) === undefined
                              ? result.name
                              : `${result.name} · ${settlementPathLabel(result.name)}`
                          }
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
          >
            <div className="space-y-3">
              {action.targets.length === 0 ? null : (
                <div className="text-sm">
                  <span className="mb-1 block text-muted-foreground">
                    {action.targetEntity === 'herd'
                      ? 'Herd'
                      : action.targetEntity === 'incident'
                        ? 'Incident'
                        : 'Field'}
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

              {addedInputs.map((input) => (
                <div key={input.key} className="rounded border border-dashed p-2">
                  {renderInput(input)}
                  <Button
                    size="sm"
                    variant="ghost"
                    className="mt-1"
                    onClick={() => {
                      setAddedKeys((current) => {
                        const next = new Set(current);
                        next.delete(input.key);
                        return next;
                      });
                      onChange(input.key, undefined);
                    }}
                  >
                    Remove
                  </Button>
                </div>
              ))}

              {moreInputs.length === 0 ? null : (
                <details className="rounded border p-2">
                  <summary className="cursor-pointer text-sm text-muted-foreground">
                    More arguments ({moreInputs.length - addedKeys.size})
                  </summary>
                  <input
                    aria-label="Search arguments"
                    placeholder="Search arguments by name"
                    className="mt-2 w-full rounded border bg-background px-2 py-1 text-sm"
                    value={argQuery}
                    onChange={(event) => setArgQuery(event.target.value)}
                  />
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    {argMatches.length} matching · showing{' '}
                    {argCandidates.length}
                    {argMatches.length > argCandidates.length
                      ? ' · type to narrow'
                      : ''}
                  </p>
                  <ul className="mt-2 space-y-1">
                    {argCandidates.map((input) => (
                      <li
                        key={input.key}
                        className="flex flex-wrap items-center gap-2 rounded border px-2 py-1 text-xs"
                      >
                        <div className="min-w-0 flex-1">
                          <span className="font-medium">{input.label}</span>{' '}
                          <span className="font-mono text-[10px] text-muted-foreground">
                            {input.key}
                          </span>
                          {inputHintText(input) === undefined ? null : (
                            <p className="text-muted-foreground">
                              {inputHintText(input)}
                            </p>
                          )}
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setAddedKeys((current) =>
                              new Set(current).add(input.key),
                            );
                            if (input.defaultValue !== undefined) {
                              onChange(input.key, input.defaultValue);
                            }
                          }}
                        >
                          Add
                        </Button>
                      </li>
                    ))}
                    {argCandidates.length === 0 ? (
                      <li className="text-xs text-muted-foreground">
                        No matching argument.
                      </li>
                    ) : null}
                  </ul>
                </details>
              )}

              {summary.length === 0 ? null : (
                <dl className="space-y-1 rounded border bg-muted/20 p-2 text-xs">
                  {summary.map((line) => (
                    <div
                      key={line.label}
                      className="flex items-baseline justify-between gap-3"
                    >
                      <dt className="text-muted-foreground">{line.label}</dt>
                      <dd
                        className={`text-right tabular-nums ${
                          line.tone === 'danger'
                            ? 'text-destructive'
                            : line.tone === 'warning'
                              ? 'text-warning'
                              : line.tone === 'success'
                                ? 'text-success'
                                : line.tone === 'muted'
                                  ? 'text-muted-foreground'
                                  : ''
                        }`}
                      >
                        {line.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}

              {action.inputs.length === 0 && action.targets.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  {action.readOnly === true
                    ? 'This is a read-only check. Review shows the answer; nothing on the farm changes.'
                    : 'No extra choices - this action runs with the farm defaults.'}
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

              {ready ? null : (
                <div className="space-y-0.5 text-xs text-destructive">
                  {action.inputs
                    .map((input) => [input, shownError(input)] as const)
                    .filter(
                      (entry): entry is readonly [GameInput, string] =>
                        entry[1] !== undefined,
                    )
                    .map(([input, message]) => (
                      <p key={input.key}>
                        {input.label}: {message}
                      </p>
                    ))}
                  {action.available ? null : (
                    <p>{action.reason ?? 'This action is unavailable.'}</p>
                  )}
                  {action.inputs.every(
                    (input) => shownError(input) === undefined,
                  ) && action.available ? (
                    <p className="text-muted-foreground">
                      Fill the required fields marked * to continue.
                    </p>
                  ) : null}
                </div>
              )}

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
                    Open full tool form
                  </Button>
                )}
              </div>
            </div>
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

function InputLabel({ input }: { input: GameInput }) {
  return (
    <span className="mb-1 flex flex-wrap items-baseline gap-1.5 text-muted-foreground">
      <span>{input.label}</span>
      {input.optional === true ? (
        <span className="rounded bg-muted px-1 text-[10px] uppercase tracking-wide">
          optional
        </span>
      ) : input.allowEmpty === true ? (
        <span className="rounded bg-muted px-1 text-[10px] uppercase tracking-wide">
          auto if blank
        </span>
      ) : (
        <span aria-hidden="true" className="text-destructive">
          *
        </span>
      )}
      {input.unit === undefined ? null : (
        <span className="text-[10px] uppercase tracking-wide">
          ({input.unit})
        </span>
      )}
    </span>
  );
}

function generatedHint(input: GameInput): string | undefined {
  if (input.kind === 'number') {
    const range =
      input.min !== undefined && input.max !== undefined
        ? `${input.min} to ${input.max}`
        : input.min !== undefined
          ? `${input.min} or more`
          : input.max !== undefined
            ? `up to ${input.max}`
            : undefined;
    const parts = [
      input.integer === true ? 'Whole number' : 'Number',
      range,
      input.unit,
    ].filter((entry): entry is string => entry !== undefined);
    return parts.join(' · ');
  }
  if (input.kind === 'select') {
    const count = input.options?.length ?? 0;
    return count === 0
      ? undefined
      : `Choose one of ${count} option${count === 1 ? '' : 's'}.`;
  }
  if (input.kind === 'multiselect') return 'Tick every option that applies.';
  if (input.kind === 'list') return 'Comma-separated values.';
  if (input.kind === 'boolean') return 'On or off.';
  return undefined;
}

function inputHintText(input: GameInput): string | undefined {
  return input.hint ?? generatedHint(input);
}

function inputDefaultText(input: GameInput): string | undefined {
  if (input.defaultValue === undefined || input.kind === 'boolean') {
    return undefined;
  }
  const label =
    input.kind === 'select'
      ? (input.options?.find(
          (option) => option.value === String(input.defaultValue),
        )?.label ?? String(input.defaultValue))
      : String(input.defaultValue);
  return `Default: ${label}`;
}

function InputHint({ input }: { input: GameInput }) {
  const hint = inputHintText(input);
  const fallback = inputDefaultText(input);
  if (hint === undefined && fallback === undefined) return null;
  return (
    <>
      {hint === undefined ? null : (
        <p className="text-xs text-muted-foreground">{hint}</p>
      )}
      {fallback === undefined ? null : (
        <p className="text-[11px] text-muted-foreground">{fallback}</p>
      )}
    </>
  );
}

function InputError({ error }: { error?: string | undefined }) {
  return error === undefined ? null : (
    <p role="alert" className="text-xs text-destructive">
      {error}
    </p>
  );
}

function GameInputControl({
  input,
  value,
  suggested,
  error,
  onChange,
}: {
  input: GameInput;
  value: unknown;
  suggested?: number;
  error?: string | undefined;
  onChange: (value: unknown) => void;
}) {
  if (input.kind === 'select') {
    const current = value === undefined ? '' : String(value);
    const selected = (input.options ?? []).find(
      (option) => option.value === current,
    );
    return (
      <div className="text-sm">
        <InputLabel input={input} />
        <select
          aria-label={input.label}
          aria-invalid={error !== undefined}
          className="w-full rounded border bg-background px-2 py-1"
          value={current}
          onChange={(event) => onChange(event.target.value)}
        >
          {input.allowEmpty === true ||
          input.optional === true ||
          current === '' ? (
            <option value="">
              {input.allowEmpty === true ? 'Auto' : 'Choose…'}
            </option>
          ) : null}
          {(() => {
            const options = input.options ?? [];
            const groups = new Map<string, typeof options>();
            for (const option of options) {
              const group = option.group ?? '';
              groups.set(group, [...(groups.get(group) ?? []), option]);
            }
            return [...groups.entries()].map(([group, entries]) =>
              group === '' ? (
                entries.map((option) => (
                  <option
                    key={option.value}
                    value={option.value}
                    disabled={option.disabled === true}
                  >
                    {option.label}
                  </option>
                ))
              ) : (
                <optgroup key={group} label={group}>
                  {entries.map((option) => (
                    <option
                      key={option.value}
                      value={option.value}
                      disabled={option.disabled === true}
                    >
                      {option.label}
                    </option>
                  ))}
                </optgroup>
              ),
            );
          })()}
        </select>
        <InputHint input={input} />
        {selected?.detail === undefined ? null : (
          <p className="text-xs text-muted-foreground">{selected.detail}</p>
        )}
        <InputError error={error} />
      </div>
    );
  }
  if (input.kind === 'multiselect') {
    const list = Array.isArray(value)
      ? value.map(String)
      : typeof value === 'string' && value.length > 0
        ? [value]
        : [];
    return (
      <div className="text-sm">
        <InputLabel input={input} />
        <div className="space-y-1">
          {(() => {
            const groups = new Map<string, GameOption[]>();
            for (const option of input.options ?? []) {
              const group = option.group ?? '';
              groups.set(group, [...(groups.get(group) ?? []), option]);
            }
            return [...groups.entries()].map(([group, entries]) => (
              <div key={group}>
                {group === '' ? null : (
                  <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                    {group}
                  </p>
                )}
                <div className="flex flex-wrap gap-1.5">
                  {entries.map((option) => {
                    const checked = list.includes(option.value);
                    return (
                      <label
                        key={option.value}
                        className={`flex items-center gap-1 rounded border px-2 py-1 text-xs ${
                          option.disabled === true ? 'opacity-50' : ''
                        }`}
                        title={option.detail}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={option.disabled === true}
                          onChange={(event) => {
                            const next = event.target.checked
                              ? [...list, option.value]
                              : list.filter(
                                  (entry) => entry !== option.value,
                                );
                            onChange(next.length === 0 ? undefined : next);
                          }}
                        />
                        {option.label}
                      </label>
                    );
                  })}
                </div>
              </div>
            ));
          })()}
        </div>
        <InputHint input={input} />
        <InputError error={error} />
      </div>
    );
  }
  if (input.kind === 'list') {
    const list = Array.isArray(value)
      ? value.map(String)
      : typeof value === 'string' && value.length > 0
        ? [value]
        : [];
    return (
      <div className="text-sm">
        <InputLabel input={input} />
        <input
          aria-label={input.label}
          aria-invalid={error !== undefined}
          placeholder={input.placeholder ?? 'Comma-separated values'}
          className="w-full rounded border bg-background px-2 py-1"
          value={list.join(', ')}
          onChange={(event) => {
            const next = event.target.value
              .split(',')
              .map((entry) => entry.trim())
              .filter((entry) => entry.length > 0);
            onChange(next.length === 0 ? undefined : next);
          }}
        />
        <InputHint input={input} />
        <InputError error={error} />
      </div>
    );
  }
  if (input.kind === 'boolean') {
    return (
      <div className="text-sm">
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={value === true}
            onChange={(event) => onChange(event.target.checked)}
          />
          <span>{input.label}</span>
          {input.optional === true ? (
            <span className="rounded bg-muted px-1 text-[10px] uppercase tracking-wide text-muted-foreground">
              optional
            </span>
          ) : null}
        </label>
        <InputHint input={input} />
        <InputError error={error} />
      </div>
    );
  }
  if (input.kind === 'number') {
    const numeric = typeof value === 'number' ? value : undefined;
    return (
      <div className="text-sm">
        <InputLabel input={input} />
        <input
          type="number"
          inputMode="decimal"
          aria-label={input.label}
          aria-invalid={error !== undefined}
          className="w-full rounded border bg-background px-2 py-1"
          min={input.min}
          max={input.max}
          step={input.step}
          value={numeric === undefined ? '' : numeric}
          onChange={(event) =>
            onChange(
              event.target.value === ''
                ? undefined
                : Number(event.target.value),
            )
          }
          onBlur={() => {
            if (numeric === undefined) return;
            if (input.min !== undefined && numeric < input.min) {
              onChange(input.min);
            } else if (input.max !== undefined && numeric > input.max) {
              onChange(input.max);
            }
          }}
        />
        {input.min !== undefined &&
        input.max !== undefined &&
        input.max - input.min <= 1000 ? (
          <input
            type="range"
            aria-label={`${input.label} slider`}
            className="w-full accent-primary"
            min={input.min}
            max={input.max}
            step={input.step ?? 1}
            value={numeric ?? input.min}
            onChange={(event) => onChange(Number(event.target.value))}
          />
        ) : null}
        {input.quickValues === undefined ? null : (
          <div className="mt-1 flex flex-wrap gap-1">
            {input.quickValues.map((quick) => (
              <button
                key={quick}
                type="button"
                className="rounded border px-1.5 py-0.5 text-xs tabular-nums hover:bg-muted"
                onClick={() => onChange(quick)}
              >
                {quick}
              </button>
            ))}
          </div>
        )}
        <InputHint input={input} />
        <InputError error={error} />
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
  const listId = `arg-options-${input.key.replace(/[^a-zA-Z0-9_-]/g, '-')}`;
  const hasSuggestions =
    input.allowCustom === true && input.options !== undefined;
  return (
    <div className="text-sm">
      <InputLabel input={input} />
      <input
        aria-label={input.label}
        aria-invalid={error !== undefined}
        placeholder={input.placeholder}
        list={hasSuggestions ? listId : undefined}
        className="w-full rounded border bg-background px-2 py-1"
        value={typeof value === 'string' ? value : ''}
        onChange={(event) => onChange(event.target.value)}
      />
      {hasSuggestions ? (
        <>
          <datalist id={listId}>
            {(input.options ?? []).map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </datalist>
          <div className="mt-1 flex flex-wrap gap-1">
            {(input.options ?? []).slice(0, 8).map((option) => (
              <button
                key={option.value}
                type="button"
                className="rounded border px-1.5 py-0.5 text-xs hover:bg-muted"
                onClick={() => onChange(option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>
        </>
      ) : null}
      <InputHint input={input} />
      <InputError error={error} />
    </div>
  );
}
