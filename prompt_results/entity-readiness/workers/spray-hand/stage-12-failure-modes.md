# Stage 12 — Failure Modes

**Stage verdict: Partially functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | guards once |
| Reachable | PASS | reachable |
| Executed | PASS | specific codes |
| Effective | PARTIAL | no mint in source |
| Observable/recoverable | PASS | codes specific |
| Settled/durable | PASS | state intact |
| Repeatable/economical | PARTIAL | unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `SPRAY_REQUIRED_CERTIFICATION`/`WPS_REQUIRED_CERTIFICATION` gate binding/execution | `src/farmbench/engine/scheduler/index.ts:338-340,372-377` | source-verified |
| `PPE_PROFILES`, `LABOUR_FILING_IDS`, `heatInjuryFactor` live | `src/farmbench/engine/labour-compliance.ts:20,132; src/farmbench/engine/safety-system.ts:73` | source-verified |
| Label/PHI/REI/plant-back/buffer via spray-ticket terms and application-constraints | `src/farmbench/engine/spray-ticket-terms.ts; src/farmbench/engine/application-constraints.ts` | source-verified |

## Full trace

- **Handler.** Label violation, uncalibrated over-application, drift complaint, missed REI guards. _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Named guards have specific codes; recovery through public tools unprobed.
