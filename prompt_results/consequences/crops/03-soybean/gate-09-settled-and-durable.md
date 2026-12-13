# Gate 9 - Settled and durable (soybean)

**Verdict: Pass.** Harvest settlement posts once, the legume credit cannot
double-stack, and the soil invariant survives the credit split.

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | `harvest_field` completion; `sell_grain`; duplicate/retried order submissions. |
| Registration and availability predicate | Work-order lifecycle in `scheduler/work-orders.ts`; harvest completion guarded by stand identity (`crop-completion-harvest.ts` :366-372 throws when the stand no longer matches). |
| Handler | `crop-completion.ts#applyHarvestCompletion`; `crop-completion-harvest.ts#postHarvestLedger`. |
| Engine mutation | Stand cleared, lot appended, history row written, soil N credited, ledger/finance posted, NAV recomputed. |
| Scheduler/Night caller | `tick.ts#runTick`; `market-system.ts` post-sale marks. |
| Persisted state | Ledger entries, cash, inventory, soil N/nitrate/ammonium, fieldHistory, NAV. |
| Observation/alert | Sale/harvest result data; no separate settlement alert. |
| Recovery action | n/a (settlement). |
| Buyer/disposal gate | `settledLotPriceCents`; `buildSettlementTicket`. |
| Ledger/NAV settlement | `postLedgerEntry`; `scoring.ts#computeNav`; `state/invariants.ts#assertStateInvariants`. |
| Exact source symbols | `crop-completion-harvest.ts` :617-640 (credit + no-stack guard), :1295-1310 (lot), :1546 (ledger); `harvest.ts#hasCombineLossApplied` (:42), `#combineLossAppliedOnOrder` (:53); `state/invariants.ts#assertStateInvariants`. |
| Evidence class | source-verified. Runtime not re-probed. |

## Once-only evidence

- **Seed:** planting consumes the seed lot in the plant completion; a replay
  cannot pass the `field.cropStand !== undefined && !replanting` guard.
- **N credit:** the credit is computed only when the last history row is not
  soybean, and the stand is cleared in the same transition. Replaying the
  completion fails the stand-identity check (:366-372); consecutive seasons
  do not stack.
- **Soil invariant:** the credit is re-split half nitrate / half ammonium
  after `applyNutrients`, so `nitrogenKgHa == nitrate + ammonium` holds.
- **Combine loss:** the single-writer marker `combineLossApplied` prevents a
  second Night charge.
- **Spoilage:** Night shrink writes the reduced quantity once per phase;
  `storageLossCents`/`heatingLossCents` are posted from the same pass.
- **NAV:** `computeNav` reads settled inventory/cash, so a replay of a
  completed order cannot move NAV without a state change.

No source path was found that posts the soybean credit twice under duplicate
completion or replay. Runtime replay was not executed (not re-probed).
