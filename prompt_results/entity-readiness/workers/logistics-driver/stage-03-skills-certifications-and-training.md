# Stage 3 — Skills, certifications and training

**Stage verdict: Partially functional.** `attemptCertification` can grant a persisted `cdl` credential; callers cannot forge CDL status through hire args except via the exam path.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | certify exposed |
| Reachable | PASS | cash+worker |
| Executed | PASS | exam charged |
| Effective | PASS | skill gate |
| Observable and recoverable | PASS | status read |
| Settled and durable | PASS | cost posted |
| Repeatable and economical | PASS | persist |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `HAUL_MIN_SKILL=0.5`; `operatorQualifiedForOperation` haul branch | `engine/scheduler/index.ts:181,379-392` | source-verified |
| `CERT_EXAM_IDS` includes `cdl`; `attemptCertification` grants it | `engine/workforce.ts:1104,957` | source-verified |

## Full trace

- **Public tool + schema.** `manage_workforce` certify. _[source-verified]_
- **Handler.** Exam posts 6000¢, pass by skill, +0.1 skill. _[source-verified]_
- **Engine mutation.** `WorkerState.certifications` includes `cdl`. _[source-verified]_

## Consequence

CDL is earned and persisted; no caller-forge path found.
