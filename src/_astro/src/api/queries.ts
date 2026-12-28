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
} from './types.ts';

// @lat: [[web-client#Web client#API client and state#Fetch client and queries]]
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
  fetcher: () => {
    const filter = runsFilter.get();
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

export const $jobs = createFetcherStore<{ jobs: JobView[] }>(['jobs'], {
  fetcher: () => api.listJobs(),
});

export function invalidateAll(): void {
  for (const store of [
    $config,
    $catalog,
    $runs,
    $jobs,
    $runDetail,
    $replay,
  ]) {
    store.revalidate();
  }
}

/** Refresh the replay page without touching the other query caches. */
export function refreshReplay(): void {
  $replay.revalidate();
}
