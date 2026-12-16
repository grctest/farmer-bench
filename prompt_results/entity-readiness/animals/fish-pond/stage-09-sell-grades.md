# Stage 9 - When to sell and price by grade; unsellable fish

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `sell_fish` | source-verified | pass |
| Reachable | Fish outlet reads the lot | source-verified | pass |
| Executed | `FISH_CENTS_PER_LB = 500` is catalog-authoritative (`fish-cents-per-lb` in `PROVISIONAL_REGISTER`); `fishProvisionalPrice` resolves the row | source-verified | pass |
| Effective | Price = 500c/lb x grade multiplier x 1.5 lb/fingerling | source-verified (constants) / not re-probed (settlement) | partial |
| Observable | Grade and price on the lot | source-verified | pass |
| Settled | `fishLotConsumptionBlock` blocks grade-C lots - **the only fish outlet refuses grade-C** | source-verified | partial (FP-06) |
| Repeatable | Double sale prevented by lot consumption | source-verified | pass |

**Verdict.** Partial: the 500c/lb authority is correct (the old 180c premise has no implementation), but FP-06 means a grade-C harvest may be unsaleable at the only outlet with no disposal path documented here.
