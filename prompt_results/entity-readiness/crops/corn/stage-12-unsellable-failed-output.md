# Stage 12: Unsellable and failed output

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | Sale tools, dryer/reconditioning, feed/manure diversion, residue-test/traceability checks. |
| Exported schema | Lot id/channel; no caller-set grade. |
| Registration / availability | Registered once; guards precede settlement. |
| Handler / dispatcher | `specialty-contracts.ts#contractSettlementMode`, `CONTRACT_FALLBACK_FACTOR=0.8`, `drying.ts#mycotoxinRiskIndex`, `crop-quality.ts#grainGradeAfterStorageDays`, `food-safety.ts#residueTestOutcome#traceabilityComplete`. |
| Engine mutation | Severe-moisture gate and sample grade block the lot; contract fallback applies 0.8 when no buyer is signed. |
| Scheduler / Night caller | Storage rot advances at Night; fallback evaluated at sale. |
| Persisted state / invariants | Lot state and sale markers persist; `assertStateInvariants` validates. |
| Observation / alert | Rejection codes with enabling tools. |
| Ledger / NAV settlement | No cash mint on rejection; a graded lot cannot be sold twice. |
| Exact source symbols | `contractSettlementMode`, `CONTRACT_FALLBACK_FACTOR`, `residueTestOutcome`, `traceabilityComplete`, `invariants.ts#assertStateInvariants`. |

## Stage-specific reality

A corn lot can fail the ~22% severe-moisture gate, draw a sample grade on mycotoxin suspicion, lose its IP contract on off-type/cleanout failure, or be rejected at the elevator. The fallback (grade haircut, `CONTRACT_FALLBACK_FACTOR=0.8`, drying/reconditioning where available, diversion) is defined, and residue/traceability holds plus invariants prevent a rejected lot becoming cash or a graded lot being sold twice. A hard stop with no cash mint is present.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Fallback defined | `contractSettlementMode`, `CONTRACT_FALLBACK_FACTOR` | source-verified | full |
| Rejected lot cannot mint cash | sale guards + invariants | source-verified | full |
| Residue/traceability holds | `food-safety.ts#residueTestOutcome#traceabilityComplete` | source-verified | full |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- None at this stage.

## Stage verdict

Failed-output paths are defined and non-minting.

Legend: **source-verified** = direct read of current `src/`; **runtime-probed** = none.
