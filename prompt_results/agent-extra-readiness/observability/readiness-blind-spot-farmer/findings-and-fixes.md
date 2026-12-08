# Findings and fixes

Ranked by severity. Runtime not re-probed.

## Critical

None.

## High

None.

## Medium

### RD-01: herd readiness names one generic tool and one aggregated due day

- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/observe-views.ts#buildObservationContext` (`observe-views.ts:3161-3185`), `src/farmbench/engine/observe.ts#herdCareWithDueDay` (`observe.ts:2770-2819`), `CARE_DUE_INTERVAL_DAYS` (`observe.ts:2762-2768`).
- Why: `due` is a list of bare reasons; `enablingTool` is always `husbandry_task`; `dueDay` is the minimum over all reasons. An agent told `['feed','water','bedding']` cannot see which chore is due when, nor which `husbandry_task` task value to pass.
- Re-verified: `enablingTool` is still hard-wired to `validateRegisteredToolReference('husbandry_task')` (`observe-views.ts:2938,3184`); the aggregate is still `Math.min` over reasons (`observe.ts:2776-2819`); `CARE_DUE_INTERVAL_DAYS` still covers only feed/water/bedding/vet/inspection (`observe.ts:2762-2768`). (source-verified)
- Exact fix: replace `due: string[]` with `dueChores: { reason, task: CareTask, dueDay, dueYearIndex, enablingTool }[]`, deriving `task` from a reason-to-`CARE_TASKS` map (`pen_cleaning_due` -> `pen_cleaning`, `feed_reserve_empty` -> `feed`, `water_reserve_empty` -> `water`).
- Positive regression: a herd with feed due today and bedding due in five days shows two entries with distinct due days and task values.
- Negative regression: a herd with no reasons emits no `herdCare` row (unchanged filter).

### RD-02: `blockedCapabilities` and `alternatives` are never populated

- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/observe.ts` (`observe.ts:1241-1242`, `1366-1367`, `2446-2447`).
- Why: grep over `src/farmbench` finds only the declarations. A blocked capability therefore never surfaces a usable alternative; the water-outage path (`animal-care.ts:384-394`) knows the alternative (`manage_water_ops`) but readiness does not.
- Re-verified: grep still finds only the declarations (`observe.ts:1241-1242`, `1366-1367`, `2446-2447`) and no producer. (source-verified)
- Exact fix: populate in `observe-views.ts` readiness maps (and the owner block) from qualification/injury state and known handler fallbacks such as `manage_water_ops`.
- Positive regression: a herd in a water outage shows `blockedCapabilities:['water']`, `alternatives:['manage_water_ops']`.
- Negative regression: a healthy herd omits both fields.

### RD-03 (Medium, scope corrected): the readiness enabling tool is not phase-aware

- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/tools/registry/animal-care.ts#animalCareEntries` (`animal-care.ts:344-348`) vs `observe-views.ts:3184`.
- Why: `husbandry_task` declares `phase: 'M/A/E'` (morning/afternoon/evening; phase codes are owned by `registry-types.ts:134`), but readiness emits it during every phase, including night. At night the hint is a dead end (`TOOL_NOT_AVAILABLE`).
- Correction: the original cited `clock.ts:4` for the phase codes; the current authority is `PHASE_CODES` at `registry-types.ts:134`. Scope is wider than night: `M/A/E` also excludes the reflection phase (`'R'`), and `get_observation` is `phase: '*'`, so the hint can be a dead end in reflection too. (source-verified)
- Exact fix: gate the hint by the current phase (omit or mark `availableNextPhase: 'morning'` at night), or allow `husbandry_task` at night for read-only inspect tasks.
- Positive regression: at night the row reports the tool as unavailable with the next open phase; in the morning it reports `husbandry_task`.
- Negative regression: in-phase rows are unchanged.

## Low

### RD-04: unknown due reasons collapse to "due now"

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/observe.ts#herdCareWithDueDay` (`observe.ts:2787-2791`).
- Why: reasons such as `pen_cleaning_due`, `feed_reserve_empty`, `water_reserve_empty` are not in `CARE_DUE_INTERVAL_DAYS`, so they get `due = now`; this is safe but loses the real cadence and cannot distinguish urgent from routine.
- Re-verified: `careStatus` still emits `pen_cleaning_due`, `feed_reserve_empty`, `water_reserve_empty` (`care.ts:422-440`) and none has an interval entry (`observe.ts:2762-2768`); the unknown-reason branch is still `observe.ts:2787-2791`. (source-verified)
- Exact fix: add interval entries (or explicit `dueNow` flags) for every reason `careStatus` can return.
- Positive regression: `pen_cleaning_due` reports the feedlot's actual overdue days rather than a generic today.
- Negative regression: reasons with an interval are unchanged.

## New findings (enhancement pass)

### NEW-01: herd-care `dueDay`/`dueYearIndex` are zero-based, so the due day is one day early and can be day 0

- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/observe.ts#herdCareWithDueDay` (`observe.ts:2813-2819`), `src/farmbench/core/calendar.ts#absoluteRunDay` (`calendar.ts:12,94-102`), `HerdCareObservation.dueDay` (`observe.ts:1362-1363`).
- Why: `absoluteRunDay` returns a zero-based ordinal (`yearIndex * DAYS_PER_CROP_YEAR + day - 1`), but the inverse here is `dueYearIndex = Math.floor(due / DAYS_PER_CROP_YEAR)` and `dueDay = due - dueYearIndex * DAYS_PER_CROP_YEAR`, without the `+ 1` that one-based days require. Every other `dueDay` in the observation (work orders, deadlines, scheduled items) is one-based. Consequences: a chore due "now" on day 10 reports `dueDay: 9` (yesterday); a feed recorded on day 10 with a one-day interval reports day 10 (today) instead of day 11; at the crop-year boundary an ordinal of 365 reports `dueYearIndex: 1, dueDay: 0`, which is not a valid day (`absoluteRunDay` itself rejects day 0, `calendar.ts:98-100`).
- Exact fix: invert with `dueYearIndex = Math.floor(due / DAYS_PER_CROP_YEAR)` and `dueDay = due - dueYearIndex * DAYS_PER_CROP_YEAR + 1`, or add a shared `runDayToYearDay` inverse in `calendar.ts` and use it here and in the other manual conversions.
- Positive regression scenario: on year 1 day 1 a reason due now reports `dueYearIndex: 1, dueDay: 1`; a feed recorded on day 10 reports day 11.
- Negative regression scenario: reasons with known intervals still report their computed cadence day, shifted by exactly the same +1.

## Enhancement pass summary

| ID | Original | Disposition | Evidence |
| --- | --- | --- | --- |
| RD-01 | Medium | Confirmed | `observe-views.ts:2938,3184`; `observe.ts:2762-2819` |
| RD-02 | Medium | Confirmed | `observe.ts:1241-1242,1366-1367,2446-2447` (declarations only) |
| RD-03 | Medium | Corrected (scope: night + reflection; phase-code owner) | `animal-care.ts:344-348`; `registry-types.ts:134` |
| RD-04 | Low | Confirmed | `care.ts:422-440`; `observe.ts:2762-2791` |
| NEW-01 | - | New (Medium) | `observe.ts:2813-2819`; `calendar.ts:12,94-102` |

Counts: 3 confirmed, 1 corrected, 0 invalidated, 1 new. All evidence is source-verified; runtime not re-probed.
