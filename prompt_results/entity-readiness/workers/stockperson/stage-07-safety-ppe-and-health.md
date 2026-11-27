# Stage 7 — Safety, PPE and health

**Stage verdict: Partially functional.** Injury gates availability; biosecurity/PPE filings real; night-work exposure interacts with fatigue; a biosecurity breach has concrete care-ledger consequences.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | safety tools |
| Reachable | PASS | gates real |
| Executed | PASS | rollInjury |
| Effective | PARTIAL | conditional recovery |
| Observable and recoverable | PASS | notices |
| Settled and durable | PASS | comp posted |
| Repeatable and economical | PASS | decrement |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `PPE_PROFILES`/`LABOUR_FILING_IDS` | `engine/labour-compliance.ts:132,20` | source-verified |
| `careTaskBlocker` gates `vet`/`dispose`-adjacent work | `engine/workforce.ts:226` | source-verified |

## Full trace

- **Handler.** Guard returns unchanged state on missing PPE/filing. _[source-verified]_

## Consequence

Biosecurity gates are real rather than notice-only.
