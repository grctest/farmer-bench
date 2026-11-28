# Stage 7 — Safety Ppe And Health

**Stage verdict: Partially functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | safety tools once |
| Reachable | PASS | PPE/filings reachable |
| Executed | PASS | heatInjuryFactor live |
| Effective | PARTIAL | PPE consumer partial |
| Observable/recoverable | PASS | health observable |
| Settled/durable | PASS | persist |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `PPE_PROFILES`, `LABOUR_FILING_IDS`, `heatInjuryFactor` live | `src/farmbench/engine/labour-compliance.ts:20,132; src/farmbench/engine/safety-system.ts:73` | source-verified |

## Full trace

- **Engine mutation.** `PPE_PROFILES` (src/farmbench/engine/labour-compliance.ts:132), `LABOUR_FILING_IDS` (src/farmbench/engine/labour-compliance.ts:20), `heatInjuryFactor` (src/farmbench/engine/safety-system.ts:73). _[source-verified]_
- **Persisted state + invariants.** State survives `runTick` and is bounded by `assertStateInvariants` at the next tick and year boundary. _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

PPE/filings/heat exist; a missing PPE profile's consequence is partly notice-level.
