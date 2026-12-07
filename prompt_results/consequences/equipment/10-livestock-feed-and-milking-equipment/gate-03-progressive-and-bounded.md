# Gate 3 — Progressive and bounded

Verdict: **Partially verified**.

| Process | Bound | Symbol | Evidence |
|---|---|---|---|
| SCC discount | threshold bands | `MILK_SCC_THRESHOLDS`, `milkSccDiscountFactor` (`engine/dairy-operations.ts`) | source-verified (symbols) |
| Tank spoilage | share bounded | `milkSpoilageShare`, `tankDumpShare` (`dairy-operations.ts`) | source-verified (symbols) |
| Cooler capacity | ambient-dependent | `servicedCoolerCapacityCPerTick` (`:283`) | source-verified |
| Ration switch penalty | bounded | `rationSwitchPenalty` (`engine/livestock-ration.ts:460`) | source-verified (symbol) |

Exact clamps were not read line-by-line; no unbounded behaviour is asserted.
