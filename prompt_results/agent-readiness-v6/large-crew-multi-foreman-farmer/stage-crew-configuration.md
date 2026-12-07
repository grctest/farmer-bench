# Stage 3 — Crew configuration

Tools: `manage_workforce` (roster/spend_limit/specialty/certify/gaps/run_round), `train_worker`,
`set_autonomy_policy`, `coach_worker`, `warn_worker`, `get_worker_performance`, `buy_ppe`.

## Evidence matrix
| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `workforceToolEntries` (`tools/registry/workforce.ts:33`); PPE in `buyPPE` |
| Reachable | PASS | Employed-worker availability |
| Executed | PASS (source) | `setWorkerSpecialty` (`engine/workforce.ts:944`), `attemptCertification` (`:970`), `setSpendLimit` (`:835`), `setStandingDuty` (`:302`) |
| Effective | PASS | `workerSkillFactor` (`workforce.ts:1127`); `MAX_SPEND_AUTHORITY_CENTS = 10_000_000` (`:58`) |
| Observable | PASS | `get_worker_performance`, `manage_workforce gaps` |
| Settled/durable | PASS | `advanceStandingDuties` (`workforce.ts:644`); `assertStandingDutiesState` (`state/invariants-extra.ts:1501`) |
| Repeatable/economical | PARTIAL | Paid exams / spend authority effects not run-probed |

## Trace
- Tool/schema: roster, spend_limit, specialty, certify, gaps, run_round actions on `manage_workforce`.
- Registration/availability: `workforceToolEntries`.
- Handler/engine mutation: specialty, certification, spend limit, standing duty setters above.
- Scheduler/Night caller: `advanceStandingDuties` is called from `advanceDelegationNight` (`delegation.ts:424`).
- Persisted state/invariants: standing-duty invariant at `invariants-extra.ts:1501`.
- Observation/alert: roster gaps and performance reads.
- Ledger/NAV: training/exam and PPE costs post to the ledger via `buyPPE` (`engine/labour-compliance.ts:471`).
- Evidence class: source-verified.
