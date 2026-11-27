# Stage 7 — Safety, PPE and health

**Stage verdict: Partially functional.** Injury/PPE/filing/heat gates are real; injured workers are gated out, but night-work fatigue can keep a surviving worker exhausted.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | PPE tools |
| Reachable | PASS | gates real |
| Executed | PASS | rollInjury |
| Effective | PARTIAL | conditional recovery |
| Observable and recoverable | PASS | notices |
| Settled and durable | PASS | comp posted |
| Repeatable and economical | PASS | decrement |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `rollInjury` private Night roll | `src/farmbench/engine/labor-system.ts:184` | source-verified |
| `PPE_PROFILES`/`LABOUR_FILING_IDS` real | `src/farmbench/engine/labour-compliance.ts:132,20` | source-verified |
| `workerAvailable` excludes injury | `src/farmbench/engine/labor.ts:270` | source-verified |

## Full trace

- **Public tool + schema.** `buy_ppe`, `get_worker_exposure`. _[source-verified]_
- **Handler.** `rollInjury` uses fatigue/cert/PPE/heat. _[source-verified]_
- **Observation.** `WORKER_INJURY` notice. _[source-verified]_

## Consequence

Welfare gates respond to duty completion; recovery caveat is LW-03.
