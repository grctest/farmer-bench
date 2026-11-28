# realism_v1 deep-detail farmer — testing readiness (re-run)

**Re-run date:** 2026-11-28. **Seed convention:** `--seed 1`. No live model provider invoked.

**Evidence legend:** `S` = source-verified; `R` = runtime-probed (Node 26 TS stripping); `A` = committed-artifact. Current line numbers used.

**Docs read (non-test):** `lat.md/architecture.md`, `spatial-realism.md`, `spatial-internals.md`, `scheduler.md`, `livestock.md`, `nutrient-herd-detail.md`, `state-model.md`, `persistence.md`; root `README.md`. `lat check` passes via node (`R`); no `bun` on PATH.

## Verdict summary

| Subsystem | Reachability | Evidence |
| --- | --- | --- |
| Configuration | REACHABLE (unknown ruleset rejected) | `run-config.ts:98,169` `S`,`R` |
| Zones / grid + observability tools | REACHABLE (one stale citation) | `registry/observability.ts:1080`; `registry/grid.ts:82`; `grid-snapshots.ts:156` `S` |
| Zone commits | REACHABLE (`zoneFactor` composes) | `zone-commit.ts:43,94` `S`,`R` |
| Livestock detail caps | REACHABLE | `livestock-cohorts.ts` caps `S`,`R` |
| Night ticks / divergence guard | REACHABLE | `tick.ts:80`, `CANONICAL_SYSTEM_ORDER` `S` |
| Grid snapshots | REACHABLE | `grid-snapshots.ts` `S` |
| Comparability (standard hash identity) | source contract only | `run-config.ts` `S` |

**Top finding:** `get_grid_status` is cited under `tools/registry/observability.ts` but registered in `tools/registry/grid.ts:82` (seam `persistence/grid-snapshots.ts:156`). The prior claim that `engine/zone-fanout.ts` does not exist is **now resolved** — the file exists and is imported by three work-order registries. Per-subsystem evidence in `01-…07-…`; ranked fixes in `findings-and-fixes.md`.
