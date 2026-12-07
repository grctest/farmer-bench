# Stage 10 - Interaction with the crop and enterprise served

**Stage question:** Do `potatoCureOutcome` and `potatoBlightQuality` consume persisted stone/bruise/disease state at settlement, book the lift, and survive into sale?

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
| potatoCureOutcome computes grade/storability from soil temp, delay, blight, quality | src/farmbench/engine/crop-quality.ts#potatoCureOutcome (136) | source-verified | Confirmed |
| Harvest overlay consumes it with bruise ceiling and excess-N factor | src/farmbench/engine/crop-quality.ts#harvestQualityOverlay (809), #potatoExcessNitrogenGradeFactor (117) | source-verified | Confirmed |
| potatoBlightQuality is consumed by agronomy quality | src/farmbench/engine/agronomy.ts (1677) | source-verified | Confirmed |
| Forecast is disclosed before the lift | src/farmbench/engine/observe-views.ts#potatoFieldCureForecast (2103) | source-verified | Confirmed |
| The lot and quality survive into storage/sale | src/farmbench/engine/crop-completion-harvest.ts#harvestToInventory (1290+) | source-verified | Confirmed |

## Trace

harvest order -> harvestQualityOverlay -> potatoCureOutcome -> lot grade/storability -> storage decay -> sale. -> observation (buildObservation) -> ledger/NAV (postLedgerEntry, scoreFarmRun) -> invariants (assertStateInvariants)

## Source-verified specifics and gaps

- Cure grade, bruise ceiling and excess-N penalty are source-verified and consumed at settlement.
- The forward cure forecast is disclosed before the agent commits to the lift.
