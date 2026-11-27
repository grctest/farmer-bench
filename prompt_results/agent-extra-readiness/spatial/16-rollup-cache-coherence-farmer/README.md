# Audit index — rollup-cache-coherence farmer (spatial/16)

**Verdict: PARTIAL.** The memo itself is correct: dirty ticks bump a version-scoped cache and stale means are recomputed; `qDayRollup` responds to changed cells and reaches scoring. But the cache version/bumps/field quality are not visible to the agent through tools, `cachedFieldRollup` has no live caller, and the prompt's `dispatcher.ts#rollupCacheStats` citation is stale.

**Lens.** Whether a stale memoized zone mean can mask a real quality change in the agent's view and NAV — not general profitability.

**Method.** Non-test `lat.md` docs + root `README.md` read first. Source chains via direct reads/grep. Runtime probes via Node 26 (`/tmp/opencode/fb-probe-validity.mjs` cache section). `bun` absent: `bun run farmbench smoke --seed 1`, `bun test tests/unit/parallel-rollup-cache.test.ts`, `bun scripts/bench/parallel-bench.ts` were **not** run; no timing or 365-day result is claimed.

## Documents

| Stage | File | Outcome |
|---|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) | Fail — no zone mean/cache version in agent view |
| 2. Warm the cache | [02-warm-the-cache.md](02-warm-the-cache.md) | Pass — miss then version-scoped hit |
| 3. Dirty tick | [03-dirty-tick.md](03-dirty-tick.md) | Pass with caveat — only dirty-tick path bumps |
| 4. Re-read | [04-reread.md](04-reread.md) | Pass — stale value recomputed |
| 5. Field quality | [05-field-quality.md](05-field-quality.md) | Pass for `qDayRollup`; cached rollup unwired |
| 6. NAV | [06-nav.md](06-nav.md) | Pass source-verified; not agent-observable |
| 7. Live callers | [07-live-callers.md](07-live-callers.md) | Partial — dead helper, stale citation |
| 8. Evidence/settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Partial |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | 5 findings |

## Key anchors

`lat.md/engine-support.md#Zones and spatial readers`, `lat.md/spatial-internals.md#Cell kernels`, `lat.md/spatial-realism.md#Parallel determinism and caching`; `src/farmbench/engine/spatial/parallel/rollup-cache.ts:54` `createRollupCache`, `:89` `markRollupDirty`, `:133` `cachedZoneMean`; `src/farmbench/engine/spatial/grid-tick.ts:665` dirty bump, `:788` `qDayRollup`; `src/farmbench/runner/session-commit.ts:45` `sessionSpatialTelemetry`.
