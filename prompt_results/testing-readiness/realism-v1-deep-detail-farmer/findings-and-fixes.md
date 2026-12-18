# Findings and fixes - realism_v1 deep-detail farmer

Ranked by severity. Evidence: `runtime-probed`, `source-verified (file:line)`, `documented`.

## R6-1 - MEDIUM - `get_zone_detail` labels every whole-field cell with the requested zone id

- **Evidence class:** `runtime-probed` + `source-verified`
- **Where:** `src/farmbench/tools/registry/observability.ts`, the inline `get_zone_detail` handler (`totalCells`/`cells` construction around lines 1320-1345).
- **What:** the handler computes `totalCells = gridRef.widthCells * gridRef.heightCells` (the whole field, 161,800 cells on F-001) and builds `Array.from({length: totalCells}, (_, cellIdx) => ({cellIdx, zoneId}))` with the *requested* zone id. A `Z-01` query therefore returns cells 0..161,799 all stamped `Z-01`, including the 80,800 cells that physically belong to `Z-02` (zone strips: Z-01 rows 0..404, Z-02 rows 405..808). `cellsTotal` is also the field total, not the zone total.
- **Why it matters:** this is the primary per-zone inspector for a realism agent. It publishes false zone membership, forces 6,472 pages to walk one zone, and allocates the full array on every call just to page 25 rows. An agent that trusts it will mis-target zone-scoped operations (plant/spray/irrigate accept `zoneId`).
- **Exact fix:** derive this zone's cell indices from `zoneStripsForField` (`engine/spatial/grid-tick.ts`) or from the zone's strip geometry (`startRow/rows/cols`), build/paginate only those cells, and set `cellsTotal` to the zone's cell count. Keep the `UNKNOWN zone -> ZONE_NOT_FOUND` path unchanged.
- **Positive regression:** `Z-01` returns only cells in rows 0..404; `Z-02` only rows 405..808; the two sets are disjoint and their union equals the field's non-headland cells.
- **Negative regression:** a field with a headland remainder never reports headland cells as part of a zone; `Z-99` still returns `ZONE_NOT_FOUND`.

## R6-2 - MEDIUM - Ambiguous zone id resolves silently to the first field

- **Evidence class:** `source-verified`
- **Where:** same handler (`observability.ts`): when `fieldId` is empty it loops all fields and returns the first one whose `zones`/`managementZones` contains the id.
- **What:** zone ids are field-local (`Z-01`, `Z-02` on every field). With two or more fields, `get_zone_detail {zoneId:'Z-01'}` answers for field 1 and silently ignores the others. The response does include `fieldId`, but the caller never learns a choice was made.
- **Why it matters:** an agent intending to inspect a zone on field 3 can act on field 1's data with no signal.
- **Exact fix:** collect every matching field; if exactly one, return it; if more than one, return `AMBIGUOUS_ID` (or `VALIDATION_ERROR`) with `candidates: [fieldId...]` and an `enablingArg: fieldId`; never pick the first silently.
- **Positive regression:** two fields with `Z-01` and no `fieldId` -> explicit ambiguity with both ids.
- **Negative regression:** one matching field returns exactly today's payload; an explicit `fieldId` is unchanged.

## R6-3 - LOW/INFO - At the only ruleset's 1 m cell size, the true coverage-mask path is unreachable for normal fields

- **Evidence class:** `source-verified`
- **Where:** `src/farmbench/engine/scheduler/work-orders.ts#coverageGridForOrder` (`work-orders.ts:942-978`), `WORK_ORDER_MASK_CELL_CAP = 100_000` (`:896`).
- **What:** the 40-acre opening field is 161,874 m2 = 161,874 cells at 1 m, above the 100,000 cap, so `coverageGridForOrder` returns `null` and coverage stays on the legacy permille bands. The threshold at 1 m is about 24.7 acres. At 5 m the same field is 6,475 cells and the mask path applies.
- **Why it matters:** `lat.md` describes a "true cell-mask path and a bounded legacy fallback"; under the single realism mode's default 1 m, normal fields always take the fallback. Progress is still acres-exact (`progressPct = doneAcres/acres*100`) and the mask is only cross-checked, so this is a fidelity/documentation point, not a corruption.
- **Exact fix:** none required; either state the per-cell-size acreage threshold in the scheduler doc, or raise/parameterise the cap for the 1 m realism path after checking memory bounds (`MAX_COVERAGE_COLS` is derived from the cap and would move with it).
- **Positive regression:** a 20-acre order at 1 m produces a mask; a 40-acre order documents the fallback with a stable note.
- **Negative regression:** `doneAcres` and completion decisions are identical on both paths.

## R6-4 - LOW - Config-less livestock state silently falls back to `herd` detail

- **Evidence class:** `source-verified` + `runtime-probed` (the normal path reads `individual`)
- **Where:** `src/farmbench/engine/livestock.ts:546-547` (`state.runConfig?.livestock?.detail ?? 'herd'`) versus `src/farmbench/engine/run-config.ts#resolveLivestockDetail` (default `individual`).
- **What:** every run created through the facade carries `livestock.detail: 'individual'` (probed). A restored legacy/config-less state takes the `herd` branch, quietly losing per-head detail while the documented default says `individual`.
- **Exact fix:** `state.runConfig?.livestock?.detail ?? resolveLivestockDetail()` (or `?? 'individual'`), keeping an explicit `herd` only when the config says so.
- **Positive regression:** a state without `runConfig.livestock` still runs individual detail.
- **Negative regression:** a state that explicitly sets `herd` stays on the aggregate path.

## R6-5 - LOW - Reserved raster kernels and polygon coverage masking are inert by default

- **Evidence class:** `source-verified`
- **Where:** `src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState` (`reservedRasterKernelsEnabled(state.runConfig)`); `polygonCoverageMaskingEnabled`/`coverageGeometryFromFieldEnabled` are read only through `advanceWorkOrder` options in `work-orders.ts:1238-1242` and validated in `invariants-advanced-systems.ts:491-492`, with no live caller passing them.
- **What:** emergence, GDD, spray-deposit, weed-seedbank and damage rasters are allocated, seeded, hashed and snapshotted but not advanced unless the reserved-kernel flag is set; polygon coverage masking is likewise opt-in with no live caller. Only N/P/K, moisture, compaction and the quality close are live by default.
- **Why it matters:** "1 m grid truth" is real for the default layers, but a reader could overstate it. It is a reachability gap, not a wrong number.
- **Exact fix:** enable the reserved kernels in one named scenario/validity harness so they are exercised, or state explicitly in the agent-facing docs which layers are live by default and that the rest are reserved.

## R6-6 - INFO - Parity and resample helpers have no live caller

- **Evidence class:** `source-verified`
- **Where:** `src/farmbench/engine/spatial/parallel/pool.ts#verifyNightCloseParity`, `src/farmbench/engine/spatial/layers.ts#resampleFieldGridToCellM`.
- **What:** exported but unused in `engine/` or `scripts/` (`lat.md/spatial-internals.md#Shards and reference close`, `#Level of detail`). Parity is proven by tests/bench, not by the live tick.
- **Fix:** wire `verifyNightCloseParity` into the opt-in `shardParityCheckEnabled` path, or tag both `@intentional-unwrapped` with the reason.

## R6-7 - INFO - Documented live 1 m Night tick is far above its nominal budget

- **Evidence class:** `documented` (`lat.md/validity.md#Calibration and performance`)
- **What:** the live 1 m-grid Night tick was measured on the order of two seconds against the 50 ms `PERFORMANCE_BUDGETS` tick guardrail; `liveGridTickReport` is an optional diagnostic that changes no budget. Not re-measured in this run (benchmark scripts are out of scope).
- **Fix:** record measured p50/p95 in the committed baseline and either raise the documented budget with a rationale or optimise `applyGridTickToState` (dirty-chunk scoping exists). Do not present 50 ms as achieved.

## R6-8 - INFO - `get_grid_status` publishes two checksums that legitimately differ mid-day

- **Evidence class:** `runtime-probed`
- **What:** `checksum` (archive, refreshed at Night) was `6764c273` while `liveChecksum` was `b657016d` after one phase. Documented behavior, but easy to misread as a grid write bug. No fix needed; the tool could label the fields (`archiveChecksum`/`liveChecksum`) for clarity.

## Stale references

None: every source file and symbol named by the prompt resolved. `applyProportionalFieldEffect` exists as a private helper in `zone-commit.ts:90` (intentionally not exported; it is reached through `applyZoneCompletion`).

## Resolved since the previous report

- The previous report's items 2-4 (reserved kernels inert, parity helpers unused, LOD info) are re-confirmed as R6-5/R6-6 and an unchanged LOD note (`DEFAULT_MAX_GRID_MB = 256`; 1 m fits, downgrades always warn). The performance item remains documented, not re-measured.
