# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year produce observable evidence that coherence holds, or is the memo never consulted?

## What works

- **source-verified** the cache's version, bumps, hits, misses and last bump reason are persisted nowhere but are readable live through the grid tool and session telemetry, and the underlying qDay means are persisted in `state.gridQuality`.
- **source-verified** coherence is structurally guaranteed for the cached reader: bump clears entries, keys carry version + grid identity + strips, and the grid tool is the only reader.
- **committed-artifact** `tests/unit/parallel-rollup-cache.test.ts` covers warming, invalidation and the field rollup.

## Gaps

- The memo is never consulted by settlement, so "a stale memoized mean can mask a real quality change in the agent's view and NAV" is only half true: it cannot mask NAV (settlement bypasses it), but it could mask the agent's moisture view after a Night zone delta (stage 3).
- No committed test drives a real grid tick and asserts the cache version bump.

## Fix

- Add a test: warm `cachedZoneMean`, run a tick that changes the raster, assert `version` increased and the re-read equals `zoneMean`; plus the Night-delta bump fix.
