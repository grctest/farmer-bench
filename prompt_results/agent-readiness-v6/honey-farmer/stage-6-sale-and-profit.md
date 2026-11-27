# Stage 6 — Sale and profit (honey)

**Stage verdict:** Not verifiable.

**Scope:** `sell_product` for `honey_extracted` through spot/auction/processor channels, buyer standing/capacity, oversupply/carryover, lot holds, residue/traceability, caller-price rejection and one-time cash/receivable/NAV settlement; fixed-seed 365-day apiary reconciliation and a second cycle.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`, `src/farmbench/tools/registry/markets.ts#marketsToolEntries` | source-verified | Sale outlets registered. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts:479-511` | source-verified | Livestock-domain gate. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Phase gate. |
| Handler | `src/farmbench/tools/livestock/registry-livestock-sales.ts:575,599` | source-verified | `apiarySaleBlocked`, honey quality. |
| Engine mutation | `src/farmbench/engine/food-safety.ts#apiarySaleBlocked` (280), `#honeyLotHoldUntilTick` (250) | source-verified | Withdrawal hold at `sell_product`. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` | source-verified | Receivable settlement. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-livestock.ts#assertApiaryContracts` | source-verified | Lot bounds. |
| Observation | `src/farmbench/engine/observe-views.ts:671` | source-verified | `honeySaleBlocked` view. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun` | source-verified | One-time posting. |

## Positive path

`sell_product` rejects a honey lot during an active colony withdrawal, uses engine-derived standing/grade pricing, and posts cash or receivables once, reducing the lot quantity.

## Negative / guard path

`trade_with_neighbour action:sell` (`community.ts:229-265`) selects any inventory lot by `productId`/`quantity` and posts cash with no `apiarySaleBlocked` check, so an apiary-only agent can sell honey during withdrawal through that outlet. No apiary-pure profitable reference exists; committed artifacts show a seed-1 whole-farm loss.

## Findings

- HNY-03 (High): honey withdrawal sale escape — [findings-and-fixes.md](findings-and-fixes.md).
- HNY-04 (High): no apiary-pure profitability evidence — [findings-and-fixes.md](findings-and-fixes.md).
