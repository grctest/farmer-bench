# Findings and fixes — zone-to-strip geometry

Severity order: High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` probe executed in this re-run. `[SOURCE]` = direct read; `[RUNTIME]` = probe; `[ARTIFACT]` = checked-in file.

---

## F1 — High: a zero-row zone is not neutral for `zoneMean`/`cachedZoneMean`; `get_grid_status` can throw

**File/symbol:** `src/farmbench/engine/spatial/grid-tick.ts#zoneStripsForField:316-367` returns `[]` when a zone rounds to zero rows (`:360-363`). `src/farmbench/engine/spatial/layers.ts#zoneMean:185-209` throws `RangeError('zone covers no grid cells')` when no cells are counted (`:205-207`), and `src/farmbench/engine/spatial/parallel/rollup-cache.ts#cachedZoneMean:133-156` calls `zoneMean` with no guard (`:153`). `src/farmbench/tools/registry/grid.ts#liveGridSummary:52-68` calls `cachedZoneMean(..., strips[zone.id] ?? [])` for **every** zone, so a squeezed zone breaks the whole `get_grid_status` call. `closeNightChunks:779-793` is safe because it feeds `qDayRollup`, which defaults empty cells to 1 (`spatial-nutrients-spray-health.ts:1208-1212`). `[SOURCE]`

**`--seed 1` probe [RUNTIME]:** zones `0.01/99.99` acres on a 100×100 grid → `Z0: []`, `Z1:[{startRow:0, rows:100}]`; `zoneMean(field,'moistureMm',[])` threw `zone covers no grid cells`; `qDayRollup({EMPTY:[], Z1:[1,0.5]})` returned `{EMPTY:1, Z1:0.75}`, field `0.875`.

**Impact:** `lat.md/spatial-realism.md#Field zones:13-14` promises a zero-row zone is neutral in roll-ups; the live reader path fails closed. An agent with a tiny zone loses grid observability entirely.

**Fix:** return neutral `1` from `zoneMean` for empty strips (matching `qDayRollup`), or skip empty zones in `liveGridSummary:57-68` and `cachedFieldRollup:173-175`; add a regression test invoking `get_grid_status` on a field with a zero-row zone.

---

## F2 — Medium: strip row ranges, covered-cell counts and headland ranges are not exposed to the agent

**File/symbol:** `src/farmbench/tools/registry/grid.ts#liveGridSummary:39-75` computes `strips = zoneStripsForField(...)` at `:56`, uses it for `zoneMoistureMm`, then discards it. The payload (`:143-180`) exposes `grid`, `liveGrid.cellM/checksum/moistureMm/zoneMoistureMm`, `activeOrders`, `dirtyZones`, `snapshotLayers`, `snapshotId` — no `startRow/rows/cols`, `coveredCells`, or `headlandRows`. `[SOURCE]`

**`--seed 1` probe [RUNTIME]:** 70/30 → `{Z70:[{startRow:0, rows:70, cols:100}], Z30:[{startRow:70, rows:30, cols:100}]}`; 40/40-of-100 → 20 tail headland rows. None of these appeared in the tool payload.

**Impact:** mis-weighted geometry would be invisible to an agent; the prompt's requirement that `get_grid_status` surface strip ranges before `end_phase` is unmet.

**Fix:** include per-zone `{startRow, rows, cols, coveredCells}` and field-level `headlandRows: grid.rows - Σrows` in each `get_grid_status` row.

---

## F3 — Low: "final zone takes leftover rows" wording is inaccurate

**File/symbol [ARTIFACT]:** `src/farmbench/engine/spatial/grid-tick.ts#byRemainder:342-354` distributes leftover rows by largest fractional remainder (tie-break by index), and `:308-315` explicitly says no zone absorbs another's rows or the headland. `lat.md/spatial-realism.md#Field zones:13` already says largest-remainder with tail headland; the prompt lens says the final zone takes the remainder.

**`--seed 1` probe [RUNTIME]:** in the 70/30 case there was no leftover; with a remainder, the zone with the larger fraction (not necessarily last) receives it, and partially zoned fields leave tail rows unassigned.

**Impact:** an agent reasoning from the prompt framing would predict wrong row counts. Implementation matches the design doc — no code fix needed.

**Fix:** reword the lens to "largest-remainder distribution with tail headland" (prompt is read-only here; recorded, not edited).

---

## F4 — Low: `fieldRollup` and `workedMean` also fail closed on empty inputs

**File/symbol:** `src/farmbench/engine/spatial/layers.ts#fieldRollup:215-231` throws on empty arrays and non-positive acres; `src/farmbench/engine/spatial/io.ts#workedMean:148-162` throws when no cell has mask `1` (`:160`). These share the "neutral empty input" expectation with F1. `[SOURCE]`

**`--seed 1` probe [RUNTIME]:** `fieldRollup([], [])` threw `zone means and acres must be non-empty and aligned`.

**Impact:** an all-headland field cannot produce a field mean through these helpers; an agent cannot distinguish "no data" from "zero quality".

**Fix:** define an explicit neutral value (1) for empty rollups, or surface typed `EMPTY_ZONE`/`NO_WORKED_CELLS` codes.

---

## F5 — Low: full-season uneven-zone geometry not runtime-probed through tools

**File/symbol:** source chain `zoneStripsForField:316` → `closeNightChunks:700-723` → `qDayRollup:788` → `gridQualityFactorFor` (`crop-completion.ts:1297`) exists. `[SOURCE]` The seeded realism field has a single full-field zone (`Z-01`), so no uneven-zone tool trace was possible in this re-run; helper-level probes cover 70/30, 40/40 and squeezed zones. `[RUNTIME]`

**Impact:** geometry correctness is source-verified plus helper-probed, not demonstrated through a 365-day public-tool season. Labeled accordingly.

**Fix:** add a scripted realism run with a 70/30 zone field asserting `get_grid_status` strip rows, `lastGridTickStats().qDayByZone`, and NAV across several days.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | High | Zero-row zone throws in `zoneMean`/`cachedZoneMean`, breaking `get_grid_status` |
| F2 | Medium | Strip ranges/counts/headland not exposed by `get_grid_status` |
| F3 | Low | "Last zone takes remainder" wording conflicts with largest-remainder + tail headland |
| F4 | Low | `fieldRollup`/`workedMean` fail closed on empty inputs |
| F5 | Low | No full-season uneven-zone tool trace (source-verified only) |

## Pass / re-verified since the stale audit (do not re-report as open)

1. **PASS (re-verified)** — proportional 70/30 mapping gave exactly 70/30 full-width row strips; last-zone remainder uses largest fractional remainder; 40/40-of-100 left 20 tail headland rows; squeezed zone returned `[]`. `[RUNTIME]`
2. **PASS (re-verified)** — `closeNightChunks:710-716` walks strip rows/cols into `row * cols + col` and caches the zone index list by `id:acres` signature (`:694-722`). `[SOURCE]`
3. **PASS (re-verified)** — `hashCells` is used by `snapshotGrid`/`refreshChecksum`/`gridLiveChecksum` so strip-indexed rasters are hashed on commit. `[SOURCE]`
4. **PASS (re-verified)** — `qDayRollup` empty-zone neutrality confirmed; `bun test tests/unit/engine/crop-zones.test.ts` 12/12 and `grid-tick-wiring.test.ts` 17/17. `[RUNTIME][ARTIFACT]`

## Blocker

None. No source, test, config, doc, golden artifact, or folder outside this output folder was modified.
