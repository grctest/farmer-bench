import { useEffect, useMemo, useState } from 'react';
import { ApiClientError, api } from '@/api/client';
import type {
  BatchCall,
  CreateSessionRequest,
  PreviewResult,
  SessionDetail,
  ToolView,
  TurnContext,
  TurnResultView,
  TurnView,
} from '@/api/types.ts';
import { type EntityOption, SchemaForm } from '@/components/forms/schema-form';
import { AlertList, DeadlineList } from '@/components/play/evidence-lists';
import { FarmMap } from '@/components/play/farm-map';
import {
  type HoldingKind,
  HoldingsCard,
} from '@/components/play/holdings-card';
import { InboxCard } from '@/components/play/inbox-card';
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
import { useEventStream } from '@/hooks/use-event-stream';
import { useResource } from '@/hooks/use-resource';
import { useStore } from '@/hooks/use-store';
import { money } from '@/lib/format';
import { parsePlayQuery, serializePlayQuery } from '@/lib/route-query';
import { applyToolFormOverride } from '@/lib/tool-form-overrides';
import { focusToolSchema, missingRequired } from '@/lib/tool-schema';
import {
  favoriteToolsStore,
  recentToolsStore,
  seedVisibilityStore,
} from '@/state/ui-state';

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

const CONTEXT_KEYS: Record<'field' | HoldingKind, readonly string[]> = {
  field: ['fieldId', 'field_id'],
  machine: ['machineId', 'machine_id'],
  worker: ['workerId', 'worker_id'],
  housing: ['housingId', 'housing_id'],
  product: ['productId', 'product_id'],
};

function schemaHasKey(
  schema: Record<string, unknown>,
  keys: readonly string[],
): boolean {
  const properties =
    typeof schema['properties'] === 'object' && schema['properties'] !== null
      ? (schema['properties'] as Record<string, unknown>)
      : {};
  return keys.some((key) => properties[key] !== undefined);
}

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null
    ? (value as Record<string, unknown>)
    : {};
}

function summarizeEntity(value: unknown): string {
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  const record = asRecord(value);
  for (const key of [
    'message',
    'title',
    'summary',
    'label',
    'kind',
    'id',
    'deadlineDay',
  ]) {
    const entry = record[key];
    if (typeof entry === 'string' || typeof entry === 'number') {
      return `${key}: ${String(entry)}`;
    }
  }
  return JSON.stringify(record).slice(0, 160);
}

function idsFrom(
  items: readonly unknown[] | undefined,
  keys: readonly string[],
): EntityOption[] {
  if (items === undefined) return [];
  const options: EntityOption[] = [];
  for (const [index, item] of items.entries()) {
    const record = asRecord(item);
    let id: string | undefined;
    for (const key of keys) {
      const value = record[key];
      if (typeof value === 'string' && value.length > 0) {
        id = value;
        break;
      }
    }
    if (id === undefined) continue;
    const label =
      (typeof record['name'] === 'string' && record['name']) ||
      (typeof record['label'] === 'string' && record['label']) ||
      id;
    options.push({ value: id, label: `${label} (${index + 1})` });
  }
  return options;
}

function defaultsFor(
  schema: Record<string, unknown>,
  selectedField: string | undefined,
): Record<string, unknown> {
  const properties = asRecord(schema['properties']);
  const value: Record<string, unknown> = {};
  for (const [key, raw] of Object.entries(properties)) {
    const field = asRecord(raw);
    if (field['default'] !== undefined) value[key] = field['default'];
  }
  if (
    selectedField !== undefined &&
    properties['fieldId'] !== undefined &&
    value['fieldId'] === undefined
  ) {
    value['fieldId'] = selectedField;
  }
  return value;
}

function ErrorText({ error }: { error: unknown }) {
  if (error === undefined) return null;
  if (error instanceof ApiClientError) {
    return (
      <p role="alert" className="text-sm text-destructive">
        {error.message} ({error.code}, {error.requestId})
      </p>
    );
  }
  return (
    <p role="alert" className="text-sm text-destructive">
      {error instanceof Error ? error.message : String(error)}
    </p>
  );
}

export function PlayScreen() {
  const [sessionId, setSessionId] = useState<string | undefined>(undefined);
  const [detail, setDetail] = useState<SessionDetail | undefined>(undefined);
  const [error, setError] = useState<unknown>(undefined);
  const [busy, setBusy] = useState(false);

  const [participant, setParticipant] = useState('local');
  const [practice, setPractice] = useState(false);
  const [blindSeed, setBlindSeed] = useState(false);
  const [days, setDays] = useState('365');

  const [selectedTool, setSelectedTool] = useState<ToolView | undefined>();
  const [formValue, setFormValue] = useState<Record<string, unknown>>({});
  const [staged, setStaged] = useState<BatchCall[]>([]);
  const [preview, setPreview] = useState<PreviewResult[]>([]);
  const [formPreview, setFormPreview] = useState<PreviewResult[]>([]);
  const [toolDomain, setToolDomain] = useState('');
  const [toolQuery, setToolQuery] = useState('');
  const [selectedField, setSelectedField] = useState<string | undefined>();
  const [contextSelection, setContextSelection] = useState<
    { kind: 'field' | HoldingKind; id: string } | undefined
  >();
  const [showAllTools, setShowAllTools] = useState(false);
  const favorites = useStore(favoriteToolsStore);
  const recents = useStore(recentToolsStore);
  const [history, setHistory] = useState<TurnView[] | undefined>(undefined);
  const [lastResult, setLastResult] = useState<TurnResultView | undefined>();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteQuery, setPaletteQuery] = useState('');

  useEffect(() => {
    const sync = () =>
      setSessionId(parsePlayQuery(window.location.search).session);
    sync();
    window.addEventListener('popstate', sync);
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
    setHistory(undefined);
    if (sessionId !== undefined) void refresh(sessionId);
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

  const context: TurnContext | undefined = detail?.context;
  const session = detail?.session;
  const seedPreference = useStore(seedVisibilityStore);
  const focusedTool =
    selectedTool === undefined ? undefined : focusToolSchema(selectedTool);
  const baseSchema =
    selectedTool === undefined
      ? undefined
      : (focusedTool ?? selectedTool.inputSchema);
  const adaptedForm =
    selectedTool === undefined || baseSchema === undefined
      ? undefined
      : applyToolFormOverride({
          tool: selectedTool,
          schema: baseSchema,
          value: formValue,
          context,
        });
  const effectiveSchema = adaptedForm?.schema ?? selectedTool?.inputSchema;
  const effectiveValue = adaptedForm?.value ?? formValue;

  const entities = useMemo(() => {
    const field = idsFrom(context?.fields, ['fieldId', 'field_id', 'id']);
    const herd = idsFrom(context?.herds, ['herdId', 'herd_id', 'id']);
    const workOrder = idsFrom(context?.workOrders, [
      'workOrderId',
      'work_order_id',
      'id',
    ]);
    const machine = idsFrom(context?.machines, ['machineId', 'machine_id']);
    const worker = idsFrom(context?.workers, ['workerId', 'worker_id', 'id']);
    const housing = idsFrom(context?.housings, [
      'housingId',
      'housing_id',
      'id',
    ]);
    const crop = idsFrom(context?.crops, ['cropId', 'crop_id']);
    const product = idsFrom(context?.products, ['productId', 'product_id']);
    return {
      fieldId: field,
      field_id: field,
      herdId: herd,
      herd_id: herd,
      workOrderId: workOrder,
      work_order_id: workOrder,
      machineId: machine,
      machine_id: machine,
      workerId: worker,
      worker_id: worker,
      housingId: housing,
      housing_id: housing,
      cropId: crop,
      crop_id: crop,
      productId: product,
      product_id: product,
    };
  }, [context]);

  const stageBlock =
    effectiveSchema === undefined
      ? undefined
      : missingRequired(effectiveSchema, effectiveValue, entities);

  const tools = context?.tools ?? [];
  const toolByName = (name: string): ToolView | undefined =>
    tools.find((tool) => tool.name === name);
  const contextKeys =
    contextSelection === undefined ? [] : CONTEXT_KEYS[contextSelection.kind];
  const contextMatches =
    contextSelection === undefined
      ? []
      : tools.filter((tool) => schemaHasKey(tool.inputSchema, contextKeys));
  const toolPool =
    contextSelection !== undefined && !showAllTools && contextMatches.length > 0
      ? contextMatches
      : tools;
  const domains = [...new Set(toolPool.map((tool) => tool.domain))].sort();
  const visibleTools = toolPool
    .filter(
      (tool) =>
        (toolDomain === '' || tool.domain === toolDomain) &&
        (toolQuery === '' ||
          tool.name.toLowerCase().includes(toolQuery.toLowerCase()) ||
          tool.description.toLowerCase().includes(toolQuery.toLowerCase())),
    )
    .sort(
      (left, right) =>
        Number(right.available) - Number(left.available) ||
        left.name.localeCompare(right.name),
    );

  const dispatching = session?.status === 'dispatching';
  const terminal =
    session !== undefined &&
    (session.status === 'completed' ||
      session.status === 'failed' ||
      session.status === 'stopped');

  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setPaletteOpen((open) => !open);
      }
      if (event.key === 'Escape') setPaletteOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const act = async (action: () => Promise<unknown>): Promise<void> => {
    setBusy(true);
    setError(undefined);
    try {
      await action();
      if (sessionId !== undefined) await refresh(sessionId);
    } catch (cause) {
      setError(cause);
    } finally {
      setBusy(false);
    }
  };

  const startSession = (): void => {
    const body: CreateSessionRequest = {
      mode: 'manual',
      participant,
      practice,
      ...(blindSeed ? { blindSeed: true } : {}),
      ...(days.trim() === '' ? {} : { days: Number(days) }),
    };
    void act(async () => {
      const response = await api.createSession(body);
      window.history.pushState(
        null,
        '',
        `/play?${serializePlayQuery({ session: response.session.sessionId })}`,
      );
      setSessionId(response.session.sessionId);
    });
  };

  const chooseTool = (tool: ToolView): void => {
    recentToolsStore.set(
      [tool.name, ...recents.filter((name) => name !== tool.name)].slice(0, 12),
    );
    setSelectedTool(tool);
    setFormValue(defaultsFor(tool.inputSchema, selectedField));
    setPreview([]);
    setFormPreview([]);
  };

  const toggleFavorite = (name: string): void => {
    favoriteToolsStore.set(
      favorites.includes(name)
        ? favorites.filter((entry) => entry !== name)
        : [name, ...favorites],
    );
  };

  const useToolByName = (name: string): void => {
    const tool = context?.tools.find((entry) => entry.name === name);
    if (tool !== undefined) chooseTool(tool);
  };

  const stageCall = (): void => {
    if (selectedTool === undefined) return;
    setStaged((current) => [
      ...current,
      { name: selectedTool.name, args: effectiveValue },
    ]);
    setSelectedTool(undefined);
    setFormValue({});
    setFormPreview([]);
  };

  const submitBatch = (): void => {
    if (sessionId === undefined || context === undefined) return;
    void act(async () => {
      const response = await api.submitTurn(sessionId, {
        turnId: context.turnId,
        calls: staged,
      });
      setLastResult(response.result);
      setStaged([]);
      setPreview([]);
    });
  };

  const advance = (to: 'phase' | 'day' | 'reflection'): void => {
    if (sessionId === undefined) return;
    void act(async () => {
      const response = await api.advanceSession(sessionId, to);
      setLastResult(response.result);
    });
  };

  if (sessionId === undefined) {
    return (
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Play</h1>
          <p className="text-sm text-muted-foreground">
            Drive the same simulation as a model: same dispatcher, phases, and
            round budget.
          </p>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Start a human session</CardTitle>
            <CardDescription>
              Scored runs use exact round parity. Practice runs may relax rounds
              and switch autonomy between turns.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="text-sm">
                <span className="mb-1 block text-muted-foreground">
                  Participant
                </span>
                <Input
                  aria-label="Participant"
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
                  checked={practice}
                  onChange={(event) => setPractice(event.target.checked)}
                />
                Practice (unranked)
              </label>
              <label className="flex items-center gap-2 pt-6 text-sm">
                <input
                  type="checkbox"
                  checked={blindSeed}
                  onChange={(event) => setBlindSeed(event.target.checked)}
                />
                Blind seed
              </label>
            </div>
            <Button onClick={startSession} disabled={busy}>
              Start session
            </Button>
            <ErrorText error={error} />
          </CardContent>
        </Card>
        <SessionList
          onOpen={(id) => {
            window.history.pushState(
              null,
              '',
              `/play?${serializePlayQuery({ session: id })}`,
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
        <h1 className="text-xl font-semibold tracking-tight">Play</h1>
        {session === undefined ? null : (
          <>
            <Badge variant="secondary">{session.autonomyLabel}</Badge>
            <Badge variant="outline">{session.status}</Badge>
            <Badge variant="outline">
              day {session.day} · {session.phase}
            </Badge>
            <Badge variant="outline">{session.roundsLeft} rounds left</Badge>
            <Badge variant="outline">
              {session.seed === undefined || !seedPreference
                ? 'seed hidden'
                : `seed ${session.seed}`}
            </Badge>
            <Badge variant="outline">cash {money(session.cashCents)}</Badge>
            <Badge variant="outline">debt {money(session.debtCents)}</Badge>
            {session.navCents === undefined ? null : (
              <Badge variant="outline">NAV {money(session.navCents)}</Badge>
            )}
            {session.practice ? (
              <Badge variant="destructive">Practice, unranked</Badge>
            ) : null}
          </>
        )}
        <div className="ml-auto flex flex-wrap gap-2">
          {session?.practice ? (
            <Button
              size="sm"
              variant="outline"
              disabled={busy}
              onClick={() =>
                void act(async () => {
                  const response = await api.branchSession(sessionId);
                  window.history.pushState(
                    null,
                    '',
                    `/play?${serializePlayQuery({
                      session: response.session.sessionId,
                    })}`,
                  );
                  setSessionId(response.session.sessionId);
                })
              }
            >
              Branch current phase
            </Button>
          ) : null}
          {session?.status === 'paused' ? (
            <Button
              size="sm"
              onClick={() => void act(() => api.resumeSession(sessionId))}
            >
              Resume
            </Button>
          ) : null}
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              void act(async () => {
                await api.stopSession(sessionId);
                window.history.pushState(null, '', '/play');
                setSessionId(undefined);
              })
            }
          >
            Save and exit
          </Button>
        </div>
      </div>

      <ErrorText error={error} />

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)_minmax(0,1fr)]">
        <div className="space-y-4">
          <WeatherCard weather={context?.weather} />
          <Card>
            <CardHeader>
              <CardTitle>Fields</CardTitle>
              <CardDescription>
                Select a field to prefill field-scoped forms.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <FarmMap
                fields={context?.fields ?? []}
                {...(selectedField === undefined
                  ? {}
                  : { selectedId: selectedField })}
                onSelect={(id) =>
                  setSelectedField((current) =>
                    current === id ? undefined : id,
                  )
                }
              />
            </CardContent>
          </Card>

          <HoldingsCard
            context={context}
            onUseTool={useToolByName}
            {...(contextSelection === undefined ||
            contextSelection.kind === 'field'
              ? {}
              : {
                  selection: {
                    kind: contextSelection.kind,
                    id: contextSelection.id,
                  },
                })}
            onSelect={(kind, id) => setContextSelection({ kind, id })}
          />
          <EntityList
            title="Work orders"
            items={context?.workOrders ?? []}
            empty="No work orders."
          />
        </div>

        <div className="space-y-4">
          {context === undefined ? (
            <Card>
              <CardContent className="py-8 text-sm text-muted-foreground">
                {session?.status === 'paused'
                  ? 'Session is paused. Resume to receive the next turn.'
                  : 'Waiting for the next turn…'}
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardHeader>
                <CardTitle className="font-mono text-sm">
                  Turn {context.turnId.slice(0, 8)}
                </CardTitle>
                <CardDescription>
                  {context.tools.filter((tool) => tool.available).length} tools
                  available · {context.roundBudget.left}/
                  {context.roundBudget.max} rounds left
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <progress
                  aria-label="Round budget used"
                  className="h-2 w-full overflow-hidden rounded accent-foreground"
                  value={context.roundBudget.used}
                  max={Math.max(1, context.roundBudget.max)}
                />
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy || dispatching || terminal}
                    onClick={() => advance('phase')}
                  >
                    Advance phase
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy || dispatching || terminal}
                    onClick={() => advance('day')}
                  >
                    Advance day
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy || dispatching || terminal}
                    onClick={() => advance('reflection')}
                  >
                    Reflection
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {lastResult === undefined ? null : (
            <Card>
              <CardHeader>
                <CardTitle>Last turn</CardTitle>
                <CardDescription>
                  {lastResult.code} · {lastResult.roundsUsed} rounds used ·{' '}
                  {lastResult.roundsLeft} left
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-1 text-sm">
                {lastResult.results.length === 0 ? (
                  <p className="text-muted-foreground">
                    No tool envelopes were recorded for this turn.
                  </p>
                ) : (
                  lastResult.results.map((result, index) => (
                    <div
                      key={`${result.name ?? 'tool'}-${index}`}
                      className="flex flex-wrap items-center gap-2"
                    >
                      <Badge variant={result.ok ? 'secondary' : 'destructive'}>
                        {result.ok ? 'ok' : (result.code ?? 'failed')}
                      </Badge>
                      <span className="font-mono text-xs">
                        {result.name ?? 'unknown tool'}
                      </span>
                      {result.message === undefined ? null : (
                        <span className="text-xs text-muted-foreground">
                          {result.message}
                        </span>
                      )}
                      {(result.ignoredArgs ?? []).map((ignored) => (
                        <Badge key={ignored} variant="outline">
                          ignored: {ignored}
                        </Badge>
                      ))}
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Tools</CardTitle>
              <CardDescription>
                Availability comes from the live dispatcher session.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {contextSelection === undefined ? null : (
                <div className="flex flex-wrap items-center gap-1 text-xs">
                  <span className="text-muted-foreground">Context</span>
                  <span className="rounded-full border px-2 py-0.5 capitalize">
                    {contextSelection.kind}: {contextSelection.id}
                  </span>
                  <button
                    type="button"
                    aria-label="Clear context"
                    onClick={() => setContextSelection(undefined)}
                    className="rounded px-1 hover:bg-muted"
                  >
                    ×
                  </button>
                  {contextMatches.length === 0 ? null : (
                    <button
                      type="button"
                      onClick={() => setShowAllTools((value) => !value)}
                      className="rounded border px-2 py-0.5 hover:bg-muted"
                    >
                      {showAllTools
                        ? `Only relevant (${contextMatches.length})`
                        : `All tools (${tools.length})`}
                    </button>
                  )}
                </div>
              )}
              {favorites.length === 0 ? null : (
                <div className="flex flex-wrap items-center gap-1 text-xs">
                  <span className="text-muted-foreground">Pinned</span>
                  {favorites.map((name) => (
                    <button
                      key={name}
                      type="button"
                      onClick={() => {
                        const tool = toolByName(name);
                        if (tool !== undefined) chooseTool(tool);
                      }}
                      className="rounded-full border px-2 py-0.5 hover:bg-muted"
                    >
                      {name}
                    </button>
                  ))}
                </div>
              )}
              {recents.length === 0 ? null : (
                <div className="flex flex-wrap items-center gap-1 text-xs">
                  <span className="text-muted-foreground">Recent</span>
                  {recents.slice(0, 6).map((name) => (
                    <button
                      key={name}
                      type="button"
                      onClick={() => {
                        const tool = toolByName(name);
                        if (tool !== undefined) chooseTool(tool);
                      }}
                      className="rounded-full border px-2 py-0.5 hover:bg-muted"
                    >
                      {name}
                    </button>
                  ))}
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                <Input
                  className="w-48"
                  placeholder="Search tools"
                  value={toolQuery}
                  onChange={(event) => setToolQuery(event.target.value)}
                />
                <select
                  className="rounded border bg-background px-2 py-1 text-sm"
                  value={toolDomain}
                  onChange={(event) => setToolDomain(event.target.value)}
                >
                  <option value="">All domains</option>
                  {domains.map((domain) => (
                    <option key={domain} value={domain}>
                      {domain}
                    </option>
                  ))}
                </select>
              </div>
              <div className="max-h-80 divide-y overflow-auto rounded border">
                {visibleTools.slice(0, 300).map((tool) => (
                  <button
                    key={tool.name}
                    type="button"
                    disabled={!tool.available}
                    onClick={() => chooseTool(tool)}
                    className="block w-full px-3 py-2 text-left text-sm hover:bg-muted/50 disabled:opacity-50"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs">{tool.name}</span>
                      <Badge variant="outline">{tool.domain}</Badge>
                      {tool.readOnly ? (
                        <Badge variant="outline">read-only</Badge>
                      ) : null}
                      {tool.acceptsDryRun ? (
                        <Badge variant="outline">dry-run</Badge>
                      ) : null}
                      {tool.available ? null : (
                        <Badge variant="destructive">unavailable</Badge>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {tool.description}
                    </p>
                    {tool.prerequisite === undefined ? null : (
                      <p className="mt-1 text-xs">
                        Requires: {tool.prerequisite}
                      </p>
                    )}
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>

          {selectedTool === undefined ? null : (
            <Card>
              <CardHeader>
                <CardTitle className="font-mono text-sm">
                  {selectedTool.name}
                </CardTitle>
                <CardDescription>{selectedTool.description}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <SchemaForm
                  schema={effectiveSchema ?? selectedTool.inputSchema}
                  value={effectiveValue}
                  onChange={setFormValue}
                  entityOptions={entities}
                />
                {(adaptedForm?.notes ?? []).map((note) => (
                  <p key={note} className="text-xs text-muted-foreground">
                    {note}
                  </p>
                ))}
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    onClick={stageCall}
                    disabled={stageBlock !== undefined}
                  >
                    Stage call
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    onClick={() =>
                      void act(async () => {
                        const response = await api.previewCalls(sessionId, [
                          { name: selectedTool.name, args: effectiveValue },
                        ]);
                        setFormPreview(response.results);
                      })
                    }
                  >
                    Preview effect
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => toggleFavorite(selectedTool.name)}
                  >
                    {favorites.includes(selectedTool.name) ? 'Unpin' : 'Pin'}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setSelectedTool(undefined);
                      setFormValue({});
                      setFormPreview([]);
                    }}
                  >
                    Cancel
                  </Button>
                </div>
                {stageBlock === undefined ? null : (
                  <p className="text-xs text-muted-foreground">{stageBlock}</p>
                )}
                <PreviewResults results={formPreview} />
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Staged batch</CardTitle>
              <CardDescription>
                {staged.length}/12 calls · one round per submitted batch
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {staged.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Stage tool calls to submit one round.
                </p>
              ) : (
                <ol className="space-y-1">
                  {staged.map((call, index) => (
                    <li
                      key={`${call.name}-${index}`}
                      className="flex items-center gap-2 rounded border px-2 py-1"
                    >
                      <span className="font-mono text-xs">{call.name}</span>
                      <code className="min-w-0 flex-1 truncate text-xs text-muted-foreground">
                        {JSON.stringify(call.args)}
                      </code>
                      <Button
                        size="sm"
                        variant="outline"
                        aria-label={`Edit ${call.name}`}
                        onClick={() => {
                          const tool = context?.tools.find(
                            (entry) => entry.name === call.name,
                          );
                          if (tool !== undefined) {
                            setSelectedTool(tool);
                            setFormValue({ ...call.args });
                          }
                          setStaged((current) =>
                            current.filter((_, i) => i !== index),
                          );
                        }}
                      >
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        aria-label={`Move ${call.name} earlier`}
                        onClick={() =>
                          setStaged((current) => {
                            if (index === 0) return current;
                            const next = [...current];
                            const [item] = next.splice(index, 1);
                            if (item !== undefined)
                              next.splice(index - 1, 0, item);
                            return next;
                          })
                        }
                      >
                        ↑
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        aria-label={`Remove ${call.name}`}
                        onClick={() =>
                          setStaged((current) =>
                            current.filter((_, i) => i !== index),
                          )
                        }
                      >
                        ×
                      </Button>
                    </li>
                  ))}
                </ol>
              )}
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  onClick={submitBatch}
                  disabled={
                    busy ||
                    staged.length === 0 ||
                    dispatching ||
                    terminal ||
                    context === undefined
                  }
                >
                  Submit {staged.length} call{staged.length === 1 ? '' : 's'}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={busy || staged.length === 0}
                  onClick={() =>
                    void act(async () => {
                      const response = await api.previewCalls(
                        sessionId,
                        staged,
                      );
                      setPreview(response.results);
                    })
                  }
                >
                  Preview
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={staged.length === 0}
                  onClick={() => {
                    setStaged([]);
                    setPreview([]);
                  }}
                >
                  Clear
                </Button>
              </div>
              <PreviewResults results={preview} />
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <InboxCard inbox={detail?.inbox} sessionId={sessionId} />
          <AlertList alerts={context?.alerts ?? []} onUseTool={useToolByName} />
          <DeadlineList
            deadlines={context?.deadlines ?? []}
            onUseTool={useToolByName}
          />
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <div>
                <CardTitle>History</CardTitle>
                <CardDescription>Recent turns in this session.</CardDescription>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  void act(async () => {
                    const response = await api.getSessionHistory(sessionId, {
                      limit: 100,
                    });
                    setHistory(response.turns);
                  })
                }
              >
                Load
              </Button>
            </CardHeader>
            <CardContent>
              {history === undefined ? (
                <p className="text-sm text-muted-foreground">
                  History is loaded on demand.
                </p>
              ) : history.length === 0 ? (
                <p className="text-sm text-muted-foreground">No turns yet.</p>
              ) : (
                <ol className="space-y-1 text-sm">
                  {history.map((turn) => (
                    <li
                      key={turn.turnId}
                      className="flex flex-wrap items-center gap-2 border-b pb-1 last:border-b-0"
                    >
                      <Badge variant="outline">
                        day {turn.day} · {turn.phase}
                      </Badge>
                      <span className="font-mono text-xs">
                        {turn.turnId.slice(0, 8)}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {turn.roundsLeft} left · {turn.toolCount} tools
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {paletteOpen ? (
        <div className="fixed inset-0 z-50 bg-black/30 p-4">
          <div
            className="mx-auto mt-20 max-w-xl rounded-lg border bg-background shadow-lg"
            role="dialog"
            aria-modal="true"
            aria-label="Command palette"
          >
            <div className="flex items-center gap-2 border-b p-2">
              <Input
                autoFocus
                placeholder="Search tools…"
                value={paletteQuery}
                onChange={(event) => setPaletteQuery(event.target.value)}
              />
              <Button
                size="sm"
                variant="outline"
                onClick={() => setPaletteOpen(false)}
              >
                Close
              </Button>
            </div>
            <ul className="max-h-80 overflow-auto p-1">
              {toolPool
                .filter(
                  (tool) =>
                    paletteQuery === '' ||
                    tool.name
                      .toLowerCase()
                      .includes(paletteQuery.toLowerCase()) ||
                    tool.description
                      .toLowerCase()
                      .includes(paletteQuery.toLowerCase()),
                )
                .sort(
                  (left, right) =>
                    Number(right.available) - Number(left.available) ||
                    left.name.localeCompare(right.name),
                )
                .slice(0, 50)
                .map((tool) => (
                  <li key={tool.name}>
                    <button
                      type="button"
                      disabled={!tool.available}
                      onClick={() => {
                        chooseTool(tool);
                        setPaletteOpen(false);
                      }}
                      className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-sm hover:bg-muted disabled:opacity-50"
                    >
                      <span className="font-mono text-xs">{tool.name}</span>
                      <Badge variant="outline">{tool.domain}</Badge>
                      {tool.available ? null : (
                        <Badge variant="destructive">unavailable</Badge>
                      )}
                    </button>
                  </li>
                ))}
            </ul>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function PreviewResults({ results }: { results: readonly PreviewResult[] }) {
  if (results.length === 0) return null;
  return (
    <ul className="space-y-1 text-sm">
      {results.map((result, index) => (
        <li
          key={`${result.name}-${index}`}
          className="rounded border p-2 text-xs"
        >
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={result.ok ? 'secondary' : 'destructive'}>
              {result.code}
            </Badge>
            <span className="font-mono">{result.name}</span>
            {result.stateChanged ? (
              <Badge variant="outline">state changes</Badge>
            ) : null}
          </div>
          {result.changedSections.length === 0 ? null : (
            <p className="mt-1 text-muted-foreground">
              Sections: {result.changedSections.join(', ')}
            </p>
          )}
          {result.message === undefined ? null : (
            <p className="mt-1">{result.message}</p>
          )}
          {result.details === undefined ? null : (
            <dl className="mt-1 grid grid-cols-2 gap-x-3">
              {Object.entries(result.details).map(([key, value]) => (
                <div key={key} className="contents">
                  <dt className="text-muted-foreground">{key}</dt>
                  <dd className="text-right tabular-nums">
                    {formatDetail(key, value)}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </li>
      ))}
    </ul>
  );
}

function formatDetail(key: string, value: string | number | boolean): string {
  if (typeof value === 'number' && key.toLowerCase().endsWith('cents')) {
    return money(value);
  }
  return String(value);
}

function EntityList({
  title,
  items,
  empty,
}: {
  title: string;
  items: readonly unknown[];
  empty: string;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>
          {items.length} item{items.length === 1 ? '' : 's'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground">{empty}</p>
        ) : (
          <ul className="space-y-1 text-sm">
            {items.slice(0, 20).map((item, index) => (
              <li
                key={`${title}-${index}`}
                className="border-b pb-1 text-xs last:border-b-0"
              >
                {summarizeEntity(item)}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function SessionList({ onOpen }: { onOpen: (sessionId: string) => void }) {
  const sessions = useResource(() => api.listSessions(), []);
  const items = sessions.data?.sessions ?? [];
  return (
    <Card>
      <CardHeader>
        <CardTitle>Sessions</CardTitle>
        <CardDescription>
          Live and resumable human sessions on this server.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        {sessions.loading ? (
          <p className="text-sm text-muted-foreground">Loading sessions…</p>
        ) : sessions.error !== undefined ? (
          <p role="alert" className="text-sm text-destructive">
            {sessions.error instanceof Error
              ? sessions.error.message
              : String(sessions.error)}
          </p>
        ) : items.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No human sessions yet.
          </p>
        ) : (
          <ul className="space-y-1">
            {items.map((session) => (
              <li key={session.sessionId}>
                <button
                  type="button"
                  onClick={() => onOpen(session.sessionId)}
                  className="flex w-full flex-wrap items-center gap-2 rounded border px-3 py-2 text-left text-sm hover:bg-muted/50"
                >
                  <Badge variant="outline">{session.status}</Badge>
                  <Badge variant="secondary">{session.autonomyLabel}</Badge>
                  <span>{session.participant}</span>
                  <span className="text-xs text-muted-foreground">
                    day {session.day} · {session.phase} · {session.mode}
                  </span>
                  {session.practice ? (
                    <Badge variant="destructive">practice</Badge>
                  ) : null}
                  {session.resumable ? (
                    <Badge variant="outline">resumable</Badge>
                  ) : null}
                </button>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
