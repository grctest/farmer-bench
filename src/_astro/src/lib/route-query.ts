// @lat: [[web-client#Web client#API client and state#Shared helpers#Query parameter routing]]
export const RUN_TABS = [
  'summary',
  'replay',
  'timeline',
  'report',
  'transcript',
] as const;
export type RunTab = (typeof RUN_TABS)[number];

export const SEASON_TABS = ['summary', 'leaderboard', 'progress'] as const;
export type SeasonTab = (typeof SEASON_TABS)[number];

export interface RunQuery {
  readonly run?: string;
  readonly season?: string;
  readonly tab?: RunTab;
}

export interface SeasonQuery {
  readonly season?: string;
  readonly tab?: SeasonTab;
}

export interface PlayQuery {
  readonly session?: string;
}

export interface JobsQuery {
  readonly job?: string;
}

export interface CompareQuery {
  readonly left?: string;
  readonly right?: string;
}

const MAX_ID_LENGTH = 1024;

function cleanId(value: string | null): string | undefined {
  if (value === null) return undefined;
  const trimmed = value.trim();
  if (trimmed.length === 0 || trimmed.length > MAX_ID_LENGTH) return undefined;
  return trimmed;
}

function pick<T extends string>(
  value: string | null,
  allowed: readonly T[],
): T | undefined {
  return allowed.includes(value as T) ? (value as T) : undefined;
}

export function parseRunQuery(search: string): RunQuery {
  const params = new URLSearchParams(search);
  const run = cleanId(params.get('run'));
  const season = cleanId(params.get('season'));
  const tab = pick(params.get('tab'), RUN_TABS);
  return {
    ...(run === undefined ? {} : { run }),
    ...(season === undefined ? {} : { season }),
    ...(tab === undefined ? {} : { tab }),
  };
}

export function serializeRunQuery(query: RunQuery): string {
  const params = new URLSearchParams();
  if (query.run !== undefined) params.set('run', query.run);
  if (query.season !== undefined) params.set('season', query.season);
  if (query.tab !== undefined) params.set('tab', query.tab);
  return params.toString();
}

export function parseSeasonQuery(search: string): SeasonQuery {
  const params = new URLSearchParams(search);
  const season = cleanId(params.get('season'));
  const tab = pick(params.get('tab'), SEASON_TABS);
  return {
    ...(season === undefined ? {} : { season }),
    ...(tab === undefined ? {} : { tab }),
  };
}

export function serializeSeasonQuery(query: SeasonQuery): string {
  const params = new URLSearchParams();
  if (query.season !== undefined) params.set('season', query.season);
  if (query.tab !== undefined) params.set('tab', query.tab);
  return params.toString();
}

export function parsePlayQuery(search: string): PlayQuery {
  const session = cleanId(new URLSearchParams(search).get('session'));
  return session === undefined ? {} : { session };
}

export function serializePlayQuery(query: PlayQuery): string {
  const params = new URLSearchParams();
  if (query.session !== undefined) params.set('session', query.session);
  return params.toString();
}

export function parseJobsQuery(search: string): JobsQuery {
  const job = cleanId(new URLSearchParams(search).get('job'));
  return job === undefined ? {} : { job };
}

export function serializeJobsQuery(query: JobsQuery): string {
  const params = new URLSearchParams();
  if (query.job !== undefined) params.set('job', query.job);
  return params.toString();
}

export function parseCompareQuery(search: string): CompareQuery {
  const params = new URLSearchParams(search);
  const left = cleanId(params.get('left'));
  const right = cleanId(params.get('right'));
  return {
    ...(left === undefined ? {} : { left }),
    ...(right === undefined ? {} : { right }),
  };
}

export function serializeCompareQuery(query: CompareQuery): string {
  const params = new URLSearchParams();
  if (query.left !== undefined) params.set('left', query.left);
  if (query.right !== undefined) params.set('right', query.right);
  return params.toString();
}
