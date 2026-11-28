# Stage 6 — Execution — price-forecast marketer farmer

**Stage verdict: Fully functional by source.**

Recorded persona parameters (not probed): fixed seed example `--seed 1`, ruleset `standard` (`realism_v1` differences noted separately), default opening scenario, 365-day horizon / 1,460 ticks.

Every row below is labelled **source-verified** or **committed-artifact**; runtime behavior is **not re-probed** in this audit.

## Evidence matrix

| Public tool / action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Scheduler / Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `sell_spot` | lotId, buyer, optional price args | markets registry (`markets-tool-sell-spot.ts`) | graded-lot quote via `spotQuoteForLot`/`settledLotPriceCents`; caller price cannot lift realization | cash/receivable and inventory post once | grade, price and ignored args reported | source-verified |
| `sign_marketing_contract`, `schedule_delivery`, `haul_load`, `settle_elevator` | contract/delivery ids, quantities | markets + logistics registries | bookings/windows and elevator settlement persist; receivables on delivery | `applyDeliveryWindowMisses` / `settleDueForwardContracts` at Night | missed-window standing and penalties disclosed | source-verified |
| direct channels | buyer/channel args | market channel registries | state-derived buyer standing and channel premium | cash/receivable at settlement | same grade gates as spot | source-verified |

## Complete trace

Every sale outlet prices through `settledLotPriceCents` (`engine/market-sale-paths.ts:205`), so caller prices, grades and transport claims cannot improve realization. Delivery windows, elevator settlement, forward collections and missed-window penalties have live Night callers (`applyDeliveryWindowMisses`, `settleDueForwardContracts`). Rejections do not partially consume inventory. No blocker at this stage.
