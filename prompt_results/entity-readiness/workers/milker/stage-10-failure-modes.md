# Stage 10 — Failure modes

**Stage verdict: Partially functional.** Missed milking, high tank temp, mastitis, withdrawal, failed review and sub-skill assignment each fail specifically and non-destructively.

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
| `WITHDRAWAL`/`TEMPERATURE`/`SCC` block reasons | `engine/dairy-operations.ts:46` | source-verified |

## Full trace

- **Handler.** Guards return unchanged state. _[source-verified]_

## Consequence

Guard paths fail safely.
