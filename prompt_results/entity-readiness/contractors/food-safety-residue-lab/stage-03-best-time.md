# Stage 3 - Best time to engage

Verdict: **Functional.** Withdrawal is a live state-derived clock and an early test cannot be backdated.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Withdrawal clock is live | `food-safety.ts#herdWithdrawalActive:61-69` (`startedTick + withdrawalTicks > currentTick`) | source-verified |
| Product-relevant herd matching | `#matchingWithdrawalActive:77-102`; processed goods use lineage source herds | source-verified |
| Lineage walk is bounded | `#lotSourceHerdIds:104-131` (8 hops) | source-verified |
| Test day is the current clock | `run_residue_test` uses `state.clock`; no caller day argument | source-verified |
| Result draw is stable per lot | `residueTestOutcome:228-243` (stable coordinate `productId:lotId`) | source-verified |
| Withdrawal raised the residue risk | `WITHDRAWAL_RESIDUE_RISK = 0.65` (`:192`) | source-verified |
| Treating an animal updates the clock | `herd-work.ts:537-542` (`recordTreatment` with `withdrawalTicks`) | source-verified |
| Milk discard and antibiotic bands exist in the calibrated authority | `calibrated-livestock.ts:519-524` (`milkDiscardHours`); `ANTIBIOTIC_WITHDRAWAL_DAYS` bands | source-verified |

## Trace

Treatment -> persisted `withdrawalTicks` -> `herdWithdrawalActive` -> `matchingWithdrawalActive` -> residue draw risk -> result.

## Notes

- The exact day bands belong to the veterinary/treatment model (out of scope); this audit verified the clock and gate, not the calibration.
- Best practice: test after withdrawal has elapsed, before marketing the lot.
