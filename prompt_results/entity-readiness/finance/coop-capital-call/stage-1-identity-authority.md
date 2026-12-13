# Stage 1 - Identity and authority

Evidence class: source-verified unless labelled otherwise. Runtime: not re-probed.

## Engine authority

`scheduleEngineCoopCapitalCall` (`coop-system.ts`) runs from `lending-night.ts` each Night:
- no-op unless the farm holds a co-op with positive equity;
- only on `COOP_CAPITAL_CALL_ISSUE_DAY = 30`;
- guarded by `coop_call_scheduled:<year>` in `programsState.applications`;
- terms from `coopCapitalCallTerms` (the co-op, not the member, decides size and date);
- id `COOPCALL-ENGINE-<year>`.

## Manual scheduling

`schedule_coop_capital_call` (`registry/finance.ts`) is a second producer. It ignores and
echoes caller `callPct`/`call`/due-date arguments (after validating their shape), derives the
terms from `coopCapitalCallTerms`, refuses when an item for that due year already exists
(`CALL_ALREADY_SCHEDULED`), and writes `COOPCALL-ENGINE-<dueYearIndex>`.

Gap: it does not write `coop_call_scheduled:<year>`. If it schedules a call early, the call
is paid before day 30 of that year, and then the engine reaches day 30, the engine sees no
guard key and no id and issues the same year's call again (COOP-06).

## Identity

The id is year-derived and the Night guard makes the engine path once-per-year. A caller
cannot pick the id, amount or date. Scheduled-item ids are uniqueness-checked by
`state/invariants.ts#assertUniqueIds`.

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| Engine issues from persisted membership on day 30 | `#scheduleEngineCoopCapitalCall` | source-verified |
| Terms are co-op-derived | `#coopCapitalCallTerms` | source-verified |
| Tool is a second producer without the guard key | `schedule_coop_capital_call` handler | source-verified |

## Verdict

Partially functional: authority is state-derived, but two producers do not share one guard.
