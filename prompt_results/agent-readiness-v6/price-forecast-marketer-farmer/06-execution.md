# Stage 6 - Execution

**Verdict: Executed and Effective in source for the traced settlement paths; runtime not re-probed.**

Spot sales settle through the lot's persisted value and grade with caller price marks rejected; forward contracts create a receivable at delivery; delivery-window misses price a penalty; processor receivables settle once at Night.

## Trace

| Gate | Tool/action | Handler / engine | Evidence |
| --- | --- | --- | --- |
| Exposed | `sell_spot` | `markets-tool-sell-spot.ts` | source-verified |
| Exposed | `sign_marketing_contract` | `marketing-contracts.ts` via registry | source-verified (engine owner) |
| Exposed | `schedule_delivery` / `haul_load` / `settle_elevator` | `logistics.ts#logisticsToolEntries` | source-verified |
| Executed | lot quote | `spotQuoteForLot` (`markets.ts`), `settledLotPriceCents` (`market-sale-paths.ts`) | source-verified |
| Effective | grade and standing in the quote | `settledLotPriceCents` inputs (`markets-tool-sell-spot.ts:620-680`) | source-verified |
| Effective | caller price rejected | ignored sale price keys (`markets.ts:139-147`) | source-verified |
| Settled | inventory removal and cash | `sellSpotLot` (`markets.ts`) | source-verified |
| Effective | delivery misses | `applyDeliveryWindowMisses` (`market-system.ts:1026`) | source-verified |
| Effective | forward contracts | `settleDueForwardContracts` (`marketing-contracts.ts`) | source-verified |
| Effective | processor receivables | `settleDueProcessing` (`market-system.ts:1141-1180`) | source-verified |
| Observable | delivery bookings and queue | `scheduleHaulBooking` (`markets-tool-sell-spot.ts:348-370`) | source-verified |
| Repeatable | settlement once | schedule items removed after settlement (`market-system.ts:1170-1180`) | source-verified |
| Runtime | a sale season | not executed | not re-probed |

## Evidence matrix

| Claim | Symbol | Class |
| --- | --- | --- |
| Caller cannot set the sale price | `IGNORED_SALE_PRICE_ARGS` / `FINISHED_GOOD_PRICE_ARGS` (`markets.ts:139-147`) | source-verified |
| Direct-channel sale reads the same settled price | `market-channels.ts` `finishedPrice` path (`:840-900`) | source-verified |
| Delivery miss is priced | `applyDeliveryWindowMisses` (`market-system.ts:1026`) | source-verified |
| Processing receivable collects once | due filter, post, removal (`market-system.ts:1141-1180`) | source-verified |
| Contract settlement is due-date driven | `settleDueForwardContracts` (`marketing-contracts.ts`) | source-verified |

## Gaps

- The exact contract-signing schema and the haul-booking capacity path were not re-derived line by line; only the settlement owners were verified.

Setup: seed 42 recorded, `realism_v1`, default opening scenario, 365-day horizon. Runtime not re-probed.
