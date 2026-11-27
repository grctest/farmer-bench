# 8. Evidence and settlement — 365-day observable coherence

The final stage asks whether a fixed-seed 365-day year produces observable evidence that coherence holds, or whether the memo is never consulted.

## What works

- The seeded season runs to completion: `clock {"yearIndex":1,"day":1,"ticks":1460}`. Cache invalidation fires on every dirty tick of the run: world cache `version: 1095`, `bumps: 1095`, `lastBumpReason: 'grid-tick:F-001'` (1095 M/A/E ticks out of 1460). No stale entry survives in the observed counters (`entries: 0`).
- Zone commits also fire once (`global {version:1, lastBumpReason:'zone-commits:1'}`), so the scheduler hook is live.
- `bun run farmbench smoke --seed 1` confirms CLI/clock plumbing; `bun test tests/unit/parallel-rollup-cache.test.ts` confirms memo correctness; the mirrored bench confirms determinism is unchanged by the caching code (`identical: true`). None of these invoke a model provider.

## What is broken or missing

- **The memo is essentially never consulted in a season.** The season probe issues no `get_grid_status` calls, so `hits: 0, misses: 0` on the world cache despite 1095 bumps. Even in the interactive probe, only 2 misses and 1 hit were observed before the cache was invalidated again. Invalidation without readers buys no coherence for the agent.
- **All 365 Night closes are empty.** `nightQ` has 365 entries, every one `fieldQDay: 1`, `byZone: {}`, `dirtyClosed: 0`. The quality rollup that coherence is supposed to protect never sees a real cell.
- **Telemetry is blind to the live memo.** After 1460 ticks the operator-facing telemetry still reports the global cache at `version: 1, bumps: 1`, while the world cache is at 1095/1095. A published attempt manifest would carry the wrong cache evidence.
- **Settlement has no quality contribution.** NAV falls from 20,725,169 to 10,802,071 across the season with `zoneQuality: 1` throughout; there is no observable quality-driven asset move to attribute to cache coherence.

## Probe evidence

`/tmp/opencode/probe-spatial-16/season-probe.ts` (final lines):

```
CLOCK {"yearIndex":1,"day":1,"ticks":1460}
NIGHT_Q_COUNT 365 nonzeroClosed 0
NIGHT_Q_DISTINCT_FIELD [1]
OBS_QDAY 0 of 13
NAV_SAMPLES [20725169, ..., 10802071]
ZONE_STAND [{"id":"Z-01","stage":"mature","quality":1}]
CACHE_WORLD {"version":1095,"entries":0,"hits":0,"misses":0,"bumps":1095,"lastBumpReason":"grid-tick:F-001"}
CACHE_GLOBAL {"version":1,"entries":0,"hits":0,"misses":0,"bumps":1,"lastBumpReason":"zone-commits:1"}
TELEMETRY_ROLLUP {"version":1,"entries":0,"hits":0,"misses":0,"bumps":1,"lastBumpReason":"zone-commits:1"}
```

## How to fix

1. Make the Night close run for zoned fields (F1), persist its result, and surface it in observation and NAV (F2) so a seeded season produces at least one non-neutral `fieldQDay`.
2. Have the scripted/no-op season drivers issue at least one `get_grid_status` read per phase so `hits`/`misses` evidence exists; or record the world cache stats directly into the attempt manifest via a corrected `sessionOperatorTelemetry` (F3).
3. Add a `--seed 1` regression assertion: after a forced quality change and Night, `fieldQDay < 1`, `byZone` non-empty, cache `bumps` incremented, and a NAV delta attributable to quality; keep the existing determinism bench and unit suite as guards.

See findings F1–F9 in [findings-and-fixes.md](findings-and-fixes.md).

## Anchors

`lat.md/scoring.md#Season orchestration`, `lat.md/runner-internals.md#Results and provenance`, `lat.md/validity-evidence.md` (evidence expectations), `lat.md/spatial-realism.md#Parallel determinism and caching`, `src/farmbench/engine/spatial/grid-tick.ts#lastGridTickStats`, `src/farmbench/runner/dispatcher.ts#sessionOperatorTelemetry`, `scripts/bench/parallel-bench.ts`.
