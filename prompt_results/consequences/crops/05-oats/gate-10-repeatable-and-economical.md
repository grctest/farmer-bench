# Gate 10 - Repeatable and economical (oats)

**Verdict: Pass (source-only).** A second oats season is source-coherent; the runtime loop was not executed.

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | Two-season loop: plant, tend, harvest/skip, rollover, replant. |
| Registration and availability predicate | `TOOL_REGISTRY`; `clock.ts#advancePhase`; season orchestration. |
| Handler | `tick.ts#runTick`; `crop-completion.ts`; `market-system.ts`. |
| Engine mutation | Per-season stand/lot/history/soil/ledger updates. |
| Scheduler/Night caller | `tick.ts#runTick`, `observe.ts#buildObservation`. |
| Persisted state | Same as gates 5 and 9. |
| Observation/alert | Gate 6 alerts. |
| Recovery action | Replant/spray/dry/sell. |
| Buyer/disposal gate | `settledLotPriceCents`. |
| Ledger/NAV settlement | `postLedgerEntry`; `computeNav`. |
| Exact source symbols | `crop-quality.ts#specialtyCropEconomicsBand` (`oats` row `{ yieldSpread: 0.16, costSpread: 0.1 }` :1810); `calibrated-finance.ts#FSA_CALIBRATED_REFERENCE_CENTS.oats` (:288); `NON_RMA_FINAL_PLANTING_DAYS.oats = 120`; `CONTRACT_DISCOUNTED_CROPS` includes oats. |
| Evidence class | source-verified; economics committed-artifact/provisional. Runtime not re-probed. |

## Guard-path behavior

- Harvest before maturity -> `CROP_NOT_MATURE`; failed stand -> `CROP_FAILED`;
  no stand -> `NO_CROP`.
- A null market price refuses the sale; a caller price cannot mint cash.
- Missing food-grade buyer -> visible 0.8 fallback, not a hard gate.
- No RMA profile for oats; final planting is the non-RMA day 120, and the
  replant trigger is guarded by `hasReplantTriggerForCrop`.

## Cost versus viability

Seed (2.5 bu/ac), N, fuel, drying, storage and the possible contract fallback
are real ledger lines; grain and straw revenue are state-derived. Support cost
is separate from viability. No harness fault was found in source; a two-season
execution was not run (not re-probed).
