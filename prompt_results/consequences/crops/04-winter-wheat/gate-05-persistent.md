# Gate 5 - Persistent (winter wheat)

**Verdict: Pass for the stand, chill and lots; Partial for carryover evidence.**

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | Year rollover via clock advance; storage/sale; planting next season. |
| Registration and availability predicate | `TOOL_REGISTRY`; `clock.ts#advancePhase` (:104-129). |
| Handler | `tick.ts#runTick`; `agronomy.ts`; `market-system.ts`. |
| Engine mutation | No field reset at rollover; stand and lots persist. |
| Scheduler/Night caller | `tick.ts#runTick`. |
| Persisted state | `cropStand` (stage, GDD, `vernalizationHours`, quality history), `fieldHistory`, soil, grain/straw lots, ledger/finance. |
| Observation/alert | Field status vernalization/horizon; unharvested marker never fires for wheat. |
| Recovery action | Harvest in window, terminate, dry, sell. |
| Buyer/disposal gate | `settledLotPriceCents`. |
| Ledger/NAV settlement | `postLedgerEntry`; `computeNav`. |
| Exact source symbols | `state/field-state.ts` `CropStand` fields; `phenology.ts#advanceCropStandTick`; `field-history.ts#hasUnharvestedHistoryMarker` (:728), `#UNHARVESTED_HISTORY_MARKERS` (:710); `crop-completion.ts` terminate (:1721). |
| Evidence class | source-verified. Runtime not re-probed. |

## Day-365 and Day-730 assertions (source-derived)

| State | Expected at boundary | Source evidence |
|---|---|---|
| Stand stage / GDD | Preserved | `CropStand` is field state; no rollover code deletes it |
| `vernalizationHours` | Preserved and continues accruing | persisted field; Night chill adds to it |
| Failed stand | Preserved as `stage: 'failed'` | `advanceCropStandTick` early-returns on failed (:650-652) |
| Autumn ledger | Preserved | ledger is append-only; no rollover reset |
| History/seedbank/pathogen | Preserved in the 4-season ring and soil | `withFieldHistory` slice(-4) |
| Mature stand at day 365 | Persists into year 2; harvestable only in Jul 5-20 | harvest window absolute-day gate |
| Unharvested year | No marker/history row; free termination erases the stand | `hasUnharvestedHistoryMarker` requires a yield-less row that is never written |
| Phantom grain/straw | Not minted from a failed stand | harvest requires `stage === 'mature'` (:278-300) |
