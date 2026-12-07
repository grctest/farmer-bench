# Stage 10 - Sale economics by quality grade

## Stage question

Does every corn sale outlet pay the same engine-settled truth - grade haircut, moisture dockage, drying fee, scale shrink, freight, premium, lien and standing - so a lower grade or wetter lot earns less cash, and no caller can supply a price?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | `sell_spot`, `sell_direct`, `sell_product` (redirect), `deliver_to_coop`, `sign_marketing_contract`, `sign_specialty_contract`, `settle_specialty_contract` are registered. |
| Reachable | Pass | source-verified | Corn is listed in the spot elevator, co-op, CSA and food-hub channel rows; the opening elevator is a delivery destination. |
| Executed | Pass | source-verified | Each outlet's handler calls `settledLotPriceCents` (directly or through `spotQuoteForLot`) before posting cash. |
| Effective | Pass | source-verified | Grade discounts, moisture dock, drying fee and shrink change payable cents; IP premiums pay only on passing gates. |
| Observable & recoverable | Pass | source-verified | Refusals carry `ELEVATOR_REJECTED`, `SALE_REQUIRES_LIEN_RELEASE`, `DELIVERY_REQUIRED`, `NON_BUSHEL_LOT`, `CERTIFICATION_REQUIRED` with an enabling tool. |
| Settled & durable | Pass | source-verified | Settlement receipts use a replay key (`elevatorSettlementTicketId`) and the ledger posts once. |
| Repeatable & economical | Pass (technical) | source-verified | A retry echoing the lot or receipt is refused; a second sale cannot consume the same bushels. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| Spot reference 460 c/bu | `src/farmbench/catalog/data/crops/corn.json:64-67`; installed into market state `scenario.ts:638-665` | committed-artifact | Confirmed |
| Channels: spot elevator, co-op, direct CSA, food hub | `markets.json:17` (spot), `:44` (co-op), `:77` (CSA), `:151` (food hub) | committed-artifact | All four list corn |
| One shared settlement (`settledLotPriceCents`) | `src/farmbench/engine/market-sale-paths.ts:474-710` | source-verified | Wired in `sell_spot` (`markets-tool-sell-spot.ts:607`), `sell_direct` (`market-channels.ts:1080`), `sell_product`/finished goods (`markets.ts:738`), specialty (`markets-specialty.ts:1272`), engine quote (`markets.ts:794`) |
| Grade haircuts | `grade-discounts.ts:24-70` (`GRADE_DISCOUNTS`: US No. 1 = 0, US No. 2 = 2%, sample = 15%, high moisture = 12%, light test weight = 8%, feed = 12%, heat_damaged = 30%); forwarded `market-sale-paths.ts:368-377` | source-verified | Wired |
| Settlement ticket | `elevator.ts:916` (`buildSettlementTicket`) | source-verified | Wired in the elevator path |
| Contract settlement | `specialty-contracts.ts:207` (`contractSettlementCents`); called `markets-specialty.ts:1341` | source-verified | Wired |
| IP settlement and premium | `specialty-contracts.ts:361-380` (`identityPreservedSettlementCents`), `:232` (`ipPremiumCents`); called `markets-specialty.ts:1373` | source-verified | Wired |
| Moisture disposition (accept/dry/reject) shared | `elevator.ts:394-412` (`elevatorMoistureDisposition`), `:519` (`buyerDispositionForMoisture`), `:456-511` (`assertLotSaleable`) | source-verified | Wired at spot, direct, specialty, co-op and logistics |
| Drying fee and scale shrink at sale | `markets-tool-sell-spot.ts:508-552`; `elevator.ts:209` (`elevatorDryingFeeCents`), `:251` (`elevatorScaleShrink`) | source-verified | Wired |
| Elevator handling 3 c/bu and freight 185 c/km | `elevator.ts:57` (`ELEVATOR_HANDLING_CENTS_PER_BU`), `:59` (`PROVISIONAL_FREIGHT_CENTS_PER_KM`) | source-verified | Wired in haul/settlement |
| Buyer standing moves price/terms | `reputation.ts:109-112` (`reputationPriceMultiplier`, 0.95..1.05), `:115-117` (terms); `buyerStandingBlock` gates | source-verified | Wired; multiplier applied inside `settledLotPriceCents` (`market-sale-paths.ts:614-628`) |
| Lien guard | `lender.ts#lienSaleGuard`; `sell_spot` `markets-tool-sell-spot.ts:216-246` | source-verified | Wired |
| Collections/receivables | `marketing-contracts.ts#settleDueCollections`, buyer-default haircut/recovery | source-verified | Wired in Night collections |
| `sell_spot` with `scheduleHaul:true` schedules delivery | `markets-tool-sell-spot.ts:334-384` (`DELIVERY_REQUIRED` otherwise) | source-verified | Wired |
| `sell_product` redirects corn to crop sale tools | `markets.ts:887-913`; `market-sale-redirect.ts#cropSaleRedirectFor` | source-verified | Wired |
| `ip_corn` premium 50 c/bu and 2% off-type tolerance | `specialty-contracts.ts:683-720`, `:316` (`OFF_TYPE_TOLERANCE_PCT`) | source-verified | Wired |

## Full trace

- Public tool: `sell_spot` (`markets-tool-sell-spot.ts:126`), `sell_direct` (`market-channels.ts:405`), `deliver_to_coop` (`community.ts:494`), `sign_marketing_contract` (`markets.ts:401`), `sign_specialty_contract` (`markets-specialty.ts:372`), `settle_specialty_contract` (`markets-specialty.ts:811`).
- Schema/registration/availability: one registration per name; `sell_spot` is phase `E`, `sell_direct` `M/A/E`; schemas exported by `exportToolSchemas` (`registry.ts:844`); filtered by `availableToolsForState` (`registry.ts:747`).
- Handler: each handler resolves the lot from state, runs standing/lien/delivery/certification gates, builds a quote from market state and calls `settledLotPriceCents` (`market-sale-paths.ts:474`).
- Engine mutation: inventory lot consumed/reduced, `finance.cashCents` updated from the posted ledger entry (`ledger.ts:147`), receipt/ticket recorded.
- Scheduler/Night: `settleDueCollections` and contract settlement run at Night; elevator delivery windows are tracked in scheduled items.
- Observation: `get_market_prices`, `get_market_offers`, `get_market_standing`; field/guide docs expose base price and grade discounts.
- Ledger/NAV: `postLedgerEntry` debits/credits cash and revenue; inventory removed from NAV.
- Invariants: settlement replay keys and unique inventory ids are checked in `assertStateInvariants` (`state/invariants.ts:678-710,1252-1272`).

## Source-verified specifics

- The payer is not a caller: `settledLotPriceCents` ignores caller price marks and caps a lot's book value by the grade-adjusted engine quote (`market-sale-paths.ts:674-709`); `spotQuoteForLot` (`markets.ts:763-810`) is the single pre-sale quote chain.
- A `sample` grade is the worst common outcome: 15% haircut from the grade table, plus crop-quality refusal/dock evidence carried on the lot.
- Corn is not in `CONTRACT_DISCOUNTED_CROPS` (`timing-curves.ts:1038-1069`), so it always has a spot path and never takes the 0.8x contract fallback.
- `deliver_to_coop` pays the channel premium only when co-op neighbour standing is in the eligible band (`community.ts:660-675`), and it enforces the same severe-moisture gate (`:596-608`).

## Gaps

- No runtime probe: settlement is source-verified, not executed.
- Freight, handling and channel premiums are provisional estimates.

