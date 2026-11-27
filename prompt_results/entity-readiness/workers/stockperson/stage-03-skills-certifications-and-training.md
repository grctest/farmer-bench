# Stage 3 — Skills, certifications and training

**Stage verdict: Partially functional.** `workerSkillFactor`, `trainWorker` and `vet_assistant` exams are live; no separate stockperson wage band exists.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | cert/train exposed |
| Reachable | PASS | cash+worker |
| Executed | PASS | exam charged |
| Effective | PASS | skill factor |
| Observable and recoverable | PASS | status |
| Settled and durable | PASS | cost posted |
| Repeatable and economical | PASS | persist |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `CERT_EXAM_IDS` include vet_assistant | `engine/workforce.ts:1104` | source-verified |
| `trainWorker` +0.1 | `engine/labour-management.ts:514` | source-verified |
| No stockperson band | `catalog/data/labour/labour.json` | source-verified |

## Full trace

- **Handler.** Exam charges 6000¢ and raises skill on pass. _[source-verified]_

## Consequence

No wage-band fabrication.
