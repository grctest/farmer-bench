import { useEffect, useMemo, useRef, useState } from 'react';
import { api } from '@/api/client';
import type {
  BatchCall,
  CreateSessionRequest,
  PreviewResult,
  SessionDetail,
  TurnContext,
  TurnResultView,
} from '@/api/types.ts';
import { withErrorBoundary } from '@/components/common/error-boundary';
import { SessionList } from '@/components/common/session-list';
import { ErrorState } from '@/components/common/states';
import { AsciiFarm, type FarmSelection } from '@/components/game/ascii-farm';
import { JournalPanel } from '@/components/game/journal-panel';
import { PreviewResults } from '@/components/play/preview-results';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  buildGameActions,
  defaultChoice,
  gameActionsByVerb,
  planGameAction,
  suggestedInputValue,
} from '@/game/action-catalog';
import {
  appendJournal,
  explainCode,
  type JournalCategory,
  type JournalEntry,
  readJournal,
  toolCategory,
} from '@/game/language';
import {
  addPlanEntry,
  canAddToPlan,
  clearPlan,
  emptyPlan,
  type GamePlan,
  movePlanEntry,
  planCallCount,
  planCalls,
  planRounds,
  removePlanEntry,
} from '@/game/plan';
import { buildSuggestions } from '@/game/suggestions';
import {
  buildObjectives,
  type ObjectiveProgress,
  readProgress,
  recordProgress,
} from '@/game/tutorial';
import type { GameActionView, GameChoice, GameInput } from '@/game/types';
import { buildFarmView, farmHeaderLines } from '@/game/view-model';
import { useEventStream } from '@/hooks/use-event-stream';
import { useFocusTrap } from '@/hooks/use-focus-trap';
import { useStore } from '@/hooks/use-store';
import { titleCase } from '@/lib/format';
import { parsePlayQuery, serializePlayQuery } from '@/lib/route-query';
import { devModeStore } from '@/state/ui-state';

const FARM_NAME_KEY = 'farmbench:game:farm-name';

const SESSION_EVENTS = [
  'session_started',
  'turn_requested',
  'turn_resolved',
  'state_changed',
  'phase_advanced',
  'day_advanced',
  'session_completed',
  'session_failed',
  'stream_closed',
] as const;

function Hud({
  context,
  farmName,
}: {
  context: TurnContext;
  farmName: string;
}) {
  const view = buildFarmView(context);
  if (view === undefined) return null;
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {farmName}
          <Badge variant="secondary">Standard · scored</Badge>
        </CardTitle>
        <CardDescription>
          Mouse-first management view. The farm work happens behind the scenes.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-1 font-mono text-xs">
        {farmHeaderLines(view).map((line) => (
          <p key={line}>{line}</p>
        ))}
        {view.weather === undefined ? null : (
          <p className="text-muted-foreground">
            Weather {view.weather.highC ?? '?'}°/{view.weather.lowC ?? '?'}° ·
            rain {view.weather.precipMm ?? 0} mm
            {view.weather.today === undefined ? '' : ` · ${view.weather.today}`}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

function Objectives({
  objectives,
}: {
  objectives: ReturnType<typeof buildObjectives>;
}) {
  const done = objectives.filter((objective) => objective.done).length;
  return (
    <Card>
      <CardHeader>
        <CardTitle>First week</CardTitle>
        <CardDescription>
          {done}/{objectives.length} objectives complete.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="space-y-1 text-sm">
          {objectives.map((objective) => (
            <li key={objective.id} className="flex gap-2">
              <span aria-hidden="true" className="font-mono">
                {objective.done ? '[x]' : '[ ]'}
              </span>
              <span>
                <span
                  className={objective.done ? 'line-through opacity-60' : ''}
                >
                  {objective.label}
                </span>
                {objective.done ? null : (
                  <span className="block text-xs text-muted-foreground">
                    {objective.hint}
                  </span>
                )}
              </span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

function ActionDialog({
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
  onCancel,
  onManual,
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
  onCancel: () => void;
  onManual?: () => void;
}) {
  const dialogRef = useFocusTrap<HTMLDivElement>(true);
  const plan = planGameAction(action, choice);
  const ready =
    (action.targetEntity === undefined || choice.targetId !== undefined) &&
    action.inputs.every((input) => {
      if (input.allowEmpty === true) return true;
      const value = choice.values[input.key];
      return value !== undefined && value !== '';
    });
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
          </div>
          <Button size="sm" variant="outline" onClick={onCancel}>
            Close
          </Button>
        </div>

        <div className="mt-4 space-y-3">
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
                    {target.detail === undefined ? '' : ` · ${target.detail}`}
                  </option>
                ))}
              </select>
              {action.targets.find((target) => target.id === choice.targetId)
                ?.detail === undefined ? null : (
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

          {action.inputs.map((input) => (
            <GameInputControl
              key={input.key}
              input={input}
              value={choice.values[input.key]}
              suggested={suggestions[input.key]}
              onChange={(value) => onChange(input.key, value)}
            />
          ))}

          {action.inputs.length === 0 && action.targets.length === 0 ? (
            <p className="text-sm text-muted-foreground">No choices needed.</p>
          ) : null}
        </div>

        {devMode ? (
          <details className="mt-3 rounded border p-2">
            <summary className="cursor-pointer text-xs text-muted-foreground">
              Developer: underlying call
            </summary>
            <pre className="mt-1 max-h-40 overflow-auto text-[11px]">
              {JSON.stringify(plan.calls, null, 2)}
            </pre>
          </details>
        ) : null}

        <PreviewResults results={preview} />

        <div className="mt-4 flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={!ready || busy}
            data-game-action="preview"
            onClick={onPreview}
          >
            Preview
          </Button>
          <Button
            size="sm"
            disabled={!ready || busy}
            data-game-action="confirm"
            onClick={onConfirm}
          >
            Do it
          </Button>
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
          <Button size="sm" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          {onManual === undefined ? null : (
            <Button size="sm" variant="ghost" onClick={onManual}>
              Advanced: manual mode
            </Button>
          )}
        </div>
      </div>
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

function GameScreenInner() {
  const [sessionId, setSessionId] = useState<string | undefined>();
  const [detail, setDetail] = useState<SessionDetail | undefined>();
  const [error, setError] = useState<unknown>();
  const [busy, setBusy] = useState(false);
  const [selection, setSelection] = useState<FarmSelection>();
  const [activeAction, setActiveAction] = useState<
    GameActionView | undefined
  >();
  const [choice, setChoice] = useState<GameChoice>({ values: {} });
  const [preview, setPreview] = useState<PreviewResult[]>([]);
  const [lastResult, setLastResult] = useState<TurnResultView | undefined>();
  const [journal, setJournal] = useState<JournalEntry[]>([]);
  const [pulse, setPulse] = useState(0);
  const [plan, setPlan] = useState<GamePlan>(emptyPlan);
  const [planPreview, setPlanPreview] = useState<PreviewResult[]>([]);
  const [progress, setProgress] = useState<ObjectiveProgress>({
    planted: false,
    tended: false,
    harvested: false,
    sold: false,
  });
  const [farmName, setFarmName] = useState('Sunrise Acres');
  const [participant, setParticipant] = useState('local');
  const [days, setDays] = useState('365');
  const [blindSeed, setBlindSeed] = useState(false);
  const devMode = useStore(devModeStore);

  useEffect(() => {
    const sync = () =>
      setSessionId(parsePlayQuery(window.location.search).session);
    sync();
    window.addEventListener('popstate', sync);
    try {
      const stored = window.localStorage.getItem(FARM_NAME_KEY);
      if (stored !== null && stored.length > 0) setFarmName(stored);
    } catch {
      // ignore storage failures
    }
    return () => window.removeEventListener('popstate', sync);
  }, []);

  const refresh = async (id: string): Promise<void> => {
    try {
      setDetail(await api.getSession(id));
      setError(undefined);
    } catch (cause) {
      setError(cause);
    }
  };

  useEffect(() => {
    setDetail(undefined);
    setLastResult(undefined);
    setActiveAction(undefined);
    setSelection(undefined);
    if (sessionId === undefined) return;
    setProgress(readProgress(sessionId));
    setJournal(readJournal(sessionId));
    void refresh(sessionId);
  }, [sessionId]);

  useEventStream({
    url:
      sessionId === undefined
        ? undefined
        : `/api/sessions/${encodeURIComponent(sessionId)}/events`,
    events: [...SESSION_EVENTS],
    onEvent: () => {
      if (sessionId !== undefined) void refresh(sessionId);
    },
  });

  const context = detail?.context;
  const session = detail?.session;
  const view = buildFarmView(context);
  const actions = useMemo(() => buildGameActions(context), [context]);
  const objectives = useMemo(
    () => buildObjectives(context, progress),
    [context, progress],
  );
  const grouped = gameActionsByVerb(
    actions.filter((action) => action.verb !== 'advance'),
  );
  const advanceActions = actions.filter((action) => action.verb === 'advance');
  const suggestions = useMemo(() => {
    if (activeAction === undefined) return {};
    const result: Record<string, number> = {};
    for (const input of activeAction.inputs) {
      const suggested = suggestedInputValue({
        action: activeAction,
        choice,
        context,
        key: input.key,
      });
      if (suggested !== undefined) result[input.key] = suggested;
    }
    return result;
  }, [activeAction, choice, context]);
  const farmSuggestions = useMemo(() => buildSuggestions(context), [context]);
  const planCheck =
    activeAction === undefined
      ? undefined
      : canAddToPlan(plan, planGameAction(activeAction, choice).calls);

  const act = async (run: () => Promise<void>): Promise<void> => {
    setBusy(true);
    setError(undefined);
    try {
      await run();
    } catch (cause) {
      setError(cause);
    } finally {
      setBusy(false);
    }
  };

  const openAction = (action: GameActionView): void => {
    const base = defaultChoice(action);
    const selectedTarget =
      selection !== undefined && action.targetEntity === selection.kind
        ? selection.id
        : undefined;
    setActiveAction(action);
    setChoice({
      ...base,
      ...(selectedTarget === undefined ? {} : { targetId: selectedTarget }),
    });
    setPreview([]);
  };

  const startFarm = (): void => {
    const body: CreateSessionRequest = {
      mode: 'manual',
      participant,
      ...(days.trim() === '' ? {} : { days: Number(days) }),
      ...(blindSeed ? { blindSeed: true } : {}),
    };
    void act(async () => {
      try {
        window.localStorage.setItem(FARM_NAME_KEY, farmName);
      } catch {
        // ignore storage failures
      }
      const response = await api.createSession(body);
      window.history.pushState(
        null,
        '',
        `/game?${serializePlayQuery({ session: response.session.sessionId })}`,
      );
      setSessionId(response.session.sessionId);
    });
  };

  const recordTurnResult = (
    result: TurnResultView,
    title: string,
    calls: readonly BatchCall[],
    category: JournalCategory,
  ): void => {
    if (sessionId === undefined || context === undefined) return;
    setLastResult(result);
    setJournal(
      appendJournal(sessionId, {
        day: context.session.day,
        phase: context.session.phase,
        title,
        code: result.code,
        lines:
          result.results.length === 0
            ? [explainCode(result.code)]
            : result.results.map((entry) => {
                const ignored =
                  entry.ignoredArgs === undefined ||
                  entry.ignoredArgs.length === 0
                    ? ''
                    : ` (the farm ignored: ${entry.ignoredArgs.join(', ')})`;
                return `${entry.name ?? 'action'}: ${explainCode(
                  entry.code,
                )}${entry.message === undefined ? '' : ` - ${entry.message}`}${ignored}`;
              }),
        category,
        calls: JSON.stringify(calls, null, 2),
      }),
    );
    setPulse((value) => value + 1);
  };

  const confirmAction = (): void => {
    if (
      activeAction === undefined ||
      context === undefined ||
      sessionId === undefined
    ) {
      return;
    }
    const planned = planGameAction(activeAction, choice);
    const actionId = activeAction.id;
    const label = activeAction.label;
    const category = toolCategory(activeAction.toolName);
    void act(async () => {
      const response = await api.submitTurn(sessionId, {
        turnId: context.turnId,
        calls: [...planned.calls],
      });
      recordTurnResult(response.result, label, planned.calls, category);
      setProgress(recordProgress(sessionId, actionId));
      setActiveAction(undefined);
      setPreview([]);
      await refresh(sessionId);
    });
  };

  const addToPlan = (): void => {
    if (activeAction === undefined) return;
    const planned = planGameAction(activeAction, choice);
    try {
      setPlan((current) =>
        addPlanEntry(current, {
          actionId: activeAction.id,
          label: activeAction.label,
          calls: planned.calls,
        }),
      );
      setActiveAction(undefined);
      setPreview([]);
    } catch (cause) {
      setError(cause);
    }
  };

  const runPlan = (): void => {
    if (
      sessionId === undefined ||
      context === undefined ||
      plan.entries.length === 0
    ) {
      return;
    }
    const calls = planCalls(plan);
    const count = plan.entries.length;
    void act(async () => {
      const response = await api.submitTurn(sessionId, {
        turnId: context.turnId,
        calls,
      });
      recordTurnResult(
        response.result,
        `Plan: ${count} chore${count === 1 ? '' : 's'}`,
        calls,
        'other',
      );
      setPlan(clearPlan());
      setPlanPreview([]);
      await refresh(sessionId);
    });
  };

  const previewPlan = (): void => {
    if (sessionId === undefined || plan.entries.length === 0) return;
    void act(async () => {
      const response = await api.previewCalls(sessionId, planCalls(plan));
      setPlanPreview(response.results);
    });
  };

  const advance = (to: 'phase' | 'day'): void => {
    if (sessionId === undefined) return;
    void act(async () => {
      const response = await api.advanceSession(sessionId, to);
      setLastResult(response.result);
      await refresh(sessionId);
    });
  };

  const leave = (): void => {
    if (sessionId === undefined) return;
    void act(async () => {
      await api.stopSession(sessionId);
      window.history.pushState(null, '', '/game');
      setSessionId(undefined);
    });
  };

  const confirmRef = useRef<() => void>(() => {});
  confirmRef.current = confirmAction;
  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        setActiveAction(undefined);
        setPreview([]);
      }
      if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
        event.preventDefault();
        confirmRef.current();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (sessionId === undefined) {
    return (
      <div className="space-y-5">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">
            Guided farm
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">
            Start a farm
          </h1>
          <p className="text-sm text-muted-foreground">
            Pick chores from a menu, confirm the cost, and the farm work is
            handled for you. Standard scored run, exact round parity.
          </p>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>New farm</CardTitle>
            <CardDescription>
              Same benchmark, friendlier controls. No tool names or JSON.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="text-sm">
                <span className="mb-1 block text-muted-foreground">
                  Farm name
                </span>
                <Input
                  aria-label="Farm name"
                  value={farmName}
                  onChange={(event) => setFarmName(event.target.value)}
                />
              </div>
              <div className="text-sm">
                <span className="mb-1 block text-muted-foreground">
                  Farmer name
                </span>
                <Input
                  aria-label="Farmer name"
                  value={participant}
                  onChange={(event) => setParticipant(event.target.value)}
                />
              </div>
              <div className="text-sm">
                <span className="mb-1 block text-muted-foreground">
                  Horizon (days)
                </span>
                <Input
                  aria-label="Horizon (days)"
                  value={days}
                  onChange={(event) => setDays(event.target.value)}
                />
              </div>
              <label className="flex items-center gap-2 pt-6 text-sm">
                <input
                  type="checkbox"
                  checked={blindSeed}
                  onChange={(event) => setBlindSeed(event.target.checked)}
                />
                Blind seed
              </label>
            </div>
            <Button onClick={startFarm} disabled={busy}>
              Start farming
            </Button>
            <ErrorState error={error} />
          </CardContent>
        </Card>
        <SessionList
          title="Continue a farm"
          onOpen={(id) => {
            window.history.pushState(
              null,
              '',
              `/game?${serializePlayQuery({ session: id })}`,
            );
            setSessionId(id);
          }}
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="text-xl font-semibold tracking-tight">Guided farm</h1>
        {session === undefined ? null : (
          <>
            <Badge variant="secondary">{session.autonomyLabel}</Badge>
            <Badge variant="outline">{session.status}</Badge>
            <Badge variant="outline">
              day {session.day} · {session.phase}
            </Badge>
            <Badge variant="outline">{session.roundsLeft} actions left</Badge>
          </>
        )}
        <div className="ml-auto flex gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => advance('phase')}
            disabled={busy}
          >
            Finish phase
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => advance('day')}
            disabled={busy}
          >
            Next day
          </Button>
          <Button size="sm" variant="outline" onClick={leave} disabled={busy}>
            End run
          </Button>
        </div>
      </div>

      <ErrorState error={error} />

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <div className="space-y-4">
          {context === undefined ? (
            <Card>
              <CardContent className="py-8 text-sm text-muted-foreground">
                {session?.status === 'paused'
                  ? 'This farm is paused. Open it from the sessions list to resume.'
                  : 'Loading the farm…'}
              </CardContent>
            </Card>
          ) : (
            <>
              <div key={pulse} className="fb-rise">
                <AsciiFarm
                  fields={view?.fields ?? []}
                  herds={view?.herds ?? []}
                  buildings={view?.buildings ?? []}
                  selection={selection}
                  onSelect={(kind, id) => setSelection({ kind, id })}
                />
              </div>
              <Card>
                <CardHeader>
                  <CardTitle>What will you do?</CardTitle>
                  <CardDescription>
                    Pick one chore. Each confirmed action uses one round; the
                    dispatcher batches the work.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {grouped.map((group) => (
                    <section key={group.verb}>
                      <h3 className="mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                        {titleCase(group.verb)}
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {group.actions.map((action) => (
                          <Button
                            key={action.id}
                            size="sm"
                            variant={action.available ? 'outline' : 'ghost'}
                            disabled={!action.available}
                            data-game-action={action.id}
                            title={action.reason ?? action.description}
                            onClick={() => openAction(action)}
                          >
                            {action.label}
                          </Button>
                        ))}
                      </div>
                    </section>
                  ))}
                  <div className="flex flex-wrap gap-2 border-t pt-3">
                    {advanceActions.map((action) => (
                      <Button
                        key={action.id}
                        size="sm"
                        variant="outline"
                        disabled={!action.available || busy}
                        title={action.reason ?? action.description}
                        onClick={() => openAction(action)}
                      >
                        {action.label}
                      </Button>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Plan</CardTitle>
                  <CardDescription>
                    {plan.entries.length} chore
                    {plan.entries.length === 1 ? '' : 's'} ·{' '}
                    {planCallCount(plan)} calls · {planRounds(plan)} round
                    {session === undefined
                      ? ''
                      : ` · ${session.roundsLeft} left`}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2">
                  {plan.entries.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      Add chores to run several in one round.
                    </p>
                  ) : (
                    <ol className="space-y-1">
                      {plan.entries.map((entry, index) => (
                        <li
                          key={entry.id}
                          className="flex flex-wrap items-center gap-2 rounded border px-2 py-1 text-sm"
                        >
                          <span>{entry.label}</span>
                          <span className="text-xs text-muted-foreground">
                            {entry.calls.length} call
                            {entry.calls.length === 1 ? '' : 's'}
                          </span>
                          <div className="ml-auto flex gap-1">
                            <Button
                              size="sm"
                              variant="outline"
                              aria-label={`Move ${entry.label} earlier`}
                              disabled={index === 0}
                              onClick={() =>
                                setPlan((current) =>
                                  movePlanEntry(current, entry.id, -1),
                                )
                              }
                            >
                              ↑
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              aria-label={`Move ${entry.label} later`}
                              disabled={index === plan.entries.length - 1}
                              onClick={() =>
                                setPlan((current) =>
                                  movePlanEntry(current, entry.id, 1),
                                )
                              }
                            >
                              ↓
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              aria-label={`Remove ${entry.label}`}
                              onClick={() =>
                                setPlan((current) =>
                                  removePlanEntry(current, entry.id),
                                )
                              }
                            >
                              ×
                            </Button>
                          </div>
                        </li>
                      ))}
                    </ol>
                  )}
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      disabled={
                        busy ||
                        plan.entries.length === 0 ||
                        (session?.roundsLeft ?? 0) === 0
                      }
                      onClick={runPlan}
                    >
                      Run plan
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busy || plan.entries.length === 0}
                      onClick={previewPlan}
                    >
                      Preview plan
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={plan.entries.length === 0}
                      onClick={() => {
                        setPlan(clearPlan());
                        setPlanPreview([]);
                      }}
                    >
                      Clear
                    </Button>
                  </div>
                  <PreviewResults results={planPreview} />
                </CardContent>
              </Card>
            </>
          )}
        </div>

        <div className="space-y-4">
          {context === undefined ? null : (
            <Hud context={context} farmName={farmName} />
          )}
          <Card>
            <CardHeader>
              <CardTitle>Today at the farm</CardTitle>
              <CardDescription>
                Static hints from the current state.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {farmSuggestions.map((suggestion) => (
                  <li
                    key={suggestion.id}
                    className="rounded border p-2 text-sm"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium">{suggestion.label}</span>
                      {suggestion.actionId === undefined ? null : (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            const action = actions.find(
                              (entry) => entry.id === suggestion.actionId,
                            );
                            if (action !== undefined) openAction(action);
                          }}
                        >
                          Open
                        </Button>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {suggestion.reason}
                    </p>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
          <Objectives objectives={objectives} />
          <JournalPanel
            context={context}
            detail={detail}
            lastResult={lastResult}
            journal={journal}
            devMode={devMode}
          />
        </div>
      </div>

      {activeAction === undefined ? null : (
        <ActionDialog
          action={activeAction}
          choice={choice}
          suggestions={suggestions}
          preview={preview}
          busy={busy}
          devMode={devMode}
          onChange={(key, value) =>
            setChoice((current) => ({
              ...current,
              values: { ...current.values, [key]: value },
            }))
          }
          onTarget={(targetId) =>
            setChoice((current) => ({ ...current, targetId }))
          }
          onPreview={() =>
            void act(async () => {
              if (sessionId === undefined) return;
              const planned = planGameAction(activeAction, choice);
              const response = await api.previewCalls(sessionId, [
                ...planned.calls,
              ]);
              setPreview(response.results);
            })
          }
          onConfirm={confirmAction}
          onAddToPlan={addToPlan}
          {...(planCheck?.ok === false
            ? { planBlockedReason: planCheck.reason }
            : {})}
          onManual={() => {
            window.location.href = `/play?session=${encodeURIComponent(sessionId)}`;
          }}
          onCancel={() => {
            setActiveAction(undefined);
            setPreview([]);
          }}
        />
      )}
    </div>
  );
}

export const GameScreen = withErrorBoundary(GameScreenInner, 'Guided Farm');
