# Stage 3 — Skills, certifications and training

**Stage verdict: Partially functional.** `workerSkillFactor` applies to parlour-sensitive settlement and `trainWorker` can reach 0.5; `vet_assistant`/`livestock_safety` exams exist, and no milker wage band exists.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | cert/train exposed |
| Reachable | PASS | cash+worker |
| Executed | PASS | exam charged |
| Effective | PASS | skill factor |
| Observable and recoverable | PASS | status read |
| Settled and durable | PASS | cost posted |
| Repeatable and economical | PASS | persist |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| Specialty assigned through `manage_workforce` to `workerSeams.specialty` | `tools/registry/workforce.ts:33; engine/workforce.ts:930` | source-verified |
| `trainWorker` +0.1 skill | `engine/labour-management.ts:514` | source-verified |
| `CERT_EXAM_IDS` include vet_assistant | `engine/workforce.ts:1104` | source-verified |
| No `milker` band in wage bands | `catalog/data/labour/labour.json` | source-verified |

## Full trace

- **Handler.** Exam costs 6000¢; pass raises skill. _[source-verified]_
- **Observation.** status reports skill and certAttempts. _[source-verified]_

## Consequence

No separate wage band — confirmed; pay flows from hired role band.
