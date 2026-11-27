# Stage 5: Rosters

## Verdict

**Partially functional.** Standing duties materialize into attendance completions at Night with seeded attendance and a real capacity claim; owner-only execution detail is source-verified.

## Public surface and trace

- **Public tool / action:** manage_workforce action=roster|run_round|gaps (M/A/E)
- **Exact schema / aliases:** duty id/task/intervalDays/assignees; action aliases.
- **Registration & availability predicate:** workforceToolEntries; registry/workforce.ts:103.
- **Handler:** setStandingDuty (workforce.ts:296), advanceStandingDuties (:635).
- **Engine mutation:** Writes/extends extendedSystems.standingDuties; completes or no-shows duties.
- **Scheduler / Night caller:** advanceDelegationNight (delegation.ts:379-383) via createLaborSystem (labor-system.ts:686, :775, :791).
- **Persisted state & invariants:** standingDuties.duties/completions; dutyHoursReservedForState (:877).
- **Observation / alert:** Overdue duty alerts; gaps tool.
- **Ledger / NAV settlement:** Absence/no-show affects reliability, not direct cash.

## Gate matrix

| Gate | Status / evidence |
| --- | --- |
| Exposed | One entry with roster actions (source-verified). |
| Reachable | Employed assignees (source-verified). |
| Executed | Night caller live (source-verified). |
| Effective | Duties materialize and claim capacity (source-verified). |
| Observable | gaps + alerts (source-verified). |
| Settled | No double completion by seeded rounding (source-verified). |
| Repeatable | No probe. |

## Evidence matrix

| Claim | Evidence class | Exact source symbol |
| --- | --- | --- |
| Roster reserves real crew hours in capacity | source-verified | workforce.ts:877-885; scheduler/capacity.ts:194 |
| advanceStandingDuties called from advanceDelegationNight | source-verified | delegation.ts:383 |
| Owner-only path executes delegation Night | source-verified | labor-system.ts:775, :791 |
| assertStandingDutiesState in invariants | source-verified | invariants-extra.ts:1426; invariants.ts:131 |

## Notes

No additional stage-specific notes.
