# realism_v1 deep-detail farmer — testing readiness

**Audit stance.** Opt-in realism-stack tester, seed convention `--seed 1`. **All results are source-verified** by direct reads of `lat.md` and `src/farmbench/**`; no season was executed and no live model was invoked, so nothing is labelled runtime-probed.

**Docs read (non-test):** `lat.md/architecture.md`, `spatial-realism.md`, `spatial-internals.md`, `scheduler.md`, `livestock.md`, `nutrient-herd-detail.md`, `state-model.md`, `persistence.md`; root `README.md`.

## Verdict summary

| Subsystem | Reachability | Evidence |
| --- | --- | --- |
| Configuration | REACHABLE | `run-config.ts:62,76,98,165` |
| Zones / grid + observability tools | REACHABLE (one stale citation) | `observability.ts:1074`, `registry/grid.ts:82` |
| Zone commits | REACHABLE (`applyProportionalFieldEffect` internal) | `zone-commit.ts:43,94` |
| Livestock detail caps | REACHABLE | `livestock-cohorts.ts:62-68,229,523,906` |
| Night ticks / divergence guard | REACHABLE | `tick.ts:26,80,87-104` |
| Grid snapshots | REACHABLE | `grid-snapshots.ts:35,81,128,163` |
| Comparability (standard hash identity) | NOT RUNTIME-VERIFIED | source contract only |

**Top finding:** `get_grid_status` is cited under `tools/registry/observability.ts` but is registered in `tools/registry/grid.ts:82` (seam `persistence/grid-snapshots.ts:156`). Per-subsystem evidence in `01-configuration.md` … `07-comparability.md`; ranked fixes in `findings-and-fixes.md`.
