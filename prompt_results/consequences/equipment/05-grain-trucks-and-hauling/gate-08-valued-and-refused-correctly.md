# Gate 08 — valued-and-refused-correctly

Valued and refused correctly — every sale, processing, donation, disposal and collateral path consumes the same persisted condition, grade and safety truth.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Grain outlets + truck sale/auction/collateral | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `src/farmbench/engine/machinery.ts#auctionSettlement` |
| Registration/availability predicate | Every outlet consumes same payload/quality/contamination/safety/condition truth; caller overrides rejected | caller-override refusal |
| Handler | Received-lot provenance `L-<order.id>-ELEV` prices uniformly across buyers | uniform provenance pricing |
| Engine mutation | MISSING — trailer-bed chemical/feed cleanout verification helper with live haul caller not verified; contamination removal between lots is convention rather than recorded cleanout state | MISSING — trailer cleanout record helper |
| Scheduler/Night caller | N/A — valuation at sale time | sale-time gate |
| Persisted state | Source/received lot ids, handling tickets, truck condition persisted | lot + ticket + machine state |
| Observation/alert | Grade/provenance/condition observations explain discount/refusal | valuation observations |
| Recovery action | Cleaning one trailer does not launder other lots (lot-scoped provenance) | lot-scoped recovery |
| Buyer/disposal gate | Caller payload/price/grade, lot split/merge, relabel, alternate buyer, donation/feed diversion, custom haul, insurance/salvage, forced sale and ownership transfer all consume the same gate | anti-laundering gate |
| Ledger/NAV settlement | Proceeds/collateral settle once; forced-liquidation NAV reflects history | `src/farmbench/engine/scoring.ts#forcedLiquidationNav` |

Verdict: Partially functional

Evidence class: source-verified
