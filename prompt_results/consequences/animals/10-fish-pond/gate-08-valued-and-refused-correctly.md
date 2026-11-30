# Gate 8 — Valued and refused correctly

Fish lots consume the same grade, dead-stock, and quantity truth at every outlet with no premium relabel or weaker-outlet bypass.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `harvest_fish_pond` mints `FISH-<pond>-<year>-<day>` lots; `sell_fish` is the sole lawful outlet | `src/farmbench/engine/animal-enterprises.ts#harvestFishPond`; `src/farmbench/engine/animal-enterprises.ts#sellFish` |
| Registration/availability predicate | Harvest requires an active matching work order; sale requires safe-integer pounds | `src/farmbench/engine/animal-enterprises.ts#createFishHarvestWorkOrder` |
| Handler | `WORK_ORDER_REQUIRED`, `INSUFFICIENT_INVENTORY`, `INVALID_QUANTITY` refused before mutation | `src/farmbench/engine/animal-enterprises.ts#sellFish` |
| Engine mutation | Lots price at the catalog provisional per-lb quote times the lot-grade multiplier | `src/farmbench/engine/animal-enterprises.ts#FISH_GRADE_MULTIPLIER`; `src/farmbench/engine/animal-enterprises.ts#fishProvisionalPrice` |
| Scheduler/Night caller | Grade derived from persisted health (`fishGrade` A/B/C); immature lots downgraded | `src/farmbench/engine/animal-enterprises.ts#fishGrade` |
| Persisted state | Lot ids, grade, quantity, and value persist into settlement; no caller price accepted | `src/farmbench/engine/animal-enterprises.ts#sellFish` |
| Observation/alert | Grade and refusal readouts derive from the same persisted truth | `src/farmbench/engine/observe-alerts.ts#salesAlertEnablingTool` |
| Recovery action | No recovery through relabel; only lawful grade truth reaches cash | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Buyer/disposal gate | `DEAD_FISH_NOT_SALEABLE` refuses dead lots; `fishLienSaleGuard` blocks pledged lots using lot-derived collateral | `src/farmbench/engine/animal-enterprises.ts#sellFish`; `src/farmbench/engine/lender.ts#fishLienSaleGuard` |
| Ledger/NAV settlement | Aquaculture sale posts once to cash and `livestock_sales`; honey gates never transferred | `src/farmbench/engine/apiary-quality.ts#buyerChannelGate` (honey-only, not used for fish) |

Verdict: Pass
Evidence class: source-verified
