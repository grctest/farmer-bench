# Stage 11 — Failure modes

**Stage verdict: Partially functional.** Drift complaint, standing collapse, hostile trade refusal, unreturned machine and lost slot fail safely with actionable recovery.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | guard codes |
| Reachable | PASS | guards first |
| Executed | PASS | rollback |
| Effective | PASS | no mint |
| Observable and recoverable | PASS | codes |
| Settled and durable | PASS | persist |
| Repeatable and economical | PASS | recovery |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `UNKNOWN_ID`/`VALIDATION_ERROR` trade codes | `tools/registry/community.ts:720` | source-verified |
| `UNKNOWN_NOTICE` respond code | `tools/registry/community.ts:1535` | source-verified |

## Full trace

- **Handler.** Guard returns unchanged state. _[source-verified]_

## Consequence

Guard paths fail safely; no standing silently reset.
