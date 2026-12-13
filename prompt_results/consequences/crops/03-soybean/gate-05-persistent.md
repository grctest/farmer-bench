# Gate 5 - Persistent (soybean)

**Verdict: Partial.** Harvested-soybean soil N, pathogen/weed pressure, lot
condition and debts persist across tick/phase/year boundaries. An unharvested
stand persists physically but is invisible to the history seam.

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | Plant/harvest/terminate/store/sell; year rollover via `end_day`/clock advance. |
| Registration and availability predicate | `TOOL_REGISTRY`; `clock.ts#advancePhase` rolls `yearIndex` (:126). |
| Handler | `field-history.ts#withFieldHistory` (bounded four seasons), `crop-completion-harvest.ts` soil credit, `market-system.ts` lot condition. |
| Engine mutation | Soil N pool and split fields persist; history rows persist (4-season ring); lot moisture/grade/wetHoldingHours persist; loan/contract receivables persist. |
| Scheduler/Night caller | `tick.ts#runTick`, `market-system.ts` Night, `finance.ts` rollover. |
| Persisted state | `field.soil`, `fieldHistory`, inventory lots, `finance`/`ledger`, apiary contracts. |
| Observation/alert | Unharvested marker alert (`observe-alerts.ts` :1092) only for pumpkin/dry_bean; wet-bin and silo notices otherwise. |
| Recovery action | Rotate, dry, sell, terminate. |
| Buyer/disposal gate | `settledLotPriceCents`; IP gates. |
| Ledger/NAV settlement | `postLedgerEntry`; `computeNav`. |
| Exact source symbols | `field-history.ts#withFieldHistory` (:24-49), `#UNHARVESTED_HISTORY_MARKERS` (:710-714), `#hasUnharvestedHistoryMarker` (:728), `#unharvestedCarryoverFitnessFactor` (:766); `crop-completion-harvest.ts#applyHarvestFieldChanges`; `clock.ts#advancePhase` (:104-129). |
| Evidence class | source-verified. Runtime not re-probed. |

## Boundary checks (source-derived)

| State | Day 365/730 behavior |
|---|---|
| Soil N credit | Persists in `field.soil.nitrogenKgHa` (half nitrate / half ammonium); no reset at rollover. Next crop's uptake reads it. |
| History (rotation/+2%, pathogen, weed) | Persists in the four-season ring; year key replaces a re-planted year, never duplicates a season. |
| Lot grade/moisture | Persists on the lot; Night aging and shrink continue across the year boundary. |
| Receivables/debts | Persist in finance/ledger. |
| Unharvested soybean stand | `cropStand` persists into the next year (nothing clears it at rollover), but no history row or named marker exists, so the next planting's `unharvestedCarryoverFitnessFactor` is exactly 1 (SB-H2). Terminating it deletes the only evidence (SB-M1). |
| Phantom inventory/credit | An unharvested stand creates no lot and no N credit (the credit is only posted at harvest completion), so it cannot mint inventory or a credit. The failure is the opposite: no penalty. |
