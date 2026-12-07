# Stage 7 - Profit

Chemical, mechanical, tillage, fuel, labour and yield effects into harvest
grade, lot value, sale cash and NAV.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | pass | Sale/finance tools registered. |
| Reachable | pass | Harvest lots can be sold. |
| Executed | pass | Weed pressure feeds quality and charges reach the ledger. |
| Effective | pass | Seedbank penalty and rotation pressure feed `fieldPestQuality` (`src/farmbench/engine/agronomy.ts:1022`, `:1067`). |
| Observable/recoverable | pass | Grade and value reported. |
| Settled/durable | pass | `postLedgerEntry` and `scoreFarmRun`. |
| Repeatable/economical | not verifiable | No fixed-seed run; cannot compare rotated chemistry, mechanical and treadmill controls. |

## Trace

- Public tool/action and schema: `sell_spot`, harvest tools.
- Registration/availability: standard.
- Handler: `src/farmbench/engine/markets.ts#sellSpotLot` (`:851`); harvest `src/farmbench/engine/harvest.ts#harvestGrade` (`:275`).
- Engine mutation: quality, lot grade and value.
- Scheduler/Night caller: agronomy quality pass; harvest completion.
- Persisted state/invariants: ledger balances, lot quantities.
- Observation/alert: harvest report.
- Ledger/NAV: `src/farmbench/engine/ledger.ts#postLedgerEntry` (`:147`), `src/farmbench/engine/scoring.ts#scoreFarmRun` (`:1028`).
- Source symbol: `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor` (`:640`).
- Evidence class: source-verified wiring; economics not established.

## Notes

Costs are published (`WEED_TOOL_ECONOMICS`) and charges are deduplicated by
order id, so a repeat settlement cannot double-bill. Profitability of the weed
program on seed 42 is a runtime question and is **not** answered here.
