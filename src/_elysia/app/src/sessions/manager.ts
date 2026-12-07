import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import {
  absoluteRunDay,
  acquireRunLock,
  canonicalHash,
  canonicalModelSettingsJson,
  createManagedRun,
  createRun,
  createSession,
  type DayOutcome,
  ENGINE_VERSION,
  type FarmBenchSettings,
  type FarmOutcome,
  type FarmRun,
  type FarmState,
  failManagedRun,
  findTool,
  finishManagedRun,
  isStance,
  type LoadedCatalogBundle,
  OllamaProvider,
  type OpenedRun,
  OpenRouterProvider,
  openRunStore,
  PHASE_WINDOWS,
  type ProviderAdapter,
  type ResultProvenance,
  type RunStoreReader,
  runProviderDay,
  type Stance,
  type ToolSession,
  terminalNavCents,
  writeRunArchiveManifest,
  writeRunManifest,
} from '../benchmark.ts';
import { ApiError } from '../errors.ts';
import {
  encodeRunRef,
  listRunIdentities,
  type RunRefIdentity,
  readJsonFile,
  resolveRunDirectory,
} from '../paths.ts';
import type {
  AdvisorView,
  AutonomyMode,
  BatchCall,
  CreateSessionRequest,
  ObservabilityLevel,
  PreviewResult,
  SessionEvent,
  SessionView,
  ToolView,
  TurnContext,
  TurnResultView,
  TurnSubmission,
  TurnView,
} from '../protocol.ts';
import { HumanProvider, type TurnSeam } from './human-provider.ts';
import { TurnQueue } from './turn-queue.ts';

const SESSION_META_FILE = 'session-meta.json';
const MAX_EVENTS = 500;
const MAX_HISTORY = 200;
const DEFAULT_DAYS = 365;
const DEFAULT_SEASON_ID = 'human-play';

type GridSnapshots = NonNullable<
  Parameters<typeof createSession>[3]
>['gridSnapshots'];

interface HumanSessionMeta {
  readonly schemaVersion: 1;
  readonly participant: string;
  readonly mode: AutonomyMode;
  readonly practice: boolean;
  readonly days: number;
  readonly seedVisible: boolean;
  readonly createdAt: string;
  readonly seasonId: string;
  readonly maxRoundsPerPhase?: number;
  readonly observability?: ObservabilityLevel;
  readonly stance?: Stance;
}

interface BranchSource {
  readonly state: FarmState;
  readonly grid: GridSnapshots;
  readonly seed: string;
  readonly catalogHash: string;
  readonly elapsedDays: number;
}

interface RestoredView {
  readonly day: number;
  readonly yearIndex: number;
  readonly phase: SessionView['phase'];
  readonly cashCents: number;
  readonly debtCents: number;
  readonly navCents: number;
}

interface EventEntry {
  readonly id: number;
  readonly event: SessionEvent;
}

type EventListener = (entry: EventEntry) => void;

export interface SessionContext {
  readonly settings: FarmBenchSettings;
  readonly dataDir: string;
  readonly catalog: LoadedCatalogBundle;
}

export interface SessionManagerOptions {
  readonly context: SessionContext;
  readonly maxSessions: number;
}

function normalizeParticipant(raw: string): string {
  const slug = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return slug.length === 0 ? 'local' : slug;
}

function humanRunId(now = new Date()): string {
  const date = now.toISOString().slice(0, 10).replace(/-/g, '');
  return `human-${date}-${randomUUID().slice(0, 8)}`;
}

function dayOutcomeToFarmOutcome(outcome: DayOutcome): FarmOutcome {
  switch (outcome) {
    case 'completed':
      return 'completed';
    case 'provider_failure':
      return 'provider_failure';
    case 'bankrupt':
      return 'bankrupt';
    case 'round_budget':
      return 'interrupted';
    case 'agent_failure':
    case 'context_overflow':
      return 'agent_failure';
    case 'interrupted':
      return 'interrupted';
  }
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function createAiAdapter(
  context: SessionContext,
  provider: string | undefined,
): ProviderAdapter | undefined {
  if (provider === 'openrouter' && context.settings.openRouterApiKey) {
    return new OpenRouterProvider(context.settings.openRouterApiKey);
  }
  if (provider === 'ollama') {
    return new OllamaProvider(context.settings.ollamaBaseUrl);
  }
  return undefined;
}

async function writeSessionMeta(
  directory: string,
  meta: HumanSessionMeta,
): Promise<void> {
  await writeFile(
    join(directory, SESSION_META_FILE),
    JSON.stringify(meta, null, 2),
    'utf8',
  );
}

async function readSessionMeta(
  directory: string,
): Promise<HumanSessionMeta | undefined> {
  try {
    const raw = await readJsonFile(join(directory, SESSION_META_FILE));
    if (typeof raw !== 'object' || raw === null) return undefined;
    const record = raw as Record<string, unknown>;
    if (
      record['schemaVersion'] !== 1 ||
      typeof record['participant'] !== 'string' ||
      (record['mode'] !== 'manual' &&
        record['mode'] !== 'advisor' &&
        record['mode'] !== 'copilot') ||
      typeof record['practice'] !== 'boolean' ||
      typeof record['days'] !== 'number' ||
      typeof record['seedVisible'] !== 'boolean' ||
      typeof record['createdAt'] !== 'string' ||
      typeof record['seasonId'] !== 'string'
    ) {
      return undefined;
    }
    return raw as HumanSessionMeta;
  } catch {
    return undefined;
  }
}

function callErrors(
  tools: readonly ToolView[],
  calls: readonly BatchCall[],
): { index: number; name: string; message: string }[] {
  const errors: { index: number; name: string; message: string }[] = [];
  if (calls.length > 12) {
    errors.push({ index: -1, name: '*', message: 'At most 12 calls per turn' });
  }
  const byName = new Map(tools.map((tool) => [tool.name, tool]));
  for (const [index, call] of calls.entries()) {
    const tool = byName.get(call.name);
    if (tool === undefined) {
      errors.push({ index, name: call.name, message: 'Unknown tool' });
      continue;
    }
    if (!tool.available) {
      errors.push({
        index,
        name: call.name,
        message: 'Tool is not available in this phase',
      });
      continue;
    }
    const schema = tool.inputSchema;
    const required = Array.isArray(schema['required'])
      ? schema['required'].filter(
          (key): key is string => typeof key === 'string',
        )
      : [];
    for (const key of required) {
      if (!(key in call.args)) {
        errors.push({
          index,
          name: call.name,
          message: `Missing required argument ${key}`,
        });
      }
    }
    const properties =
      typeof schema['properties'] === 'object' && schema['properties'] !== null
        ? (schema['properties'] as Record<string, unknown>)
        : undefined;
    if (schema['additionalProperties'] === false && properties !== undefined) {
      for (const key of Object.keys(call.args)) {
        if (!(key in properties)) {
          errors.push({
            index,
            name: call.name,
            message: `Unknown argument ${key}`,
          });
        }
      }
    }
    if (
      (call.name === 'end_phase' || call.name === 'end_day') &&
      index !== calls.length - 1
    ) {
      errors.push({
        index,
        name: call.name,
        message: 'Phase advancement must be the last call',
      });
    }
  }
  return errors;
}

export class HumanSession {
  readonly sessionId: string;
  readonly identity: RunRefIdentity;
  readonly runRef: string;
  readonly seasonId: string;
  readonly createdAt: string;
  participant: string;
  mode: AutonomyMode;
  practice: boolean;
  seedVisible: boolean;
  days: number;
  status: SessionView['status'] = 'starting';
  updatedAt: string;
  resumable = false;

  private readonly context: SessionContext;
  private readonly queue = new TurnQueue();
  private readonly provider: HumanProvider;
  private readonly maxRoundsPerPhase: number | undefined;
  private readonly observability: ObservabilityLevel | undefined;
  private readonly stance: Stance | undefined;
  private readonly aiAdapter: ProviderAdapter | undefined;
  private readonly aiModel: string | undefined;
  private readonly eventLog: EventEntry[] = [];
  private readonly listeners = new Set<EventListener>();
  private readonly turnHistory: TurnView[] = [];
  private nextEventId = 1;
  private toolSession: ToolSession | undefined;
  private opened: OpenedRun | undefined;
  private openingState: FarmState | undefined;
  private abortController = new AbortController();
  private drivePromise: Promise<void> | undefined;
  private latestContext: TurnContext | undefined;
  private restored: RestoredView | undefined;
  private hybrid = false;
  private advisorUsed = false;
  private farmOutcome: FarmOutcome = 'completed';

  constructor(input: {
    context: SessionContext;
    identity: RunRefIdentity;
    participant: string;
    mode: AutonomyMode;
    practice: boolean;
    seedVisible: boolean;
    days: number;
    seasonId: string;
    createdAt: string;
    maxRoundsPerPhase?: number;
    observability?: ObservabilityLevel;
    stance?: Stance;
    aiAdapter?: ProviderAdapter;
    aiModel?: string;
    restored?: RestoredView;
  }) {
    this.context = input.context;
    this.identity = input.identity;
    this.runRef = encodeRunRef(input.identity);
    this.sessionId = randomUUID();
    this.seasonId = input.seasonId;
    this.participant = input.participant;
    this.mode = input.mode;
    this.practice = input.practice;
    this.seedVisible = input.seedVisible;
    this.days = input.days;
    this.createdAt = input.createdAt;
    this.updatedAt = input.createdAt;
    this.maxRoundsPerPhase = input.maxRoundsPerPhase;
    this.observability = input.observability;
    this.stance = input.stance;
    this.aiAdapter = input.aiAdapter;
    this.aiModel = input.aiModel;
    this.restored = input.restored;
    if (input.restored !== undefined) {
      this.status = 'paused';
      this.resumable = true;
    }
    this.provider = new HumanProvider({
      sessionId: this.sessionId,
      queue: this.queue,
      mode: () => this.mode,
      sessionView: () => this.view(),
      ...(this.maxRoundsPerPhase === undefined
        ? {}
        : { maxRoundsPerPhase: this.maxRoundsPerPhase }),
      ...(this.aiAdapter === undefined ? {} : { aiAdapter: this.aiAdapter }),
      ...(this.aiModel === undefined ? {} : { aiModel: this.aiModel }),
      onTurnRequested: (context) => this.handleTurnRequested(context),
      onProposalReady: (turnId, proposal) => {
        this.emit({
          kind: 'proposal_ready',
          sessionId: this.sessionId,
          turnId,
          proposal,
        });
      },
    });
  }

  attach(input: {
    run: FarmRun;
    opened: OpenedRun;
    openingState: FarmState;
    grid?: GridSnapshots;
  }): void {
    this.opened = input.opened;
    this.openingState = input.openingState;
    this.toolSession = createSession(
      input.run,
      undefined,
      { runId: this.identity.runId, store: input.opened.store },
      {
        horizonEndAbsoluteDay:
          absoluteRunDay(
            input.openingState.clock.yearIndex,
            input.openingState.clock.day,
          ) + this.days,
        ...(this.observability === undefined || this.observability === 'missing'
          ? {}
          : { observability: this.observability }),
        ...(input.grid === undefined ? {} : { gridSnapshots: input.grid }),
      },
    );
  }

  start(): void {
    if (this.drivePromise !== undefined) return;
    this.drivePromise = this.drive().finally(() => {
      this.drivePromise = undefined;
    });
  }

  async stop(): Promise<void> {
    this.abortController.abort();
    this.queue.cancel('Session stopped');
    if (this.drivePromise === undefined) {
      this.status = 'stopped';
      this.resumable = false;
      this.touch();
      this.emit({ kind: 'stream_closed', sessionId: this.sessionId });
      return;
    }
    await this.drivePromise.catch(() => undefined);
  }

  view(): SessionView {
    const state = this.toolSession?.run.state;
    const clock = state?.clock ?? this.restored;
    const phase = (clock?.phase ?? 'morning') as SessionView['phase'];
    const max =
      this.maxRoundsPerPhase ??
      PHASE_WINDOWS[phase as keyof typeof PHASE_WINDOWS]?.maxRounds ??
      5;
    const used = this.toolSession?.roundsUsed ?? 0;
    return {
      sessionId: this.sessionId,
      runRef: this.runRef,
      mode: this.mode,
      status: this.status,
      participant: this.participant,
      seedVisible: this.seedVisible,
      day: clock?.day ?? 0,
      yearIndex: clock?.yearIndex ?? 0,
      phase,
      roundsLeft: Math.max(0, max - used),
      cashCents: state?.finance.cashCents ?? this.restored?.cashCents ?? 0,
      debtCents: state?.finance.debtCents ?? this.restored?.debtCents ?? 0,
      ...(state === undefined
        ? this.restored === undefined
          ? {}
          : { navCents: this.restored.navCents }
        : {
            navCents:
              this.latestContext?.finance.navCents ??
              terminalNavCents(state, 'completed'),
          }),
      autonomyLabel: this.autonomyLabel(),
      practice: this.practice,
      resumable: this.resumable,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }

  branchSource(): BranchSource | undefined {
    const opened = this.opened;
    if (opened === undefined) return undefined;
    const runId = this.identity.runId;
    const meta = opened.store.readRun(runId);
    const latestState = opened.store.readLatestSnapshot(runId);
    const latest = opened.store.listSnapshots(runId).at(-1);
    const opening = opened.store.readOpeningState(runId);
    if (
      meta === null ||
      latestState === null ||
      latest === undefined ||
      opening === null
    ) {
      return undefined;
    }
    const elapsedDays = Math.max(
      0,
      absoluteRunDay(latest.clock.yearIndex, latest.clock.day) -
        absoluteRunDay(opening.clock.yearIndex, opening.clock.day),
    );
    return {
      state: latestState,
      grid: opened.store.readLatestGridSnapshots(runId),
      seed: meta.meta.seed,
      catalogHash: meta.meta.catalogHash,
      elapsedDays,
    };
  }

  latestTurnContext(): TurnContext | undefined {
    return this.latestContext;
  }

  history(offset = 0, limit = 100): TurnView[] {
    return this.turnHistory.slice(offset, offset + limit);
  }

  subscribe(listener: EventListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  eventsAfter(lastEventId: number | undefined): EventEntry[] {
    if (lastEventId === undefined) return [...this.eventLog];
    return this.eventLog.filter((entry) => entry.id > lastEventId);
  }

  submitTurn(submission: TurnSubmission): {
    turn: TurnView;
    result: TurnResultView;
  } {
    const pending = this.queue.pending();
    if (pending === undefined || pending.turnId !== submission.turnId) {
      throw new ApiError('TURN_CONFLICT', 'Turn is not pending');
    }
    const context = this.latestContext;
    if (context === undefined) {
      throw new ApiError('TURN_CONFLICT', 'Turn context is unavailable');
    }
    const proposal = context.pendingProposal;
    const approving = submission.approve === true;
    const rejecting = submission.approve === false;
    if (submission.calls.length === 0 && !approving && !rejecting) {
      throw new ApiError('TURN_INVALID', 'Submit at least one call');
    }
    if (submission.calls.length === 0 && approving && proposal === undefined) {
      throw new ApiError('TURN_INVALID', 'There is no proposal to approve');
    }
    if (submission.calls.length === 0 && rejecting && proposal === undefined) {
      throw new ApiError('TURN_INVALID', 'There is no proposal to reject');
    }
    const errors = callErrors(context.tools, submission.calls);
    if (errors.length > 0) {
      throw new ApiError('TURN_INVALID', 'Invalid tool calls', { errors });
    }
    const calls =
      submission.calls.length === 0 && approving
        ? (proposal?.calls ?? [])
        : submission.calls;
    const resolution = this.queue.submit(pending.turnId, {
      calls,
      ...(submission.text === undefined ? {} : { text: submission.text }),
      ...(submission.approve === undefined
        ? {}
        : { approve: submission.approve }),
    });
    const turn = this.turnView(context);
    if (resolution === undefined) {
      return {
        turn,
        result: {
          turnId: pending.turnId,
          ok: true,
          code: 'PROPOSAL_REJECTED',
          roundsUsed: context.roundBudget.used,
          roundsLeft: context.roundBudget.left,
          results: [],
        },
      };
    }
    this.status = 'dispatching';
    this.touch();
    this.emitStateChanged();
    return {
      turn,
      result: {
        turnId: pending.turnId,
        ok: true,
        code: 'DISPATCHED',
        roundsUsed: context.roundBudget.used,
        roundsLeft: context.roundBudget.left,
        results: [],
      },
    };
  }

  advance(to: 'phase' | 'day' | 'reflection'): {
    turn: TurnView;
    result: TurnResultView;
  } {
    const pending = this.queue.pending();
    if (pending === undefined) {
      throw new ApiError('TURN_CONFLICT', 'No turn is pending');
    }
    const call: BatchCall =
      to === 'day'
        ? { name: 'advance_one_day', args: {} }
        : to === 'reflection'
          ? { name: 'end_phase', args: { reflect: true } }
          : { name: 'end_phase', args: {} };
    return this.submitTurn({ turnId: pending.turnId, calls: [call] });
  }

  setMode(mode: AutonomyMode): SessionView {
    if (mode === this.mode) return this.view();
    if (!this.practice) {
      throw new ApiError('CONFLICT', 'Autonomy mode is fixed for scored runs');
    }
    const previous = this.mode;
    this.mode = mode;
    if ((previous === 'copilot') !== (mode === 'copilot')) this.hybrid = true;
    this.touch();
    this.emit({
      kind: 'mode_changed',
      sessionId: this.sessionId,
      mode,
      effectiveAt: this.queue.pending() === undefined ? 'now' : 'next_turn',
    });
    this.emitStateChanged();
    return this.view();
  }

  preview(calls: readonly BatchCall[]): PreviewResult[] {
    const state = this.toolSession?.run.state;
    if (state === undefined) {
      throw new ApiError('CONFLICT', 'Session is not running');
    }
    if (calls.length > 12) {
      throw new ApiError('BAD_REQUEST', 'At most 12 calls can be previewed');
    }
    return calls.map((call): PreviewResult => {
      const tool = findTool(call.name);
      if (tool === undefined) {
        return {
          name: call.name,
          ok: false,
          code: 'UNKNOWN_TOOL',
          stateChanged: false,
          changedSections: [],
          message: 'Unknown tool',
        };
      }
      if (tool.acceptsDryRun !== true) {
        return {
          name: call.name,
          ok: false,
          code: 'DRY_RUN_UNSUPPORTED',
          stateChanged: false,
          changedSections: [],
          message: 'This tool does not support dry-run preview',
        };
      }
      try {
        const result = tool.invoke(state, { ...call.args, dry_run: true });
        const data =
          typeof result.data === 'object' && result.data !== null
            ? (result.data as Record<string, unknown>)
            : {};
        const changed = Array.isArray(data['previewChanges'])
          ? data['previewChanges'].filter(
              (entry): entry is string => typeof entry === 'string',
            )
          : [];
        return {
          name: call.name,
          ok: result.code === 'OK',
          code: result.code,
          stateChanged: data['stateChanged'] === true,
          changedSections: changed,
        };
      } catch (error) {
        return {
          name: call.name,
          ok: false,
          code: 'ERROR',
          stateChanged: false,
          changedSections: [],
          message: errorMessage(error),
        };
      }
    });
  }

  async advisor(question?: string): Promise<AdvisorView> {
    if (this.aiAdapter === undefined || this.aiModel === undefined) {
      throw new ApiError(
        'CONFLICT',
        'Advisor requires a configured provider and model',
      );
    }
    const observation = this.latestContext?.observation ?? {};
    const prompt = [
      'You are an agricultural advisor. Do not execute tools; answer in plain text.',
      'Give concise tradeoffs and risk warnings.',
      question === undefined ? '' : `Question: ${question}`,
      `Observation: ${JSON.stringify(observation).slice(0, 12_000)}`,
    ].join('\n');
    const response = await this.aiAdapter.invoke({
      model: this.aiModel,
      prompt,
      maxTokens: 600,
    });
    this.advisorUsed = true;
    this.touch();
    this.emitStateChanged();
    const lines = response.text
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.startsWith('- '))
      .map((line) => line.slice(2))
      .slice(0, 12);
    return {
      ...(question === undefined ? {} : { question }),
      text: response.text.slice(0, 4_000),
      bullets: lines,
      label: 'Advisor opinion. Not executed.',
    };
  }

  private async drive(): Promise<void> {
    const toolSession = this.toolSession;
    if (toolSession === undefined) return;
    this.status = 'awaiting_turn';
    this.touch();
    this.emit({ kind: 'session_started', sessionId: this.sessionId });
    this.emitStateChanged();
    try {
      const horizon =
        toolSession.horizonEndAbsoluteDay ??
        absoluteRunDay(
          toolSession.run.state.clock.yearIndex,
          toolSession.run.state.clock.day,
        ) + this.days;
      for (;;) {
        if (
          absoluteRunDay(
            toolSession.run.state.clock.yearIndex,
            toolSession.run.state.clock.day,
          ) >= horizon
        ) {
          this.farmOutcome = 'completed';
          break;
        }
        const before = absoluteRunDay(
          toolSession.run.state.clock.yearIndex,
          toolSession.run.state.clock.day,
        );
        const result = await runProviderDay(
          toolSession,
          this.provider,
          this.dayOptions(),
        );
        if (result.outcome !== 'completed') {
          this.farmOutcome = dayOutcomeToFarmOutcome(result.outcome);
          break;
        }
        const after = absoluteRunDay(
          toolSession.run.state.clock.yearIndex,
          toolSession.run.state.clock.day,
        );
        this.emit({
          kind: 'day_advanced',
          sessionId: this.sessionId,
          day: toolSession.run.state.clock.day,
        });
        if (after <= before) break;
      }
      await this.finalize();
    } catch (error) {
      if (this.abortController.signal.aborted) {
        this.farmOutcome = 'interrupted';
        await this.finalize().catch(() => undefined);
        return;
      }
      this.emit({
        kind: 'session_failed',
        sessionId: this.sessionId,
        message: errorMessage(error),
      });
      this.status = 'failed';
      this.farmOutcome = 'agent_failure';
      await this.finalize().catch(() => undefined);
    }
  }

  private dayOptions() {
    const opened = this.opened;
    if (opened === undefined) throw new Error('session has no run store');
    return {
      model: 'human',
      ...(this.maxRoundsPerPhase === undefined
        ? {}
        : { maxRoundsPerPhase: this.maxRoundsPerPhase }),
      signal: this.abortController.signal,
      telemetry: { runId: this.identity.runId, store: opened.store },
      onTurn: (seam: TurnSeam) => this.provider.setTurnContext(seam),
      ...(this.observability === undefined || this.observability === 'missing'
        ? {}
        : { observability: this.observability }),
      ...(this.stance === undefined ? {} : { stance: this.stance }),
    };
  }

  private handleTurnRequested(context: TurnContext): void {
    this.latestContext = context;
    this.status = 'awaiting_turn';
    this.touch();
    const turn = this.turnView(context);
    if (this.turnHistory.at(-1)?.turnId !== turn.turnId) {
      this.turnHistory.push(turn);
      while (this.turnHistory.length > MAX_HISTORY) this.turnHistory.shift();
    }
    this.emit({
      kind: 'turn_requested',
      sessionId: this.sessionId,
      turnId: context.turnId,
    });
    if (context.pendingProposal !== undefined) {
      this.emit({
        kind: 'proposal_ready',
        sessionId: this.sessionId,
        turnId: context.turnId,
        proposal: context.pendingProposal,
      });
    }
    this.emitStateChanged();
  }

  private turnView(context: TurnContext): TurnView {
    return {
      turnId: context.turnId,
      sessionId: this.sessionId,
      day: context.session.day,
      yearIndex: context.session.yearIndex,
      phase: context.session.phase,
      round: this.toolSession?.roundsUsed ?? 0,
      roundsLeft: context.roundBudget.left,
      toolCount: context.tools.filter((tool) => tool.available).length,
      createdAt: new Date().toISOString(),
    };
  }

  private autonomyLabel(): SessionView['autonomyLabel'] {
    if (this.hybrid) return 'hybrid';
    if (this.mode === 'copilot') return 'ai-assisted';
    if (this.mode === 'advisor' || this.advisorUsed) return 'human-advisor';
    return 'human';
  }

  private async finalize(): Promise<void> {
    const opened = this.opened;
    const toolSession = this.toolSession;
    const openingState = this.openingState;
    if (
      opened === undefined ||
      toolSession === undefined ||
      openingState === undefined
    ) {
      return;
    }
    this.opened = undefined;
    this.toolSession = undefined;
    const outcome = this.farmOutcome;
    try {
      opened.store.writeSnapshot(this.identity.runId, toolSession.run.state);
      await this.writeHumanIndex();
      const provenance = this.buildProvenance(toolSession.run.state);
      const usage = { promptTokens: 0, completionTokens: 0, totalTokens: 0 };
      if (outcome === 'completed' || outcome === 'bankrupt') {
        opened.store.scoreRunAtStop(this.identity.runId, outcome);
        await finishManagedRun(
          { dataDir: this.context.dataDir },
          opened,
          this.seasonId,
          provenance,
          { usage },
        );
      } else {
        const failure =
          outcome === 'interrupted'
            ? 'interrupted'
            : outcome === 'provider_failure'
              ? 'provider_failure'
              : 'agent_failure';
        await failManagedRun(
          { dataDir: this.context.dataDir },
          opened,
          this.seasonId,
          failure,
          provenance,
          { usage },
        );
      }
      await writeRunManifest(
        opened.directory,
        this.identity.runId,
        toolSession.run.state,
        this.context.catalog.hash,
      );
      await writeRunArchiveManifest(opened.directory, this.identity.runId);
    } finally {
      await opened.close();
      this.status = outcome === 'interrupted' ? 'stopped' : 'completed';
      this.resumable = false;
      this.touch();
      this.emit({
        kind: 'session_completed',
        sessionId: this.sessionId,
        runRef: this.runRef,
        outcome,
      });
      this.emit({ kind: 'stream_closed', sessionId: this.sessionId });
    }
  }

  private buildProvenance(state: FarmState): ResultProvenance {
    return {
      rulesHash: canonicalHash({
        rulesetId: 'realism_v1',
        engine: ENGINE_VERSION,
      }),
      catalogHash: this.context.catalog.hash,
      scoringHash: canonicalHash({
        scoring: 'farmbench-realism-v1',
        engine: ENGINE_VERSION,
      }),
      engineBuildHash: ENGINE_VERSION,
      cliRunnerIdentity: 'farmbench-serve',
      provider: 'human',
      modelKey: this.participant,
      modelSettingsJson: canonicalModelSettingsJson({
        toolMode: 'session',
        ...(this.observability === undefined
          ? {}
          : { observability: this.observability }),
      }),
      horizonDays: this.days,
      seasonCommitment: this.seasonId,
      bundleHash: canonicalHash(state),
      ...(this.stance === undefined ? {} : { stance: this.stance }),
      ...(this.observability === undefined || this.observability === 'missing'
        ? {}
        : { observability: this.observability }),
      rulesetId: 'realism_v1',
    };
  }

  private async writeHumanIndex(): Promise<void> {
    const indexDir = join(this.context.dataDir, 'results', 'human', '.index');
    await mkdir(indexDir, { recursive: true });
    await writeFile(
      join(indexDir, `${this.identity.runId}.json`),
      JSON.stringify(
        {
          kind: 'human_result_index',
          schemaVersion: 1,
          runId: this.identity.runId,
          participant: this.participant,
          seasonId: this.seasonId,
          autonomy: this.autonomyLabel(),
          practice: this.practice,
          advisorUsed: this.advisorUsed,
          createdAt: this.createdAt,
        },
        null,
        2,
      ),
      'utf8',
    );
  }

  private emit(event: SessionEvent): void {
    const entry: EventEntry = { id: this.nextEventId, event };
    this.nextEventId += 1;
    this.eventLog.push(entry);
    while (this.eventLog.length > MAX_EVENTS) this.eventLog.shift();
    for (const listener of this.listeners) {
      try {
        listener(entry);
      } catch {
        // a broken subscriber must not break the session
      }
    }
  }

  private emitStateChanged(): void {
    this.emit({
      kind: 'state_changed',
      sessionId: this.sessionId,
      session: this.view(),
    });
  }

  private touch(): void {
    this.updatedAt = new Date().toISOString();
  }
}

export class SessionManager {
  private readonly context: SessionContext;
  private readonly maxSessions: number;
  private readonly sessions = new Map<string, HumanSession>();
  private readonly byRunRef = new Map<string, string>();

  constructor(options: SessionManagerOptions) {
    this.context = options.context;
    this.maxSessions = options.maxSessions;
  }

  async create(request: CreateSessionRequest): Promise<SessionView> {
    if (this.activeCount() >= this.maxSessions) {
      throw new ApiError('SESSION_LIMIT', 'Too many active human sessions');
    }
    if (request.stance !== undefined && !isStance(request.stance)) {
      throw new ApiError('BAD_REQUEST', 'Unknown stance');
    }
    const participant = normalizeParticipant(request.participant);
    const practice = request.practice === true;
    const days = request.days ?? DEFAULT_DAYS;
    const aiAdapter = createAiAdapter(this.context, request.provider);
    if (
      (request.mode === 'copilot' || request.mode === 'advisor') &&
      (aiAdapter === undefined || request.model === undefined)
    ) {
      throw new ApiError(
        'BAD_REQUEST',
        `${request.mode} mode requires a configured provider and model`,
      );
    }
    const seed =
      request.seed ??
      (this.context.settings.seedMode === 'random' ? randomUUID() : '1');
    const run = await createRun({
      seed,
      catalog: this.context.catalog,
      ...(request.observability === undefined ||
      request.observability === 'missing'
        ? {}
        : { observability: request.observability }),
    });
    const runId = humanRunId();
    const identity: RunRefIdentity = {
      provider: 'human',
      modelKey: participant,
      runId,
    };
    const opened = await createManagedRun(
      { dataDir: this.context.dataDir },
      {
        provider: 'human',
        modelKey: participant,
        runId,
        seed,
        catalogHash: run.catalogHash,
        state: run.state,
        snapshotMode: 'phase',
        snapshotRetention: 2_920,
      },
    );
    const createdAt = new Date().toISOString();
    const seasonId = DEFAULT_SEASON_ID;
    const meta: HumanSessionMeta = {
      schemaVersion: 1,
      participant,
      mode: request.mode,
      practice,
      days,
      seedVisible: request.blindSeed !== true,
      createdAt,
      seasonId,
      ...(practice && request.maxRoundsPerPhase !== undefined
        ? { maxRoundsPerPhase: request.maxRoundsPerPhase }
        : {}),
      ...(request.observability === undefined
        ? {}
        : { observability: request.observability }),
      ...(request.stance === undefined
        ? {}
        : { stance: request.stance as Stance }),
    };
    await writeSessionMeta(opened.directory, meta);
    const session = new HumanSession({
      context: this.context,
      identity,
      participant,
      mode: request.mode,
      practice,
      seedVisible: meta.seedVisible,
      days,
      seasonId,
      createdAt,
      ...(meta.maxRoundsPerPhase === undefined
        ? {}
        : { maxRoundsPerPhase: meta.maxRoundsPerPhase }),
      ...(meta.observability === undefined
        ? {}
        : { observability: meta.observability }),
      ...(meta.stance === undefined ? {} : { stance: meta.stance }),
      ...(aiAdapter === undefined ? {} : { aiAdapter }),
      ...(request.model === undefined ? {} : { aiModel: request.model }),
    });
    session.attach({ run, opened, openingState: run.state });
    this.register(session);
    session.start();
    return session.view();
  }

  list(status?: string): SessionView[] {
    return [...this.sessions.values()]
      .filter((session) => status === undefined || session.status === status)
      .map((session) => session.view())
      .sort((left, right) =>
        left.createdAt < right.createdAt
          ? 1
          : left.createdAt > right.createdAt
            ? -1
            : 0,
      );
  }

  get(sessionId: string): HumanSession {
    const session = this.sessions.get(sessionId);
    if (session === undefined) {
      throw new ApiError('NOT_FOUND', 'Session not found');
    }
    return session;
  }

  async stop(sessionId: string): Promise<SessionView> {
    const session = this.get(sessionId);
    await session.stop();
    return session.view();
  }

  async resume(sessionId: string): Promise<SessionView> {
    const session = this.get(sessionId);
    if (!session.resumable || session.status !== 'paused') {
      throw new ApiError('CONFLICT', 'Session is not resumable');
    }
    await this.restore(session);
    return session.view();
  }

  async branch(sessionId: string): Promise<SessionView> {
    const session = this.get(sessionId);
    if (!session.practice) {
      throw new ApiError('CONFLICT', 'Branching requires practice mode');
    }
    const source = session.branchSource();
    if (source === undefined) {
      throw new ApiError('CONFLICT', 'No committed snapshot is available');
    }
    const originalDirectory = resolveRunDirectory(
      this.context.dataDir,
      session.identity,
    );
    const originalMeta = await readSessionMeta(originalDirectory);
    const days = Math.max(
      1,
      (originalMeta?.days ?? DEFAULT_DAYS) - source.elapsedDays,
    );
    const identity: RunRefIdentity = {
      provider: 'human',
      modelKey: session.participant,
      runId: humanRunId(),
    };
    const opened = await createManagedRun(
      { dataDir: this.context.dataDir },
      {
        provider: 'human',
        modelKey: session.participant,
        runId: identity.runId,
        seed: source.seed,
        catalogHash: source.catalogHash,
        state: source.state,
        snapshotMode: 'phase',
        snapshotRetention: 2_920,
      },
    );
    const createdAt = new Date().toISOString();
    const meta: HumanSessionMeta = {
      schemaVersion: 1,
      participant: session.participant,
      mode: 'manual',
      practice: true,
      days,
      seedVisible: originalMeta?.seedVisible ?? true,
      createdAt,
      seasonId: originalMeta?.seasonId ?? DEFAULT_SEASON_ID,
      ...(originalMeta?.observability === undefined
        ? {}
        : { observability: originalMeta.observability }),
      ...(originalMeta?.stance === undefined
        ? {}
        : { stance: originalMeta.stance }),
    };
    try {
      await writeSessionMeta(opened.directory, meta);
      const branch = new HumanSession({
        context: this.context,
        identity,
        participant: session.participant,
        mode: 'manual',
        practice: true,
        seedVisible: meta.seedVisible,
        days,
        seasonId: meta.seasonId,
        createdAt,
        ...(meta.observability === undefined
          ? {}
          : { observability: meta.observability }),
        ...(meta.stance === undefined ? {} : { stance: meta.stance }),
      });
      branch.attach({
        run: {
          seed: source.seed,
          catalogHash: source.catalogHash,
          catalog: this.context.catalog,
          state: source.state,
          validateAlways: this.context.settings.validateAlways,
        },
        opened,
        openingState: source.state,
        grid: source.grid,
      });
      this.register(branch);
      branch.start();
      return branch.view();
    } catch (error) {
      await opened.close();
      throw error;
    }
  }

  submitTurn(
    sessionId: string,
    submission: TurnSubmission,
  ): { turn: TurnView; result: TurnResultView } {
    return this.get(sessionId).submitTurn(submission);
  }

  advance(
    sessionId: string,
    to: 'phase' | 'day' | 'reflection',
  ): { turn: TurnView; result: TurnResultView } {
    return this.get(sessionId).advance(to);
  }

  setMode(sessionId: string, mode: AutonomyMode): SessionView {
    return this.get(sessionId).setMode(mode);
  }

  preview(sessionId: string, calls: readonly BatchCall[]): PreviewResult[] {
    return this.get(sessionId).preview(calls);
  }

  tools(
    sessionId: string,
    filter: { domain?: string; phase?: string; available?: boolean },
  ): ToolView[] {
    const context = this.get(sessionId).latestTurnContext();
    if (context === undefined) {
      throw new ApiError('CONFLICT', 'No turn context is available yet');
    }
    return context.tools.filter(
      (tool) =>
        (filter.domain === undefined || tool.domain === filter.domain) &&
        (filter.phase === undefined || tool.phase === filter.phase) &&
        (filter.available === undefined || tool.available === filter.available),
    );
  }

  history(sessionId: string, offset = 0, limit = 100): TurnView[] {
    return this.get(sessionId).history(offset, limit);
  }

  async advisor(sessionId: string, question?: string): Promise<AdvisorView> {
    return this.get(sessionId).advisor(question);
  }

  async recover(): Promise<void> {
    for (const { identity, directory } of await listRunIdentities(
      this.context.dataDir,
    )) {
      if (identity.provider !== 'human') continue;
      const runRef = encodeRunRef(identity);
      if (this.byRunRef.has(runRef)) continue;
      let store: RunStoreReader | undefined;
      try {
        store = openRunStore(join(directory, 'run.sqlite'), {
          readonly: true,
        });
        const run = store.readRun(identity.runId);
        if (run === null || run.meta.status !== 'running') continue;
        const snapshots = store.listSnapshots(identity.runId);
        const latest = snapshots.at(-1);
        if (latest === undefined) continue;
        const meta = (await readSessionMeta(directory)) ?? {
          schemaVersion: 1 as const,
          participant: identity.modelKey,
          mode: 'manual' as const,
          practice: false,
          days: DEFAULT_DAYS,
          seedVisible: true,
          createdAt: run.meta.createdAt,
          seasonId: DEFAULT_SEASON_ID,
        };
        const restored: RestoredView = {
          day: latest.clock.day,
          yearIndex: latest.clock.yearIndex,
          phase: latest.clock.phase,
          cashCents: run.state.finance.cashCents,
          debtCents: run.state.finance.debtCents,
          navCents: terminalNavCents(run.state, 'completed'),
        };
        const session = new HumanSession({
          context: this.context,
          identity,
          participant: meta.participant,
          mode: meta.mode,
          practice: meta.practice,
          seedVisible: meta.seedVisible,
          days: meta.days,
          seasonId: meta.seasonId,
          createdAt: meta.createdAt,
          ...(meta.maxRoundsPerPhase === undefined
            ? {}
            : { maxRoundsPerPhase: meta.maxRoundsPerPhase }),
          ...(meta.observability === undefined
            ? {}
            : { observability: meta.observability }),
          ...(meta.stance === undefined ? {} : { stance: meta.stance }),
          restored,
        });
        this.register(session);
      } catch {
        // unreadable or locked runs stay hidden until the operator inspects them
      } finally {
        store?.close();
      }
    }
  }

  private async restore(session: HumanSession): Promise<void> {
    const directory = resolveRunDirectory(
      this.context.dataDir,
      session.identity,
    );
    const lock = await acquireRunLock(directory);
    let store: ReturnType<typeof openRunStore> | undefined;
    try {
      store = openRunStore(join(directory, 'run.sqlite'));
      const openedStore = store;
      const run = openedStore.readRun(session.identity.runId);
      const latestState = openedStore.readLatestSnapshot(
        session.identity.runId,
      );
      const snapshots = openedStore.listSnapshots(session.identity.runId);
      const latest = snapshots.at(-1);
      const openingState = openedStore.readOpeningState(session.identity.runId);
      if (
        run === null ||
        latestState === null ||
        latest === undefined ||
        openingState === null
      ) {
        throw new ApiError('RUN_INVALID', 'Run snapshot is incomplete');
      }
      const grid = openedStore.readLatestGridSnapshots(session.identity.runId);
      const opened: OpenedRun = {
        directory,
        identity: session.identity,
        lock,
        store: openedStore,
        close: async () => {
          openedStore.close();
          await lock.release();
        },
      };
      const farmRun: FarmRun = {
        seed: run.meta.seed,
        catalogHash: run.meta.catalogHash,
        catalog: this.context.catalog,
        state: latestState,
        validateAlways: this.context.settings.validateAlways,
      };
      session.attach({ run: farmRun, opened, openingState, grid });
      session.status = 'awaiting_turn';
      session.resumable = false;
      session.start();
    } catch (error) {
      store?.close();
      await lock.release();
      throw error;
    }
  }

  private register(session: HumanSession): void {
    this.sessions.set(session.sessionId, session);
    this.byRunRef.set(session.runRef, session.sessionId);
  }

  private activeCount(): number {
    let count = 0;
    for (const session of this.sessions.values()) {
      if (
        session.status !== 'paused' &&
        session.status !== 'completed' &&
        session.status !== 'failed' &&
        session.status !== 'stopped'
      ) {
        count += 1;
      }
    }
    return count;
  }
}
