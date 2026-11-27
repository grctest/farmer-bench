# Stage 7 — Safety, PPE and health

**Stage verdict: Partially functional.** PPE/filings/heat injury are real; injury gates availability; fatigue/overtime affect injury risk.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | PPE tools |
| Reachable | PASS | gates real |
| Executed | PASS | rollInjury |
| Effective | PASS | real effect |
| Observable and recoverable | PASS | notices |
| Settled and durable | PASS | comp posted |
| Repeatable and economical | PASS | persist |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `PPE_PROFILES`/`LABOUR_FILING_IDS` | `engine/labour-compliance.ts:132,20` | source-verified |
| `heatInjuryFactor` | `engine/safety-system.ts:73` | source-verified |

## Full trace

- **Handler.** Missing PPE/filing changes injury rate. _[source-verified]_

## Consequence

Safety gates consequential.
