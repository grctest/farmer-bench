# Findings and fixes - smoke and bees

Ranked by severity. Counts: **Critical 0, High 0, Medium 2, Low 3.**

Enhanced counts (original -> enhanced): Medium 2 -> 3 (NEW-01 added), Low 3 -> 3; no finding invalidated. See the enhancement pass summary at the end.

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
- **Re-verified:** grep for `workWindowGate` in `src/farmbench/tools/livestock/registry-livestock-bees*.ts` and `registry-apiary-harvest.ts` still finds none; the only smoke read there is `state.extendedSystems?.workWindow?.today.smokeIndex` at `registry-livestock-bees-actions.ts:1586-1590` for the forage readout. The field-work gate still calls `assessWorkWindow(...)` at `src/farmbench/tools/registry/field-work.ts:184`. (source-verified)
- **Fix improvement:** pass the event options too - `workWindowGateForOrder(state, 'outdoor', true, { activeEvents: state.events, completedTick: state.clock.ticks })` - otherwise an active `wildfire_smoke` event that started after the Night cache is still missed, exactly as in the sibling work-window report's F18-2. Also decide explicitly whether `harvest` (honey extraction) should use the outdoor verdict or the harvest verdict; the proposal gates it as outdoor.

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
- **Re-verified:** `src/farmbench/tools/registry/foundation.ts:781-788` still calls `forageIndex` without `smokeIndex` even though the function accepts it (`src/farmbench/engine/apiary-quality.ts:398-407`); the observation passes `weatherView.smokeIndex` (`src/farmbench/engine/observe-views.ts:2803-2813`), the tick passes `smokeIndex` (`src/farmbench/engine/bees.ts:1200-1208`), and the standalone forage readout resolves it (`registry-livestock-bees-actions.ts:1586-1595`). (source-verified)
- **Fix improvement:** use the same resolution order as the tick (cached work-window index, then active `wildfire_smoke` event fallback) rather than the cached seam alone, and publish the resolved `smokeIndex` in the payload so the agent can see which smoke value drove the index.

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
- **Re-verified:** `src/farmbench/tools/registry/foundation.ts:836` still returns `smokeTaintPct: entry.smokeTaintPct ?? null`. (source-verified) The stale caveat lives in the prompt file, which this pass may not edit; the finding stands as report/prompt drift only.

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
- **Re-verified:** `src/farmbench/engine/bin-entry.ts:374` still writes `grade: 'smoke_damaged'` for the bin dust hazard, `src/farmbench/engine/infrastructure-assets.ts:2251` still reuses the label for storage explosions, and `src/farmbench/engine/grade-discounts.ts:43` still prices it at 0.35. Harvest reads colony taint into the grade (`registry-apiary-harvest.ts:257-264`) but ignores caller `smokeTaintPct` (`:237-247`) and stores no taint field on the lot. (source-verified)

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
- **Re-verified:** the tick fallback is `state.extendedSystems?.workWindow?.today.smokeIndex ?? (isEventActive(...'wildfire_smoke') ? 80 : 0)` (`src/farmbench/engine/bees.ts:1041-1045`); the observation reads `state.extendedSystems.workWindow.today.smokeIndex` only (`src/farmbench/engine/observe-views.ts:1749-1756`, `:2809-2811`); the quality tool passes no smoke index at all (`foundation.ts:781-788`). (source-verified)

## New findings (enhancement pass)

### NEW-01 [Medium] - Smoke taint and its health debit accrue per tick (4x/day), not per day

- **Evidence class:** source-verified.
- **File / symbol:** `src/farmbench/engine/bees-winter-storage.ts:90-106` called from `src/farmbench/engine/bees.ts:1392` inside the apiary TickSystem (`bees.ts:971-981`), which runs once per phase tick.
- **Why:** `smokeHoneyTaintRisk(smokeIndex, 1)` is documented as a per-day accumulation ("over consecutive smoky days", `src/farmbench/engine/apiary-quality.ts:77-90`), but the apiary system runs in all four phases (`src/farmbench/engine/clock.ts:4`), so a smoky day applies the daily risk four times (and the health debit `(smokeIndex - onset) * 0.01` four times). At index 80 this is ~8.9 taint points per day instead of ~2.2, so honey drops from A to C after one smoky day rather than several, and the calibrated taint thresholds are effectively 4x tighter than designed.
- **Fix:** Pass the number of days actually elapsed: apply the taint risk once per day (e.g. only in the `night` phase, or pass `1 / PHASES_PER_DAY`), and scale the health debit the same way. Regression: positive - a single smoky day at index 80 raises taint by ~2.2 and health by ~0.25; negative - four ticks of the same day total the same as one daily application, and a clean day changes nothing.

## Enhancement pass summary

- F40-1 - **Confirmed** (Medium).
- F40-2 - **Confirmed** (Medium); fix improved with the event fallback and smoke-index publication.
- F40-3 - **Confirmed** (Low); prompt drift cannot be edited in this pass.
- F40-4 - **Confirmed** (Low).
- F40-5 - **Confirmed** (Low).
- NEW-01 - **New** (Medium).
- Invalidated/superseded: none. Needs-runtime: realised smoke-day P&L for seed 42 (runtime not re-probed).

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| F40-1 | Medium | OPEN | No `workWindowGate` in the apiary tool files (grep); `field-work.ts:184` gates field work only. No register fix. |
| F40-2 | Medium | OPEN | `foundation.ts:810-817` still calls `forageIndex` without `smokeIndex`, while `observe-views.ts:2809` passes it. No register fix. |
| F40-3 | Low | DEFERRED | Stale caveat at `prompts/environmental-prompts/40-smoke-and-bees-farmer.md:57`; `smokeTaintPct` is now published at `foundation.ts:865`. Prerequisite is the prompt/audit-notes update, outside this pass's editable scope. |
| F40-4 | Low | OPEN | `bin-entry.ts:374` and `infrastructure-assets.ts:2251` still share `smoke_damaged`; honey lots carry no taint provenance. No register fix. |
| F40-5 | Low | OPEN | `bees.ts:1041-1045` falls back to the `wildfire_smoke` event, but `observe-views.ts:1749-1756` reads the cached seam only. No register fix. |
| NEW-01 | Medium | OPEN | `bees-winter-storage.ts:90-106` accrues taint and health debit per call; the apiary system runs on every phase tick (`tick.ts:87-108`, `clock.ts:4`). No register fix. |
<!-- closure-pass:end -->
