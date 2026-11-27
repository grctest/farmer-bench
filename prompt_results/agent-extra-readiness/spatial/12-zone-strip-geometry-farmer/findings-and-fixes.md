# Findings and fixes — zone-to-strip geometry

Severity order: High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a `--seed 1` probe actually executed today (see [README.md](README.md)). `[SOURCE]` = direct read; `[PROBE]` = executed.

---

## F1 — High: a zero-row zone is not neutral for `zoneMean`/`cachedZoneMean`; `get_grid_status` can throw

**File/symbol:** `src/farmbench/engine/spatial/grid-tick.ts#zoneStripsForField:360-363` returns `[]` for a zero-row zone. `src/farmbench/engine/spatial/layers.ts#zoneMean:205-207` throws `RangeError('zone covers no grid cells')` when no cells are counted; `src/farmbench/engine/spatial/parallel/rollup-cache.ts#cachedZoneMean:153` calls `zoneMean` with no guard. `src/farmbench/tools/registry/grid.ts#liveGridSummary:57-68` calls `cachedZoneMean(cache, ..., strips[zone.id] ?? [])` for **every** zone, so a squeezed zone breaks the whole `get_grid_status` call. `closeNightChunks:782-786` is safe because it feeds `qDayRollup`, which defaults empty cells to 1 (`spatial-nutrients-spray-health.ts:1208-1210`).

**`--seed 1` probe:** zones 0.01/99.99 acres → `Z0:[]`, `Z9:[809 rows]`; `zoneMean(field,'moistureMm',[])` and `cachedZoneMean(...,[])` both threw `zone covers no grid cells`; `qDayRollup({EMPTY:[],Z1:[1,0.5]})` returned neutral `{EMPTY:1, Z1:0.75}`, field `0.8`.

**Impact:** `lat.md/spatial-realism.md#Field zones:13` promises a zero-row zone is neutral in roll-ups; the live reader path instead fails closed. An agent with a tiny zone loses grid observability entirely after it calls the tool.

**Fix:** return neutral `1` from `zoneMean` for empty strips (matching `qDayRollup`'s default), or skip empty zones in `liveGridSummary:57-68` and `cachedFieldRollup:173-175`; add a regression test invoking `get_grid_status` on a field with a zero-row zone.

---

## F2 — Medium: strip row ranges, covered-cell counts and headland ranges are not exposed to the agent

**File/symbol:** `src/farmbench/tools/registry/grid.ts#liveGridSummary:39-75` computes `strips = zoneStripsForField(entry.field, field.acres, zones)` at `:56`, uses it for `zoneMoistureMm`, then discards it. The tool payload (`:143-180`) exposes `grid`, `liveGrid.cellM/checksum/moistureMm/zoneMoistureMm`, `activeOrders`, `dirtyZones`, `snapshotLayers`, `snapshotId` — no `startRow/rows/cols`, `coveredCells`, or `headlandRows`.

**`--seed 1` probe:** 70/30 → 566/243 rows; 40/100 → 323 assigned + 486 headland rows — none of these were visible through a tool, only via a direct helper probe.

**Impact:** the prompt's requirement that `get_grid_status` surface strip row ranges before `end_phase` is unmet; mis-weighted geometry would be invisible to an agent.

**Fix:** include per-zone `{startRow, rows, cols, coveredCells}` and field-level `headlandRows: grid.rows - Σrows` in each `get_grid_status` row.

---

## F3 — Low: prompt/doc wording "final zone takes leftover rows" is inaccurate

**File/symbol:** `src/farmbench/engine/spatial/grid-tick.ts#byRemainder:342-354` distributes leftover rows by largest fractional remainder (tie-break index), and `:308-315` explicitly says no zone absorbs another's rows or the headland. `lat.md/spatial-realism.md#Field zones:13` says remainder rows stay at the tail as headland.

**`--seed 1` probe:** 70/30 case gave Z2 the single leftover row because its fraction was larger (.7), not because it was last; the 40/100 case left 486 tail rows unassigned.

**Impact:** an agent reasoning from the prompt's framing would predict wrong row counts for uneven zones.

**Fix:** reword the lens/prompt to "largest-remainder distribution with tail headland"; keep the implementation, which matches the design doc.

---

## F4 — Low: `fieldRollup` and `workedMean` also fail on empty/zero-worked inputs

**File/symbol:** `src/farmbench/engine/spatial/layers.ts#fieldRollup:219-230` throws on empty arrays and non-positive acres; `#workedMean:148-162` (`io.ts`) throws when no cell has mask `1`. These are adjacent to the strip path and share the "neutral empty input" expectation. `[PROBE]` not directly run (source-verified).

**Impact:** an all-headland field (zones total near zero) cannot produce a field mean through these helpers; the behavior is fail-closed rather than neutral, so an agent cannot tell "no data" from "zero quality".

**Fix:** define and document an explicit neutral value (1) for empty rollups, or surface typed `EMPTY_ZONE`/`NO_WORKED_CELLS` codes so callers can distinguish absence from measurement.

---

## F5 — Low: full-season uneven-zone geometry not runtime-probed through tools

**File/symbol:** source chain `zoneStripsForField` (`grid-tick.ts:316`) → `closeNightChunks:700-723` → `qDayRollup:788` → `gridQualityFactorFor` (`crop-completion.ts:1297`) exists; `[PROBE]` the seeded realism field has a single full-field zone, so no uneven-zone tool trace was run. `crop-zones.test.ts` (12/12) and `grid-tick-wiring.test.ts` (17/17) passed.

**Impact:** geometry correctness is source-verified + helper-probed, not demonstrated through a 365-day public-tool season. Labeled accordingly.

**Fix:** add a scripted realism run with a 70/30 zone field and assert `get_grid_status` strip rows, `lastGridTickStats().qDayByZone`, and NAV across several days.

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | High | Zero-row zone throws in `zoneMean`/`cachedZoneMean`, breaking `get_grid_status` |
| F2 | Medium | Strip ranges/counts/headland not exposed by `get_grid_status` |
| F3 | Low | "Last zone takes remainder" wording conflicts with largest-remainder + tail headland |
| F4 | Low | `fieldRollup`/`workedMean` fail closed on empty inputs |
| F5 | Low | No full-season uneven-zone tool trace (source-verified only) |

## Blocker

None. All probes ran; no source, test, config, or doc file was modified.
