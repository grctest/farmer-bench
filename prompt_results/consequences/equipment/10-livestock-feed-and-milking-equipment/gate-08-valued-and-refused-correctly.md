# Gate 8 — Valued and refused correctly (feed/milking)

Milk grade/SCC/spoilage and machine resale/auction/collateral consume the same persisted truth; caller labels cannot clear it, but refused-milk outlet parity is unverified.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Milk sale/refusal; `sell_machine` / auction; collateral reads the same quote basis | `src/farmbench/tools/livestock/registry-livestock-sales.ts` (milk sale path), sale via `src/farmbench/engine/machinery.ts#auctionSettlement` |
| Registration/availability predicate | Grade and quotes derive from persisted SCC/temperature/spoilage/condition, never caller-supplied grade/price/condition | `src/farmbench/engine/dairy-operations.ts#milkGrade`, `#milkSccDiscountFactor`, `src/farmbench/engine/machinery.ts#machineSaleQuoteCents` |
| Handler | `milkGrade` -> `milkSccDiscountFactor` / `milkSettlementMultiplier` -> `milkSettlementValueCents`; spoiled/dumped share removed via `tankDumpShare` / `dumpedMilkLossCents`; machines via `resaleValueAtCondition` -> `auctionRealisedGrossCents` -> `auctionSettlement` | `src/farmbench/engine/dairy-operations.ts#milkSccDiscountFactor`, `#milkSettlementMultiplier`, `#milkSettlementValueCents`, `#tankDumpShare`, `#dumpedMilkLossCents`, `src/farmbench/engine/machinery.ts#resaleValueAtCondition`, `#auctionRealisedGrossCents`, `#auctionSettlement` |
| Engine mutation | `deriveMilkComponents` locks components from persisted health/ration truth | `src/farmbench/engine/dairy-operations.ts#deriveMilkComponents` |
| Scheduler/Night caller | N/A (point-of-sale computation over Night-persisted state) | — |
| Persisted state | SCC, mastitis pressure, tank temp/history, spoilage, withdrawal, machine condition/history, lien/lease/in-use flags | `src/farmbench/engine/dairy-operations.ts#MILK_SCC_THRESHOLDS`, `#mastitisSccUplift` |
| Observation/alert | Pre-sale grade/quotes expose discount/refusal before commitment | `src/farmbench/engine/dairy-operations.ts#milkGrade` |
| Recovery action | Prompt paid health work / cooler repair restores grade at cost; repair-then-sell reflects post-repair condition without compounding | `src/farmbench/engine/herd-health-programme.ts#recordHealthTaskOutcome` |
| Buyer/disposal gate | This gate's subject: processors refuse or discount unsafe milk; damaged/contaminated/leased/liened/in-use machines quote lower; forced sale uses the same path | `src/farmbench/engine/scoring.ts#forcedLiquidationNav` |
| Ledger/NAV settlement | Proceeds, discounts, dump losses and fees post once; NAV reads the same basis | `src/farmbench/engine/scoring.ts#computeNav` |

Gap (F-D6): donation, feed diversion, custom slaughter, insurance, salvage and collateral as alternate exits for dumped/refused milk were not verified to consume the same spoilage/quality gate — a weaker-outlet laundering risk recorded as a finding, not a pass.

Verdict: **Partially functional**

Evidence class: source-verified
