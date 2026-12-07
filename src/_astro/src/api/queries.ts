import { nanoquery } from '@nanostores/query';
import { atom, computed } from 'nanostores';
import { api } from './client.ts';
import type {
  CatalogView,
  ConfigView,
  JobView,
  ReplayPage,
  RunDetail,
  RunsPage,
  SeasonDetail,
  SeasonListItem,
  SessionView,
} from './types.ts';

const [createFetcherStore] = nanoquery();

export const $config = createFetcherStore<ConfigView>(['config'], {
  fetcher: () => api.getConfig(),
});

export const $catalog = createFetcherStore<CatalogView>(['catalog'], {
  fetcher: () => api.getCatalog(),
});

export interface RunsFilter {
  readonly provider: string;
  readonly outcome: string;
  readonly seasonId: string;
  readonly offset: number;
  readonly limit: number;
}

export const runsFilter = atom<RunsFilter>({
  provider: '',
  outcome: '',
  seasonId: '',
  offset: 0,
  limit: 50,
});

const runsKey = computed(runsFilter, (filter) => JSON.stringify(filter));

export const $runs = createFetcherStore<RunsPage>(['runs', runsKey], {
  fetcher: (_key, encoded) => {
    const filter = JSON.parse(String(encoded)) as RunsFilter;
    return api.listRuns({
      ...(filter.provider === '' ? {} : { provider: filter.provider }),
      ...(filter.outcome === '' ? {} : { outcome: filter.outcome }),
      ...(filter.seasonId === '' ? {} : { seasonId: filter.seasonId }),
      offset: filter.offset,
      limit: filter.limit,
    });
  },
});

export const selectedRunRef = atom<string | undefined>(undefined);

export const $runDetail = createFetcherStore<RunDetail>(
  ['run', selectedRunRef],
  {
    fetcher: (_key, runRef) => api.getRun(String(runRef)),
  },
);

export const replayOffset = atom(0);
export const replayLimit = atom(100);

export const $replay = createFetcherStore<ReplayPage>(
  ['replay', selectedRunRef, replayOffset, replayLimit],
  {
    fetcher: (_key, runRef, offset, limit) =>
      api.getReplay(String(runRef), {
        offset: Number(offset),
        limit: Number(limit),
      }),
  },
);

export const $seasons = createFetcherStore<{ items: SeasonListItem[] }>(
  ['seasons'],
  { fetcher: () => api.listSeasons() },
);

export const selectedSeasonId = atom<string | undefined>(undefined);

export const $seasonDetail = createFetcherStore<SeasonDetail>(
  ['season', selectedSeasonId],
  { fetcher: (_key, seasonId) => api.getSeason(String(seasonId)) },
);

export const jobStatusFilter = atom('');

export const $jobs = createFetcherStore<{ jobs: JobView[] }>(
  ['jobs', jobStatusFilter],
  {
    fetcher: (_key, status) =>
      api.listJobs(String(status) === '' ? undefined : String(status)),
  },
);

export const selectedJobId = atom<string | undefined>(undefined);

export const $jobDetail = createFetcherStore<{
  job: JobView;
  logs: {
    seq: number;
    stream: 'stdout' | 'stderr';
    line: string;
    at: string;
  }[];
}>(['job', selectedJobId], {
  fetcher: (_key, jobId) => api.getJob(String(jobId)),
});

export const selectedSessionId = atom<string | undefined>(undefined);

export const $session = createFetcherStore<{ session: SessionView }>(
  ['session', selectedSessionId],
  { fetcher: (_key, sessionId) => api.getSession(String(sessionId)) },
);

export function invalidateAll(): void {
  for (const store of [
    $config,
    $catalog,
    $runs,
    $seasons,
    $jobs,
    $runDetail,
    $seasonDetail,
  ]) {
    store.revalidate();
  }
}
