# Stage 7 — Long-season check

**Design claim.** A fixed-seed season keeps state decoupled from catalog edits throughout (365 days, four phases/day).

**Source-verified per-phase behavior.** Each `endPhase` call (`facade.ts:268-324`) asserts the guard at entry (`:274`), runs the resolved systems with validation at Night close (`:303-309`), detaches any catalog references from the tick result (`:316-321`) and re-asserts the guard (`:322`). Systems consume catalog tables through `catalogSystemOptions`/`defaultOptions` (`:278-291`), and `run.catalog` is held as the authoritative immutable bundle (`FarmRun`, `:188-194`). `createSession` rechecks at the dispatcher boundary (`dispatcher.ts:373`).

**What works.** The guard is invoked once per phase transition for the whole season, so a reference introduced by any system on any tick is caught before the next phase. The catalog hash is stable for the run (`bundle.hash`, `loader.ts:332`), so a mid-season catalog file edit cannot change the bundle the run is using.

**What is broken/missing.** No fixed-seed runtime run was executed (bun unavailable), so "throughout the season" is a source-level claim over the per-phase loop, not an observed 365-day trace. The guard's identity-only limitation (Stages 3, 5) still applies to objects sourced from a second bundle instance.

**Fix.** Add a `--seed 1` integration test that (a) runs several phases, (b) swaps the catalog bundle via `clearCatalogCache`/reload with an edited register, and (c) asserts the run's `catalogHash`, `stateHash` and ledger are unchanged.

**Evidence class:** source-verified. No runtime probe run.
