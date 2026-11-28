# Stage 10: Standing and reputation consequences

This document audits the **standing and reputation consequences** stage of the entity against current source. Every trace row is a direct read of the current tree; no runtime claim is made.

**Audit persona (recorded once, used for every stage).** Seed `audit-028-fixed-seed` (fixed, source-only — no dispatcher or model run was made); ruleset/difficulty `standard` (`src/farmbench/catalog/data/run-modes/modes.json`); opening scenario `standard` (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`); horizon 365 days, yearIndex 0. Source-derived arithmetic is labelled **source-verified**; committed reports are labelled **committed-artifact** (dated evidence only); no claim in this folder is labelled **runtime-probed** because no public-dispatcher probe was authorized. No `bun test`, check chain, or live provider was run.

## End-to-end trace (current source)

| Trace field | Current source value | Evidence |
|---|---|---|
| Honour | `adjustReputation(..., COUNTERPARTY.contractor, +2, ...)` `machinery.ts:3043-3056` and `coop-system.ts:1171-1198` | source-verified |
| Cancellation | `adjustReputation(..., -3, ...)` `coop-system.ts:553-557` | source-verified |
| Capacity effect | `reputationAdjustedContractorCapacityPct` reads the persisted score on the next `contractorContext` (`machinery.ts:524-534`)) | source-verified |
| Observation | `contractorScore`/`contractorBand` `observe-views.ts:3398-3399` | source-verified |

## Gate assessment

All applicable gates pass on source evidence for this stage.

**Stage verdict:** Fully functional (source-only)

## Evidence matrix

| Claim | Symbol / artifact | Class |
|---|---|---|
| Honour | `adjustReputation(..., COUNTERPARTY.contractor, +2, ...)` | source-verified |
| Cancellation | `adjustReputation(..., -3, ...)` | source-verified |
| Capacity effect | `reputationAdjustedContractorCapacityPct` | source-verified |
| Observation | `contractorScore` | source-verified |

## Findings raised by this stage

None.
