# Stage 5 - Recovery

The sheep-correct mineral must resolve the deficiency without re-applying the toxicity charge, and the withdrawal expiry must be observable.

**Verdict: Fully functional (source-verified), with a caveat.**

## Evidence matrix

| Gate | Status | Evidence class | Exact source evidence |
| --- | --- | --- | --- |
| `sheep-mineral` is clean for sheep | Pass | source-verified | `src/farmbench/engine/livestock-ration.ts#FEED_COMPOSITION_CATALOG['sheep-mineral']` copper 0 with sheep in scope; `src/farmbench/engine/livestock-nutrition.ts:552-559` returns `clean` |
| No second toxicity charge | Pass | source-verified | `mineralsFollowup` takes the `poisoning.poisoned` branch only when the assessment is positive (`registry-livestock-followups.ts:744-834`); a clean assessment falls through to the plain settlement at `:835-859` with no vet posting |
| Deficiency recovery | Pass | source-verified | `src/farmbench/engine/livestock-nutrition.ts#mineralBalancingDose` clears the oldest flag (`registry-livestock-followups.ts:728-739`) |
| Withdrawal expiry is observable | Pass | source-verified | Treatment record/tick clock through `src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining`, published by `src/farmbench/engine/observe-views.ts#herdWithdrawalClocks` and in herd detail (`lat.md/livestock.md#Dairy and processing` describes the same chain) |
| Sale unblocks after expiry | Pass | source-verified | `checkLivestockSaleAllowed` skips completed withdrawals (`livestock-health.ts:224`), so the gate clears by clock without a tool call |
| Active copper resolution beyond expiry | Not present | source-verified | No handler clears `copper_toxicity` stamps or treatments early; recovery is time-based only |

## Full trace

- **Public tool:** `manage_livestock action=minerals` (recovery dose); `get_herd_status` (observation).
- **Handler:** `registry-livestock-followups.ts:668-870`.
- **Mutation:** minerals inventory up, oldest deficiency flag cleared (`:727-739`); no copper disease change.
- **Night caller:** none for recovery; the withdrawal clock advances with ticks.
- **Observation:** `minerals`, `balance`, `clearedFlags` (`:849-859`); withdrawal chain in the herd detail.
- **Ledger effect:** none for the clean dose beyond inventory consumption (inventory value moves to the herd minerals reserve).
- **Source symbols:** `assessCopperPoisoning`, `mineralBalancingDose`, `withdrawalTicksRemaining`, `herdWithdrawalClocks`.
- **Evidence class:** source-verified.

## Analysis

The species-correct SKU cannot re-trigger copper toxicity: the assessment is clean because the copper level is zero, and the handler therefore skips both `applyCopperPoisoning` and the vet posting. Recovery is real but passive - the persisted withdrawal simply runs out on the tick clock and the sale gate unblocks itself. An agent can observe the remaining days but cannot shorten them; that is a design choice, not a hidden penalty.

## Stage findings

None. The absence of an active early-clear path is recorded as a caveat, not a defect.
