# Testing prompt: The cross-session cache-isolation probe

Audit report for `prompts/testing_prompts/59-cross-session-cache-isolation-probe.md`. Re-derived from current source and fixed-seed runtime probes on 2026-12-29.

## Verdict

**Pass with findings** — simulation state and cache isolation hold: two concurrent seeded sessions with different seeds have distinct state hashes, distinct grid checksums, distinct roll-up cache scopes, and no cached zone mean crosses between worlds; two same-seed runs reproduce the identical state hash and grid checksum. One live cross-session telemetry leak was runtime-confirmed (`get_grid_status` reads the process-global `lastGridTickStats()`), one latent unscoped delta queue (`queueZoneCommitDelta`) was found in the grid tick, and several low-severity memo/liveness caveats remain.

- Technical support: 4/4 source anchors resolve; 5/5 prompt verification checks exercised at runtime.
- Economic/score effect: none observed — roll-up caching is memo-only; state hashes and NAV inputs were byte-identical with cold and warm caches.

## Evidence summary

| Check | Result | Evidence class |
|---|---|---|
| Grid-world isolation (`cachedZoneMean` keyed by world + grid identity + strips) | Pass | `runtime-probed` |
| Dirty invalidation (`markRollupDirty` / `notifyZoneCommits` / grid tick bump) | Pass | `runtime-probed` |
| Registry memoization (catalog + tool schema/arg surface) | Pass with caveat (`SURFACE_CACHE` returns mutable Set) | `runtime-probed` + `source-verified` |
| Determinism preserved (same seed → identical state hash + checksum) | Pass | `runtime-probed` |
| No cross-seed leakage | Pass for state/caches; one cross-session telemetry leak | `runtime-probed` |
| Dispatcher state hashing / canonical hash | Pass (uncached `canonicalHash`, per-session snapshot cache re-verified) | `source-verified` |
| Archive comparability (`compareRunArchives`) | Pure comparator; no production caller | `source-verified` |

## Files

- [01-grid-world-and-rollup-cache.md](01-grid-world-and-rollup-cache.md) — roll-up cache keying, grid-world isolation and dirty invalidation.
- [02-process-global-maps.md](02-process-global-maps.md) — process-global maps and per-session scoping (includes the `lastGridTickStats()` leak and unscoped delta queue).
- [03-determinism-and-archives.md](03-determinism-and-archives.md) — dispatcher/canonical hashing, determinism and archive comparison.
- [04-registry-memoization.md](04-registry-memoization.md) — catalog and tool-schema memoization.
- [05-cross-seed-leakage.md](05-cross-seed-leakage.md) — cross-seed versus cross-session observations.
- [verification.md](verification.md) — source-anchor checks and probe transcripts.
- [findings-and-fixes.md](findings-and-fixes.md) — findings ranked by severity with file/symbol-level fixes.

## Method

- Probes used fixed seeds `1` and `2`, both `zonesEnabled: true, gridEnabled: true`, advancing four phases per session unless stated otherwise. No live model provider was invoked.
- Evidence classes: `runtime-probed` where a command in [verification.md](verification.md) produced the recorded values; `source-verified` where only code inspection applies.
- Probe scripts lived under `/tmp/`; no `src/`, `tests/`, catalog, config or `lat.md/` file was modified.

## Implementation status (post-fix verdict)

**Pass** — all seven findings are implemented and verified. The cross-session
grid telemetry leak (F-01) is fixed and covered by
`tests/unit/cross-session-cache-isolation.test.ts`; zone-commit raster deltas
are world/seed-scoped end-to-end (F-02, verified in
`tests/unit/engine/zone-commit-grid-delta.test.ts`); per-session telemetry lists
only its own roll-up cache scope (F-03); `handlerArgSurfaceFor` returns fresh
unshared sets (F-04); session rollback clears stale roll-up generations (F-05);
`compareRunArchives` is wired through the `compare-archives` CLI command with
regression coverage (F-06); and `notifyZoneCommits` accepts a target cache so a
zone commit no longer invalidates another session's memo (F-07). No items remain
partial or deferred. See [findings-and-fixes.md](findings-and-fixes.md) and
[verification.md](verification.md) for evidence.

