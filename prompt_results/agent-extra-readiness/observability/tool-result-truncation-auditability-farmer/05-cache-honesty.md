# 5. Cache honesty — cached and projected views respect the bound

**Verdict: PASS (source-verified)**

## Evidence

- `src/farmbench/engine/observe.ts:664-683` — `cachedObservation` is keyed by state identity + `observationCacheKey` (seed, yesterday, NAV, rounds, full transcript content) with FIFO eviction at 16.
- `src/farmbench/runner/dispatcher-transcript.ts:63-95` — projection applies observability *before* bounding; the WeakMap stores the projected, untrimmed view for delta baselines, not the bounded envelope.
- `src/farmbench/runner/dispatcher.ts:887` — bounding happens after projection and is never cached back into the observation cache.

## What works

- A truncated envelope cannot re-enter the cache as an untruncated observation, and a new state object always gets a new cache entry.

## What is broken or missing for an AI agent

- No defect found at this stage; all claims below are source-verified.

## Fix

- No source-level change required.

