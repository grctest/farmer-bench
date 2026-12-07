# Stage 5 - Cache honesty

Do cached observations and read-only projections avoid reintroducing untruncated or stale data afterwards?

## Evidence matrix

| Check | Result | Source | Evidence class |
| --- | --- | --- | --- |
| Observation cache keyed by state identity | Pass | `cachedObservation` (`observe.ts:698-757`) |
| Cache key includes view-changing options | Pass | `observationCacheKey` (`:702-730`) |
| Eviction bounded | Pass | `OBSERVATION_CACHE_LIMIT = 16` (`:700,751-754`) |
| Idempotency stores the final bounded envelope | Pass | `dispatcher.ts:983` |
| Bounding applied after projection | Pass | `dispatcher.ts:962-968` |
| Observability applied after caching | Pass | `prompt.ts:518-533` |
| Prompt body cache key uses transcript *content* | No | `prompt.ts:587-603` uses lengths |

## Trace

- `cachedObservation` is identity-keyed by `FarmState`, so any mutation produces a new state object and a new cache entry; a cached view can never mix two states. The key also includes seed, yesterday flag, systems, nav, rounds and the full transcript content, so option changes do not collide.
- Bounding happens after the observation is projected, and the idempotency map stores the bounded envelope for a given call hash, so a replay cannot return an unbounded payload.
- Defect (F-13-06, Low): the separate prompt-body cache (`OBSERVATION_BODY_CACHE`, keyed at `prompt.ts:587-603`) includes only transcript *lengths*, not content, unless `promptContentHash` is explicitly requested (it is not by `buildDayPrompt`). Two same-length but different transcripts within one state could return a cached body rendered from the other transcript. The underlying observation cache is correct; this is a second-level cache.
- No stale-data reintroduction found for the primary observation path.
