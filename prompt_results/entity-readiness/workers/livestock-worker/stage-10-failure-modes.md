# Stage 10 — Failure modes

**Stage verdict: Partially functional.** Late/no-show, stale bedding, sub-skill specialty, night overload and failed review all fail specifically and non-destructively.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | guard codes |
| Reachable | PASS | guards first |
| Executed | PASS | rollback |
| Effective | PASS | no mint |
| Observable and recoverable | PASS | rejection codes |
| Settled and durable | PASS | persist fail-safe |
| Repeatable and economical | PASS | reopen |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `SKILL_TOO_LOW`/`SPECIALTY_REQUIRED`/`OPERATOR_EXHAUSTED` | `src/farmbench/engine/workforce.ts:239` | source-verified |
| `CERT_EXAM_FAILED`/`CERT_RETRY_COOLDOWN` | `src/farmbench/engine/workforce.ts:988-1030` | source-verified |

## Full trace

- **Handler.** Guards return unchanged state with specific codes. _[source-verified]_
- **Scheduler / Night.** Failed critical pay withheld then reopened via `verifyTask`. _[source-verified]_

## Consequence

Guard paths fail safely; see LW-03 for the fatigue/recovery edge.
