# Stage 5: Pricing, rate curves and reputation

This document audits the **pricing, rate curves and reputation** stage of the entity against current source. Every trace row is a direct read of the current tree; no runtime claim is made.

**Audit persona (recorded once, used for every stage).** Seed `audit-028-fixed-seed` (fixed, source-only — no dispatcher or model run was made); ruleset/difficulty `standard` (`src/farmbench/catalog/data/run-modes/modes.json`); opening scenario `standard` (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`); horizon 365 days, yearIndex 0. Source-derived arithmetic is labelled **source-verified**; committed reports are labelled **committed-artifact** (dated evidence only); no claim in this folder is labelled **runtime-probed** because no public-dispatcher probe was authorized. No `bun test`, check chain, or live provider was run.

## End-to-end trace (current source)

| Trace field | Current source value | Evidence |
|---|---|---|
| Rate curve | `contractorRate` `commercial-helpers.ts:16-29`, ceiling 2.5× at `:13`; `contractorQuotedRateCents` `contractor-capacity.ts:192-197` | source-verified |
| Quote floor | `offeredRate >= quotedRatePerAcre` enforced on future bookings only (BELOW), `machinery.ts:2388-2406` | source-verified |
| Reputation | `reputationAdjustedContractorCapacityPct` `contractor-capacity.ts:483-498` factor `0.8 + score/250`, capacity-only | source-verified |
| Score source | `contractorContext` `machinery.ts:524-534` reads `getCounterpartyReputation(state,'contractor').score` | source-verified |
| Rounding | `Math.round` `commercial-helpers.ts:27` (ROUND) | source-verified |

## Gate assessment

Gate failure(s): SP-BELOW, SP-ROUND, SP-PENALTY — see findings-and-fixes.md.

**Stage verdict:** Partially functional

## Evidence matrix

| Claim | Symbol / artifact | Class |
|---|---|---|
| Rate curve | `contractorRate` | source-verified |
| Quote floor | `offeredRate >= quotedRatePerAcre` | source-verified |
| Reputation | `reputationAdjustedContractorCapacityPct` | source-verified |
| Score source | `contractorContext` | source-verified |
| Rounding | `Math.round` | source-verified |

## Findings raised by this stage

SP-BELOW, SP-ROUND, SP-PENALTY
