# Stage 12: Unsellable and failed output

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | Sale tools, dryer/reconditioning, feed/manure diversion, residue/traceability checks. |
| Exported schema | Lot id/channel; no caller-set grade. |
| Registration / availability | Registered once; guards precede settlement. |
| Handler / dispatcher | `specialty-contracts.ts#contractSettlementMode`, `CONTRACT_FALLBACK_FACTOR=0.8`, `drying.ts#mycotoxinRiskIndex`, `crop-quality.ts#grainGradeAfterStorageDays`, `food-safety.ts#residueTestOutcome#traceabilityComplete`. |
| Engine mutation | Inherited 22% severe-moisture gate and sample grade block; `ip_corn` contract can be lost on off-type/cleanout failure; fallback 0.8 when no buyer signed. |
| Scheduler / Night caller | Storage rot at Night; fallback at sale. |
| Persisted state / invariants | Lot/sale markers persist; `assertStateInvariants` validates. |
| Observation / alert | Rejection codes with enabling tools. |
| Ledger / NAV settlement | No cash mint on rejection; graded lot cannot be sold twice. |
| Exact source symbols | `contractSettlementMode`, `CONTRACT_FALLBACK_FACTOR`, `residueTestOutcome`, `traceabilityComplete`, `invariants.ts#assertStateInvariants`. |

## Stage-specific reality

A `corn_early` lot can fail the inherited 22% severe-moisture gate, draw sample grade on mycotoxin suspicion, lose its `ip_corn` contract on off-type/cleanout failure, or be rejected at the elevator. The fallback (grade haircut, 0.8 factor, drying, diversion) is defined and residue/traceability holds plus invariants prevent cash minting or double sale. The provisional RMA profile at day 155 (CE-03) means prevented-planting coverage exists rather than leaving a failed hybrid crop with no defined path.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Fallback defined | `contractSettlementMode`, `CONTRACT_FALLBACK_FACTOR` | source-verified | full |
| Rejected lot cannot mint cash | sale guards + invariants | source-verified | full |
| Coverage path exists | `RMA_CROP_PROFILES.corn_early:148-160` | source-verified | full — CE-03 |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- **CE-03 (Medium)** — RMA profile contradicts the prompt's "non-RMA" premise (disclosure, not a missing fallback).

## Stage verdict

Failed-output paths are defined and non-minting; the RMA posture needs disclosure correction.

Legend: **source-verified** = direct read of current `src/`; **runtime-probed** = none.
