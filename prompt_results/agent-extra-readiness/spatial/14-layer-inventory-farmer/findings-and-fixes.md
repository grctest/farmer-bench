# Findings and fixes

Ranked Critical / High / Medium / Low. Source-verified unless marked otherwise. Runtime not re-probed.

## Summary

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 2 |
| Low | 4 |

Enhancement pass: original counts 0/0/1/3 -> 0/0/2/4 (NEW-01 Medium, NEW-02 Low). LI-2 kept at Low with a corrected scope.

## LI-1 (Medium) - `get_grid_status` exposes only moisture values, not the layer/channel inventory

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry/grid.ts#liveGridSummary` (line 48), payload at lines 97-130.
- Re-verified: `src/farmbench/tools/registry/grid.ts:97-130` (source-verified) - the live payload still returns only `moistureMm`/`zoneMoistureMm` for values, plus `checksum`/`liveChecksum`, LOD stats (`fieldQDay`, `qDayByZone`, `tickChecksum`) and cache stats; `snapshotLayers` (lines 231-240) still carries layer names and dirty-chunk ids, not cell values.
- Why: the stage and prompt require the tool to surface the per-field checksum and all layer/channel values (paged) so a missing layer is observable. The live summary reports `moistureMm` and `zoneMoistureMm` only; `snapshotLayers` reports layer names and dirty-chunk ids, not values. An agent that changes `nitrogenKgHa`, `sprayDeposit`, `damage01`, or a `q*` raster has no tool to read it back.
- Exact fix: extend `liveGridSummary` with a paged `layers` section that reads `entry.field.layers[name]` for every `LAYER_NAME`, plus `runningDayQ`/`qDay` summaries, honoring the existing cursor/limit (<=25). Reuse `paginate` from `engine/zone-observability.ts`.
- Fix assessment: **Needs improvement**. `LAYER_NAME` is not a symbol - the list is `LAYER_NAMES` (`layers.ts:40`). Also, `get_grid_status` already pages whole *field rows* with one cursor (`grid.ts:243-251`); adding a second paged collection under the same cursor would make `cursor`/`nextCursor` ambiguous.
- Improved fix: add a dedicated cell-paging namespace (e.g. `layer`/`cellCursor`/`cellLimit` args with their own `nextCellCursor`, or a separate read-only tool `get_grid_layer`), validate it with the same `pagingError`/25 cap, and return `{ layer, cells: [{ cellIndex, row, col, value }], nextCellCursor }` for one field at a time. Do not reuse the field-row cursor.
- Positive regression: mutate a non-moisture layer; `get_grid_status` (or the new tool) returns the changed value at the right cell and a changed archive checksum.
- Negative regression: a clean field returns seed values and the unchanged checksum; paging a large field returns stable field cursor and stable cell cursor independently.

## LI-2 (Low) - Reserved layers are declared but not advanced or read on the default tick

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState` (line 1056), reserved branch line 807; `src/farmbench/engine/spatial/layers.ts#LAYER_NAMES` (line 40).
- Why: `ph`, `emergence01`, `gddAccum`, `weedSeedbank01` and the six `q*` rasters are allocated/seeded/hashed/snapshotted but only written when `reservedRasterKernelsEnabled` is set. This is explicitly documented in `lat.md/spatial-realism.md#Grid truth`, so it is a capability limit rather than a wiring bug, but the prompt's "live layer" test still marks them inactive by default.
- Correction (enhancement pass): the scope is wrong for `ph` and incomplete for `compaction01`/`organicMatterPct`. The seam writes only `emergence01`, `gddAccum`, `sprayDeposit`, `weedSeedbank01`, `damage01` and the six `q*` rasters (`grid-tick.ts:862-876`); `advanceReservedCell` has no pH output (`reserved-kernels.ts:141-173`), so `ph` is never written even with the seam on. `compaction01` and `organicMatterPct` are read (`grid-tick.ts:716`, `:756`) but are not part of the reserved set at all (see NEW-02).
- Exact fix: if these are meant to be live, enable the reserved-kernel seam on default runs and add tool readout; otherwise label them "reserved" in the tool schema so the agent does not expect them. Separately decide whether `ph` should be removed from the live inventory or given a kernel.
- Positive regression: with the seam on, a tick changes `emergence01`/`gddAccum` and the change is observable.
- Negative regression: with the seam off, all hashes and bytes are identical to today.

## LI-3 (Low) - Agent-visible checksums exclude `qDay`, weights and accumulators

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/spatial/grid-tick.ts#refreshChecksum` (line 496), `#gridLiveChecksum` (line 250); `src/farmbench/engine/spatial/io.ts#gridSnapshotChecksumV2` (line 66).
- Re-verified: `grid-tick.ts:497-500` and `:261-264` hash `LAYER_NAMES` only; `io.ts:66-79` folds rasters, both weights, all `runningDayQ` channels, `qDay` and dirty bits (source-verified). Note `refreshChecksum` is module-private, not an exported symbol.
- Why: `hashCells` is fed `LAYER_NAMES` only, so a change confined to `runningDayQ`, `tickWeight`, `tickWeightThermal` or `qDay` does not move the checksum the agent sees; only `checksumV2` (persistence-time) covers them. Quality changes are visible via `fieldQDay` stats but not via a checksum.
- Exact fix: expose `checksumV2` alongside `checksum` in `get_grid_status`, or fold weights/accumulators/qDay into the live checksum.
- Fix assessment: **Valid as written**. `gridLiveChecksum` cannot cheaply reuse `gridSnapshotChecksumV2` (it takes a serialized snapshot), so exposing the persisted `checksumV2` from `readLatestGridSnapshots` in the tool is the smaller change.
- Positive regression: change only `qDay`; the reported v2 checksum changes while the legacy checksum does not.
- Negative regression: default run checksums remain byte-identical when v2 is only additive.

## LI-4 (Low) - Stale citation: `get_grid_status` is in tools/registry/grid.ts

- Evidence class: source-verified.
- File/symbol: actual owner `src/farmbench/tools/registry/grid.ts:134-138`.
- Why: the prompt cites `tools/registry/observability.ts`; that file holds `get_field_status` (`observability.ts:457`), not `get_grid_status`.
- Exact fix: correct the citation.
- Positive/negative regression: n/a (documentation).
- Re-verified: `grid.ts:134-138` (entry) and `observability.ts:457` (source-verified). Additional stale references found in the enhancement pass: `accumulateQualityTick` and `closeDayCell` now live in `src/farmbench/engine/spatial/kernels.ts:240` and `:271`; `grid-tick.ts:798`/`:969-984` are call sites. `refreshChecksum` (496), `updateDirtyChunks` (573) and `closeNightChunks` (885) remain module-private in `grid-tick.ts`.

## New findings (enhancement pass)

## NEW-01 (Medium) - N/P/K uptake is computed then discarded, so the nutrient rasters never advance

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/spatial/grid-tick.ts#updateDirtyChunks` (lines 738-765); `src/farmbench/engine/spatial/kernels.ts#nutrientCellTick` (lines 134-175).
- Why: `nutrientCellTick` returns `uptakeN`/`uptakeP`/`uptakeK`, but the tick keeps only `tick.nutrientQuality` and never writes `layers.nitrogenKgHa`/`phosphorusKgHa`/`potassiumKgHa` back. On the live tick path the only writes to `FieldGrid.layers` are moisture (`grid-tick.ts:718`), `sprayDeposit` (790), `damage01` (794) and the reserved patch (864-874); N/P/K are read at 738/743/744 and never assigned (restore and resample paths aside). `allocSoilsForField` reads `field.soil` once at allocation (335-346), so fertiliser/manure applications to `field.soil` never reach the grid either. With constant per-tick demand (`totals / GRID_TICKS_PER_YEAR`), a cell's nutrient-quality sample is time-invariant and the N/P/K layers can never move the archive checksum.
- Exact fix: after `nutrientCellTick`, debit each cell pool by the returned uptake (clamped at 0) and credit fixation/mineralisation consistently with the scalar path (`applyCropNutrientUptake`, `crop-nutrients.ts`); or, if the scalar soil is the intended authority, re-seed the rasters from `field.soil` each tick and delete the unused uptake outputs. Add a tick test that a cropped cell's N/P/K fall and that `fieldQDay` falls when the pool is exhausted.
- Positive regression: a season on a grid-enabled field depletes N/P/K and the archive checksum changes on an M/A/E tick.
- Negative regression: a fallow field (no crop demand) keeps its seeded N/P/K and its checksum unchanged.

## NEW-02 (Low) - `compaction01` is never written, so the infiltration penalty is inert; `ph` and `organicMatterPct` are static

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/spatial/grid-tick.ts:716` (reads `compaction01`), `:756` (reads `organicMatterPct`); `src/farmbench/engine/spatial/kernels.ts#waterCellTick` (lines 68-72); `src/farmbench/engine/spatial/layers.ts#allocFieldGrid` (lines 101-133).
- Why: `allocFieldGrid` fills only N/P/K/pH/OM/moisture (`layers.ts:113-118`), `seedSoils` writes only N and moisture (`layers.ts:152-160`), and no kernel ever assigns `compaction01`, `organicMatterPct` or `ph`. The compaction raster therefore stays at its zero initialiser, so `waterCellTick`'s `infiltration *= 1 - 0.5 * compaction01` penalty never applies and the scalar `field.compaction` (updated by tillage and traffic) is not mirrored per cell. `ph` is allocated, hashed and persisted but read by no caller (`readCell` itself has none). `organicMatterPct` is read for mineralisation but frozen at allocation.
- Exact fix: sync these rasters from field state before the tick (`compaction01[i] = field.compaction ?? 0`, and OM/pH from `field.soil`), or document them as reserved and drop the dead kernel inputs. Add a test with non-zero compaction that lowers infiltration.
- Positive regression: a compacted field infiltrates less than a loose one on the same weather.
- Negative regression: a zero-compaction field's moisture is byte-identical to today.

## Enhancement pass summary

| Finding | Disposition |
|---|---|
| LI-1 | Confirmed; fix needs improvement (cursor namespace) |
| LI-2 | Corrected scope (`ph` never written even with the seam; compaction/OM not reserved) |
| LI-3 | Confirmed; fix valid |
| LI-4 | Confirmed; extra stale symbol owners noted |
| NEW-01 | New (Medium): N/P/K uptake discarded, nutrient rasters static |
| NEW-02 | New (Low): `compaction01`/`ph`/`organicMatterPct` rasters static |

Evidence classes: all items source-verified with file:line; 0 runtime-probed, 0 committed-artifact, 0 historical. The 365-day run was not re-probed.
