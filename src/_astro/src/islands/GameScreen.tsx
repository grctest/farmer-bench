import { useEffect, useMemo, useRef, useState } from 'react';
import { api } from '@/api/client';
import type {
  BatchCall,
  CreateSessionRequest,
  FarmScoreView,
  PreviewResult,
  SessionDetail,
  TurnResultView,
} from '@/api/types.ts';
import { withErrorBoundary } from '@/components/common/error-boundary';
import { SessionList } from '@/components/common/session-list';
import { ErrorState } from '@/components/common/states';
import { pushToast } from '@/components/common/toast-store';
import { AchievementsPanel } from '@/components/game/achievements-panel';
import { ActionDialog } from '@/components/game/action-dialog';
import { ActionDock } from '@/components/game/action-dock';
import {
  boundaryReceiptLines,
  clampSleepDays,
  SleepDialog,
} from '@/components/game/day-clock';
import { DayRecapDialog } from '@/components/game/day-recap-dialog';
import { FarmBoard, type FarmSelection } from '@/components/game/farm-board';
import { FarmDesk } from '@/components/game/farm-desk';
import { Hud, Objectives } from '@/components/game/farm-summary';
import { GameTray } from '@/components/game/game-tray';
import { GlossaryDialog } from '@/components/game/glossary-dialog';
import { JournalPanel } from '@/components/game/journal-panel';
import { KeyboardHelp } from '@/components/game/keyboard-help';
import { OfficeDialog } from '@/components/game/office-dialog';
import { OnboardingDialog } from '@/components/game/onboarding-dialog';
import { PlanTray } from '@/components/game/plan-tray';
import { RecordsDialog } from '@/components/game/records-dialog';
import { SeasonRecap } from '@/components/game/season-recap';
import { SelectedEntity } from '@/components/game/selected-entity';
import { ShopDialog } from '@/components/game/shop-dialog';
import { StartFarmScreen } from '@/components/game/start-farm-screen';
import { SuggestionsPanel } from '@/components/game/suggestions-panel';
import { TelemetryCard } from '@/components/game/telemetry-card';
import { ToolIndexDialog } from '@/components/game/tool-index-dialog';
import { WorkOrdersDesk } from '@/components/game/work-orders-desk';
import { WorkforcePanel } from '@/components/game/workforce-panel';
import { WeatherCard } from '@/components/play/weather-card';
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
  evaluateAchievements,
  newlyEarned,
  toolsFromJournal,
} from '@/game/achievements';
import {
  buildGameActions,
  defaultChoice,
  describeChoice,
  gameActionsByVerb,
  planGameAction,
  remapToInputs,
  suggestedInputValue,
  targetFromValues,
} from '@/game/action-catalog';
import { apiaryHives, apiarySummary } from '@/game/apiary-plan';
import { crestTint, seasonRank } from '@/game/cosmetics';
import {
  lastActionableDay,
  nearestDeadline,
  urgentDeadlineCount,
} from '@/game/deadline-pin';
import { clearDraft, loadDraft, saveDraft } from '@/game/drafts';
import {
  computeFarmDelta,
  describeFarmDelta,
  type FarmDelta,
  snapshotFromContext,
} from '@/game/feedback';
import { actionHint } from '@/game/hints';
import { ignoredArgNotes } from '@/game/journal-lines';
import { juiceClass, juiceLevel } from '@/game/juice';
import { wakeAlertRows } from '@/game/wake-card';
import {
  appendJournal,
  explainCode,
  type JournalCategory,
  type JournalEntry,
  readJournal,
  toolCategory,
} from '@/game/language';
import {
  coachVisible,
  planUnlocked,
  planUnlockHint,
  questLadder,
} from '@/game/learnability';
import { hasSeenOnboarding } from '@/game/onboarding';
import {
  addPlanEntry,
  canAddToPlan,
  clearPlan,
  emptyPlan,
  type GamePlan,
  movePlanEntry,
  planCalls,
  removePlanEntry,
  withCallIds,
} from '@/game/plan';
import { pickRecommendation } from '@/game/recommendation';
import { buildSeasonRecap, seasonRecapDue } from '@/game/season-recap';
import { buildSuggestions } from '@/game/suggestions';
import { appendTelemetry } from '@/game/telemetry';
import { toolCapabilityLabel } from '@/game/entity-label';
import type { TrayTab } from '@/game/tray-tabs';
import {
  buildObjectives,
  type ObjectiveProgress,
  readProgress,
  recordProgress,
} from '@/game/tutorial';
import type { GameActionView, GameChoice } from '@/game/types';
import { buildFarmView } from '@/game/view-model';
import { useEventStream } from '@/hooks/use-event-stream';
import { useHotkeys } from '@/hooks/use-hotkeys';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { useStore } from '@/hooks/use-store';
import { titleCase } from '@/lib/format';
import { parsePlayQuery, serializePlayQuery } from '@/lib/route-query';
import { playSfx } from '@/lib/sfx';
import { devModeStore } from '@/state/ui-state';

// @lat: [[web-client#Web client#Islands and pages#Guided Farm screen]]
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

/**
 * The night card's queue line, from the published logistics desk counts. An
 * empty queue says so explicitly instead of leaving the player to guess.
 */
export function nightQueueLine(
  logistics:
    | {
        readonly workOrderCount?: number;
        readonly queuedWorkOrders?: number;
        readonly pausedWorkOrders?: number;
        readonly pendingDeliveries?: number;
      }
    | undefined,
): string | undefined {
  if (logistics === undefined) return undefined;
  const queued = logistics.queuedWorkOrders;
  const total = logistics.workOrderCount;
  if (queued === undefined || total === undefined) return undefined;
  const paused = logistics.pausedWorkOrders ?? 0;
  const deliveries = logistics.pendingDeliveries ?? 0;
  if (queued === 0 && total === 0 && paused === 0 && deliveries === 0) {
    return 'Nothing queued for tonight - no work orders or deliveries are waiting.';
  }
  return `Tonight: ${queued} work order${queued === 1 ? '' : 's'} queued${
    paused > 0 ? ` · ${paused} paused` : ''
  }${
    deliveries > 0
      ? ` · ${deliveries} deliver${deliveries === 1 ? 'y' : 'ies'} pending`
      : ''
  }.`;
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
  const [farmDelta, setFarmDelta] = useState<FarmDelta | undefined>();
  const reducedMotion = useReducedMotion();
  const juice = reducedMotion ? 0 : juiceLevel('guided');
  const [dayRecap, setDayRecap] = useState<
    { day: number; nextDay: number; delta: FarmDelta } | undefined
  >();
  const [recapOpen, setRecapOpen] = useState(false);
  const [sleepOpen, setSleepOpen] = useState(false);
  const [sleepReceipt, setSleepReceipt] = useState<
    { requestedDays: number; days: number; pinned: boolean } | undefined
  >();
  const [recapScore, setRecapScore] = useState<FarmScoreView | undefined>();
  const shownRecaps = useRef<Set<string>>(new Set());
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [dialogError, setDialogError] = useState<unknown>();
  const [draftRestored, setDraftRestored] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [recordsOpen, setRecordsOpen] = useState(false);
  const [officeOpen, setOfficeOpen] = useState(false);
  const [officeFocus, setOfficeFocus] = useState<
    { kind?: string; id?: string; tab?: string } | undefined
  >();
  const [toolIndexOpen, setToolIndexOpen] = useState(false);
  const [glossaryOpen, setGlossaryOpen] = useState(false);
  const [glossaryTerm, setGlossaryTerm] = useState('');
  const [trayTab, setTrayTab] = useState<TrayTab>('home');
  const [helpOpen, setHelpOpen] = useState(false);
  const [coachDismissed, setCoachDismissed] = useState(false);
  const previousSnapshot =
    useRef<ReturnType<typeof snapshotFromContext>>(undefined);
  const [progress, setProgress] = useState<ObjectiveProgress>({
    planted: false,
    tended: false,
    harvested: false,
    sold: false,
    chored: false,
    released: false,
    scouted: false,
    bees: false,
    pond: false,
    irrigated: false,
    grazed: false,
    responded: false,
    cooled: false,
    eqip: false,
    digester: false,
    tractor: false,
    varietyCompared: false,
    populationSet: false,
  });
  const [farmName, setFarmName] = useState('Sunrise Acres');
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
    setChoice({ values: {} });
    setPreview([]);
    setDraftRestored(false);
    setPlan(clearPlan());
    setPlanPreview([]);
    if (sessionId === undefined) return;
    setProgress(readProgress(sessionId));
    setJournal(readJournal(sessionId));
    appendTelemetry(sessionId, 'session_started', 0);
    try {
      setCoachDismissed(
        window.localStorage.getItem(`farmbench:game:coach:${sessionId}`) ===
          '1',
      );
    } catch {
      setCoachDismissed(false);
    }
    previousSnapshot.current = undefined;
    setFarmDelta(undefined);
    setDayRecap(undefined);
    setRecapOpen(false);
    setRecapScore(undefined);
    setDialogError(undefined);
    setOnboardingOpen(!hasSeenOnboarding(sessionId));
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
  useEffect(() => {
    const after = snapshotFromContext(context, detail?.inbox?.length ?? 0);
    const before = previousSnapshot.current;
    previousSnapshot.current = after;
    if (after === undefined || before === undefined) return;
    const delta = computeFarmDelta(before, after);
    if (delta.changed) setFarmDelta(delta);
    if (delta.dayChanged) {
      setDayRecap({ day: after.day - 1, nextDay: after.day, delta });
    }
  }, [context, detail?.inbox]);

  const sessionStatus = session?.status;
  const pinnedDeadline = nearestDeadline(context?.deadlines ?? []);
  const urgentDeadlines = urgentDeadlineCount(context?.deadlines ?? []);
  const runRef = session?.runRef;
  useEffect(() => {
    setRecapScore(undefined);
    if (runRef === undefined || sessionStatus !== 'completed') return;
    let cancelled = false;
    void api
      .getReport(runRef)
      .then((report) => {
        if (!cancelled) setRecapScore(report.score);
      })
      .catch(() => {
        if (!cancelled) setRecapScore(undefined);
      });
    return () => {
      cancelled = true;
    };
  }, [runRef, sessionStatus]);
  useEffect(() => {
    if (sessionId === undefined || !seasonRecapDue(sessionStatus)) return;
    if (shownRecaps.current.has(sessionId)) return;
    shownRecaps.current.add(sessionId);
    setRecapOpen(true);
  }, [sessionId, sessionStatus]);

  const actions = useMemo(() => buildGameActions(context), [context]);
  const apiary = useMemo(() => apiarySummary(apiaryHives(context)), [context]);
  const objectives = useMemo(
    () => buildObjectives(context, progress),
    [context, progress],
  );
  const grouped = gameActionsByVerb(
    actions.filter(
      (action) => action.verb !== 'advance' && action.verb !== 'specialist',
    ),
  );
  const advanceActions = actions.filter((action) => action.verb === 'advance');
  const coveredTools = new Set(actions.map((action) => action.toolName));
  const availableToolNames = [
    ...new Set(
      (context?.tools ?? [])
        .filter((tool) => tool.available)
        .map((tool) => tool.name),
    ),
  ].sort();
  const uncoveredTools = availableToolNames.filter(
    (name) => !coveredTools.has(name),
  );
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
  const nextQuest = useMemo(() => questLadder(objectives).next, [objectives]);
  const recommendation = useMemo(
    () =>
      pickRecommendation({
        suggestions: farmSuggestions,
        actions,
        ...(nextQuest === undefined ? {} : { nextObjective: nextQuest }),
      }),
    [farmSuggestions, actions, nextQuest],
  );
  const seasonRecap = useMemo(
    () =>
      session === undefined
        ? undefined
        : buildSeasonRecap({
            session,
            ...(context === undefined ? {} : { context }),
            ...(recapScore === undefined ? {} : { score: recapScore }),
            journal,
          }),
    [session, context, recapScore, journal],
  );
  const achievements = useMemo(
    () =>
      evaluateAchievements({
        tools: toolsFromJournal(journal),
        actions: journal.length,
        day: context?.session.day ?? 0,
      }),
    [journal, context],
  );
  const seenAchievements = useRef<Set<string> | undefined>(undefined);
  useEffect(() => {
    const earned = new Set(
      achievements.filter((entry) => entry.earned).map((entry) => entry.id),
    );
    const previous = seenAchievements.current;
    seenAchievements.current = earned;
    if (previous === undefined) return;
    const fresh = newlyEarned(achievements, previous);
    if (fresh.length > 0) playSfx('milestone');
    for (const entry of fresh) {
      pushToast({
        title: 'Milestone earned',
        description: entry.label,
        variant: 'success',
        celebrate: !reducedMotion && juiceLevel('guided', true) >= 3,
      });
    }
  }, [achievements]);
  const rank = seasonRank(achievements);
  const crestPaint = crestTint(achievements);
  const unlockInput = {
    day: context?.session.day ?? 1,
    actions: journal.length,
  };
  const planOpen = planUnlocked(unlockInput);
  const coach = coachVisible({
    day: context?.session.day ?? 1,
    actions: journal.length,
    objectivesDone: objectives.filter((objective) => objective.done).length,
    dismissed: coachDismissed,
  });
  const seenObjectives = useRef<Set<string> | undefined>(undefined);
  useEffect(() => {
    const done = new Set(
      objectives.filter((objective) => objective.done).map((entry) => entry.id),
    );
    const previous = seenObjectives.current;
    seenObjectives.current = done;
    if (previous === undefined) return;
    for (const id of done) {
      if (previous.has(id)) continue;
      const objective = objectives.find((entry) => entry.id === id);
      if (objective !== undefined) {
        pushToast({
          title: 'Objective complete',
          description: objective.label,
          variant: 'success',
        });
      }
    }
  }, [objectives]);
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
      setDialogError(cause);
      pushToast({
        title: 'Action failed',
        description: cause instanceof Error ? cause.message : String(cause),
        variant: 'destructive',
      });
    } finally {
      setBusy(false);
    }
  };

  const openAction = (
    action: GameActionView,
    prefill: Record<string, unknown> = {},
    targetId?: string,
  ): void => {
    const base = defaultChoice(action);
    const draft = loadDraft(window.localStorage, action.id);
    const savedTarget =
      draft?.targetId !== undefined &&
      action.targets.some((entry) => entry.id === draft.targetId)
        ? draft.targetId
        : undefined;
    const selectedTarget =
      targetId ??
      targetFromValues(action, prefill) ??
      (selection !== undefined && action.targetEntity === selection.kind
        ? selection.id
        : undefined) ??
      savedTarget;
    const draftValues = remapToInputs(action, draft?.values ?? {});
    setDialogError(undefined);
    setActiveAction(action);
    setDraftRestored(Object.keys(draftValues).length > 0);
    setLastResult(undefined);
    setChoice({
      ...base,
      ...(selectedTarget === undefined ? {} : { targetId: selectedTarget }),
      values: {
        ...base.values,
        ...draftValues,
        ...remapToInputs(action, prefill),
      },
    });
    setPreview([]);
  };

  const openActionById = (
    id: string,
    prefill: Record<string, unknown> = {},
    targetId?: string,
  ): void => {
    const action = actions.find((entry) => entry.id === id);
    if (action !== undefined) openAction(action, prefill, targetId);
  };

  const orderProductKey = (() => {
    const keys =
      actions.find((action) => action.id === 'order-input')?.propertyKeys ?? [];
    for (const wanted of ['product', 'product_id', 'item']) {
      if (keys.includes(wanted)) return wanted;
    }
    return 'product';
  })();

  const useToolByName = (name: string, targetId?: string): void => {
    const action = actions.find((entry) => entry.toolName === name);
    if (action !== undefined) openAction(action, {}, targetId);
  };

  const startFarm = (body: CreateSessionRequest, name: string): void => {
    setFarmName(name);
    void act(async () => {
      try {
        window.localStorage.setItem(FARM_NAME_KEY, name);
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
            : result.results.map((entry, index) => {
                const ignored =
                  entry.ignoredArgs === undefined ||
                  entry.ignoredArgs.length === 0
                    ? ''
                    : ` (the farm ignored: ${ignoredArgNotes(
                        entry.ignoredArgs,
                        (calls[index]?.args ?? {}) as Record<string, unknown>,
                      )})`;
                return `${entry.name === undefined ? 'action' : toolCapabilityLabel(entry.name)}: ${explainCode(
                  entry.code,
                )}${entry.message === undefined ? '' : ` - ${entry.message}`}${ignored}`;
              }),
        category,
        calls: JSON.stringify(calls, null, 2),
        witness: result.results.map((entry, index) => {
          const callId = calls[index]?.callId;
          return {
            ok: entry.ok,
            ...(entry.name === undefined ? {} : { name: entry.name }),
            ...(entry.code === undefined ? {} : { code: entry.code }),
            ...(callId === undefined ? {} : { callId }),
            ...(entry.dedupeOutcome === undefined
              ? {}
              : { dedupe: entry.dedupeOutcome }),
            ...(entry.rolledBack === true ? { rolledBack: true } : {}),
            ...(entry.failedIndex === undefined
              ? {}
              : { failedIndex: entry.failedIndex }),
            ...(entry.ignoredArgs === undefined
              ? {}
              : { ignoredArgs: entry.ignoredArgs }),
            ...(entry.stateHash === undefined
              ? {}
              : { stateHash: entry.stateHash }),
            ...(entry.stateHashBefore === undefined
              ? {}
              : { stateHashBefore: entry.stateHashBefore }),
            ...(entry.details === undefined ? {} : { details: entry.details }),
          };
        }),
      }),
    );
    setPulse((value) => value + 1);
    const harvested =
      result.ok && calls.some((call) => /^harvest_/.test(call.name));
    appendTelemetry(
      sessionId,
      result.ok ? 'action_chosen' : 'action_blocked',
      context.session.day,
    );
    if (harvested) {
      appendTelemetry(sessionId, 'harvest', context.session.day);
    }
    playSfx(harvested ? 'milestone' : result.ok ? 'success' : 'failure');
    pushToast({
      title: result.ok ? 'Turn resolved' : 'Turn had problems',
      description: explainCode(result.code),
      variant: result.ok ? 'success' : 'destructive',
    });
    if (harvested) {
      pushToast({
        title: 'Harvest in',
        description: 'The crop is in the barn - the journal has the yield.',
        variant: 'success',
        celebrate: true,
      });
    }
  };

  const recordPreviewRefusals = (results: readonly PreviewResult[]): void => {
    if (sessionId === undefined || context === undefined) return;
    const refused = results.filter((entry) => !entry.ok);
    if (refused.length === 0) return;
    setJournal(
      appendJournal(sessionId, {
        day: context.session.day,
        phase: context.session.phase,
        title: 'Dry run refused',
        code: refused[0]?.code ?? 'TOOL_FAILED',
        lines: refused.map(
          (entry) =>
            `${entry.name}: ${explainCode(entry.code)}${entry.message === undefined ? '' : ` - ${entry.message}`}`,
        ),
        category: 'other',
        witness: refused.map((entry) => ({
          ok: false,
          name: entry.name,
          code: entry.code,
          details: {
            dryRun: true,
            stateChanged: entry.stateChanged,
            ...(entry.changedSections.length === 0
              ? {}
              : { changedSections: entry.changedSections.join(', ') }),
            ...(entry.previewDigest === undefined
              ? {}
              : { previewDigest: entry.previewDigest }),
          },
        })),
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
    const calls = withCallIds(planned.calls, `${context.turnId}:${actionId}`);
    void act(async () => {
      const response = await api.submitTurn(sessionId, {
        turnId: context.turnId,
        calls,
      });
      recordTurnResult(response.result, label, calls, category);
      clearDraft(window.localStorage, actionId);
      setDraftRestored(false);
      setProgress(recordProgress(sessionId, actionId));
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
          detail: describeChoice(activeAction, choice),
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
    const calls = plan.entries.flatMap((entry) =>
      withCallIds(entry.calls, `${context.turnId}:plan:${entry.id}`),
    );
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
      recordPreviewRefusals(response.results);
    });
  };

  const advance = (to: 'phase' | 'day'): void => {
    if (sessionId === undefined || busy) return;
    setSleepOpen(false);
    setSleepReceipt(undefined);
    void act(async () => {
      const response = await api.advanceSession(sessionId, to);
      setLastResult(response.result);
      playSfx('phase');
      await refresh(sessionId);
    });
  };

  const sleepDays = (
    requestedDays: number,
    interrupt: 'critical' | 'none',
  ): void => {
    if (sessionId === undefined || context === undefined || busy) return;
    const clamped = clampSleepDays(context, requestedDays);
    void act(async () => {
      const calls: BatchCall[] = withCallIds(
        [
          {
            name: 'end_phase',
            args: { wake_in_days: requestedDays, interrupt },
          },
        ],
        `${context.turnId}:sleep`,
      );
      const response = await api.submitTurn(sessionId, {
        turnId: context.turnId,
        calls,
      });
      recordTurnResult(
        response.result,
        `Slept up to ${requestedDays} day${requestedDays === 1 ? '' : 's'}`,
        calls,
        'other',
      );
      setSleepReceipt({
        requestedDays,
        days: clamped.days,
        pinned: clamped.pinned,
      });
      await refresh(sessionId);
      // Close only after the sleep resolves, so a failed request keeps the
      // dialog and its entered values instead of silently discarding them.
      setSleepOpen(false);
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

  const dismissCoach = (): void => {
    setCoachDismissed(true);
    if (sessionId === undefined) return;
    try {
      window.localStorage.setItem(`farmbench:game:coach:${sessionId}`, '1');
    } catch {
      // the tip stays dismissed for this visit
    }
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        setActiveAction(undefined);
        setPreview([]);
        setHelpOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useHotkeys({
    onAdvance: () => advance('phase'),
    onRest: () => setSleepOpen(true),
    onHelp: () => setHelpOpen(true),
    onTray: (tab) => setTrayTab(tab),
    inFlight: busy,
  });

  if (sessionId === undefined) {
    return (
      <StartFarmScreen
        initialFarmName={farmName}
        onStart={startFarm}
        busy={busy}
        error={error}
        onOpenSession={(id) => {
          window.history.pushState(
            null,
            '',
            `/game?${serializePlayQuery({ session: id })}`,
          );
          setSessionId(id);
        }}
      />
    );
  }
  return (
    <div className="space-y-3">
      <ErrorState
        error={error}
        onRetry={() => {
          if (sessionId !== undefined) void refresh(sessionId);
        }}
      />
      {context === undefined ? (
        <Card>
          <CardContent className="py-8 text-sm text-muted-foreground">
            {session?.status === 'paused'
              ? 'This farm is paused. Open it from the sessions list to resume.'
              : 'Loading the farm…'}
          </CardContent>
        </Card>
      ) : (
        <Hud
          context={context}
          farmName={farmName}
          title={rank.title}
          {...(farmDelta === undefined
            ? {}
            : { cashDeltaCents: farmDelta.cashDeltaCents })}
          onAdvancePhase={() => advance('phase')}
          onSleep={() => setSleepOpen(true)}
          receipt={boundaryReceiptLines(
            farmDelta,
            context.nightClose,
            sleepReceipt,
          )}
        />
      )}

      {sleepReceipt === undefined || context === undefined ? null : (
        <section
          aria-label="Wake card"
          className="rounded border bg-background p-2 text-xs"
        >
          <p className="font-medium">
            You woke on day {context.session.day}
          </p>
          {(() => {
            const rows = wakeAlertRows(context.alerts, context.session.day);
            if (rows.length === 0) {
              return (
                <p className="text-muted-foreground">No alerts waiting.</p>
              );
            }
            return (
              <ul className="space-y-0.5">
                {rows.map((row) => (
                  <li key={row.id}>
                    {row.message}
                    {row.source === undefined ? '' : ` · ${row.source}`}
                    {row.severity === undefined ? '' : ` · ${row.severity}`}
                    {row.day === undefined ? '' : ` · day ${row.day}`}
                    {row.enablingTool === undefined
                      ? ''
                      : ` · ${row.enablingTool}`}
                  </li>
                ))}
              </ul>
            );
          })()}
        </section>
      )}

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-1 text-xs text-muted-foreground">
        <button
          type="button"
          className="fb-focus rounded hover:text-foreground hover:underline disabled:opacity-50"
          onClick={() => {
            setOfficeFocus(undefined);
            setOfficeOpen(true);
          }}
          disabled={context === undefined}
        >
          Office
        </button>
        <button
          type="button"
          className="fb-focus rounded hover:text-foreground hover:underline disabled:opacity-50"
          onClick={() => setShopOpen(true)}
          disabled={context === undefined}
        >
          Shop
        </button>
        <button
          type="button"
          className="fb-focus rounded hover:text-foreground hover:underline disabled:opacity-50"
          onClick={() => setRecordsOpen(true)}
          disabled={context === undefined}
        >
          Records
        </button>
        <button
          type="button"
          className="fb-focus rounded hover:text-foreground hover:underline disabled:opacity-50"
          onClick={() => setToolIndexOpen(true)}
          disabled={context === undefined}
        >
          More tools
        </button>
        <button
          type="button"
          className="fb-focus rounded hover:text-foreground hover:underline"
          onClick={() => setGlossaryOpen(true)}
        >
          Handbook
        </button>
        <button
          type="button"
          className="fb-focus rounded hover:text-foreground hover:underline"
          onClick={() => setHelpOpen(true)}
        >
          Shortcuts (?)
        </button>
        {pinnedDeadline === undefined
          ? null
          : (() => {
              const toolName = pinnedDeadline.enablingTool
                ?.trim()
                .split(/\s+/)[0];
              const pinAction =
                toolName === undefined
                  ? undefined
                  : actions.find(
                      (entry) => entry.toolName === toolName && entry.available,
                    );
              const chip = (
                <Badge
                  variant={
                    pinnedDeadline.late ||
                    (pinnedDeadline.daysUntil ?? Number.POSITIVE_INFINITY) <= 7
                      ? 'destructive'
                      : 'outline'
                  }
                  title={
                    pinnedDeadline.enablingTool === undefined
                      ? 'Nearest deadline'
                      : `Nearest deadline · open ${pinnedDeadline.enablingTool}`
                  }
                  className="text-red-700 dark:text-red-300"
                >
                  {titleCase(pinnedDeadline.kind)} ·{' '}
                  {pinnedDeadline.daysUntil === undefined
                    ? 'date not published'
                    : pinnedDeadline.late
                      ? `${-pinnedDeadline.daysUntil}d late`
                      : `in ${pinnedDeadline.daysUntil}d`}
                  {urgentDeadlines > 1
                    ? ` · +${urgentDeadlines - 1} urgent`
                    : ''}
                </Badge>
              );
              return pinAction === undefined ? (
                chip
              ) : (
                <button
                  type="button"
                  className="fb-focus"
                  aria-label={`Open ${pinAction.label} for ${pinnedDeadline.kind}`}
                  title={`Open ${pinAction.label}`}
                  onClick={() => openAction(pinAction)}
                >
                  {chip}
                </button>
              );
            })()}
        {context === undefined
          ? null
          : (() => {
              const lastDay = lastActionableDay(
                pinnedDeadline,
                context.session.day,
              );
              return lastDay === undefined ? null : (
                <span className="text-[11px] text-muted-foreground">
                  Last day to act: day {lastDay}
                </span>
              );
            })()}
        {pinnedDeadline === undefined ||
        !(
          pinnedDeadline.severity === 'critical' ||
          pinnedDeadline.late === true
        ) ? null : (
          <span role="alert" className="text-[11px] text-destructive">
            Severe deadline: {titleCase(pinnedDeadline.kind)}
          </span>
        )}
        <button
          type="button"
          className="fb-focus ml-auto rounded text-destructive hover:underline disabled:opacity-50"
          onClick={leave}
          disabled={busy}
        >
          End run
        </button>
      </div>

      {context === undefined ? null : (
        <>
          {session?.phase === 'night' ? (
            <Card className="border-indigo-300/60 bg-indigo-50/40 dark:bg-indigo-950/20">
              <CardContent className="flex flex-wrap items-center gap-3 py-3 text-sm">
                <div className="min-w-0">
                  <p className="font-medium">Night - the farm is settling.</p>
                  <p className="text-xs text-muted-foreground">
                    Changes wait until morning. Reads, previews and the journal
                    stay open.
                  </p>
                  {(() => {
                    const line = nightQueueLine(context.desks?.logistics);
                    return line === undefined ? null : (
                      <p className="text-xs text-muted-foreground">{line}</p>
                    );
                  })()}
                  {(() => {
                    const locked = actions
                      .filter(
                        (action) =>
                          !action.available &&
                          action.reason === 'Not available in this phase',
                      )
                      .slice(0, 6);
                    return locked.length === 0 ? null : (
                      <div className="mt-1 flex flex-wrap gap-1">
                        {locked.map((action) => (
                          <Badge
                            key={action.id}
                            variant="outline"
                            title={`${action.description} - unlocks after Night`}
                          >
                            {action.label} · locked
                          </Badge>
                        ))}
                      </div>
                    );
                  })()}
                </div>
                <Button
                  size="sm"
                  className="ml-auto"
                  disabled={busy}
                  onClick={() => advance('phase')}
                >
                  Wake to morning
                </Button>
              </CardContent>
            </Card>
          ) : null}

          {farmDelta === undefined ? null : (
            <Card className={juiceClass(juice, 'enter')}>
              <CardHeader className="flex flex-row items-start justify-between gap-2">
                <div>
                  <CardTitle>Since last turn</CardTitle>
                  <CardDescription>
                    {describeFarmDelta(farmDelta).join(' · ')}
                  </CardDescription>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setFarmDelta(undefined)}
                >
                  Dismiss
                </Button>
              </CardHeader>
            </Card>
          )}

          <div className="grid gap-3 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)]">
            <div className="space-y-3">
              <div
                key={pulse}
                className={reducedMotion ? undefined : 'fb-rise'}
              >
                <FarmBoard
                  fields={view?.fields ?? []}
                  herds={view?.herds ?? []}
                  buildings={view?.buildings ?? []}
                  apiary={apiary}
                  {...(view?.orchard === undefined
                    ? {}
                    : { orchard: view.orchard })}
                  {...(view?.power === undefined
                    ? {}
                    : { power: view.power })}
                  {...(view?.machines === undefined
                    ? {}
                    : { machines: view.machines })}
                  {...(view?.nursery === undefined
                    ? {}
                    : { nursery: view.nursery })}
                  {...(view?.neighbours === undefined
                    ? {}
                    : { neighbours: view.neighbours })}
                  {...(context.calendar === undefined
                    ? {}
                    : { season: context.calendar.season })}
                  phase={view?.phase ?? context.session.phase}
                  crest={crestPaint}
                  selection={selection}
                  onSelect={(kind, id) => setSelection({ kind, id })}
                  onOpenApiary={() => {
                    setOfficeFocus({ tab: 'apiary' });
                    setOfficeOpen(true);
                  }}
                  onOpenOrchard={() => {
                    setOfficeFocus({ tab: 'perennial' });
                    setOfficeOpen(true);
                  }}
                  onOpenPower={() => {
                    setOfficeFocus({ tab: 'equipment' });
                    setOfficeOpen(true);
                  }}
                  onOpenMachines={() => {
                    setOfficeFocus({ tab: 'equipment' });
                    setOfficeOpen(true);
                  }}
                  onOpenNursery={() => {
                    setOfficeFocus({ tab: 'fields' });
                    setOfficeOpen(true);
                  }}
                  onOpenNeighbours={() => {
                    setOfficeFocus({ tab: 'neighbours' });
                    setOfficeOpen(true);
                  }}
                />
              </div>
              <SelectedEntity
                selection={selection}
                view={view}
                actions={actions}
                onOpen={openAction}
              />
              <ActionDock
                groups={grouped}
                advanceActions={advanceActions}
                recommendation={recommendation}
                {...(selection?.kind === 'field'
                  ? { defaultIntent: 'field' as const }
                  : selection?.kind === 'herd'
                    ? { defaultIntent: 'herd' as const }
                    : {})}
                coach={coach}
                onDismissCoach={dismissCoach}
                busy={busy}
                onOpen={(action, source) => {
                  if (source === 'recommendation') {
                    appendTelemetry(
                      sessionId,
                      'suggestion_clicked',
                      context.session.day,
                    );
                  }
                  openAction(action);
                }}
                onOpenToolIndex={() => setToolIndexOpen(true)}
              />
            </div>

            <GameTray
              tab={trayTab}
              onTabChange={(tab) => {
                setTrayTab(tab);
                appendTelemetry(sessionId, 'panel_opened', context.session.day);
              }}
              panels={[
                {
                  id: 'home',
                  label: 'Home',
                  content: (
                    <div className="space-y-3">
                      <SuggestionsPanel
                        suggestions={farmSuggestions}
                        day={session?.day}
                        onOpen={(actionId) => openActionById(actionId)}
                      />
                      <WeatherCard weather={context.weather} />
                      <FarmDesk
                        context={context}
                        actions={actions}
                        onOpenTool={useToolByName}
                        onOpenRecord={(kind, id) => {
                          setOfficeFocus({ kind, id });
                          setOfficeOpen(true);
                        }}
                      />
                      {!devMode ? null : (
                        <Card>
                          <CardHeader>
                            <CardTitle>Developer</CardTitle>
                            <CardDescription>
                              Catalog coverage: {coveredTools.size} action tools
                              over {availableToolNames.length} available tools.
                            </CardDescription>
                          </CardHeader>
                          <CardContent>
                            <details>
                              <summary className="cursor-pointer text-sm text-muted-foreground">
                                Uncovered tools ({uncoveredTools.length})
                              </summary>
                              <p className="mt-1 max-h-40 overflow-auto font-mono text-[11px]">
                                {uncoveredTools.join(', ') || 'none'}
                              </p>
                            </details>
                          </CardContent>
                        </Card>
                      )}
                      {!devMode ? null : (
                        <TelemetryCard
                          sessionId={sessionId}
                          refreshKey={journal.length}
                        />
                      )}
                    </div>
                  ),
                },
                {
                  id: 'journal',
                  label: 'Journal',
                  badge: journal.length,
                  content: (
                    <JournalPanel
                      context={context}
                      detail={detail}
                      lastResult={lastResult}
                      journal={journal}
                      devMode={devMode}
                      onOpenRecord={(kind, id) => {
                        setOfficeFocus({ kind, id });
                        setOfficeOpen(true);
                      }}
                      onOpenTool={useToolByName}
                    />
                  ),
                },
                {
                  id: 'quests',
                  label: 'Quests',
                  badge: objectives.filter((objective) => objective.done)
                    .length,
                  content: (
                    <div className="space-y-3">
                      <Objectives
                        objectives={objectives}
                        onOpenAction={(actionId) => openActionById(actionId)}
                      />
                      <AchievementsPanel achievements={achievements} />
                    </div>
                  ),
                },
                {
                  id: 'crew',
                  label: 'Crew',
                  content: (
                    <div className="space-y-3">
                      <WorkforcePanel
                        context={context}
                        onUseTool={useToolByName}
                      />
                      <WorkOrdersDesk
                        context={context}
                        actions={actions}
                        onOpenAction={(id) => openActionById(id)}
                      />
                    </div>
                  ),
                },
                {
                  id: 'plan',
                  label: 'Plan',
                  badge: plan.entries.length,
                  ...(planOpen
                    ? {}
                    : { lockedReason: planUnlockHint(unlockInput) }),
                  content: (
                    <PlanTray
                      plan={plan}
                      preview={planPreview}
                      roundsLeft={session?.roundsLeft}
                      busy={busy}
                      onRun={runPlan}
                      onPreview={previewPlan}
                      onClear={() => {
                        setPlan(clearPlan());
                        setPlanPreview([]);
                      }}
                      onMove={(id, direction) =>
                        setPlan((current) =>
                          movePlanEntry(current, id, direction),
                        )
                      }
                      onRemove={(id) =>
                        setPlan((current) => removePlanEntry(current, id))
                      }
                    />
                  ),
                },
              ]}
            />
          </div>
        </>
      )}

      <KeyboardHelp open={helpOpen} onClose={() => setHelpOpen(false)} />

      <GlossaryDialog
        key={glossaryTerm}
        open={glossaryOpen}
        initialQuery={glossaryTerm}
        onClose={() => {
          setGlossaryOpen(false);
          setGlossaryTerm('');
        }}
      />

      <OnboardingDialog
        open={onboardingOpen}
        sessionId={sessionId}
        farmName={farmName}
        onClose={() => setOnboardingOpen(false)}
      />

      {context === undefined ? null : (
        <SleepDialog
          open={sleepOpen}
          context={context}
          busy={busy}
          onCancel={() => setSleepOpen(false)}
          onNextPhase={() => advance('phase')}
          onNextDay={() => advance('day')}
          onSleepDays={sleepDays}
        />
      )}

      <DayRecapDialog
        open={dayRecap !== undefined}
        day={dayRecap?.day ?? 0}
        nextDay={dayRecap?.nextDay ?? 0}
        delta={
          dayRecap?.delta ?? {
            changed: false,
            cashDeltaCents: 0,
            newMessages: 0,
            alertDelta: 0,
            deadlineDelta: 0,
            dayChanged: false,
            phaseChanged: false,
          }
        }
        suggestions={farmSuggestions}
        {...(context === undefined ? {} : { context })}
        onClose={() => setDayRecap(undefined)}
      />

      {recapOpen && seasonRecap !== undefined ? (
        <SeasonRecap
          recap={seasonRecap}
          rank={rank}
          onDismiss={() => setRecapOpen(false)}
          onNewSeason={() => {
            setRecapOpen(false);
            window.history.pushState(null, '', '/game');
            setSessionId(undefined);
          }}
        />
      ) : null}

      <OfficeDialog
        open={officeOpen}
        focus={officeFocus}
        context={context}
        detail={detail}
        actions={actions}
        onOpenAction={(id, prefill, targetId) => {
          setOfficeOpen(false);
          openActionById(id, prefill, targetId);
        }}
        onOpenToolIndex={() => {
          setOfficeOpen(false);
          setToolIndexOpen(true);
        }}
        onOpenTool={(tool, targetId) => {
          setOfficeOpen(false);
          useToolByName(tool, targetId);
        }}
        onClose={() => {
          setOfficeOpen(false);
          setOfficeFocus(undefined);
        }}
      />

      <RecordsDialog
        open={recordsOpen}
        records={context?.records ?? []}
        onClose={() => setRecordsOpen(false)}
      />

      <ToolIndexDialog
        open={toolIndexOpen}
        actions={actions.filter((action) => action.verb !== 'advance')}
        onChoose={(action) => {
          setToolIndexOpen(false);
          openAction(action);
        }}
        onClose={() => setToolIndexOpen(false)}
      />

      <ShopDialog
        open={shopOpen}
        context={context}
        orderProductKey={orderProductKey}
        onChoose={(id, prefill) => {
          setShopOpen(false);
          openActionById(id, prefill);
        }}
        onOpenDesk={(desk) => {
          setShopOpen(false);
          setOfficeFocus({ tab: desk });
          setOfficeOpen(true);
        }}
        onClose={() => setShopOpen(false)}
      />

      {activeAction === undefined ? null : (
        <ActionDialog
          action={activeAction}
          choice={choice}
          suggestions={suggestions}
          preview={preview}
          busy={busy}
          devMode={devMode}
          {...(context === undefined ? {} : { context })}
          {...(session?.roundsLeft === undefined
            ? {}
            : { roundsLeft: session.roundsLeft })}
          draftRestored={draftRestored}
          onResetDraft={() => {
            setChoice(defaultChoice(activeAction));
            setDraftRestored(false);
            clearDraft(window.localStorage, activeAction.id);
          }}
          onChange={(key, value) =>
            setChoice((current) => {
              const values = { ...current.values };
              if (value === undefined) delete values[key];
              else values[key] = value;
              const next = { ...current, values };
              saveDraft(window.localStorage, activeAction.id, next);
              return next;
            })
          }
          onTarget={(targetId) =>
            setChoice((current) => {
              const next = { ...current, targetId };
              saveDraft(window.localStorage, activeAction.id, next);
              return next;
            })
          }
          onPreview={() =>
            void act(async () => {
              if (sessionId === undefined) return;
              const planned = planGameAction(activeAction, choice);
              const response = await api.previewCalls(sessionId, [
                ...planned.calls,
              ]);
              setPreview(response.results);
              recordPreviewRefusals(response.results);
            })
          }
          onConfirm={confirmAction}
          onAddToPlan={addToPlan}
          {...(lastResult === undefined ? {} : { lastResult })}
          onOpenTool={(tool) => {
            const match = actions.find((entry) => entry.toolName === tool);
            if (match !== undefined) setActiveAction(match);
          }}
          error={dialogError}
          hint={actionHint(activeAction)}
          {...(planCheck?.ok === false
            ? { planBlockedReason: planCheck.reason }
            : {})}
          onManual={() => {
            window.location.href = `/play?session=${encodeURIComponent(sessionId)}`;
          }}
          onOpenGlossary={(term) => {
            setGlossaryTerm(term);
            setGlossaryOpen(true);
          }}
          onCancel={() => {
            setActiveAction(undefined);
            setPreview([]);
            setDraftRestored(false);
          }}
        />
      )}
    </div>
  );
}

export const GameScreen = withErrorBoundary(GameScreenInner, 'Guided Farm');
