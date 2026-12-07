# Findings and fixes - smoke and bees

Ranked by severity. Counts: **Critical 0, High 0, Medium 2, Low 3.**

---

## F40-1 - Smoke work-window does not gate apiary direct actions

- **Severity:** Medium
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/tools/livestock/registry-livestock-bees.ts:170`
  (`manageBeesCore`) and `src/farmbench/tools/livestock/registry-apiary-harvest.ts:62`
- **Why:** The smoke work-window gates field spray/harvest work orders
  (`src/farmbench/tools/registry/field-work.ts:184`, `src/farmbench/engine/scheduler/index.ts:612`),
  but the apiary chore and honey-harvest handlers never call `workWindowGate`. An agent can extract
  honey and handle colonies on a day the engine calls `SMOKE_RESTRICTED`, even though smoke is a
  documented work restriction and open handling in heavy smoke taints honey. The flag reaches
  forage and taint but not apiary labor.
- **Exact fix:** In `manageBeesCore` for state-changing apiary actions (at least `harvest`,
  `treat`, `feed`, `split`, `reposition`, `clean_storage`), call
  `workWindowGateForOrder(state, 'outdoor')` and refuse with the returned code
  (`SMOKE_RESTRICTED`), `enablingTool: 'manage_work_windows'` and the cached day, matching
  `field-work.ts`. Keep read-only actions ungated.
- **Positive regression:** on a day with `smokeIndex >= 55`, `manage_bees action=harvest` is
  refused with `SMOKE_RESTRICTED`; on a clean day it succeeds.
- **Negative regression:** `inspect`, `offers` and other read actions still work in smoke.

---

## F40-2 - `get_apiary_quality` forage index omits smoke while the observation includes it

- **Severity:** Medium
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/tools/registry/foundation.ts:781`
- **Why:** `apiaryQuality` builds `forageIndex` without `smokeIndex`, while the observation
  projection passes the cached smoke index (`src/farmbench/engine/observe-views.ts:2809`) and the
  apiary tick passes it too (`src/farmbench/engine/bees.ts:1206`). An agent asking the quality tool
  sees a higher forage number than the engine uses on a smoky day, which can misprice a contract or
  a harvest decision.
- **Exact fix:** Resolve `smokeIndex` from `state.extendedSystems?.workWindow?.today.smokeIndex`
  (with the wildfire event fallback) and pass it into the `forageIndex` call at
  `foundation.ts:781`; include `smokeIndex` in the payload.
- **Positive regression:** on a smoky day the quality tool's forage index equals the observation's.
- **Negative regression:** on a clean day both are unchanged.

---

## F40-3 - Stale prompt caveat: the quality tool now publishes `smokeTaintPct`

- **Severity:** Low
- **Evidence class:** source-verified (stale reference)
- **File / symbol:** `src/farmbench/tools/registry/foundation.ts:836`
- **Why:** The implementation notes say `get_apiary_quality` still omits `smokeTaintPct`. It now
  returns `smokeTaintPct` (`:836`).
- **Exact fix:** Update the notes and matching audit doc; no code change.
- **Positive regression:** the tool payload contains `smokeTaintPct`.
- **Negative regression:** no behavior changes.

---

## F40-4 - `smoke_damaged` is a shared grade label, not a honey smoke-taint provenance path

- **Severity:** Low
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/bin-entry.ts:374`,
  `src/farmbench/engine/infrastructure-assets.ts:2251`
- **Why:** The bin dust path writes `smoke_damaged` for grain, and the storage-explosion path reuses
  the same label for every lot in a structure. Honey taint is tracked only on colony state
  (`smokeTaintPct`), so an extracted honey lot carries the consequence in its grade but no
  `smoke_damaged`/taint provenance or chain-audit stage of its own.
- **Exact fix:** Add a honey-specific chain-audit stage or lot field (`smokeTaintPct` copied at
  harvest) and stop reusing `smoke_damaged` for non-grain explosion losses (or rename it to a
  generic `contaminated`).
- **Positive regression:** a harvested lot records its source taint and the audit row shows it.
- **Negative regression:** grain dust losses still grade `smoke_damaged` at 0.35.

---

## F40-5 - Observation/quality miss active wildfire smoke when the work-window seam is absent

- **Severity:** Low
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/bees.ts:1041` (tick fallback) versus
  `src/farmbench/engine/observe-views.ts:1753` and `foundation.ts:781`
- **Why:** The apiary tick falls back to `isEventActive(..., 'wildfire_smoke') ? 80 : 0` when there
  is no cached work window, but the observation and quality readouts read only the cached seam, so
  with the seam disabled an active smoke event affects bees yet is invisible to the agent.
- **Exact fix:** Share one `currentSmokeIndex(state, completedTick)` helper that prefers the cached
  work window and falls back to the active event, and use it in the tick, observation and quality
  paths.
- **Positive regression:** with no seam and an active smoke event, all three paths report 80.
- **Negative regression:** with a cached seam the cached value wins everywhere.
