import type { LucideIcon } from 'lucide-react';
import {
  Clock,
  PawPrint,
  ShieldAlert,
  Sprout,
  Store,
  Users,
  Wrench,
} from 'lucide-react';
import {
  type FocusEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  List,
  type ListImperativeAPI,
  type RowComponentProps,
  useDynamicRowHeight,
  useListRef,
} from 'react-window';
import { match } from 'ts-pattern';
import type {
  PreviewResult,
  TurnContext,
  TurnResultView,
} from '@/api/types.ts';
import { ActionWizard, SettlementTicket } from '@/components/common/game-flows';
import {
  type CallFate,
  LedgerTable,
  RiskBadge,
  ToolReceipt,
  type ToolReceiptCall,
} from '@/components/common/game-ui';
import { ErrorState } from '@/components/common/states';
import {
  GameInputControl,
  inputHintText,
} from '@/components/game/action-inputs';
import {
  classifyOutcome,
  OutcomeBanner,
  type TurnResultLike,
} from '@/components/game/outcome-banner';
import { Monogram, ReceiptSeal } from '@/components/game/receipt-celebration';
import { Button } from '@/components/ui/button';
import {
  choiceIssues,
  defaultChoice,
  describeChoice,
  inputValueError,
  planGameAction,
} from '@/game/action-catalog';
import { withResolvedBounds } from '@/game/action-bounds';
import { argFamily, argIntent, lessonFor } from '@/game/action-fields';
import { actionSummaryLines } from '@/game/action-summary';
import { glossaryTermsIn } from '@/game/glossary';
import { explainCode } from '@/game/language';
import {
  explainTicketLine,
  receiptLinesFromDetails,
  settlementPathLabel,
  settlementPreview,
  ticketCheck,
  ticketLabel,
  ticketWaterfall,
} from '@/game/settlement-preview';
import { humanDomain, toolLabel } from '@/game/tool-labels';
import type {
  ActionRisk,
  GameActionView,
  GameChoice,
  GameInput,
} from '@/game/types';
import { useFocusTrap } from '@/hooks/use-focus-trap';
import { money, shortHash, titleCase } from '@/lib/format';

// @lat: [[web-client#Web client#Components#Action dialog]]
function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null
    ? (value as Record<string, unknown>)
    : {};
}

/** A changed-state section name in the player's words, not its engine key. */
function sectionLabel(section: string): string {
  return titleCase(
    section
      .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
      .replace(/[_-]+/g, ' ')
      .trim(),
  );
}

const VERB_STYLE: Readonly<
  Record<string, { readonly icon: LucideIcon; readonly className: string }>
> = {
  crops: { icon: Sprout, className: 'bg-emerald-500/10 text-emerald-700' },
  forage: { icon: Sprout, className: 'bg-lime-500/10 text-lime-700' },
  animals: { icon: PawPrint, className: 'bg-amber-500/10 text-amber-700' },
  people: { icon: Users, className: 'bg-sky-500/10 text-sky-700' },
  market: { icon: Store, className: 'bg-yellow-500/10 text-yellow-700' },
  advance: { icon: Clock, className: 'bg-slate-500/10 text-slate-700' },
  specialist: { icon: Wrench, className: 'bg-violet-500/10 text-violet-700' },
};

const RISK_LABEL: Readonly<
  Record<ActionRisk, { readonly label: string; readonly className: string }>
> = {
  read: {
    label: 'Read-only check',
    className: 'border-border text-muted-foreground',
  },
  spend: {
    label: 'Spends cash or time',
    className: 'border-border text-foreground',
  },
  irreversible: {
    label: 'Cannot be undone',
    className: 'border-destructive/50 bg-destructive/10 text-destructive',
  },
};

type Stage = 'step' | 'preview' | 'receipt';

export function ActionDialog({
  action,
  choice,
  suggestions,
  preview,
  busy,
  devMode,
  context,
  roundsLeft,
  draftRestored = false,
  onResetDraft,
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
  roundsLeft?: number;
  draftRestored?: boolean;
  onResetDraft?: () => void;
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
  const [stage, setStage] = useState<Stage>('step');
  const [touched, setTouched] = useState<ReadonlySet<string>>(new Set());
  const [addedKeys, setAddedKeys] = useState<ReadonlySet<string>>(new Set());
  const [argQuery, setArgQuery] = useState('');
  const [discardPrompt, setDiscardPrompt] = useState(false);
  const [acknowledged, setAcknowledged] = useState(false);
  const [fullDescription, setFullDescription] = useState(false);
  const argListRef = useListRef(null);
  const argRowHeight = useDynamicRowHeight({
    defaultRowHeight: 48,
    key: `${argQuery}:${addedKeys.size}`,
  });
  useEffect(() => {
    setStage('step');
    setTouched(new Set());
    setAddedKeys(new Set());
    setArgQuery('');
    setDiscardPrompt(false);
    setAcknowledged(false);
    setFullDescription(false);
  }, [action.id]);
  const resultTurnId = lastResult?.turnId;
  const resultAtPreviewStart = useRef<string | undefined>(resultTurnId);
  useEffect(() => {
    if (
      resultTurnId !== undefined &&
      resultTurnId !== resultAtPreviewStart.current &&
      stage === 'preview'
    ) {
      setStage('receipt');
    }
  }, [resultTurnId, stage]);
  const plan = planGameAction(action, choice);
  const errorOutcome = outcomeFromError(error);
  const issues = choiceIssues(action, choice, context);
  const serverErrors = serverFieldErrors(error);
  const boundError = (input: GameInput): string | undefined => {
    const resolved = withResolvedBounds(
      input,
      context,
      choice.values,
      choice.targetId,
    );
    return resolved === input
      ? undefined
      : inputValueError(resolved, choice.values[input.key]);
  };
  const issueFor = (input: GameInput): string | undefined => {
    const known =
      issues.errors[input.key] ??
      Object.entries(serverErrors).find(
        ([key]) => argFamily(key) === argFamily(input.key),
      )?.[1];
    if (known !== undefined) return known;
    // A bound the observation resolves for the record the player selected
    // (for example a spray product's label maximum) gates the form like a
    // static bound does.
    return boundError(input);
  };
  const warningFor = (input: GameInput): string | undefined =>
    issues.warnings[input.key];
  const shownError = (input: GameInput): string | undefined => {
    const value = choice.values[input.key];
    const filled = value !== undefined && value !== '';
    return touched.has(input.key) || filled ? issueFor(input) : undefined;
  };
  const ready =
    action.available &&
    (action.targetEntity === undefined || choice.targetId !== undefined) &&
    Object.keys(issues.errors).length === 0 &&
    !action.inputs.some((input) => boundError(input) !== undefined) &&
    (action.risk !== 'irreversible' || acknowledged);
  const optionalInputs = action.inputs.filter(
    (input) => input.optional === true,
  );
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
  const argShown = argMatches.slice(0, 100);
  const argGroups = new Map<string, GameInput[]>();
  for (const input of argShown) {
    const group = argIntent(input.key);
    argGroups.set(group, [...(argGroups.get(group) ?? []), input]);
  }
  const argEntries: ArgEntry[] = [];
  for (const [group, entries] of argGroups) {
    entries.forEach((input, position) => {
      argEntries.push({ input, group, first: position === 0 });
    });
  }
  const virtualizeArgs = moreInputs.length > 50;
  const addArgument = (input: GameInput): void => {
    setAddedKeys((current) => new Set(current).add(input.key));
    if (input.defaultValue !== undefined) {
      onChange(input.key, input.defaultValue);
    }
  };
  const lesson = lessonFor(action.id);
  const baseline = defaultChoice(action).values;
  const dirty = Object.entries(choice.values).some(
    ([key, value]) =>
      value !== undefined &&
      value !== '' &&
      JSON.stringify(value) !== JSON.stringify(baseline[key]),
  );
  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopImmediatePropagation();
      // A receipt is terminal: Escape closes it. A dirty form asks first;
      // a pristine one closes straight away.
      if (stage === 'receipt' || !dirty) {
        onCancel();
        return;
      }
      setDiscardPrompt(true);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [dirty, stage, onCancel]);
  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (!(event.metaKey || event.ctrlKey) || event.key !== 'Enter') return;
      if (stage !== 'preview' || !ready || busy) return;
      event.preventDefault();
      onConfirm();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [stage, ready, busy, onConfirm]);
  useEffect(() => {
    if (stage !== 'step') return;
    dialogRef.current?.querySelector<HTMLElement>('[data-field]')?.focus();
  }, [stage, action.id, dialogRef]);
  const renderInput = (input: GameInput) => (
    <GameInputControl
      key={input.key}
      input={withResolvedBounds(input, context, choice.values, choice.targetId)}
      value={choice.values[input.key]}
      suggested={suggestions[input.key]}
      error={shownError(input)}
      warning={warningFor(input)}
      onChange={(value) => {
        setTouched((current) => new Set(current).add(input.key));
        onChange(input.key, value);
      }}
    />
  );
  const style = VERB_STYLE[action.verb] ?? VERB_STYLE['specialist'];
  const Icon = style?.icon ?? Wrench;
  const risk = action.risk ?? (action.readOnly === true ? 'read' : 'spend');
  const description =
    action.description.length > 220 && !fullDescription
      ? `${action.description.slice(0, 217)}…`
      : action.description;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/30 sm:items-start sm:overflow-auto sm:p-4">
      <div
        ref={dialogRef}
        className="flex max-h-[92vh] w-full flex-col rounded-t-2xl border bg-background shadow-xl sm:mt-10 sm:max-w-2xl sm:rounded-xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="action-dialog-title"
        aria-describedby="action-dialog-description"
      >
        <div className="flex items-start justify-between gap-3 border-b p-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span
                className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${style?.className ?? ''}`}
              >
                <Icon className="size-4" aria-hidden="true" />
              </span>
              <h2 id="action-dialog-title" className="text-lg font-semibold">
                {action.label}
              </h2>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-1 text-[10px] uppercase tracking-wide">
              <span
                className="rounded border px-1.5 py-0.5 text-muted-foreground"
                title={action.domain}
              >
                {humanDomain(action.domain ?? 'tool')}
              </span>
              <span
                className={`rounded border px-1.5 py-0.5 ${RISK_LABEL[risk].className}`}
              >
                {risk === 'irreversible' ? (
                  <ShieldAlert
                    className="mr-0.5 inline size-3"
                    aria-hidden="true"
                  />
                ) : null}
                {RISK_LABEL[risk].label}
              </span>
              {roundsLeft === undefined ? null : (
                <span className="rounded border px-1.5 py-0.5 text-muted-foreground">
                  Uses 1 round · {roundsLeft} left
                </span>
              )}
            </div>
            <p
              id="action-dialog-description"
              className="mt-1 text-sm text-muted-foreground"
            >
              {description}
            </p>
            {action.description.length > 220 ? (
              <button
                type="button"
                className="text-xs text-primary underline-offset-2 hover:underline"
                onClick={() => setFullDescription((value) => !value)}
              >
                {fullDescription ? 'Show less' : 'Show the full description'}
              </button>
            ) : null}
            {action.available ? null : (
              <p className="mt-1 rounded border border-warning/50 bg-warning/10 px-2 py-1 text-xs">
                {action.reason ?? 'This action is not available right now.'}
              </p>
            )}
            {context?.guards === undefined ||
            context.guards.locks.length === 0 ? null : (
              <div
                role="status"
                className="mt-1 rounded border border-warning/50 bg-warning/10 px-2 py-1 text-xs"
              >
                <p className="font-medium">Chore guards</p>
                <ul className="mt-0.5 space-y-0.5">
                  {context.guards.locks.map((lock) => (
                    <li
                      key={lock.tool}
                      className="flex flex-wrap items-baseline gap-1"
                    >
                      <span>{toolLabel(lock.tool)}</span>
                      <span
                        className="flex items-center gap-0.5"
                        aria-hidden="true"
                      >
                        {Array.from(
                          { length: Math.min(lock.failures, 5) },
                          (_, index) => (
                            <span
                              key={index}
                              className="inline-block size-1.5 rounded-full bg-warning"
                            />
                          ),
                        )}
                      </span>
                      <span className="text-muted-foreground">
                        {lock.failures} identical failure
                        {lock.failures === 1 ? '' : 's'}
                      </span>
                      <span className="ml-auto">
                        {lock.locked
                          ? `Locked until ${lock.clearingPhase}`
                          : 'Not locked'}
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="mt-0.5 text-muted-foreground">
                  A lock stops only the listed chore. Other actions still work,
                  and the lock clears in the phase named above.
                </p>
              </div>
            )}
            {hint === undefined && lesson === undefined ? null : (
              <div className="mt-2 space-y-1 rounded border border-primary/30 bg-primary/5 px-2 py-1 text-xs">
                {hint === undefined ? null : (
                  <p>
                    <span className="font-medium">Farm tip: </span>
                    {hint}
                  </p>
                )}
                {lesson === undefined ? null : (
                  <>
                    <p>
                      <span className="font-medium">Why: </span>
                      {lesson.why}
                    </p>
                    <p>
                      <span className="font-medium">Watch out: </span>
                      {lesson.watch}
                    </p>
                  </>
                )}
                {onOpenGlossary === undefined ? null : (
                  <span className="flex flex-wrap gap-1">
                    {glossaryTermsIn(
                      [hint ?? '', lesson?.why ?? '', lesson?.watch ?? ''].join(
                        ' ',
                      ),
                    ).map((term) => (
                      <button
                        key={term.id}
                        type="button"
                        title={`Open the handbook: ${term.term}`}
                        onClick={() => onOpenGlossary(term.term)}
                        className="fb-focus rounded-full border px-1.5 py-0.5 text-[11px] hover:bg-muted"
                      >
                        ? {term.term}
                      </button>
                    ))}
                  </span>
                )}
              </div>
            )}
            <details className="mt-2 rounded border bg-muted/10 p-2 text-xs">
              <summary className="cursor-pointer text-muted-foreground">
                How this works
              </summary>
              <ul className="mt-1 list-disc space-y-0.5 pl-4 text-muted-foreground">
                <li>
                  Fields marked * are required. “auto if blank” fields can stay
                  empty and the farm picks a capable machine or operator.
                </li>
                <li>
                  {action.readOnly === true
                    ? 'This only reads the farm. Nothing changes.'
                    : action.acceptsDryRun === false
                      ? 'This cannot be previewed; confirming acts right away.'
                      : 'Review runs it on a copy first; nothing is committed until you confirm.'}
                </li>
                <li>
                  Add to plan queues this exact call so several chores can go in
                  one round.
                </li>
              </ul>
            </details>
            {draftRestored ? (
              <p className="mt-2 flex flex-wrap items-center gap-2 rounded border border-dashed px-2 py-1 text-xs text-muted-foreground">
                Picked up where you left off.
                {onResetDraft === undefined ? null : (
                  <Button size="xs" variant="outline" onClick={onResetDraft}>
                    Start fresh
                  </Button>
                )}
              </p>
            ) : null}
            {discardPrompt ? (
              <div
                role="alert"
                className="mt-2 flex flex-wrap items-center gap-2 rounded border border-warning/50 bg-warning/10 px-2 py-1 text-xs"
              >
                <span>Discard your changes?</span>
                <Button
                  size="xs"
                  variant="outline"
                  onClick={() => setDiscardPrompt(false)}
                >
                  Keep editing
                </Button>
                <Button size="xs" variant="destructive" onClick={onCancel}>
                  Discard
                </Button>
              </div>
            ) : null}
          </div>
          <Button size="sm" variant="outline" onClick={onCancel}>
            Close
          </Button>
        </div>

        <div className="min-h-0 flex-1 overflow-auto p-4">
          <ActionWizard
            steps={[
              { id: 'details', label: 'Details' },
              { id: 'review', label: 'Review' },
            ]}
            activeStep={stage === 'step' ? 0 : 1}
            stage={stage === 'receipt' ? 'receipt' : stage}
            busy={busy}
            canNext={ready}
            nextLabel="Review"
            confirmLabel={action.readOnly === true ? 'Run check' : 'Do it'}
            onNext={() => {
              resultAtPreviewStart.current = resultTurnId;
              setStage('preview');
              if (action.acceptsDryRun === false) return;
              onPreview();
            }}
            onBack={() => setStage('step')}
            onConfirm={onConfirm}
            onClose={onCancel}
            closeLabel="Done"
            receipt={
              <ReceiptStage
                action={action}
                choice={choice}
                hint={hint}
                lastResult={lastResult}
                onDoAnother={() => {
                  // Keep the chosen target and commodity; put the numbers back
                  // to their defaults so a second pass is not a copy of the first.
                  const defaults = defaultChoice(action);
                  for (const input of action.inputs) {
                    const next = defaults.values[input.key];
                    if (typeof next !== 'number') continue;
                    if (choice.values[input.key] === next) continue;
                    onChange(input.key, next);
                  }
                  setStage('step');
                  setTouched(new Set());
                  setAcknowledged(false);
                }}
                onEdit={() => setStage('step')}
                onOpenTool={onOpenTool}
              />
            }
            preview={
              <div className="space-y-2">
                <p className="rounded border border-dashed bg-muted/20 px-2 py-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                  Preview — nothing has changed on the farm
                </p>
                {(() => {
                  const summaryText = describeChoice(action, choice);
                  return summaryText.length === 0 ? null : (
                    <p className="rounded border bg-muted/20 px-2 py-1 text-xs text-muted-foreground">
                      {summaryText}
                    </p>
                  );
                })()}
                {summary.length === 0 ? null : (
                  <dl className="space-y-0.5 rounded border bg-muted/20 p-2 text-xs">
                    {summary.map((line) => (
                      <div
                        key={line.label}
                        className="flex items-baseline justify-between gap-3"
                      >
                        <dt className="text-muted-foreground">{line.label}</dt>
                        <dd
                          className={`text-right tabular-nums ${match(line.tone)
                            .with('danger', () => 'text-destructive')
                            .with('warning', () => 'text-warning')
                            .with('success', () => 'text-success')
                            .with('muted', () => 'text-muted-foreground')
                            .otherwise(() => '')}`}
                        >
                          {line.value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                )}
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
                              : `Would change: ${result.changedSections
                                  .map(sectionLabel)
                                  .join(', ')}`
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
                {preview.map((result, index) => (
                  <SettlementDetails
                    key={`${result.name}-${index}`}
                    result={result}
                  />
                ))}
                {errorOutcome === undefined ? (
                  <ErrorState error={error} />
                ) : (
                  <>
                    <OutcomeBanner
                      result={errorOutcome}
                      onOpenTool={onOpenTool}
                    />
                    <RejectionWitness
                      outcome={errorOutcome}
                      error={error}
                      action={action}
                      choice={choice}
                      results={lastResult?.results ?? []}
                    />
                    <p className="text-[11px] text-muted-foreground">
                      A failed batch still spends the round it started.
                    </p>
                    {Object.keys(serverErrors).length === 0 ? null : (
                      <div className="flex flex-wrap items-center gap-2 rounded border border-destructive/40 bg-destructive/5 p-2 text-xs">
                        <span>
                          Fix the highlighted field
                          {Object.keys(serverErrors).length === 1 ? '' : 's'}{' '}
                          before retrying.
                        </span>
                        <Button
                          size="xs"
                          variant="outline"
                          onClick={() => setStage('step')}
                        >
                          Back to the form
                        </Button>
                      </div>
                    )}
                  </>
                )}
              </div>
            }
          >
            <div className="space-y-4">
              {action.targets.length === 0 ? null : (
                <FormSection
                  title="Where"
                  note="Pick the field, herd or incident this chore works on."
                >
                  <div className="text-sm">
                    <select
                      aria-label="Target"
                      data-field
                      className="w-full rounded-lg border bg-background px-2 py-2"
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
                </FormSection>
              )}

              {requiredInputsOf(action).length === 0 ? null : (
                <FormSection
                  title="What you need"
                  note="Fields marked * are required before Review."
                >
                  {requiredInputsOf(action).map(renderInput)}
                </FormSection>
              )}

              {optionalInputs.length === 0 ? null : (
                <details className="rounded-lg border p-2">
                  <summary className="cursor-pointer text-sm text-muted-foreground">
                    More options ({optionalInputs.length})
                  </summary>
                  <div className="mt-2 space-y-3">
                    {optionalInputs.map(renderInput)}
                  </div>
                </details>
              )}

              {addedInputs.map((input) => (
                <div
                  key={input.key}
                  className="rounded-lg border border-dashed p-2"
                >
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
                <details className="rounded-lg border p-2">
                  <summary className="cursor-pointer text-sm text-muted-foreground">
                    More arguments ({moreInputs.length - addedKeys.size})
                  </summary>
                  <input
                    aria-label="Search arguments"
                    placeholder="Search arguments by name"
                    className="mt-2 w-full rounded-lg border bg-background px-2 py-1 text-sm"
                    value={argQuery}
                    onChange={(event) => setArgQuery(event.target.value)}
                  />
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    {argMatches.length} matching · showing {argShown.length}
                    {argMatches.length > argShown.length
                      ? ' · type to narrow'
                      : ''}
                  </p>
                  <div className="mt-2 space-y-2">
                    {virtualizeArgs ? (
                      <List
                        tagName="ul"
                        style={{ maxHeight: 320 }}
                        rowCount={argEntries.length}
                        rowHeight={argRowHeight}
                        rowComponent={ArgRow}
                        rowProps={{ entries: argEntries, onAdd: addArgument }}
                        rowKey={argRowKey}
                        defaultHeight={320}
                        overscanCount={4}
                        listRef={argListRef}
                        onFocus={keepFocusedRowVisible(argListRef)}
                      />
                    ) : (
                      [...argGroups.entries()].map(([group, entries]) => (
                        <div key={group}>
                          <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                            {group}
                          </p>
                          <ul className="space-y-1">
                            {entries.map((input) => (
                              <li
                                key={input.key}
                                className="flex flex-wrap items-center gap-2 rounded border px-2 py-1 text-xs"
                              >
                                <div className="min-w-0 flex-1">
                                  <span className="font-medium">
                                    {input.label}
                                  </span>{' '}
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
                                  onClick={() => addArgument(input)}
                                >
                                  Add
                                </Button>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))
                    )}
                    {argShown.length === 0 ? (
                      <p className="text-xs text-muted-foreground">
                        No matching argument.
                      </p>
                    ) : null}
                  </div>
                </details>
              )}

              {summary.length === 0 && action.readOnly !== true ? null : (
                <FormSection title="The deal">
                  {summary.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      No cash moves. The farm settles this from state.
                    </p>
                  ) : (
                    <dl className="space-y-1 rounded-lg border bg-muted/20 p-2 text-xs">
                      {summary.map((line) => (
                        <div
                          key={line.label}
                          className="flex items-baseline justify-between gap-3"
                        >
                          <dt className="text-muted-foreground">
                            {line.label}
                          </dt>
                          <dd
                            className={`text-right tabular-nums ${match(
                              line.tone,
                            )
                              .with('danger', () => 'text-destructive')
                              .with('warning', () => 'text-warning')
                              .with('success', () => 'text-success')
                              .with('muted', () => 'text-muted-foreground')
                              .otherwise(() => '')}`}
                          >
                            {line.value}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  )}
                </FormSection>
              )}

              {action.risk !== 'irreversible' ? null : (
                <label className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/5 p-2 text-xs">
                  <input
                    type="checkbox"
                    className="mt-0.5"
                    checked={acknowledged}
                    onChange={(event) => setAcknowledged(event.target.checked)}
                  />
                  <span>
                    I understand this cannot be undone from the game.
                    {summary.length === 0 ? null : (
                      <>
                        {' '}
                        You are about to commit:{' '}
                        {summary
                          .map((line) => `${line.label} ${line.value}`)
                          .join(' · ')}
                        .
                      </>
                    )}
                  </span>
                </label>
              )}

              {action.inputs.length === 0 && action.targets.length === 0 ? (
                <p className="rounded-lg border bg-muted/20 p-2 text-sm text-muted-foreground">
                  {action.readOnly === true
                    ? 'One click. The farm reads the answer and nothing changes.'
                    : 'One click. The farm runs this with its own defaults.'}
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

              {(() => {
                const required = requiredInputsOf(action);
                if (required.length === 0) return null;
                const missing = required.filter((input) => {
                  const value = choice.values[input.key];
                  return value === undefined || value === '';
                });
                return (
                  <p className="text-xs text-muted-foreground">
                    {required.length - missing.length} of {required.length}{' '}
                    required fields filled
                    {missing.length === 0
                      ? ''
                      : ` · still needed: ${missing
                          .map((input) => input.label)
                          .join(', ')}`}
                  </p>
                );
              })()}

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
                  {action.risk === 'irreversible' && !acknowledged ? (
                    <p>Confirm that you understand this cannot be undone.</p>
                  ) : null}
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                {onAddToPlan === undefined ? null : (
                  <>
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={
                        !ready || busy || planBlockedReason !== undefined
                      }
                      title={planBlockedReason}
                      data-game-action="add-to-plan"
                      onClick={onAddToPlan}
                    >
                      Add to plan
                    </Button>
                    {planBlockedReason === undefined ? null : (
                      <span className="self-center text-xs text-muted-foreground">
                        {planBlockedReason}
                      </span>
                    )}
                  </>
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

type ArgEntry = {
  readonly input: GameInput;
  readonly group: string;
  readonly first: boolean;
};

type ArgRowProps = {
  entries: readonly ArgEntry[];
  onAdd: (input: GameInput) => void;
};

function ArgRow({
  index,
  entries,
  onAdd,
  style,
  ariaAttributes,
}: RowComponentProps<ArgRowProps>) {
  const entry = entries[index];
  if (entry === undefined) return null;
  const input = entry.input;
  return (
    <li {...ariaAttributes} style={style} className="pb-1">
      {entry.first ? (
        <p className="pt-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
          {entry.group}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-2 rounded border px-2 py-1 text-xs">
        <div className="min-w-0 flex-1">
          <span className="font-medium">{input.label}</span>{' '}
          <span className="font-mono text-[10px] text-muted-foreground">
            {input.key}
          </span>
          {inputHintText(input) === undefined ? null : (
            <p className="text-muted-foreground">{inputHintText(input)}</p>
          )}
        </div>
        <Button size="sm" variant="outline" onClick={() => onAdd(input)}>
          Add
        </Button>
      </div>
    </li>
  );
}

function argRowKey(index: number, data: ArgRowProps): string {
  return data.entries[index]?.input.key ?? String(index);
}

function keepFocusedRowVisible(listRef: {
  readonly current: ListImperativeAPI | null;
}): (event: FocusEvent<HTMLElement>) => void {
  return (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const position = target
      .closest('[aria-posinset]')
      ?.getAttribute('aria-posinset');
    if (position === null || position === undefined) return;
    const index = Number(position) - 1;
    if (Number.isInteger(index) && index >= 0) {
      listRef.current?.scrollToRow({ index });
    }
  };
}

function requiredInputsOf(action: GameActionView): GameInput[] {
  return action.inputs.filter((input) => input.optional !== true);
}

function FormSection({
  title,
  note,
  children,
}: {
  title: string;
  note?: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-2">
      <h3 className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
        {title}
      </h3>
      {note === undefined ? null : (
        <p className="text-xs text-muted-foreground">{note}</p>
      )}
      {children}
    </section>
  );
}

function receiptParty(action: GameActionView, choice: GameChoice): string {
  const target = action.targets.find((entry) => entry.id === choice.targetId);
  if (target !== undefined) return target.label;
  for (const input of action.inputs) {
    const value = choice.values[input.key];
    const option = input.options?.find(
      (entry) => entry.value === String(value),
    );
    if (option !== undefined) return option.label;
  }
  return action.label;
}

type CallResult = TurnResultView['results'][number];

/** One batch call as the shared receipt shows it: fate, evidence and lines. */
function receiptCall(result: CallResult): ToolReceiptCall {
  const outcome = classifyOutcome(result);
  const fate: CallFate =
    result.status === 'queued'
      ? 'queued'
      : result.status === 'partial'
        ? 'partial'
        : outcome === 'held'
          ? 'held'
          : outcome === 'ok'
            ? 'ok'
            : result.status === 'error'
              ? 'error'
              : 'rejected';
  return {
    name: result.name === undefined ? 'Call' : toolLabel(result.name),
    fate,
    ...(result.code === undefined ? {} : { code: result.code }),
    ...(result.message === undefined ? {} : { message: result.message }),
    ...(result.dedupeOutcome === 'cached' ? { replayed: true } : {}),
    ...(result.rolledBack === true ? { rolledBack: true } : {}),
    ...(result.kept === true ? { kept: true } : {}),
    ...(result.failedIndex === undefined
      ? {}
      : { failedIndex: result.failedIndex }),
    // Only a fully settled call may label its detail lines settled; a queued,
    // held or rejected call publishes a projection, not a settlement.
    lines: receiptLinesFromDetails(
      result.preview?.details ?? result.details,
      fate === 'ok' ? 'settled' : 'estimate',
    ),
  };
}

/**
 * Before/after cash, only when a call publishes both under their exact keys.
 * The receipt never reconstructs one side from a delta.
 */
function cashSpan(results: readonly CallResult[]): {
  cashBeforeCents?: number;
  cashAfterCents?: number;
} {
  for (const result of results) {
    const before = result.details?.['cashBeforeCents'];
    const after = result.details?.['cashAfterCents'];
    if (typeof before === 'number' && typeof after === 'number') {
      return { cashBeforeCents: before, cashAfterCents: after };
    }
  }
  return {};
}

const RECEIPT_FLAVOR: Readonly<Record<string, string>> = {
  'order-input': 'The supplier has it on the truck; it lands next morning.',
  plant: 'The field is in the ground plan now.',
  harvest: 'The bin and the books both know about this load.',
  spray: 'The pass is on the label record and the field log.',
  fertilize: 'The nutrient goes on the field record; watch the soil test next.',
  sell: 'The elevator ticket and the cash book now agree.',
  'buy-livestock':
    'The herd book has the new head, with starter feed reserved.',
  'buy-machine': 'The dealer paperwork is done; the machine is on your fleet.',
  'hire-worker':
    'The crew roster has a new hand, ramping up over the next days.',
  lime: 'The lime plan is recorded; pH moves slowly, so check it next season.',
};

function ReceiptStage({
  action,
  choice,
  hint,
  lastResult,
  onDoAnother,
  onEdit,
  onOpenTool,
}: {
  action: GameActionView;
  choice: GameChoice;
  hint?: string;
  lastResult?: TurnResultView;
  onDoAnother: () => void;
  onEdit: () => void;
  onOpenTool?: (tool: string) => void;
}) {
  const summaryText = describeChoice(action, choice);
  const flavor = RECEIPT_FLAVOR[action.id];
  const lesson = lessonFor(action.id);
  const party = receiptParty(action, choice);
  const calls = (lastResult?.results ?? []).map(receiptCall);
  const cash = cashSpan(lastResult?.results ?? []);
  return (
    <div className="fb-rise space-y-2" aria-live="polite">
      <div className="rounded-lg border bg-muted/20 p-2 text-xs text-muted-foreground">
        <div className="flex items-center gap-2">
          <Monogram name={party} />
          <span className="min-w-0 flex-1">
            <span className="font-medium text-foreground">Receipt · </span>
            {summaryText.length === 0 ? action.label : summaryText}
          </span>
          {lastResult === undefined ? null : <ReceiptSeal ok={lastResult.ok} />}
        </div>
      </div>
      {lastResult === undefined ? (
        <p className="text-sm text-muted-foreground">
          Nothing has come back yet.
        </p>
      ) : (
        <>
          <ToolReceipt
            title="Tool receipt"
            subtitle={party}
            calls={calls}
            {...cash}
            footer={
              <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
                {lastResult.ok
                  ? 'Engine-settled amounts'
                  : 'Fates are the engine’s; each call reports its own outcome'}
              </span>
            }
          />
          {lastResult.results.map((result, index) => {
            const check = ticketCheck(result.details);
            if (check === undefined || check.matches) return null;
            return (
              <div
                key={`receipt-check-${result.name ?? 'action'}-${index}`}
                role="alert"
                className="rounded border border-warning/50 bg-warning/10 p-2 text-[11px]"
              >
                <span className="font-medium">
                  {toolLabel(result.name ?? 'Action')} lines do not add up
                </span>
                <p className="mt-1 flex flex-wrap gap-x-3 tabular-nums text-muted-foreground">
                  <span>
                    Lines:{' '}
                    <span className="font-mono">
                      {money(check.componentsCents)}
                    </span>
                  </span>
                  <span>
                    Net:{' '}
                    <span className="font-mono">{money(check.netCents)}</span>
                  </span>
                  <span>
                    Difference:{' '}
                    <span className="font-mono">
                      {money(check.differenceCents)}
                    </span>
                  </span>
                </p>
              </div>
            );
          })}
          <OutcomeBanner result={lastResult} onOpenTool={onOpenTool} />
          {lastResult.results.map((result, index) => (
            <OutcomeBanner
              key={`${result.name ?? 'action'}-${index}`}
              result={result}
              onOpenTool={onOpenTool}
            />
          ))}
          <p className="rounded-lg border bg-muted/20 p-2 text-xs">
            {action.readOnly === true
              ? 'That is the answer. Nothing on the farm changed.'
              : `That is done: ${explainCode(lastResult.code)}`}
            {flavor === undefined || !lastResult.ok ? '' : ` ${flavor}`}
          </p>
        </>
      )}
      {hint === undefined && lesson === undefined ? null : (
        <div className="space-y-1 rounded-lg border border-primary/30 bg-primary/5 p-2 text-xs">
          {hint === undefined ? null : (
            <p>
              <span className="font-medium">Farm tip: </span>
              {hint}
            </p>
          )}
          {lesson === undefined ? null : (
            <p>
              <span className="font-medium">You just learned: </span>
              {lesson.why}
            </p>
          )}
        </div>
      )}
      <div className="flex flex-wrap gap-2 pt-1">
        <Button size="sm" variant="outline" onClick={onDoAnother}>
          Do another
        </Button>
        <Button size="sm" variant="ghost" onClick={onEdit}>
          {lastResult !== undefined && !lastResult.ok
            ? 'Fix and retry'
            : 'Edit'}
        </Button>
      </div>
    </div>
  );
}

function SettlementDetails({ result }: { result: PreviewResult }) {
  const ticket = settlementPreview(result.details);
  const waterfall = ticketWaterfall(result.details);
  const check = ticketCheck(result.details);
  const math = Object.keys(result.details ?? {})
    .map((key) => [key, explainTicketLine(key)] as const)
    .filter(
      (entry): entry is readonly [string, string] => entry[1] !== undefined,
    );
  if (ticket === undefined && waterfall.length === 0 && math.length === 0) {
    return null;
  }
  const toolName = toolLabel(result.name);
  return (
    <div className="space-y-1">
      {ticket === undefined ? null : (
        <SettlementTicket
          subtitle={
            settlementPathLabel(result.name) === undefined
              ? toolName
              : `${toolName} · ${settlementPathLabel(result.name)}`
          }
          rows={ticket.rows}
          netCents={ticket.netCents}
        />
      )}
      {ticket === undefined ? null : (
        <p className="text-[11px] text-muted-foreground">
          {ticket.namedReceipt === undefined
            ? 'Named receipt state not published.'
            : `Named receipt: ${ticket.namedReceipt}.`}
          {ticket.notPublished.length === 0
            ? ''
            : ` Not published: ${ticket.notPublished.join(', ')}.`}
          {ticket.truncated ? ' Detail payload was truncated by the engine.' : ''}
        </p>
      )}
      {waterfall.length === 0 ? null : (
        <LedgerTable
          title={`${toolLabel(result.name)} line items`}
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
            <span className="font-medium">Ticket lines do not add up</span>
          </span>
          <p className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 tabular-nums">
            <span>
              Lines:{' '}
              <span className="font-mono">{money(check.componentsCents)}</span>
            </span>
            <span>
              Net: <span className="font-mono">{money(check.netCents)}</span>
            </span>
            <span>
              Difference:{' '}
              <span className="font-mono">{money(check.differenceCents)}</span>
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
                <span className="font-medium">{ticketLabel(key)}</span>:{' '}
                {explanation}
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

/**
 * One rejected attempt grouped as a witness: the plain sentence, the field it
 * named with the value that was sent, and the canonical state hash and NAV
 * when the engine published them. An absent value is named, never shown as 0.
 */
function RejectionWitness({
  outcome,
  error,
  action,
  choice,
  results,
}: {
  outcome: TurnResultLike;
  error: unknown;
  action: GameActionView;
  choice: GameChoice;
  results: readonly CallResult[];
}) {
  const sentence =
    outcome.code === undefined ? undefined : explainCode(outcome.code);
  const fieldErrors = Object.entries(serverFieldErrors(error));
  const failed =
    results.find((result) => result.ok === false) ?? results[0];
  const hash = failed?.stateHash;
  const hashBefore = failed?.stateHashBefore;
  const nav = failed?.navCents;
  const navBefore = failed?.navCentsBefore;
  const labelForField = (key: string): string => {
    const input = action.inputs.find(
      (entry) => argFamily(entry.key) === argFamily(key),
    );
    return input?.label ?? key;
  };
  const valueForField = (key: string): string => {
    const input = action.inputs.find(
      (entry) => argFamily(entry.key) === argFamily(key),
    );
    const value = input === undefined ? undefined : choice.values[input.key];
    if (value === undefined || value === '') return 'blank';
    return typeof value === 'string' ? value : String(value);
  };
  return (
    <div className="space-y-1 rounded border border-destructive/40 bg-destructive/5 p-2 text-xs">
      <p className="font-medium">Rejected attempt</p>
      <p>
        {sentence ??
          outcome.message ??
          'The engine refused this attempt without a player sentence.'}
      </p>
      <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5">
        <dt className="text-muted-foreground">Field</dt>
        <dd className="text-right">
          {fieldErrors.length === 0
            ? 'Not named - the whole call was refused'
            : fieldErrors
                .map(
                  ([key]) =>
                    `${labelForField(key)} (sent ${valueForField(key)}, unchanged)`,
                )
                .join(' · ')}
        </dd>
        <dt className="text-muted-foreground">State hash</dt>
        <dd className="text-right font-mono">
          {hash === undefined
            ? 'Not published'
            : hashBefore === undefined
              ? shortHash(hash)
              : hashBefore === hash
                ? `${shortHash(hash)} · unchanged`
                : `${shortHash(hashBefore)} → ${shortHash(hash)}`}
        </dd>
        <dt className="text-muted-foreground">Net asset value</dt>
        <dd className="text-right tabular-nums">
          {nav === undefined
            ? 'Not published'
            : navBefore === undefined
              ? money(nav)
              : `${money(navBefore)} → ${money(nav)}`}
        </dd>
        <dt className="text-muted-foreground">Lots affected</dt>
        <dd className="text-right">Not published (the refusal omits it)</dd>
      </dl>
    </div>
  );
}

function serverFieldErrors(error: unknown): Record<string, string> {
  const record = asRecord(error);
  const details = asRecord(record['details']);
  const field =
    typeof details['field'] === 'string' ? details['field'] : undefined;
  const reason =
    typeof details['reason'] === 'string'
      ? details['reason']
      : typeof record['message'] === 'string'
        ? record['message']
        : undefined;
  if (field === undefined || reason === undefined) return {};
  return { [field]: reason };
}

function outcomeFromError(error: unknown): TurnResultLike | undefined {
  const record = asRecord(error);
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
