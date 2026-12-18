# Rollup-cache-coherence farmer — agent-readiness audit

**Lens.** Zone rollup means are invalidated on every dirty tick so cell changes reach field
quality and NAV. Persona: an AI agent playing a `--seed 1` season through the public tool
surface, warming a zone mean, forcing a cell-quality change with a tick, and re-reading to
see whether a stale memo can mask the change in its view and in NAV.

**Verdict: READY-WITH-GAPS.** The memo itself is coherent: `markRollupDirty` bumps the
version and clears entries, keys are version/grid-identity scoped, and the grid tick bumps
the session world's cache whenever rasters actually change. But the memo is **telemetry
only** — `cachedZoneMean` is read solely for `moistureMm` in `get_grid_status`, and
`cachedFieldRollup` has no live caller at all. The acres-weighted field quality that
reaches scoring is recomputed fresh by `qDayRollup` at Night close, so a stale memo cannot
currently corrupt NAV — but none of the documented "cache coherence keeps quality and NAV
honest" machinery is actually on that path. The two named agent-observable surfaces
(`get_field_status`, the dispatcher status payload) do not surface the zone means,
cache version/bumps and field quality the prompt requires.

## Evidence discipline

- **source-verified** — read in this checkout, with file/symbol + live-caller chain.
- **committed-artifact** — doc/spec/test file read but not executed (e.g.
  `ux_playwright/specs/extra-prompts/spatial/16-rollup-cache-coherence-farmer.e2e.ts`).
- **runtime not re-probed** — per operator constraint no tests, smoke runs, benches or
  dispatcher probes were executed. The prompt's `bun run farmbench smoke --seed 1` probe
  is a no-op clock check that explicitly does not run farm mechanics
  (`src/farmbench/cli/commands/smoke.ts:30-79`), and
  `scripts/bench/parallel-bench.ts` never imports the rollup cache — neither can show
  coherence. All findings below are static file/symbol evidence.

Docs read first: root `README.md` and the non-test `lat.md/*.md` set, especially
`lat.md/engine-support.md#Zones and spatial readers`,
`lat.md/spatial-internals.md#Cell kernels`,
`lat.md/spatial-realism.md#Parallel determinism and caching`,
`lat.md/tool-plumbing.md#Grid observability tool`,
`lat.md/runner-internals.md#Concurrency and commit helpers`,
`lat.md/tool-catalog.md`, `lat.md/scoring.md`, `lat.md/design-decisions.md`.

## Stage documents

| # | Stage | Document | Headline |
|---|-------|----------|----------|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Agent sees cache version/bumps + quality only via `get_grid_status`; `get_field_status` shows neither. |
| 2 | Warm the cache | [02-warm-the-cache.md](02-warm-the-cache.md) | Miss-then-hit is real for `moistureMm`; hits/misses are never published to the agent. |
| 3 | Dirty tick | [03-dirty-tick.md](03-dirty-tick.md) | Raster-changing ticks bump and clear; Night delta writes and cross-session broadcast are gaps. |
| 4 | Re-read | [04-re-read.md](04-re-read.md) | Version-scoped key guarantees recompute; no tick-driven test proves it end-to-end. |
| 5 | Field quality | [05-field-quality.md](05-field-quality.md) | Acres-weighted `cachedFieldRollup` is dead; live `qDayRollup` recomputes fresh. |
| 6 | NAV | [06-nav.md](06-nav.md) | `qDayByZone` reaches NAV via `zoneCropValues` — the older HIGH-1 claim is resolved. |
| 7 | Live callers | [07-live-callers.md](07-live-callers.md) | `cachedZoneMean` → `get_grid_status` only; `cachedFieldRollup` → tests only. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | No fixed-seed probe exercises the memo; no tick-driven coherence assertion exists. |

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact
file/symbol fixes.

## Findings at a glance

| Severity | Count | Ids |
|----------|-------|-----|
| High | 2 | F1 (cache off settlement path), F2 (agent cannot observe coherence on the named surfaces) |
| Medium | 2 | F3 (Night zone-commit deltas write rasters without bumping), F4 (`get_grid_status` quality from process-global `lastStats`) |
| Low | 3 | F5 (zone-commit broadcast over-invalidation), F6 (no fixed-seed/tick-driven coherence probe), F7 (process-ordered scopes, hits/misses not published) |

## Resolved since prior audit

The prior report in this folder (and the e2e spec header at
`ux_playwright/specs/extra-prompts/spatial/16-rollup-cache-coherence-farmer.e2e.ts:19-31`)
was treated as a historical lead only. Current source shows:

- **Resolved — "field quality never reaches NAV on the zoned path" (old HIGH-1).**
  `src/farmbench/engine/realism/zone-nav.ts#zoneCropValues:34-63` factors each zone stand's
  value by `state.gridQuality.fields[fieldId].qDayByZone[zoneId]`, and
  `src/farmbench/engine/scoring.ts#cropAssetValues:1462-1499` (wired as
  `defaultPricers.cropValues`, `:303-310`) folds it into NAV. This is now a passing result
  with a live caller chain, not a finding.
- **Resolved — Night ticks with raster writes do invalidate.** Current
  `lat.md/spatial-realism.md:37` says the tick-end bump fires "only when rasters actually
  changed", matching `grid-tick.ts#applyGridTickToState:1853-1858` (the older cached doc
  claimed clean/Night ticks always bump). The residual Night gap is narrower: only
  zone-commit deltas applied with `markDirty: false` (F3).
- **Refreshed — all prior line numbers were stale** (e.g. prior `grid-tick.ts:1421` for
  `qDayRollup` is now `:1482`; prior `:1755-1763` for the bump is now `:1853-1858`). Every
  citation below was re-derived from current source.
- **Not resolved:** prior F1/F2/F3/F4/F5 remain substantively present; they are
  re-verified and re-ranked as F1, F3, F5, F2 and F6 below.
