# Stage 4: Rasterization

Does `rasterizeOrderCoverage` at `cellM` 1/5/10 cover exactly the worked prefix and recompute rather than append on each advance?

**Verdict: Functional** for the supported `cellM` values.

| Trace field | Evidence |
|---|---|
| Tool/schema | `rasterizeOrderCoverage` (`work-orders.ts:989-1023`), `coverageGridForOrder` (`work-orders.ts:911-959`) |
| Registration/availability | exported; called from `advanceWorkOrder` (`work-orders.ts:1234-1242`) only when `grid !== null` and no polygon path |
| Handler | `coverageColumnSlices` (`work-orders.ts:966-980`) + `rasterizePasses` from `../spatial/coverage.ts` |
| Engine mutation | builds a fresh `Float32Array(grid.cells)` and `DirtyChunks` each call (`work-orders.ts:995-996`) |
| Scheduler/Night caller | `advanceWorkOrder` inside the scheduler advance loop (`scheduler/index.ts:1038-1052`) |
| Persisted state/invariants | resulting `doneRuns`/`doneAcres` written back (`work-orders.ts:1275-1293`), then `assertCoverageInvariants` |
| Observation/alert | `doneRuns` persisted but not observed (see stage 1) |
| Ledger/NAV | none |
| Source symbol | `src/farmbench/engine/scheduler/work-orders.ts#rasterizeOrderCoverage` |
| Evidence class | source-verified |

The mask is a deterministic function of total zone progress: a new zero mask is allocated every advance and each zone fills its column slice up to `progressM = pct/100 * heightM`. Nothing is appended to the previous mask, so committed cells cannot be double-counted. Column slices are intended to be disjoint (zones split width), but `coverageColumnSlices` floors `c0` while rounding `c1`, so a boundary column can belong to two zones (NEW-01); a headland remainder (`sum(zones) < orderAcres`) leaves trailing columns at zero because `endFrac` is capped by accumulated zone acres.

`coverageGridForOrder` accepts only `cellM` 1, 5 or 10 (`work-orders.ts:930-931`); any other value returns `null` without a note (stage 6, FB-05-03).
