# Findings and fixes — zone-strip geometry

**Verdict: READY-WITH-GAPS.** The row-strip geometry itself is proportional, headland-safe and
zero-row-neutral, and Night close consumes it through a live settlement chain. But the same zone
acres are mapped to *columns* by work-order coverage, so zone work and zone quality touch
different cells; strip geometry is invisible on the opening phase; and the documented acres-weighted
zone/field rollup helpers are advisory-only or dead.

All findings are **source-verified** in this checkout with a file/symbol pair and a live-caller
chain. Per operator instruction, no tests were run and no fixed-seed dispatcher probe was
re-executed; runtime behaviour was not re-probed.

## Severity summary

| Severity | IDs | Count |
|---|---|---|
| High | F1 | 1 |
| Medium | F2, F3 | 2 |
| Low | F4, F5, F6 | 3 |

---

## F1 [High] Two incompatible zone→cell layouts: row strips vs column coverage

- **Where:** `src/farmbench/engine/spatial/grid-tick.ts#zoneStripsForField` (:632–688) and
  `#closeNightChunks` (:1326–1510, strip walk :1364–1376) vs
  `src/farmbench/engine/scheduler/work-orders.ts#coverageColumnSlices` (:985–1009) and
  `#rasterizeOrderCoverage` (:1018–1044).
- **Live-caller chain (quality):** `dispatcher.ts#createSession` gridWorld (:431) →
  `systems.ts#createStandardSystems` (:175–181) → `agronomy.ts#createAgronomySystem`
  `applyGridTickToState(...{world})` (:2261–2265) → `grid-tick.ts#closeNightChunks` (:1714) →
  `zoneStripsForField` (:1357) → `qDayRollup` (:1482) → `state.gridQuality` (:1733–1740, :1861–1863)
  → `grid-tick.ts#gridQualityFactorFor` (:274–287) → `crop-completion.ts:1429`,
  `crop-completion-harvest.ts:658`, `observe-views.ts:3003` (harvest quality / NAV).
- **Live-caller chain (coverage):** zone work-order tools → `WorkOrderCoverage` →
  `work-orders.ts#advanceWorkOrder` (:1246–1260) → `rasterizeOrderCoverage` →
  `coverageColumnSlices` → `DirtyChunks` → same grid kernels → same Night close.
- **Why it matters:** a 70/30 field gets 70/30 *rows* in quality/burn/moisture and 70/30 *columns*
  in work coverage. Headland is the bottom rows in one and trailing columns in the other. A zone's
  "worked" cells are not its "quality" cells, so the lens guarantee — acres map to one correct,
  non-overlapping strip set that rolls up honestly — is violated end-to-end. This is the prior
  audit's F1, still open.
- **Fix:** define one canonical zone→cell mapping (rows or columns) in a single module; have both
  `zoneStripsForField` and `advanceWorkOrder` call it with the real field geometry
  (`coverageGridForOrder` currently synthesizes a square grid, :930–978). Store the canonical strip
  list on the grid entry/work order and derive both `cellsByZone` and `coverage.dirtyChunks` from it.
  Add a source/CLI parity probe that asserts per-zone covered cells == per-zone quality cells and
  that headland cells coincide.

## F2 [Medium] Strip geometry is `null` in `get_grid_status` until the first grid tick

- **Where:** `src/farmbench/tools/registry/grid.ts#liveGridSummary` (:49–63: `gridEntryFor` at :62,
  `if (entry === undefined) return null` at :63) and `#gridToolEntries` (:134–157).
- **Live-caller chain:** agent invokes `get_grid_status` in Morning → `dispatcher.ts#invokeToolCore`
  builds toolContext with `seed`/`gridWorld`/`rollupCache` (:1537–1554) →
  `grid.ts#gridToolEntries.invoke` (:145) → `liveGridSummary` (:217) → `gridEntryFor`. A fresh
  `createSession` creates an empty `gridWorld` (:431); `ensureFieldGrid`
  (`grid-tick.ts#ensureFieldGrid` :729–800, store write :799) first runs inside
  `applyGridTickToState`, i.e. after the first `end_phase`.
- **Why it matters:** on the opening phase the agent sees gridRef geometry in `data.grids[].grid`
  (:216) but `liveGrid: null` — no strip row ranges, no `coveredCells`, no `headlandRows`, no
  per-zone moisture. The prompt's stage-1 "before it acts" requirement fails on day 1.
- **Fix:** in `createSession` eagerly call `ensureFieldGrid` for every field with `gridRef`+`zones`,
  or make `liveGridSummary` derive geometry from `field.gridRef` via
  `src/farmbench/engine/spatial/grid.ts#gridGeometryFor` when no live entry exists and return
  `strips` with `live: false` instead of `null`.

## F3 [Medium] Documented zone/field rollup helpers have no live settlement caller

- **Where:** `src/farmbench/engine/spatial/layers.ts#zoneMean` (:249–271) and `#fieldRollup`
  (:277–293); `src/farmbench/engine/spatial/parallel/rollup-cache.ts#cachedZoneMean` (:153–172)
  and `#cachedFieldRollup` (:177–191).
- **Live-caller chain:** `zoneMean` ← `cachedZoneMean` (:167) ← `grid.ts#liveGridSummary` (:72–79)
  → advisory `get_grid_status` only. `fieldRollup` ← `cachedFieldRollup` (:190) ← **no live caller in
  `src/`** (only `tests/unit/parallel-rollup-cache.test.ts` :16, :97–108). `lat.md/spatial-realism.md#Parallel
  determinism and caching` (:37) names both as live memoized rollups. Settlement instead uses
  `qDayRollup` (`spatial-nutrients-spray-health.ts#qDayRollup` :1203–1227) via
  `closeNightChunks` (:1482).
- **Why it matters:** the published acres-weighted rollup that docs present as the zone/field
  aggregation is not the one that reaches NAV; a reader treating `zoneMean`/`cachedFieldRollup` as
  authoritative would be misled. Per prompt §4, a published function with no caller is a defect.
- **Fix:** either route `closeNightChunks`/`gridQualityFactorFor` through `cachedFieldRollup` so the
  memoized acres-weighted rollup is live, or explicitly mark `fieldRollup`/`cachedFieldRollup` as
  test/advisory-only in `lat.md` and remove them from any public facet. Keep `zoneMean` either
  advisory-labelled in the tool response or wire it into settlement.

## F4 [Low] Zone index cache key omits geometry and field acres

- **Where:** `src/farmbench/engine/spatial/grid-tick.ts#closeNightChunks` :1351–1355
  (`zoneKey = zones.map(z => \`${z.id}:${z.acres}\`).join('|')`), used at :1354–1356.
- **Live-caller chain:** `applyGridTickToState` (:1714) → `closeNightChunks` →
  `zoneStripsForField` only on a cache miss (:1357). `ensureFieldGrid` reuses the same entry when
  `cellM` and cell count match (:760–767), so `zoneIndexCache` persists across ticks.
- **Why it matters:** a change to grid rows/cols/`cellM` or field acres with an unchanged zone
  signature would serve stale per-zone cell indices. Low because the grid geometry is frozen per
  run and field acres are normally fixed; the seam is nonetheless incomplete.
- **Fix:** include `entry.cellM`, `grid.rows`, `grid.cols`, `fieldAcres` and `weightTotal` in
  `zoneIndexCacheKey`.

## F5 [Low] Strip readout omits the acreage inputs and headland cell detail

- **Where:** `src/farmbench/tools/registry/grid.ts#liveGridSummary` :69–92 (`zoneMoistureMm`,
  `strips.zones`) and :127–130 (`headlandRows` only).
- **Live-caller chain:** `get_grid_status` → `liveGridSummary` (:217) → `zoneStripsForField` (:68).
- **Why it matters:** the agent sees row ranges and `coveredCells` but not each zone's `acres`,
  its share of the field, or which cells are headland. Verifying a 70/30 mapping or headland
  exclusion from one tool call is impossible; `headlandRows` is a count, not cell indices/acres.
- **Fix:** add `acres`, `share`, `weightTotal`, and per-zone `headlandCells`/`headlandAcres` to the
  `strips` block; echo the field acres used by `zoneStripsForField`.

## F6 [Low] Zero-row positive-acre zones weight the field mean at neutral quality

- **Where:** `src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayRollup` :1213–1225
  (empty cells → mean `1`, field mean weights by `zoneAcres`), fed strip cell lists by
  `grid-tick.ts#closeNightChunks` :1473–1482, published as `state.gridQuality` (:1733–1740).
- **Live-caller chain:** as F1 quality chain. `zoneMean`'s empty case
  (`layers.ts#zoneMean` :269) and `closeNightChunks` nutrient default (:1483–1487) are also neutral.
- **Why it matters:** a squeezed zone with zero rows still contributes `1 × zoneAcres` to the field
  mean, diluting it toward optimistic neutral; no agent-facing signal distinguishes "no cells"
  from "healthy". The prompt's suspected "silently drops from rollups" does **not** happen — the
  zone stays present and neutral — and the behaviour is explicitly documented, hence Low.
- **Fix:** weight the field mean by covered rows/cells (keeping acreage only for scoring), or emit
  a `zeroRowZones` notice in `liveGridSummary` and Night stats so the neutral value is explained.

---

## Verified working (source-only, not re-probed)

- `zoneStripsForField` apportions rows by acreage with largest-remainder rounding and tiles
  `[0, usableRows)` without drop/duplicate (`grid-tick.ts` :632–688).
- Tail rows are headland and excluded from every strip (`usableRows`, :650–656, :676–687);
  `liveGridSummary` publishes `strips.headlandRows` (`grid.ts` :127–130).
- A zero-row zone returns `[]` (`grid-tick.ts` :680–684) and is neutral in `zoneMean`
  (`layers.ts#zoneMean` :269) and `qDayRollup` (`:1213–1218`).
- Strips index `row * cols + col` (`grid-tick.ts` :1372, `layers.ts` :264) and strip writes are
  covered by `hashCells` through `gridLiveChecksum` (`grid-tick.ts` :295–319) and snapshots
  (`io.ts` :110, :183).
- Night close consumes strips through a live settlement chain into `state.gridQuality` and
  `gridQualityFactorFor` (`grid-tick.ts` :1714–1740, :1861–1863; `crop-completion.ts` :1429).
- `define_management_zones` lets the agent author uneven acreage through the public tool surface
  (`advanced-systems.ts` :2658–2763).

## Resolved since prior audit

The prior report in this folder (dated 2026-12-16) is treated as a historical lead only. Re-checking
current source:

- **Prior F5 — "Headland is not published": RESOLVED.** `src/farmbench/tools/registry/grid.ts#liveGridSummary`
  now publishes per-strip `coveredCells` (:89) and `strips.headlandRows = grid.rows - coveredRows`
  (:127–130). The current tool also receives `gridWorld`/`seed`/`rollupCache` from the dispatcher
  (`dispatcher.ts` :1546–1547), so `liveGrid` is populated in agent sessions after a tick.
- **Prior F1 — rows vs columns mismatch: NOT resolved.** Still present in current source; carried
  forward as F1 (High).
- **Prior F2 — incomplete zone index cache key: NOT resolved.** Still `id:acres`; carried forward
  as F4 (Low).
- **Prior F3 — "remainder rule differs": RECLASSIFIED, not a defect.** `lat.md/spatial-realism.md#Field
  zones` (:13) explicitly specifies largest-remainder rounding, and `zoneStripsForField`
  (`:661–675`) implements it. The prompt's "final zone takes leftover" wording is an expectation
  mismatch, not a code bug; no fix needed, only a tool-description clarification (stage 3).
- **Prior F4 — zero-row zones inflate field mean: RECLASSIFIED as documented/neutral (F6, Low).**
  The zone is not dropped and cannot crash; the field-mean dilution by configured acres remains as
  documented behaviour.
