# Stage 7 — Safety, PPE and health

**Stage verdict: Partially functional.** Injury gates availability; SCC/mastitis/tank-temp/withdrawal gates block the milk sale rather than minting revenue.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | safety tools |
| Reachable | PASS | gates real |
| Executed | PASS | rollInjury |
| Effective | PASS | block reasons |
| Observable and recoverable | PASS | notices |
| Settled and durable | PASS | comp posted |
| Repeatable and economical | PASS | decrement |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| SCC/mastitis/tank-temperature/withdrawal gates real | `engine/dairy-operations.ts:44,447-517` | source-verified |
| `workerAvailable` excludes injury | `engine/labor.ts:270` | source-verified |
| sale block reason WITHDRAWAL/TEMPERATURE/SCC | `engine/dairy-operations.ts:46` | source-verified |

## Full trace

- **Handler.** `milkSaleOutcome` returns blockReason. _[source-verified]_

## Consequence

Residue violation rejects the sale; health state persists.
