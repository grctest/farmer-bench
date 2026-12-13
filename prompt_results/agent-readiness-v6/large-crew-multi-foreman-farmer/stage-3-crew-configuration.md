# Stage 3 - Crew configuration

Question: do roster/spend-limit/specialty/certify/gaps/run-round, training, autonomy policy, coaching/warning, performance read and PPE all have real effects with skill floors, seeded exams, spend authority, standing duties, safety coverage and observable gaps?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| Workforce actions | `manage_workforce` | roster/spend_limit/specialty/certify/gaps/run_round | `src/farmbench/tools/registry/workforce.ts` (`workforceToolEntries`) |
| Specialty | engine | `setWorkerSpecialty` (skill floor) | `src/farmbench/engine/workforce.ts:958-990` |
| Certification | engine | `attemptCertification` (seeded paid exam) | `src/farmbench/engine/workforce.ts` |
| Spend limit | engine | `setSpendLimit` (cap `MAX_SPEND_AUTHORITY_CENTS`) | `workforce.ts:850-870`, `:68` |
| Standing duty | engine | `setStandingDuty`, `advanceStandingDuties` | `workforce.ts`; `delegation.ts:430` (Night) |
| Skill factor | engine | `workerSkillFactor` | `workforce.ts` |
| Duty invariant | state | `assertStandingDutiesState` | `src/farmbench/engine/state/invariants-extra.ts:1616`; `state/invariants.ts:150` |
| Train | `train_worker` | labor registry | `src/farmbench/tools/registry/labor.ts` |
| Autonomy | `set_autonomy_policy` | `setAutonomyPolicy` | `src/farmbench/engine/worker-performance.ts:220-260` |
| Coach/warn | tools | `coachWorker`, `warnWorker` | `worker-performance.ts` (per `lat.md/machinery-labor.md`) |
| Performance read | `get_worker_performance` | `performanceScore`, `delegationQuality` | `worker-performance.ts:62-140`, `:375-400` |
| PPE | `buy_ppe` | `buyPPE` | `src/farmbench/engine/labour-compliance.ts` |

## What works

- Specialties enforce a minimum skill, certifications are earned through a seeded paid exam (never declared), and spend limits are bounded by `MAX_SPEND_AUTHORITY_CENTS`; the delegated spend check reads the same seam.
- Standing duties advance at Night inside the delegation pass, and their state is invariant-checked.
- Autonomy policy (`autoVerify`, `reviewThreshold`) is stored on the worker seam and consumed by both manual foreman review and the Night auto-verify path.
- Worker performance and delegation quality are separate published scores, and coaching/warning are bounded feedback actions that move them.

## What is broken or missing

- **PPE and safety coverage effects were verified only at their registration/helper level**; whether PPE changes injury outcomes in the Night pass was not traced.
- **`manage_workforce run_round` and `gaps`** were not traced field by field; gaps are described as observable but the exact payload was not opened.
- **Training cost/effect parity with the exam path** was not verified.
- **Autonomy policy can be set on the owner?** `setAutonomyPolicy` per lat is for an employed foreman; the tool's worker validation was not traced.

## Verdict for this stage

Partially functional: the core workforce levers are real and state-bound, with PPE/safety and the round/gaps reads untraced.

## Fixes

- Add a test matrix: each workforce action changes exactly one persisted seam field and (where paid) one ledger posting.
- Trace PPE from purchase to injury probability.

## Regression scenarios

- Positive: certifying a worker charges the exam fee once and records the earned credential; a specialty below the skill floor returns `SKILL_TOO_LOW`.
- Negative: a spend limit above the published authority cap returns `AUTHORITY_EXCEEDED`; standing duties survive the Night and the year boundary.
