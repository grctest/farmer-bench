# Gate 8 — Valued and refused correctly

Milk grade/SCC/spoilage and machine resale/auction/collateral consume the same persisted truth at verified outlets; alternate exits for refused milk are unverified.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Milk sale reads grade, SCC discount and spoilage | `src/farmbench/engine/dairy-operations.ts#milkSettlementMultiplier` |
| Registration/availability | Settlement multiplier registered on the sale path | `src/farmbench/engine/dairy-operations.ts#milkSettlementValueCents` |
| Handler | SCC discount factor derives from persisted SCC | `src/farmbench/engine/dairy-operations.ts#milkSccDiscountFactor` |
| Engine mutation | Dumped share removed before settlement | `src/farmbench/engine/dairy-operations.ts#tankDumpShare` |
| Scheduler/Night caller | No Night path revalues dumped milk | `src/farmbench/engine/livestock-tick.ts#dairyTankTick` |
| Persisted state | Machine resale reads post-repair condition + history | `src/farmbench/engine/machinery.ts#resaleValueAtCondition` |
| Observation/alert | Block reasons (`WITHDRAWAL`/`TEMPERATURE`/`SCC`) disclosed | `src/farmbench/engine/dairy-operations.ts#milkAndBlock` |
| Recovery | Repair-then-sell prices post-repair truth | `src/farmbench/engine/machinery.ts#auctionSettlement` |
| Buyer/disposal | Processor refuses/discounts unsafe milk | `src/farmbench/engine/dairy-operations.ts#milkGrade` |
| Ledger/NAV settlement | Forced liquidation cannot launder refused output | `src/farmbench/engine/scoring.ts#forcedLiquidationNav` |

MISSING — outlet parity: donation, feed diversion, custom slaughter, insurance, salvage
and collateral as exits for dumped/refused milk were not verified to consume
`milkGrade`/spoilage truth in the traced seams.

Verdict: Partial
Evidence class: source-verified
