# Stage 7 - Profit and repeatability

Can a fixed-seed 365-day outlet-discipline strategy complete a second sale cycle and reach terminal state, and how do wrong-routing, blocked sales and missed pickups change net cash?

Evidence class: **source-verified mechanics only**. **No 365-day run was executed**; no seed, NAV or profitability claim. Economic viability: **not established**.

## Source-verified mechanics

| Strategy | Mechanism | Cash effect | Exact symbol |
| --- | --- | --- | --- |
| Processor routing | receivable at pickup-day price, settled later | payout x head - book value | `src/farmbench/tools/registry/markets.ts#marketsToolEntries` |
| Auction routing | immediate net after commission/yardage/shrink/spread | net now | `src/farmbench/engine/livestock-processing.ts#cullSettlementCents` |
| Wrong routing | lower grade/price basis (spent hens vs cull-cow, species-specific), worse standing multiplier | lower payout | `markets.ts` price branches |
| Blocked sale | shared gate returns before mutation | 0 now, holding cost continues | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` |
| Missed pickup | scheduled item not due -> receivable stays; due test is absolute-day | delayed cash, NAV keeps receivable | `src/farmbench/engine/market-system.ts#settleDueProcessing` |
| Repeat cycle | buy replacement -> grow/finish -> route -> settle -> buy again | repeatable while cash and housing allow | stages 2-6 |

## Assessment

Second-cycle repeatability is structurally supported: each outlet removes head, posts cash or receivable, and the settlement removes the scheduled item, leaving no permanent lock. F1 (pickup-day capacity not reserved) can overbook a future day or falsely block a booking; F2 (unbounded pickupDay) can crash the night invariant for an out-of-contract input; F3 (deadstock hint) can strand a herd. No profitability conclusion follows from source; a fixed-seed 365-day `realism_v1` run with `individual` detail would be required.
