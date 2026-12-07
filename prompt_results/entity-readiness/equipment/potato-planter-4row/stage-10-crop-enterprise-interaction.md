# Stage 10 - Interaction with the crop and enterprise served

**Stage question:** Does planting book seed-piece population, planter error and no final-stand fraction into potato stand state; does the N need and blight quality consume persisted truth; and does the result survive into harvest?

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Pass | source-verified |

## Evidence matrix

| Claim | Exact file:line or symbol | Class | Verdict |
|---|---|---|---|
| Seed-piece population, planter error and no final-stand fraction are booked | src/farmbench/engine/crop-completion.ts#applyPlantCompletion (760-1030) | source-verified | Confirmed |
| 200 lb/ac N reference caps grade rather than only pricing fertilizer | src/farmbench/engine/crop-quality.ts#potatoExcessNitrogenGradeFactor (117) | source-verified | Confirmed |
| Blight quality feeds harvest grade | src/farmbench/engine/crop-quality.ts#potatoBlightQuality (106), #harvestQualityOverlay (809) | source-verified | Confirmed |
| Observation reports population/scope/next tool | src/farmbench/engine/observe.ts#buildObservation; observe-views | source-verified | Confirmed |
| Stand survives runTick into harvest | src/farmbench/engine/tick.ts#runTick; scheduler applyCropWorkOrderCompletion (2495) | source-verified | Confirmed |

## Trace

plant order -> applyPlantCompletion -> stand population/quality -> advanceFieldCrop -> harvest overlay -> sale. -> observation (buildObservation) -> ledger/NAV (postLedgerEntry, scoreFarmRun) -> invariants (assertStateInvariants)

## Source-verified specifics and gaps

- The planter error is consumed from the persisted calibration stamp, not a caller-supplied stand.
- Potato has no final-stand fraction; only canola takes that haircut, so the deliberate potato absence is honoured.
