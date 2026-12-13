# Stage 7 - Profit

How do premium, high-SCC, warm-tank, withdrawn and missed-milking strategies compare through dumped units, realized price, inventory, cash and NAV?

Evidence class: **source-verified unit mechanics only**. **No 365-day run was executed**; no seed, NAV or profitability claim. Economic viability: **not established**.

## Source-verified mechanics

| Strategy | Mechanism | Direction | Exact symbol |
| --- | --- | --- | --- |
| Premium | fat/protein at/above reference, SCC <= 200, tank <= 4 C | `milkGrade` premium at net >= 0.95; processor ceiling 1.25x | `src/farmbench/engine/dairy-operations.ts#milkGrade`, `#milkOutletBlock` |
| High SCC | SCC 200-400 | discount via `milkSccDiscountFactor`/`sccPriceAdjustmentCentsPerCwt`; > 400 dumped | same |
| Warm tank | > 4 C | sale blocked entirely (`TEMPERATURE`/`COOLER_FAILURE`); production reduced by dump share above 4 C | `#milkAndBlock`, `#tankDumpShare` |
| Withdrawn | treatment active | milk dumped per head, sale blocked | `src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed` |
| Missed milking | `missedSessions` | `missedMilkingFactor` lowers yield; mastitis risk rises | `#missedMilkingFactor`, `#mastitisRiskFromMissedMilking` |
| Mastitis | clinical | SCC uplift, treatment cost, withdrawal | `#mastitisSccUplift`, `src/farmbench/engine/herd-health-programme.ts#runHealthDiagnostic` |

## Assessment

The quality levers are monotone and priced: premium raises the multiplier up to the outlet ceiling, SCC discounts it and dumps above 400, a warm tank destroys the sale, withdrawal blocks it, and missed milkings reduce yield. Costs are the diagnostic fee, the vet treatment, the 900-cent emergency cool, the 4,500-cent cooler service and the 2,500-cent lawful disposal of refused milk. F1 and F3 affect how reliably a strategy is priced (masked warm herd; unenforced tank cap), but no profitability conclusion is possible from source alone. A fixed-seed 365-day `realism_v1` run with `individual` detail would be required.
