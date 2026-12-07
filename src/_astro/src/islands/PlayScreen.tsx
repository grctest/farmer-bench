import { useEffect, useMemo, useState } from 'react';
import { ApiClientError, api } from '@/api/client';
import type {
  AdvisorView,
  AutonomyMode,
  BatchCall,
  CreateSessionRequest,
  PreviewResult,
  ProposalView,
  SessionDetail,
  ToolView,
  TurnContext,
  TurnView,
} from '@/api/types.ts';
import { type EntityOption, SchemaForm } from '@/components/forms/schema-form';
import { FarmMap } from '@/components/play/farm-map';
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
import { money } from '@/lib/format';
import { parsePlayQuery, serializePlayQuery } from '@/lib/route-query';

const SESSION_EVENTS = [
  'session_started',
  'turn_requested',
  'turn_resolved',
  'proposal_ready',
  'state_changed',
  'phase_advanced',
  'day_advanced',
  'mode_changed',
  'session_completed',
  'session_failed',
  'stream_closed',
] as const;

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
  const [mode, setMode] = useState<AutonomyMode>('manual');
  const [practice, setPractice] = useState(false);
  const [days, setDays] = useState('365');
  const [aiProvider, setAiProvider] = useState('openrouter');
  const [aiModel, setAiModel] = useState('');

  const [selectedTool, setSelectedTool] = useState<ToolView | undefined>();
  const [formValue, setFormValue] = useState<Record<string, unknown>>({});
  const [staged, setStaged] = useState<BatchCall[]>([]);
  const [preview, setPreview] = useState<PreviewResult[]>([]);
  const [toolDomain, setToolDomain] = useState('');
  const [toolQuery, setToolQuery] = useState('');
  const [selectedField, setSelectedField] = useState<string | undefined>();
  const [history, setHistory] = useState<TurnView[] | undefined>(undefined);
  const [advisor, setAdvisor] = useState<AdvisorView | undefined>();
  const [advisorQuestion, setAdvisorQuestion] = useState('');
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
    setAdvisor(undefined);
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

  const entities = useMemo(
    () => ({
      fieldId: idsFrom(context?.fields, ['fieldId', 'field_id', 'id']),
      herdId: idsFrom(context?.herds, ['herdId', 'herd_id', 'id']),
      workOrderId: idsFrom(context?.workOrders, [
        'workOrderId',
        'work_order_id',
        'id',
      ]),
    }),
    [context],
  );

  const tools = context?.tools ?? [];
  const domains = [...new Set(tools.map((tool) => tool.domain))].sort();
  const visibleTools = tools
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
      mode,
      participant,
      practice,
      ...(days.trim() === '' ? {} : { days: Number(days) }),
      ...(mode === 'manual'
        ? {}
        : {
            provider: aiProvider,
            ...(aiModel.trim() === '' ? {} : { model: aiModel }),
          }),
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
    setSelectedTool(tool);
    setFormValue(defaultsFor(tool.inputSchema, selectedField));
    setPreview([]);
  };

  const stageCall = (): void => {
    if (selectedTool === undefined) return;
    setStaged((current) => [
      ...current,
      { name: selectedTool.name, args: formValue },
    ]);
    setSelectedTool(undefined);
    setFormValue({});
  };

  const submitBatch = (): void => {
    if (sessionId === undefined || context === undefined) return;
    void act(async () => {
      await api.submitTurn(sessionId, {
        turnId: context.turnId,
        calls: staged,
      });
      setStaged([]);
      setPreview([]);
    });
  };

  const advance = (to: 'phase' | 'day' | 'reflection'): void => {
    if (sessionId === undefined) return;
    void act(async () => {
      await api.advanceSession(sessionId, to);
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
                  Autonomy
                </span>
                <select
                  aria-label="Autonomy"
                  className="w-full rounded border bg-background px-2 py-1"
                  value={mode}
                  onChange={(event) =>
                    setMode(event.target.value as AutonomyMode)
                  }
                >
                  <option value="manual">Manual</option>
                  <option value="advisor">Advisor</option>
                  <option value="copilot">Copilot</option>
                </select>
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
              {mode === 'manual' ? null : (
                <>
                  <div className="text-sm">
                    <span className="mb-1 block text-muted-foreground">
                      AI provider
                    </span>
                    <select
                      aria-label="AI provider"
                      className="w-full rounded border bg-background px-2 py-1"
                      value={aiProvider}
                      onChange={(event) => setAiProvider(event.target.value)}
                    >
                      <option value="openrouter">openrouter</option>
                      <option value="ollama">ollama</option>
                    </select>
                  </div>
                  <div className="text-sm">
                    <span className="mb-1 block text-muted-foreground">
                      AI model
                    </span>
                    <Input
                      aria-label="AI model"
                      value={aiModel}
                      onChange={(event) => setAiModel(event.target.value)}
                    />
                  </div>
                </>
              )}
            </div>
            <Button onClick={startSession} disabled={busy}>
              Start session
            </Button>
            <ErrorText error={error} />
          </CardContent>
        </Card>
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

      <div className="grid gap-4 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.2fr)_minmax(0,0.8fr)]">
        <div className="space-y-4">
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

          <EntityList
            title="Alerts"
            items={context?.alerts ?? []}
            empty="No alerts."
          />
          <EntityList
            title="Deadlines"
            items={context?.deadlines ?? []}
            empty="No deadlines."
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
                {context.pendingProposal === undefined ? null : (
                  <ProposalPanel
                    proposal={context.pendingProposal}
                    busy={busy}
                    onApprove={() =>
                      void act(() =>
                        api.submitTurn(sessionId, {
                          turnId: context.turnId,
                          calls: [],
                          approve: true,
                        }),
                      )
                    }
                    onReject={() =>
                      void act(() =>
                        api.submitTurn(sessionId, {
                          turnId: context.turnId,
                          calls: [],
                          approve: false,
                        }),
                      )
                    }
                    onUse={() => {
                      setStaged((current) => [
                        ...current,
                        ...(context.pendingProposal?.calls ?? []),
                      ]);
                    }}
                  />
                )}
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
                    disabled={busy || dispatching}
                    onClick={() => advance('phase')}
                  >
                    Advance phase
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy || dispatching}
                    onClick={() => advance('day')}
                  >
                    Advance day
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy || dispatching}
                    onClick={() => advance('reflection')}
                  >
                    Reflection
                  </Button>
                  <select
                    className="rounded border bg-background px-2 py-1 text-sm"
                    value={session?.mode ?? 'manual'}
                    disabled={busy || session?.practice !== true}
                    onChange={(event) =>
                      void act(() =>
                        api.setSessionMode(
                          sessionId,
                          event.target.value as AutonomyMode,
                        ),
                      )
                    }
                  >
                    <option value="manual">Manual</option>
                    <option value="advisor">Advisor</option>
                    <option value="copilot">Copilot</option>
                  </select>
                </div>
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
                  schema={selectedTool.inputSchema}
                  value={formValue}
                  onChange={setFormValue}
                  entityOptions={entities}
                />
                <div className="flex gap-2">
                  <Button size="sm" onClick={stageCall}>
                    Stage call
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setSelectedTool(undefined);
                      setFormValue({});
                    }}
                  >
                    Cancel
                  </Button>
                </div>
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
              {preview.length === 0 ? null : (
                <ul className="space-y-1 text-sm">
                  {preview.map((result, index) => (
                    <li key={`${result.name}-${index}`} className="flex gap-2">
                      <Badge variant={result.ok ? 'secondary' : 'destructive'}>
                        {result.code}
                      </Badge>
                      <span className="font-mono text-xs">{result.name}</span>
                      <span className="text-xs text-muted-foreground">
                        {result.stateChanged
                          ? `changes: ${result.changedSections.join(', ')}`
                          : (result.message ?? 'no state change')}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Advisor</CardTitle>
              <CardDescription>
                Optional opinion. Never executed, never scored.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <Input
                placeholder="Question (optional)"
                value={advisorQuestion}
                onChange={(event) => setAdvisorQuestion(event.target.value)}
              />
              <Button
                size="sm"
                variant="outline"
                disabled={busy || session?.mode !== 'advisor'}
                onClick={() =>
                  void act(async () => {
                    const response = await api.askAdvisor(
                      sessionId,
                      advisorQuestion.trim() === ''
                        ? undefined
                        : advisorQuestion.trim(),
                    );
                    setAdvisor(response.advice);
                  })
                }
              >
                Ask advisor
              </Button>
              <p className="text-xs text-muted-foreground">
                Requires advisor mode and a configured AI provider.
              </p>
              {advisor === undefined ? null : (
                <div className="rounded border p-2 text-sm">
                  <p className="font-medium">Advisor opinion. Not executed.</p>
                  <p className="mt-1 whitespace-pre-wrap">{advisor.text}</p>
                  {advisor.bullets.length === 0 ? null : (
                    <ul className="mt-2 list-disc pl-4 text-xs">
                      {advisor.bullets.map((bullet, index) => (
                        <li key={`${bullet}-${index}`}>{bullet}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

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
              {tools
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

function ProposalPanel({
  proposal,
  busy,
  onApprove,
  onReject,
  onUse,
}: {
  proposal: ProposalView;
  busy: boolean;
  onApprove: () => void;
  onReject: () => void;
  onUse: () => void;
}) {
  return (
    <div className="rounded border p-3 text-sm">
      <div className="flex items-center gap-2">
        <Badge variant="secondary">AI proposal</Badge>
        <span className="text-xs text-muted-foreground">
          Requires human approval before dispatch.
        </span>
      </div>
      <p className="mt-2 whitespace-pre-wrap text-xs">{proposal.text}</p>
      <ol className="mt-2 space-y-1">
        {proposal.calls.map((call, index) => (
          <li key={`${call.name}-${index}`} className="text-xs">
            <span className="font-mono">{call.name}</span>{' '}
            <code className="text-muted-foreground">
              {JSON.stringify(call.args)}
            </code>
          </li>
        ))}
      </ol>
      <div className="mt-2 flex flex-wrap gap-2">
        <Button size="sm" disabled={busy} onClick={onApprove}>
          Approve all
        </Button>
        <Button size="sm" variant="outline" disabled={busy} onClick={onUse}>
          Stage for editing
        </Button>
        <Button size="sm" variant="outline" disabled={busy} onClick={onReject}>
          Reject
        </Button>
      </div>
    </div>
  );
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
