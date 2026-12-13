# Stage 7 - Profit and repeatability

Can repeated daily and interval chores run across a 365-day season, do egg/litter/health/care effects change cash or NAV, do duplicate same-day calls fail safely, and is technical support separate from economic viability?

Evidence class: **source-verified mechanics only**. **No 365-day run was executed**; no seed, NAV or profitability claim. Economic viability: **not established**.

## Source-verified mechanics

| Question | Answer | Exact symbol |
| --- | --- | --- |
| Repeat daily chores? | Yes, but with no interval enforcement (F2): each call pays its cost and applies its effect. | `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` |
| Duplicate same-day/same-phase call? | Fails safely with `PRECONDITION_FAILED` before any payment. | same |
| Do effects change cash/NAV? | Egg lots increase inventory (sellable through `sell_product`), health and care change welfare/mortality, litter changes floor-egg contamination. | `#performSpeciesChore`, `#advanceSpeciesChoresNight` |
| Does mortality pickup help? | No: 1,200 cents for an unconsumed stamp (F1). | `#SPECIES_CHORES` |
| Net economics | Chore costs are 400-12,000 cents each; egg lots are valued at `EGG_CENTS_PER_DOZEN`; the repeatable health effect is cash-bounded. No profitability conclusion is possible from source. | `src/farmbench/engine/automation-effects.ts#EGG_CENTS_PER_DOZEN` |

## Assessment

The loop is technically repeatable and guard paths fail safely, but the interval bypass (F2) and the paid no-op (F1) distort the economics. A fixed-seed 365-day `realism_v1` run with `individual` detail would be required to establish persona profitability.
