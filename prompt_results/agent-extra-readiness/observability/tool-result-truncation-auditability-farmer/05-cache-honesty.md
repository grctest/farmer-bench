# Stage 5 - Cache honesty

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `src/farmbench/engine/observe.ts#cachedObservation` is a memo keyed by state
  object identity plus an option key (seed, yesterday flag, NAV, rounds, full
  transcript entries), with FIFO eviction at 16. A hit returns exactly what a
  recompute would (`lat.md/runner-internals.md#Observation and result caching`),
  and a new state object always gets a new entry.
- Read-only projections pass through
  `src/farmbench/runner/observability.ts#applyAgentObservability` *before*
  `boundToolResultData` runs at the transcript layer
  (dispatcher-transcript.ts:63-98, 246-281), so the bound applies to the
  projected view the agent sees.
- The memory tool protects `entries`, `sections` and `scratchpad` from
  observability rewriting (dispatcher-transcript.ts:77-79), and truncation of a
  memory read still returns the digest and critical preview.
- No cache stores the *truncated* payload as if it were the original: the
  truncated envelope is built per call from the full data; caches hold engine
  views only.

## What is broken or missing

- `LAST_PROJECTED_OBSERVATION` stores the projected (possibly noisy/delayed)
  observation for delta mode; if the observability level changes mid-session the
  stored baseline is from another fidelity (documented in the delta audit).
- The observation cache is keyed partly by `navCents` supplied by the caller, so
  a caller that lies about NAV gets a distinct cache entry rather than a stale
  hit - safe, but the cache does not verify the NAV it is given.

## Fix

- Key the projected-observation baseline by observability level, and have the cache key include a verified NAV digest rather than a caller number.
