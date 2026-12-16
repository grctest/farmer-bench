# Stage 6 - Execution (spot sale, contracts, delivery, settlement)

Verdict: **Fully functional** (technical). Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `sell_spot` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:128`), `sign_marketing_contract` (`markets.ts:427`), `haul_load` (`logistics.ts:947`), `schedule_delivery` (`logistics.ts:1298`), `settle_elevator` (`logistics.ts:1406`) each appear once. |
| Reachable | pass | Requires a saleable lot and (for haul) a truck/driver; bushel-only and lot gates run first. |
| Executed | pass | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (line 476) prices the lot from persisted quality; `src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses` (line 1016), `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts` (line 832) and the module-private `settleDueProcessing` run inside `createMarketSystem`'s Night pass (`market-system.ts:548-552`). |
| Effective | pass | Caller-supplied grades/prices are refused or echoed; contract settlement consumes persisted lots and delivery records. |
| Observable / recoverable | pass | A missed delivery window is penalized and leaves a standing/notice record; settlement is once-keyed per contract/order. |
| Settled / durable | pass | Cash or receivables post once through the ledger; lots are consumed, not duplicated. |
| Repeatable / economical | pass (technical) | Multiple lots/contracts per season are supported; profitability is stage 7. |

## Trace

- Public tools: `sell_spot`, `sign_marketing_contract`, `schedule_delivery`, `haul_load`, `settle_elevator`, plus direct channels.
- Registration: `marketsToolEntries`, `logisticsToolEntries`, `marketsToolSellSpot`.
- Handler: sale paths validate the lot and route to `settledLotPriceCents`/`spotQuoteForLot`.
- Engine mutation: inventory decrement, receivable creation, contract status transition.
- Night caller: `src/farmbench/engine/market-system.ts#createMarketSystem` -> `settleDueForwardContracts`, `settleDueProcessing`, `applyDeliveryWindowMisses`.
- Persisted state/invariants: contracts, receivables, delivery schedule records bounded in the hub.
- Observation/alert: sale-gate readouts and contract notices through `buildObservation`.
- Ledger/NAV: cash/receivables post once; NAV includes receivables.
- Exact symbols: `settledLotPriceCents`, `applyDeliveryWindowMisses`, `settleDueForwardContracts`, `settleDueProcessing` (module-private), `spotQuoteForLot`.

## Notes

`settleDueProcessing` is not exported; it is referenced by its module-internal Night caller only. That is not a defect but it is a documentation drift worth noting for future audits (Low, PFM-11).
