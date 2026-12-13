# Gate 10 - Repeatable and economical (winter wheat)

**Verdict: Pass (source-only).** A second cross-year season is source-coherent in a 730-day run; the runtime loop was not executed.

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | Two-year loop: autumn plant, overwinter, harvest, rollover, replant. |
| Registration and availability predicate | `TOOL_REGISTRY`; `clock.ts#advancePhase`; season orchestration. |
| Handler | `tick.ts#runTick`; `crop-completion.ts`; `market-system.ts`. |
| Engine mutation | Per-season stand/lot/history/soil/ledger updates. |
| Scheduler/Night caller | `tick.ts#runTick`, `observe.ts#buildObservation`. |
| Persisted state | Same as gates 5 and 9. |
| Observation/alert | Gate 6 alerts. |
| Recovery action | Spray/dry/sell/terminate. |
| Buyer/disposal gate | `settledLotPriceCents`. |
| Ledger/NAV settlement | `postLedgerEntry`; `computeNav`. |
| Exact source symbols | `crop-quality.ts#specialtyCropEconomicsBand` (winter wheat row `{ yieldSpread: 0.14, costSpread: 0.09 }` :1809); `calibrated-finance.ts#FSA_CALIBRATED_REFERENCE_CENTS.winter_wheat` (:286); `RMA_CROP_PROFILES` has no winter wheat row; `NON_RMA_FINAL_PLANTING_DAYS.winter_wheat = 290`; `CONTRACT_DISCOUNTED_CROPS` includes winter wheat. |
| Evidence class | source-verified; economics committed-artifact/provisional. Runtime not re-probed. |

## Guard-path behavior

- Harvest before maturity -> `CROP_NOT_MATURE`; failed stand -> `CROP_FAILED`;
  no stand -> `NO_CROP`.
- Booking outside Jul 5-20 of the year-2 window -> `OUTSIDE_HARVEST_WINDOW`
  with the 730-day horizon reason.
- A null market price refuses the sale; a caller price cannot mint cash.
- Missing contract -> visible 0.8 fallback, not a hard gate.
- No winter wheat rows exist for RMA insurance or replant triggers, so those
  tools degrade to their non-RMA/no-trigger paths rather than throwing
  (`hasReplantTriggerForCrop` guard; `FINAL_PLANTING_DAYS` non-RMA day 290).

## Cost versus viability

Seed, autumn field work, N, spray, drying, storage and the possible 0.8 contract
fallback are real ledger lines. Straw is a real byproduct credit. Support cost
is separate from viability. No harness fault was found in source; a two-year
execution was not run (not re-probed).
