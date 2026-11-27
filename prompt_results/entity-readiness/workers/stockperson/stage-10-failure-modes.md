# Stage 10 — Failure modes

**Stage verdict: Partially functional.** Missed checks, biosecurity breach, failed review, sub-skill assignment and muster overload fail specifically and non-destructively.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | guard codes |
| Reachable | PASS | guards first |
| Executed | PASS | rollback |
| Effective | PASS | no mint |
| Observable and recoverable | PASS | codes |
| Settled and durable | PASS | persist |
| Repeatable and economical | PASS | reopen |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `SPECIALTY_REQUIRED`/`SKILL_TOO_LOW` | `engine/workforce.ts:239` | source-verified |
| `CERT_RETRY_COOLDOWN` | `engine/workforce.ts:1000` | source-verified |

## Full trace

- **Handler.** Guards return unchanged state. _[source-verified]_

## Consequence

Guard paths fail safely.
