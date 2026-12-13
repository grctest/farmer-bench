# Stage 2 - Continuous-corn penalty

Verdict: **Fully functional** (the documented 5/10/15% ladder is live at harvest).

## Evidence matrix

| Claim | Evidence class | Exact source |
|---|---|---|
| Penalty ladder: 2nd year 5%, 3rd 10%, 4th+ 15% | source-verified | `src/farmbench/engine/yield.ts:332-338` (`CONTINUOUS_CORN_YIELD_PENALTY_PCT`), `:341-355` (`continuousCornYieldFactor`) |
| Invalid input is rejected | source-verified | `yield.ts:344-346` (`RangeError` for non-positive/non-integer) |
| Consecutive corn seasons are derived from history, starting at the current season | source-verified | `yield.ts:46-61` (`consecutiveCornSeasons`), sequence via `field-history.ts:108-112` |
| A non-corn prior season breaks the count (soybean releases the penalty) | source-verified | `yield.ts:53-57` loop break |
| Non-corn crops never enter the penalty | source-verified | `yield.ts:50-51` |
| The factor is applied to the harvested yield when rotation context is supplied | source-verified | `yield.ts:64-70` (`continuousCornFactorForHistory`), `:75-86` (`harvestedYield`) |
| The live harvest settlement supplies the context | source-verified | `src/farmbench/engine/crop-completion-harvest.ts:604-609`: `harvestedYield(biological, loss, 1, { fieldHistory: field.fieldHistory, cropId: crop.id })` |
| The observation view also prices it | source-verified | `src/farmbench/engine/observe-views.ts:2513-2518` |
| The current season's history row is not yet written when the factor is read | source-verified | the harvest history write happens in the final-cut block after yield settlement (`crop-completion-harvest.ts:670-690`; `withHarvestHistoryOncePerCropYear` at `:145-170`) |

## Complete trace

- **Public tool/action and schema**: harvest completion tool (crop work order completion) - no separate action.
- **Registration/availability**: standard crop-work entries.
- **Handler**: harvest completion.
- **Engine mutation**: yield multiplier applied before inventory minting.
- **Scheduler/Night caller**: scheduler completes the harvest order.
- **Persisted state and invariants**: reads `FieldState.fieldHistory`; writes the harvest row afterwards.
- **Observation/alert**: harvest report `harvestedYieldPerAcre` (`crop-completion-harvest.ts:1543-1550`).
- **Ledger/NAV settlement**: lower harvested quantity flows into inventory and revenue.

## Notes

No finding. Source-derived arithmetic: a third consecutive corn year multiplies yield by 0.90; soybean in between resets the sequence to 1 (factor 1).
