# Findings and fixes — 11 cell kernel close

Fixed setup: seed 42, standard diversified farm, 365 days; runtime not re-probed. Each finding
cites a file/symbol pair and its live-caller chain.

## Critical

None.

## High

None.

## Medium

### F11-01 Closed per-zone means are transient in `get_grid_status`
- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/spatial/grid-tick.ts#lastGridTickStats` (`:274-279`,
  overwritten at `:1273`), `src/farmbench/tools/registry/grid.ts#liveGridSummary`
  (`:95, 115-120`)
- **Why:** `qDayByZone` and `fieldQDay` shown by the tool come from the module-global
  `lastStats`. Every `applyGridTickToState` call replaces it. After the Morning tick the values
  become `{}` / `1` (`grid-tick.ts:1263`), so the agent can only see the Night close during the
  first phase after Night. The durable truth lives in `state.gridQuality`, which the tool does
  not read for this display.
- **Re-verified:** `grid-tick.ts:274-279` (`lastStats`), `:1263-1265` (M/A/E stats `{}`/1),
  `:1273` (overwrite), `:1147-1153` (durable `gridQuality` write); `tools/registry/grid.ts:95,
  115-120` reads only `lastGridTickStats()` (source-verified). Fix is valid as written.
- **Exact fix:** read `state.gridQuality.fields[field.id]` in `liveGridSummary` for
  `qDayByZone`/`fieldQDay` (falling back to stats), and/or keep per-world last-Night stats on
  `GridWorld` instead of a module global.
- **Positive regression scenario:** after a Night close, read `get_grid_status` in Afternoon and
  still see the closed per-zone means.
- **Negative regression scenario:** a field with no `gridQuality` shows `null`/`{}` as today.

## Low

### F11-02 `lastGridTickStats` is process-global, not world-scoped
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `grid-tick.ts:274-279`
- **Why:** The raster store is world-scoped (`GridWorld`, `:289-300`) but the stats are a single
  module `let`, so concurrent runs in one process share/overwrite each other's diagnostics.
- **Re-verified:** `grid-tick.ts:273-279` vs `GridWorld` `:289-300`; `lastStats` is assigned at
  `:1273` with no world parameter (source-verified). Fix is valid as written.
- **Exact fix:** move `lastStats` onto `GridWorld`.
- **Positive regression scenario:** two interleaved worlds each report their own stats.
- **Negative regression scenario:** single-run output unchanged.

### F11-03 `qDayForCell` is exported but has no caller, and uses `1/6` weights
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayForCell`
  (`:1164-1190`)
- **Why:** No live caller (settlement uses `closeDayCell`). Its equal weights differ from
  `DEFAULT_SENSITIVITIES`, so wiring it later would silently change quality.
- **Re-verified:** the only occurrence of `qDayForCell` in `src/farmbench` is its definition
  (`spatial-nutrients-spray-health.ts:1164`); defaults are `1 / keys.length` at `:1176`
  (source-verified). Fix is valid as written; prefer `@intentional-unwired` documentation to
  deletion so the diagnostic stays available.
- **Exact fix:** delete or `@intentional-unwired`-document it; if kept, default to
  `DEFAULT_SENSITIVITIES`.
- **Positive regression scenario:** if wired, it matches `closeDayCell` on the same inputs.
- **Negative regression scenario:** live close unaffected.

### F11-04 `closeDayCell` does not validate that sensitivities sum to 1
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `kernels.ts#closeDayCell` (`:271-303`) vs `qDayForCell` (`:1176-1180`)
- **Why:** The default record sums to 1, but a caller-supplied map is silently accepted.
- **Re-verified:** `kernels.ts:271-303` has no sum check although its own doc comment
  (`:264-269`) says sensitivities must sum to 1; `qDayForCell` does check
  (`spatial-nutrients-spray-health.ts:1176-1180`) (source-verified). Fix is valid as written;
  the only live caller passes `DEFAULT_SENSITIVITIES` (`grid-tick.ts:969-973`), so the
  validation cannot regress the live close.
- **Exact fix:** assert `|Σs − 1| ≤ 1e-6` and throw, mirroring `qDayForCell`.
- **Positive regression scenario:** a bad map throws instead of mis-scaling.
- **Negative regression scenario:** the default map is unchanged.

### F11-05 Zone means mix freshly closed cells with stale clean-chunk `qDay`
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `grid-tick.ts#closeNightChunks` (`:956-1001`)
- **Why:** Only dirty chunks are closed, but `qDayRollup` averages every zone cell, so cells in
  clean chunks contribute yesterday's `qDay`. Interaction with F11-01 can make a zone mean lag.
- **Re-verified:** dirty-chunk loop and close `grid-tick.ts:956-986`; rollup over every zone cell
  `:987-996` (`cellsByZone[zone.id] = cells.map(cellIndex => entry.field.qDay[cellIndex] ?? 0)`)
  (source-verified).
- **Exact fix:** document that `qDay` is last-closed-per-cell, or recompute touched zones from
  closed cells only.
- **Improved fix:** prefer the documentation half. Recomputing touched zones from closed cells
  only would silently change the denominator and bias zone means toward whichever chunks
  happened to be dirty that day; the current per-cell last-closed mean is the correct estimate
  when clean cells genuinely carry no new data. If a recompute is wanted, keep the full-zone
  denominator and report both `byZoneLastClosed` and `byZoneTodayDirty` explicitly.
  Regression: a zone with half its chunks dirty must not jump when only the denominator changes.
- **Positive regression scenario:** an untouched zone keeps its prior mean.
- **Negative regression scenario:** a fully dirty field is unaffected.

## New findings (enhancement pass)

### NEW-01 `lastNightClosed` is lost on a fresh-process resume
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/spatial/grid-tick.ts#GridTickSnapshot` (`:1359-1365`,
  no `lastNightClosed` member), `#restoreFieldGrid` (`:1427`, reuses only an existing in-memory
  entry), `#applyGridTickToState` (`:1142-1145`, sets it at Night), read at
  `src/farmbench/tools/registry/grid.ts:103`.
- **Why:** the marker lives only on the in-memory `GridFieldEntry`. `snapshotFieldGrid` omits it
  and `restoreFieldGrid` falls back to `existing?.lastNightClosed ?? null`, so resuming a run in
  a new process makes `get_grid_status` report `lastNightClosed: null` until the next Night even
  though the persisted dirty bits and rasters are current. It does not re-close a day (dirty bits
  prevent that), but the agent loses the "last closed day" orientation fact the prompt requires.
- **Fix:** add `lastNightClosed` to `GridTickSnapshot` (default `null` for old records) and
  restore it; keep the existing-entry value as the fallback.
- **Positive regression scenario:** snapshot after a Night close, restore into a fresh world,
  and `get_grid_status` still reports the same `{yearIndex, day}`.
- **Negative regression scenario:** an old snapshot without the member restores with `null` and
  the next Night close sets it normally.

## Enhancement pass summary

| ID | Disposition | Note |
|---|---|---|
| F11-01 | Confirmed | Transient stats display; durable `gridQuality` exists but is unread. |
| F11-02 | Confirmed | Module-global stats vs world-scoped store. |
| F11-03 | Confirmed | `qDayForCell` has no caller; 1/6 defaults. |
| F11-04 | Confirmed | `closeDayCell` has no sensitivity-sum validation. |
| F11-05 | Confirmed | Fix improved: document rather than recompute with a changed denominator. |
| NEW-01 | New | `lastNightClosed` not persisted across a fresh-process resume. |

Counts: 5 confirmed, 0 corrected, 0 invalidated, 1 new. Every claim is source-verified; the
zero-GDD numerical equivalence remains runtime-not-re-probed.
