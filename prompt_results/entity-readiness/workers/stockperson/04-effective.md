# Stage 4 - Effective

**Gate:** the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Duties budgeted | `capacityResourcesForState` reserve includes standing duties (`lat.md/machinery-labor.md`) | source-verified |
| Night muster exposure | `night_check`/`lambing_watch` in `TASK_KIND_SPECS` (`task-assignments.ts:57-65`) and `nightWorkExposure` (`labor.ts:122-130`) | source-verified |
| Duty statuses persisted | present/late/no_show (`workforce.ts:154`) | source-verified |

## Trace

- Tool: `manage_workforce roster`/`run_round`
- Handler: `setStandingDuty`, `runDutyRound`
- Night: `advanceStandingDuties`
- Symbols: `setStandingDuty`
- Class: source-verified

## Assessment

Pass.
