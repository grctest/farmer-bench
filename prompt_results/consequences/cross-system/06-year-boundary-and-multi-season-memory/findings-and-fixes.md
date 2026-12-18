# Findings and fixes - year boundary and multi-season memory

Severity is a judgement of consequence reach, not a runtime measurement. Every finding below is **source-verified** unless marked otherwise. No finding is runtime-probed (no probe was authorized).

## Resolved since prior audit

The prior audit in this folder reported three findings. Each was re-checked against current source rather than trusted:

| Prior finding | Status | Current evidence |
|---|---|---|
| F-06-02 - missed waste collection not read after year rollover | **Resolved** | `src/farmbench/engine/waste-system.ts#advanceWasteNightTick` now computes the due date on absolute ordinals through `#wasteDayOrdinal` and `#collectionMissed`, and stamps the idempotency marker `waste_collection_missed:<dueOrdinal>` so each missed due date posts exactly one `COLLECTION_MISSED` notice. The same helpers are read by `src/farmbench/engine/automation.ts` (line 467) and `src/farmbench/tools/registry/operations.ts` (line 180). |
| F-06-01 - deep-compaction persistence disclosed but never applied | **Still open** | Unchanged: `#deepCompactionCarryover` has no state-writing caller and `scoring.ts` line 609 prices the raw field. Restated below with current symbols. |
| F-06-03 - health episode not re-bound on herd replacement | **Still open (narrowed)** | `src/farmbench/engine/livestock-movements.ts#migrateHerdHealthStamps` now migrates `disease`, `quarantineUntilDay`, outstanding treatments, `evasionMarker` and `materialVectorEpisodeIds` to the replacement herd (lines 740-785), but `HealthEpisodeState` rows are still keyed by exact herd id and still have no end writer. Restated below. |

Adjacent `prompt_results/` audits (other consequence folders, crops/animals/equipment) remain **historical** only; they were not treated as current truth.

---

## F-06-04 - Critical - observation throws from day 360 because the seven-day forage forecast does not wrap the year

- **Evidence class**: source-verified (static trace; not runtime-probed).
- **Where**: `src/farmbench/engine/observe.ts#v6ObservationViews`, lines 568-570:
  `const forageForecast = [0, 1, 2, 3, 4, 5, 6].map((offset) => dailyWeather(seed ?? 'farmbench', clock.day + offset));`
  `src/farmbench/engine/weather.ts#dailyWeather`, lines 419-426, throws `RangeError('day must be between 1 and 365')` for `day > DAYS_PER_CROP_YEAR`.
- **Caller chain**: `get_observation` (`src/farmbench/tools/registry/observe.ts#observeToolEntries`, line 338) -> `src/farmbench/engine/observe.ts#buildObservation` (line 4020) -> `v6ObservationViews`; also `src/farmbench/engine/observe.ts#buildBriefing` (line 4715) and `src/farmbench/runner/play.ts#playBriefing` (line 176).
- **Persisted before/after**: no state change - the read throws. At `clock.day` 359 the forecast spans days 359-365; at day 360 the offset-6 call is day 366 and throws. The window is days 360-365 of every crop year, i.e. exactly the year-end close.
- **Ledger/NAV effect**: none directly; indirectly, the agent loses its observation for the last six days, and an uncaught caller aborts its round/attempt before terminal settlement can be reached.
- **Exact fix**: wrap the day into the 1..365 calendar, e.g. `dailyWeather(seed ?? 'farmbench', ((clock.day + offset - 1) % DAYS_PER_CROP_YEAR) + 1)`, importing `DAYS_PER_CROP_YEAR` from `src/farmbench/core/calendar.ts` (already the weather module's authority). Optionally also pass `clock.yearIndex` where a regime-aware read is wanted via `weatherForStateRead`.
- **Positive regression**: at clock year 0 day 365 (and year 1 day 360), `get_observation` returns `code: OK`, the forage cut window is finite, and `forageForecast` covers days 365,1,2,3,4,5,6 in order.
- **Negative regression**: at day 359 the returned observation is byte-identical to the pre-fix value for offsets 0 only (day 359..365); no other view changes, and no new RNG draw is introduced.

---

## F-06-03 - High - material-vector health episode is never re-keyed on herd replacement and never ends

- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/livestock-movements.ts#appendMaterialVectorEpisode` (writer, lines 607-639), `#activeMaterialVectorEpisode` (reader, lines 704-727, exact `episode.herdId !== herdId` filter), `#migrateHerdHealthStamps` (lines 740-785, migrates herd fields but not `state.healthEpisodes`), `#MATERIAL_VECTOR_MARKER_FRESH_DAYS` (14, line 730); `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` (episode block 557-571, marker block 572-592); `src/farmbench/tools/livestock/registry-livestock-sales.ts#migrateRetiredHerdStamps` (1736-1808) called from `#buyLivestock` (2264-2286).
- **Caller chain**: `buy_livestock` / feed with contaminated material -> `transferMaterialVectorExposure` -> `appendMaterialVectorEpisode`; later `sell_livestock` (`registry-livestock-sales.ts` line 419/1392) or processor delivery (`registry-livestock-depth.ts` line 285/528) -> `livestockSaleGate` -> `activeMaterialVectorEpisode`.
- **Persisted before/after**: before replacement, `healthEpisodes` holds `{id, herdId: H-001, startedYearIndex, startedDay, materialLotId}` and the sale gate refuses. After `buy_livestock` creates/replaces with `H-002`, the herd keeps `materialVectorEpisodeIds` (marker) but the episode still says `H-001`. For 14 days the marker blocks; afterwards the gate finds no episode for `H-002` and allows sale. No code writes `endedYearIndex`/`endedDay`, so `H-001`'s episode blocks forever if the id is kept.
- **Ledger/NAV effect**: a sale that should be refused can settle head and cash; conversely a legitimate herd is permanently unsellable. No ledger entry is made by the episode itself.
- **Exact fix**: (1) in `migrateHerdHealthStamps` (or a new `migrateOpenHealthEpisodes` called from `migrateRetiredHerdStamps`), re-key every open episode whose `herdId` is the retired id to the replacement id, preserving `startedYearIndex`/`startedDay`/`materialLotId`; (2) add the missing clearance writer - a paid vet/treatment action that sets `endedYearIndex`/`endedDay` on the episode (and clears the matching herd markers) so the block is recoverable rather than permanent.
- **Positive regression**: confirm an episode on `H-001`, replace the herd with `H-002`, advance 20 days -> `sell_livestock` still returns `QUARANTINE_BLOCK` mentioning the episode id and lot; then pay the clearance action -> sale is allowed exactly once and the episode records an end date.
- **Negative regression**: a herd with no episode, or a replacement after the episode has ended, sells without a quarantine block, and no duplicate episode row is created by a repeated migration.

---

## F-06-01 - High - disclosed deep-compaction carry is never applied to the persisted field or to NAV

- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/soil-grading.ts#DEEP_COMPACTION_ANNUAL_PERSISTENCE` (0.9, line 143) and `#deepCompactionCarryover` (150-207); only caller `src/farmbench/engine/observe-alerts.ts#deepCompactionCarryoverAlerts` (2790-2824); NAV reader `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` (line 609: `1 - bounded(field.deepCompaction, 0, 1, 0) * 0.08`).
- **Caller chain**: `get_observation`/`get_soil_report` -> observation alerts; the tillage completion path (`src/farmbench/engine/crop-operations.ts`, lines 1940-1981 and 2025) is the only writer of `FieldState.deepCompaction`.
- **Persisted before/after**: `field.deepCompaction = 0.5` at year 0 day 365; at year 1 day 1 it is still 0.5 (no boundary writer). The alert, computed at any day with `toYearIndex = clock.yearIndex + 1`, says it carries at 0.45.
- **Ledger/NAV effect**: the soil NAV sub-bucket keeps the 8% drag of 0.5 (i.e. `1 - 0.04`) while the agent is told the carried factor is 0.45 (`1 - 0.036`). Over multiple years the persisted value never decays while the disclosure claims 10%/year, so NAV is permanently conservative and the disclosure is wrong.
- **Exact fix**: either add a once-per-crop-year boundary writer that applies `deepCompactionCarryover` to `FieldState.deepCompaction` and stamps `deepCompactionCarriedYearIndex` (idempotent on the stamp) before NAV is read, or relabel the alert as advisory (`basis: 'advisory-projection'`, `settlementInput: false`) and drop the claimed carry from its message. The first option preserves the documented design; the second is the minimal honest fix.
- **Positive regression**: set `deepCompaction` 0.5, cross one crop year -> persisted 0.45 exactly once, the alert and NAV both report 0.45, and a second crossing gives 0.405 (not 0.45 again).
- **Negative regression**: no crossing, or two Night passes on the same boundary day, leaves the value at 0.5 (no early or double application); a deep rip in the same year still lowers the value and the alert shows the same number NAV uses.

---

## F-06-05 - Medium - honey storage age silently resets at every crop-year boundary

- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/apiary-quality.ts#advanceHoneyStorage` (line 373: `const days = input.day === 1 ? 1 : Math.min(365, input.storageDays + 1);`), called each Night from `src/farmbench/engine/bees-winter-storage.ts` (lines 108-118); consumed by `apiaryStorageQuality` in `src/farmbench/engine/observe-alerts.ts` (apiary taint alert, lines 2740-2761) and `src/farmbench/tools/livestock/registry-livestock-bees-storage.ts#manageBeesStorage` (lines 39-54).
- **Caller chain**: apiary Night tick -> `advanceHiveStorage` (bees-winter-storage) -> `advanceHoneyStorage`; agent reads -> `manage_bees` storage action / observation taint alert.
- **Persisted before/after**: colony `storageDays` = 300 at year 0 day 365; at year 1 day 1 the Night pass writes 1 (not 301/365). `storageTempC`/`storageHumidityPct` running averages are re-seeded with weight 1, so the persisted climate history is also discarded.
- **Ledger/NAV effect**: `apiaryStorageQuality` loss/price multiplier and the `honeyGrade` NAV bucket read the refreshed age, so a stale honey lot is priced as fresh every year; storage cost may still be charged.
- **Exact fix**: persist the storage start as an absolute ordinal (or the existing `storedYearIndex`/`storedDay` pattern) and derive `days` from the clock ordinal, clamped at 365; reset only when the honey stock is actually renewed (new harvest replaces the lot), not when `day === 1`.
- **Positive regression**: store honey at year 0 day 300, advance to year 1 day 10 -> `days` is 75 (not 10), the taint alert shows the correspondingly lower grade, and storage cost matches.
- **Negative regression**: a fresh harvest at year 1 day 1 still reports `days` 1, and two Night passes on the same day cannot increment twice.

---

## F-06-06 - Medium - prior-year notices are dated into the current crop year

- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/observe-views.ts` notice projection (lines 5184-5197): `yearIndex: notice.yearIndex ?? state.clock.yearIndex` but `date: resolveDate(state.clock.yearIndex, notice.day, notice.phase)`; `src/farmbench/engine/observe-alerts.ts#resolveDate` (lines 317-338).
- **Caller chain**: `get_observation` -> `buildObservation` -> the notice slice in `observe-views`.
- **Persisted before/after**: no state change; `state.notices` keeps the true `NoticeState.yearIndex` (`src/farmbench/engine/state/record-state.ts`, lines 33-45). The projection contradicts itself: `yearIndex` says 0 while `date.yearIndex`/`date.iso` are computed for year 1.
- **Ledger/NAV effect**: none; observation-only. It can mislead an agent into treating an old notice as a current-year event or deadline.
- **Exact fix**: `date: resolveDate(notice.yearIndex ?? state.clock.yearIndex, notice.day, notice.phase)`.
- **Positive regression**: a notice stamped year 0 day 300 viewed at year 1 day 5 reports `yearIndex: 0` and `date.iso` in year 0 (not year 1), and matches the notice's own `day`/`phase`.
- **Negative regression**: a same-year notice produces byte-identical output to today.

---

## Summary

| Id | Severity | Surface | Status |
|---|---|---|---|
| F-06-04 | Critical | observation at day 360-365 | open |
| F-06-03 | High | herd episode identity/clearance | open (narrowed) |
| F-06-01 | High | deep-compaction carry vs NAV | open |
| F-06-05 | Medium | honey storage age | open |
| F-06-06 | Medium | prior-year notice date | open |
| F-06-02 | - | waste missed collection | resolved |
