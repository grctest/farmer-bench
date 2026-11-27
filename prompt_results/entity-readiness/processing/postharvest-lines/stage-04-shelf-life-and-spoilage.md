# Stage 4 — Shelf life and spoilage (postharvest lines)

Verdict: **fully functional**. Evidence class: **source-verified**.

## Evidence matrix

| Gate | Evidence | Source symbol |
|---|---|---|
| Dated life | Each `-GRADED` lot carries `gradedAtYearIndex/gradedAtDay/gradedShelfLifeDays = 7` | `engine/postharvest.ts#processHarvestLot` lines 501–504 |
| Spoilage math | `SHELF_LIFE_SPOILAGE_SHARE = 0.6` applied once past `produced + shelfLifeDays` | `engine/value-added-processing.ts#advanceProcessingNight` lines 824–895; `engine/postharvest.ts#advancePostharvestNight` lines 572–637 |
| Live Night caller | Both night passes called on every Night tick | `engine/labor-system.ts:691–692` |
| Once-only | `gradedSpoiled` / `batch.spoiled` guards prevent a second haircut | postharvest.ts:577–594; value-added-processing.ts:831–837 |
| Ledger | Cash-neutral `losses` debit / `inventory` credit of the haircut | postharvest.ts:603–622; value-added-processing.ts:850–869 |
| Alert | Age alert names `sell_direct` as the enabling tool | `engine/observe-alerts.ts:1485–1486` |
| NAV | Inventory lot value falls by 60%; `computeNav` inventory bucket reads the reduced value | `engine/scoring.ts#computeNav` |

## Complete trace

- **Public tool/action**: no sale-side price input; the aging path is Night-owned, not a tool.
- **Registration/availability**: Night systems are assembled by `engine/facade.ts#endPhase`; both advance helpers live in `labor-system.ts` in the canonical order.
- **Handler/engine mutation**: past the dated window the lot's `valueCents` becomes `round(value × 0.4)` and the flag `gradedSpoiled` (or `batch.spoiled`) is stamped.
- **Scheduler/Night caller**: `labor-system.ts:691` (`advanceProcessingNight`) and `:692` (`advancePostharvestNight`) — both live callers, source-verified.
- **Persisted state/invariants**: lot values, flags and ledger survive the tick; `assertStateInvariants` (engine/state/invariants.ts) re-checks inventory and ledger balance (source-derived, not executed).
- **Observation/alert**: `get_postharvest_status.gradedLots[].spoiled` and the age alert disclose the state; `sell_direct` and `sell_product` reject expired finished lots with `EXPIRED_PRODUCT` (`market-channels.ts:669–682`, `markets.ts:139–143`).
- **Ledger/NAV settlement**: haircut posted once, cash-neutral.
- **Evidence limitation**: one fixed-seed 365-day run was not executed; the arithmetic above is source-derived only.

All applicable gates pass. Note `POSTHARVEST_PROCESSING_WINDOW_DAYS = 7` is a day-key age window; the **dated** shelf life is `POSTHARVEST_GRADED_SHELF_LIFE_DAYS = 7` (postharvest.ts:154).
