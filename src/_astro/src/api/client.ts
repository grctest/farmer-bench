import type { UnknownRecord } from 'type-fest';
import { createOperatorSession } from './operator-session.ts';
import type {
  BatchCall,
  CatalogView,
  CompareView,
  ConfigView,
  CreateSessionRequest,
  FrameDiffView,
  HealthView,
  JobRequest,
  JobView,
  LeaderboardView,
  LensEvidenceView,
  LogLine,
  PreviewResult,
  ProviderKeysView,
  ProviderModelsView,
  ReplayPage,
  ReplayStateView,
  RunDetail,
  RunIntegrityView,
  RunReportView,
  RunsPage,
  SeasonDetail,
  SeasonListItem,
  SeasonProgressEventView,
  SeasonReportView,
  ServerSettingsView,
  SessionDetail,
  SessionView,
  TimelineView,
  TranscriptView,
  TurnResultView,
  TurnSubmission,
  TurnView,
  ValidityReleaseView,
  VerifyRunView,
} from './types.ts';

// @lat: [[web-client#Web client#API client and state#Fetch client and queries]]
let operatorSession: ReturnType<typeof createOperatorSession> | undefined;

function operatorSessionClient(): ReturnType<typeof createOperatorSession> {
  if (operatorSession === undefined) {
    if (typeof window === 'undefined') {
      throw new Error('Operator sessions require a browser');
    }
    try {
      window.sessionStorage.removeItem('farmbench:operator-token');
    } catch {
      // Storage can be unavailable in private or restricted contexts.
    }
    operatorSession = createOperatorSession({
      fetch: (input, init) => fetch(input, init),
      location: window.location,
      replaceUrl: (url) => window.history.replaceState(null, '', url),
    });
  }
  return operatorSession;
}

export class ApiClientError extends Error {
  readonly code: string;
  readonly status: number;
  readonly requestId: string;
  readonly details?: UnknownRecord;

  constructor(input: {
    code: string;
    status: number;
    requestId: string;
    message: string;
    details?: UnknownRecord;
  }) {
    super(input.message);
    this.name = 'ApiClientError';
    this.code = input.code;
    this.status = input.status;
    this.requestId = input.requestId;
    this.details = input.details;
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body !== undefined) headers.set('Content-Type', 'application/json');
  if (typeof window !== 'undefined') await operatorSessionClient().ensure();
  const response = await fetch(`/api${path}`, {
    ...init,
    headers,
    credentials: 'same-origin',
  });
  let envelope: unknown;
  try {
    envelope = await response.json();
  } catch {
    throw new ApiClientError({
      code: 'INTERNAL',
      status: response.status,
      requestId: 'unknown',
      message: `Server returned a non-JSON response (${response.status})`,
    });
  }
  if (
    typeof envelope === 'object' &&
    envelope !== null &&
    (envelope as { kind?: unknown }).kind === 'api_error'
  ) {
    const error = envelope as {
      code?: string;
      message?: string;
      requestId?: string;
      details?: UnknownRecord;
    };
    throw new ApiClientError({
      code: error.code ?? 'INTERNAL',
      status: response.status,
      requestId: error.requestId ?? 'unknown',
      message: error.message ?? 'Request failed',
      ...(error.details === undefined ? {} : { details: error.details }),
    });
  }
  if (!response.ok) {
    throw new ApiClientError({
      code: 'INTERNAL',
      status: response.status,
      requestId: 'unknown',
      message: `Request failed with status ${response.status}`,
    });
  }
  return (envelope as { data: T }).data;
}

function jsonBody(value: unknown): string {
  return JSON.stringify(value);
}

export const api = {
  getHealth: () => request<HealthView>('/health'),
  endSession: () =>
    typeof window === 'undefined'
      ? Promise.resolve()
      : operatorSessionClient().end(),
  getConfig: () => request<ConfigView>('/config'),
  setProviderKey: (provider: string, key: string) =>
    request<{ providerKeys: ProviderKeysView }>(
      `/config/provider-keys/${encodeURIComponent(provider)}`,
      { method: 'PUT', body: jsonBody({ key }) },
    ),
  deleteProviderKey: (provider: string) =>
    request<{ providerKeys: ProviderKeysView }>(
      `/config/provider-keys/${encodeURIComponent(provider)}`,
      { method: 'DELETE' },
    ),
  setOllamaSettings: (body: {
    baseUrl?: string;
    contextTokens?: number | null;
  }) =>
    request<ServerSettingsView>('/config/ollama', {
      method: 'PUT',
      body: jsonBody(body),
    }),
  resetOllamaSettings: () =>
    request<ServerSettingsView>('/config/ollama', { method: 'DELETE' }),
  getCatalog: () => request<CatalogView>('/catalog'),
  listProviderModels: (provider: string, refresh = false) =>
    request<ProviderModelsView>(
      `/models?provider=${encodeURIComponent(provider)}${
        refresh ? '&refresh=1' : ''
      }`,
    ),
  getLensEvidence: () => request<LensEvidenceView>('/reference/lenses'),

  listRuns: (
    filter: {
      outcome?: string;
      provider?: string;
      seasonId?: string;
      limit?: number;
      offset?: number;
    } = {},
  ) => {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(filter)) {
      if (value !== undefined) query.set(key, String(value));
    }
    return request<RunsPage>(`/runs?${query.toString()}`);
  },
  getRun: (runRef: string) =>
    request<RunDetail>(`/runs/${encodeURIComponent(runRef)}`),
  getReplay: (
    runRef: string,
    query: {
      offset?: number;
      limit?: number;
      diffFrom?: number;
      diffTo?: number;
    },
  ) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined) params.set(key, String(value));
    }
    return request<ReplayPage>(
      `/runs/${encodeURIComponent(runRef)}/replay?${params.toString()}`,
    );
  },
  getReplayDiff: (runRef: string, from: number, to: number) =>
    request<{ diff: FrameDiffView }>(
      `/runs/${encodeURIComponent(runRef)}/replay?diffFrom=${from}&diffTo=${to}`,
    ),
  getReplayState: (runRef: string, tick: number) =>
    request<ReplayStateView>(
      `/runs/${encodeURIComponent(runRef)}/replay/state?tick=${tick}`,
    ),
  getTimeline: (runRef: string) =>
    request<TimelineView>(`/runs/${encodeURIComponent(runRef)}/timeline`),
  getReport: (runRef: string) =>
    request<RunReportView>(`/runs/${encodeURIComponent(runRef)}/report`),
  getRelease: (runRef: string) =>
    request<ValidityReleaseView>(`/runs/${encodeURIComponent(runRef)}/release`),
  getRunIntegrity: (runRef: string) =>
    request<RunIntegrityView>(`/runs/${encodeURIComponent(runRef)}/integrity`),
  getTranscript: (
    runRef: string,
    query: { offset?: number; limit?: number } = {},
  ) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined) params.set(key, String(value));
    }
    return request<TranscriptView>(
      `/runs/${encodeURIComponent(runRef)}/transcript?${params.toString()}`,
    );
  },
  verifyRun: (runRef: string) =>
    request<VerifyRunView>(`/runs/${encodeURIComponent(runRef)}/verify`, {
      method: 'POST',
    }),

  compareRuns: (left: string, right: string) =>
    request<CompareView>(
      `/compare?left=${encodeURIComponent(left)}&right=${encodeURIComponent(right)}`,
    ),

  listSeasons: () => request<{ items: SeasonListItem[] }>('/seasons'),
  getSeason: (seasonId: string) =>
    request<SeasonDetail>(`/seasons/${encodeURIComponent(seasonId)}`),
  getSeasonLeaderboard: (seasonId: string) =>
    request<LeaderboardView>(
      `/seasons/${encodeURIComponent(seasonId)}/leaderboard`,
    ),
  getSeasonReport: (seasonId: string) =>
    request<SeasonReportView>(
      `/seasons/${encodeURIComponent(seasonId)}/report`,
    ),
  getSeasonProgress: (seasonId: string, offset = 0) =>
    request<{ events: SeasonProgressEventView[] }>(
      `/seasons/${encodeURIComponent(seasonId)}/progress?offset=${offset}`,
    ),

  listJobs: (status?: string) =>
    request<{ jobs: JobView[] }>(
      `/jobs${status === undefined ? '' : `?status=${encodeURIComponent(status)}`}`,
    ),
  getJob: (jobId: string) =>
    request<{ job: JobView; logs: LogLine[] }>(
      `/jobs/${encodeURIComponent(jobId)}`,
    ),
  startJob: (body: JobRequest) =>
    request<{ job: JobView }>('/jobs', {
      method: 'POST',
      body: jsonBody(body),
    }),
  cancelJob: (jobId: string) =>
    request<{ job: JobView }>(`/jobs/${encodeURIComponent(jobId)}`, {
      method: 'DELETE',
    }),

  createSession: (body: CreateSessionRequest) =>
    request<{ session: SessionView }>('/sessions', {
      method: 'POST',
      body: jsonBody(body),
    }),
  listSessions: (status?: string) =>
    request<{ sessions: SessionView[] }>(
      `/sessions${status === undefined ? '' : `?status=${encodeURIComponent(status)}`}`,
    ),
  getSession: (sessionId: string) =>
    request<SessionDetail>(`/sessions/${encodeURIComponent(sessionId)}`),
  stopSession: (sessionId: string) =>
    request<{ session: SessionView }>(
      `/sessions/${encodeURIComponent(sessionId)}`,
      { method: 'DELETE' },
    ),
  branchSession: (sessionId: string) =>
    request<{ session: SessionView }>(
      `/sessions/${encodeURIComponent(sessionId)}/branch`,
      { method: 'POST' },
    ),
  resumeSession: (sessionId: string) =>
    request<{ session: SessionView }>(
      `/sessions/${encodeURIComponent(sessionId)}/resume`,
      { method: 'POST' },
    ),
  submitTurn: (sessionId: string, body: TurnSubmission) =>
    request<{ turn: TurnView; result: TurnResultView }>(
      `/sessions/${encodeURIComponent(sessionId)}/turn`,
      { method: 'POST', body: jsonBody(body) },
    ),
  advanceSession: (sessionId: string, to: 'phase' | 'day' | 'reflection') =>
    request<{ turn: TurnView; result: TurnResultView }>(
      `/sessions/${encodeURIComponent(sessionId)}/advance`,
      { method: 'POST', body: jsonBody({ to }) },
    ),
  getSessionHistory: (
    sessionId: string,
    query: { offset?: number; limit?: number } = {},
  ) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined) params.set(key, String(value));
    }
    return request<{ turns: TurnView[] }>(
      `/sessions/${encodeURIComponent(sessionId)}/history?${params.toString()}`,
    );
  },
  previewCalls: (sessionId: string, calls: BatchCall[]) =>
    request<{ results: PreviewResult[] }>(
      `/sessions/${encodeURIComponent(sessionId)}/preview`,
      { method: 'POST', body: jsonBody({ calls }) },
    ),
};

export type Api = typeof api;
