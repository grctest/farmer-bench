# Step 1 — Profile (source-derived; no benchmarks run)

**Operator constraint:** no `bun`, benchmark, golden, determinism, or reference-year command was
executed. This document therefore contains a **source-derived** inventory of hot paths and
*hypothetical* pass/allocation projections, not measured timings. All fixed-seed references use
`--seed 1`.

## What the bench harnesses would measure (read, not run)

| Harness | Measurement | Source |
|---|---|---|
| `bun run bench:tick` | Standard engine tick p50/p95/mean/max and a synthetic `realism_v1` p95 with raster MB/checksum; optional `--budget` gate | `scripts/bench/tick-bench.ts:195-239` |
| parallel bench | Per-worker p95, determinism identical flag, profiles, scaling table; writes 3 JSON/MD files | `scripts/bench/parallel-bench.ts:388-408` |
| CI budget gate | Reads `realism/bench/bench.json`, checks realism p95 ≤ 500 and determinism; baseline check is optional | `scripts/bench/check-budgets.ts:10-81` |
| year proof | Full-year deterministic proof; writes `realism/bench/year-proof.json` | `scripts/bench/year-proof.ts:236` |
| performance suite | `PERFORMANCE_BUDGETS` tick 50 ms, observation 25 ms, dispatch_round 100 ms, scoring 50 ms | `src/farmbench/validity/performance.ts:33-48,59-84` |

`lat.md/validity#Calibration and performance` frames these as provisional guardrails;
`lat.md/design-decisions#Resource discipline` requires bounded caches and grid LOD. Any optimization
must keep both.

## Hot-path inventory (current code)

| # | Path | Trigger | Work per invocation (source-verified) | Dominant cost |
|---|---|---|---|---|
| 1 | `facade.ts#stateHash:361-363` → `canonicalHash` | Every changed-state tool envelope via `dispatcher.ts#snapshotCached:560-577`, `envelope:584-603`; commits | Full recursive `encode` (`canonical.ts:63-163`): key sorts at `:114,126,146`, descriptor checks `:147-155`, joined strings `:105,115-120,127,156`, then SHA-256 at `:39-44` | O(canonical nodes in whole FarmState), repeated per round |
| 2 | `observe.ts#buildObservation:1179-1185` | `get_observation` tool (`tools/registry/observe.ts:264-268`), play, delegation, perf suite | Context + tail rebuild; `terminalNavCents` at `:1273-1275` → `state/nav.ts:65-70` → `scoreFarmRun:796-836` (2 same-state `navCore` folds at `:810-811`) | O(observation size) + 2 NAV folds |
| 3 | `core/rng.ts#drawUniform:179-213` | Every seeded draw across 79 streams (`:7-87`) | Prefix key string `:149`, 3 encoded parts `:188-190`, input `Uint8Array` `:191-197`, `DataView` `:199`, blake2b `:205`, digest view `:206-210`; prefix cache 1,024 FIFO `:127-130,165-169` | ~7 short-lived allocations + blake2b |
| 4 | `rollup-cache.ts#cachedFieldRollup:163-180` / `#cachedZoneMean:133-156` | Grid/scouting reads (`tools/registry/grid.ts:60-66`); field memo currently only in tests | Key string `:124` per access; two `zones.map` passes `:173-178`; raster scan on miss `:153`; dirty clear every grid tick (`grid-tick.ts:667-670`) | Key churn + raster rescan on dirty versions |
| 5 | `tick.ts#runTick:80-106` | Every phase tick | `assertSameSystemSet` O(n²) filter/includes `:120-121`; `validateSystemOrder` allocates a `Set` `:132,138,146`; `assertStateInvariants` `:102-104` | Invariants dominate; set checks are micro-cost |
| 6 | `facade.ts#endPhase:270-326` | Every phase end | `catalogSystemOptions`/catalog spreads `:280-293` even on `SYSTEM_SET_CACHE` hit; `standardSystemNames` `:302-304`; detach/catalog reference scans `:276,324`; optional invariant scans `:305-311` | Object construction + O(state) scans |
| 7 | `grid.ts#hashCells:291-331`, `kernels.ts#hashF32:83-92` | Grid checksums, determinism proofs | Hoisted per-layer `DataView` `:318-321`; shared 4-byte scratch `:79-80` | O(cells × layers); already optimized |
| 8 | `commands.ts#executeCommand:65-113` | Public CLI/API helper (no `src/` caller) | 3 full `canonicalHash` calls `:77,87,110` + `hashEffects` `:108` | Off tick path; 3 serializations per call |

## Projection inputs (counts derived from code, not measurement)

- One `canonicalHash` visit per object/array node in the serialized state graph
  (`canonical.ts:104-157`). A tick mutates only a subset of that graph, so an identity-keyed
  subtree cache would, when warm, serialize only changed paths plus new parents.
- `scoreFarmRun` performs **2** `navCore` folds for same-state input (`:810-811`) though the
  published observation needs one number (`observe.ts:1273-1275`); `navCore` is `collectRawSums`
  + `assembleNav` (`:608-615`).
- Every `drawUniform` allocates the objects enumerated in row 3; distribution helpers double
  validate coordinates (`rng.ts:271` + `:186`, `:289` + `:186`, `:313` + `:186`, `:369` + `:186`,
  `:411` + `:186`, `:446` + `:186`).
- `runTick` validates ~13–15 systems with `filter`/`includes` (`:120-121`) on every one of 1,460
  ticks per crop year (`lat.md/core-primitives#Calendar`: 365 days × 4 phases).

**No timings, hashes, or checksums were produced.** The before/after projection table in
[step 4](step-4-equivalence-proof.md) states pass and allocation counts only, and is explicitly
labelled hypothetical.
