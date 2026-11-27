# Stage 7 — Safety, PPE and health

**Stage verdict: Partially functional.** PPE profiles, filings and heat injury have real callers and change outcomes; health state persists across Night passes.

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
| `PPE_PROFILES`, `LABOUR_FILING_IDS`, `heatInjuryFactor` real | `engine/labour-compliance.ts:132,20; safety-system.ts:73` | source-verified |
| `ppeHazardFactor`/`ppeStatus` used in injury roll | `engine/labor-system.ts:194-220` | source-verified |

## Full trace

- **Handler.** Missing PPE/filing changes injury rate. _[source-verified]_

## Consequence

Safety gates are consequential, not notice-only.
