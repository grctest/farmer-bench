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
- Exact fix: replace `due: string[]` with `dueChores: { reason, task: CareTask, dueDay, dueYearIndex, enablingTool }[]`, deriving `task` from a reason-to-`CARE_TASKS` map (`pen_cleaning_due` -> `pen_cleaning`, `feed_reserve_empty` -> `feed`, `water_reserve_empty` -> `water`).
- Positive regression: a herd with feed due today and bedding due in five days shows two entries with distinct due days and task values.
- Negative regression: a herd with no reasons emits no `herdCare` row (unchanged filter).

### RD-02: `blockedCapabilities` and `alternatives` are never populated

- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/observe.ts` (`observe.ts:1241-1242`, `1366-1367`, `2446-2447`).
- Why: grep over `src/farmbench` finds only the declarations. A blocked capability therefore never surfaces a usable alternative; the water-outage path (`animal-care.ts:384-394`) knows the alternative (`manage_water_ops`) but readiness does not.
- Exact fix: populate in `observe-views.ts` readiness maps (and the owner block) from qualification/injury state and known handler fallbacks such as `manage_water_ops`.
- Positive regression: a herd in a water outage shows `blockedCapabilities:['water']`, `alternatives:['manage_water_ops']`.
- Negative regression: a healthy herd omits both fields.

### RD-03: the readiness enabling tool is not phase-aware

- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/tools/registry/animal-care.ts#animalCareEntries` (`animal-care.ts:344-348`) vs `observe-views.ts:3184`.
- Why: `husbandry_task` declares `phase: 'M/A/E'` (morning/afternoon/evening; `clock.ts:4`), but readiness emits it during every phase, including night. At night the hint is a dead end (`TOOL_NOT_AVAILABLE`).
- Exact fix: gate the hint by the current phase (omit or mark `availableNextPhase: 'morning'` at night), or allow `husbandry_task` at night for read-only inspect tasks.
- Positive regression: at night the row reports the tool as unavailable with the next open phase; in the morning it reports `husbandry_task`.
- Negative regression: in-phase rows are unchanged.

## Low

### RD-04: unknown due reasons collapse to "due now"

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/observe.ts#herdCareWithDueDay` (`observe.ts:2787-2791`).
- Why: reasons such as `pen_cleaning_due`, `feed_reserve_empty`, `water_reserve_empty` are not in `CARE_DUE_INTERVAL_DAYS`, so they get `due = now`; this is safe but loses the real cadence and cannot distinguish urgent from routine.
- Exact fix: add interval entries (or explicit `dueNow` flags) for every reason `careStatus` can return.
- Positive regression: `pen_cleaning_due` reports the feedlot's actual overdue days rather than a generic today.
- Negative regression: reasons with an interval are unchanged.
