# Stage 2 — Care ledgers — welfare-premium farmer

**Stage verdict: Fully functional by source.**

Recorded persona parameters (not probed): fixed seed example `--seed 1`, ruleset `standard` (`realism_v1` differences noted separately), default opening scenario, 365-day horizon / 1,460 ticks.

Every row below is labelled **source-verified** or **committed-artifact**; runtime behavior is **not re-probed** in this audit.

## Evidence matrix

| Public tool / action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Scheduler / Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `husbandry_task` | task, herd, quantity | animalCareToolEntries | `recordCareTask` stamps feed/water/bedding/cleaning/vet/duties; `creditCareReserves` debits real inventory | care ages advance at Night | neglect and coverage observable | source-verified |
| `manage_workforce action=roster\|run_round\|gaps` | action, crew | workforceToolEntries | standing care and coverage derive from roster | Night duty pass | gaps named with enabling tools | source-verified |

## Complete trace

Duty coverage, intervals, neglect and recovery are live; a completed task label is checked against inventory-backed feed and state-derived operator skill rather than treated as proof of welfare. Duplicate charges are rejected. No blocker.
