# Gate 08 — valued-and-refused-correctly

Valued and refused correctly — every sale, processing, donation, disposal and collateral path consumes the same persisted condition, grade and safety truth.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Grain outlets (elevator, contracts, direct) + equipment sale/auction/collateral | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Registration/availability predicate | Outlets read effective grade/contamination/safety/condition; caller grade/price ignored | `src/farmbench/engine/drying.ts#effectiveGradeForLot` |
| Handler | Cracked/wet/contaminated lots docked or refused uniformly | uniform dockage/refusal |
| Engine mutation | MISSING — prior-crop grain-path cleanout time/verification helper with live harvest caller not verified; contamination persists via lot quality rather than a dedicated cleanout record | MISSING — grain-path cleanout record helper |
| Scheduler/Night caller | N/A — valuation at sale time | sale-time gate |
| Persisted state | Lot quality + machine condition persisted to valuation | lot + machine state |
| Observation/alert | Dockage/refusal observations explain cause | valuation observations |
| Recovery action | Cleaning one path does not launder other lots (lot-scoped quality) | lot-scoped recovery |
| Buyer/disposal gate | Relabel, lot split/merge, alternate buyer, donation/feed diversion, insurance/salvage, forced sale and ownership transfer consume the same gate | anti-laundering gate |
| Ledger/NAV settlement | Proceeds/collateral settle once; forced-liquidation NAV reflects condition | `src/farmbench/engine/scoring.ts#forcedLiquidationNav` |

Verdict: Partially functional

Evidence class: source-verified
