# Stage 9 — Livestock-worker duties and interactions

**Stage verdict: Partially functional.** Chores and health tasks change real herd/welfare state; bedding staleness is a measurable debit, and night checks reduce unattended-loss odds.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | tools exposed |
| Reachable | PASS | herd targets |
| Executed | PASS | care ledger |
| Effective | PARTIAL | audit partial |
| Observable and recoverable | PARTIAL | observation partial |
| Settled and durable | PASS | persist |
| Repeatable and economical | PASS | repeatable |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `recordCareTask` mutates herd care ledger | `src/farmbench/engine/care.ts:380-420` | source-verified |
| `beddingStalenessPenaltyPerDay` real | `src/farmbench/engine/care.ts:337` | source-verified |
| `unattendedLossCoverFactor` uses night cover | `src/farmbench/engine/task-assignments.ts:249` | source-verified |

## Full trace

- **Public tool + schema.** `manage_workforce` roster/run_round; `assign_task`. _[source-verified]_
- **Handler.** `runDutyRound` records care completion. _[source-verified]_
- **Engine mutation.** Herd care/welfare seams. _[source-verified]_
- **Observation.** `buildObservation` herd views. _[source-verified]_

## Consequence

Observation consolidates herd state but not all worker/standing-duty detail.
