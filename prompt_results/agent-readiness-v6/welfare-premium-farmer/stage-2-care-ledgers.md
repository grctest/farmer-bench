# Stage 2 - Care ledgers (husbandry tasks, rosters)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `husbandry_task` via `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries`; `manage_workforce {roster, run_round, gaps}` via `workforceToolEntries`. |
| Reachable | pass | Requires a herd; feed tasks now require a real lot (WP-01 resolved). |
| Executed | pass | `src/farmbench/engine/care.ts#recordCareTask` writes the ledger with the published hours/cost/health delta from `CARE_TASK_SPECS`. |
| Effective | pass | `#careStatus`/`#herdIsNeglected` and the livestock tick consume the ledger; vaccination efficacy is read from the cold chain (stage 5 of prompt 48).
| Observable / recoverable | pass | Task rejections name the missing lot or resource; a completed task label alone does not bypass welfare scoring. |
| Settled / durable | pass | Care costs post once (`careTaskClaimedThisTick` prevents a duplicate claim in the same phase); the ledger retains the 20 most recent records per herd. |
| Repeatable / economical | pass (technical) | Repeating care is supported and priced. |

## Trace

- Tools: `husbandry_task {task}`, `manage_workforce {action:'roster'|'run_round'|'gaps'}`.
- Registration: `animalCareToolEntries`, `workforceToolEntries`.
- Engine: `recordCareTask`, `careStatus`, `herdIsNeglected`, `careDutyCoverage`, `CARE_TASK_SPECS`.
- Night caller: care-age scoring and health penalties in the herd tick.
- Persisted state: `herd.care` (bounded 20).
- Observation/alert: care ages and neglect.
- Ledger/NAV: care costs, wages.
- Exact symbols as above.

## Notes

No defect found.
