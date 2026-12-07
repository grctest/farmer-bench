# Stage 2 - Care ledgers

Record feed, water, bedding, cleaning, vaccination, deworming, foot trim, shearing, inspection, vet
and disposal duties; use workforce roster/run_round/gaps for standing care.

## Evidence matrix

| Gate | Result | Evidence |
|------|--------|----------|
| Exposed | Pass | `husbandry_task` and `manage_workforce` (`src/farmbench/tools/registry/animal-care.ts`, `src/farmbench/tools/registry/workforce.ts`); `CARE_TASKS` (`src/farmbench/engine/care.ts:22-39`). |
| Reachable | Pass | Livestock + crew hours; `bindChoreCrew` for wage-bearing tasks (`animal-care.ts:527-531`). |
| Executed | Pass | `recordCareTask` persists claims; `creditCareReserves` backs feed/water (`animal-care.ts:579-591`). |
| Effective | Pass | `careStatus` derives staleness/neglect from the ledger (`care.ts:402-453`); welfare consumes it (`livestock-welfare.ts:169-176`); vaccination cold chain gates immunity (`animal-care.ts:596-624`). |
| Observable | Pass | Care ages, `neglected`, `healthPenaltyPerDay`, `reasons` (`care.ts:441-452`); duty coverage map (`care.ts:761`). |
| Settled | Pass | Balanced wages/supplies; `creditCareReserves` posts inventory-backed entries. |
| Repeatable | Pass | `careTaskClaimedThisTick` blocks same-tick repeats (`care.ts:480-492`); day guard caps recovery (`care.ts:494-499`). |

## Trace

- Tool/schema: `husbandry_task task=...`, `manage_workforce roster|run_round|gaps`.
- Handler: `animalCareToolEntries` -> `recordCareTask`, `creditCareReserves`.
- Engine mutation: `herd.care.recentTasks`, reserves.
- Scheduler/Night caller: `careStatus` in `herdWelfare` and the tick.
- Persisted state/invariants: care ledger bounded.
- Observation/alert: care-overdue issues in welfare report.
- Ledger/NAV: wages via `wageAccount`; supplies via `payCost`.
- Source symbols: `recordCareTask` `src/farmbench/engine/care.ts`, `careStatus`
  `src/farmbench/engine/care.ts:402`, `careDutyCoverage` `src/farmbench/engine/care.ts:761`.
- Evidence class: source-verified.

## Notes

WP-01 is resolved: care feed is inventory-backed and posts a balanced entry via `creditCareReserves`,
and a repeated feed without a real lot is rejected (`animal-care.ts:541-561`). A completed task label
is not treated as proof of welfare - the welfare score reads derived staleness, not the label.
