# Findings and fixes - honey grade / buyer bands

Severity: **High** = wrong money or blocked loop; **Medium** = price/capacity wrong or hidden; **Low** = redundancy/reporting. Evidence is source-level with live-caller chains; no runtime probe was run (rerun rules).

## F-20-01 - Medium - Reliable-band capacity is granted with a 0% premium when no standing is persisted

**Evidence.** `src/farmbench/tools/livestock/registry-livestock-sales.ts:1104-1134`: with no persisted bands, `worst` defaults to `reliable` and `authoritativeBand` resolves to `reliable` (capacity 500 lb), but `buyerPremiumPct = bands.length === 0 ? 0 : buyerStandingPremiumPct(authoritativeBand)` returns 0 instead of 2. The price multiplier from the same gate is applied at line 1241.

**Impact.** A new farm is paid 2% less than its own band implies; band and premium disagree inside one code path.

**Fix.** `const buyerPremiumPct = buyerStandingPremiumPct(authoritativeBand);` - the empty case is already covered by the band default.

## F-20-02 - Medium - Channel capacity bands are enforced but never previewed

**Evidence.** Caps 2,000/500/100 lb are set at `registry-livestock-sales.ts:1126-1131` and enforced by `buyerChannelGate` (1153-1165). Observation publishes only grade and premium (`src/farmbench/engine/observe-views.ts:1291-1302`), and `manage_bees standing` (`registry-livestock-bees-actions.ts:1630-1689`) publishes neither cap nor a no-settle quote.

**Impact.** The agent plans a sale blind and learns the cap only from a refusal.

**Fix.** Publish `channelCapacityLb` in the apiary slice and add a `quote` action that runs `buyerChannelGate` without settling.

## F-20-03 - Low - `BuyerStanding.premiumPct` is redundant, not unused; persisted records omit it

**Evidence.** `apiary-quality.ts#buyerStanding:535` computes it; `registry-livestock-bees-actions.ts:1665` reads it in the standing readout; the honey sale re-derives it with `buyerStandingPremiumPct(band)` (`registry-livestock-sales.ts:1133`). The harvest-persisted standing (`registry-apiary-harvest.ts:331-342`) stores score/band/counters but not `premiumPct`/`inspectionFrequency`; `withDerivedApiaryStanding` (`specialty-contracts.ts:174-183`) stores the full record.

**Impact.** Two ways to get the same number; a stale persisted field is harmless today only because the sale ignores it.

**Fix.** Either delete the field and always derive, or persist and document it as a display cache.

## F-20-04 - Low - `honeyQualityMultiplier` does not exist; two grade-multiplier tables agree by value only

**Evidence.** Grep over `src/farmbench/**` finds no `honeyQualityMultiplier`. `apiary-quality.ts#honeyGrade:164-169` has a local `multipliers` table; `grade-discounts.ts#GRADE_DISCOUNTS` is the canonical table used at sale (`registry-livestock-sales.ts:1587` through `productGrade`). Values currently match (A 1, B 0.9, C 0.72, processing 0.4).

**Impact.** No price error today; a future edit to either table silently splits the booked value from the sale price.

**Fix.** Make `honeyGrade` read `GRADE_DISCOUNTS` (or `GRADE_MULTIPLIERS`) instead of a local table.

## F-20-05 - Low - Observation shows the lead hive's honey grade, settlement uses the worst

**Evidence.** `observe-views.ts:1270-1282` grades `state.apiary[0]`; `registry-livestock-sales.ts#honeyStateGrade:226-241` takes `worstGrade` over every apiary entry (and a declared grade may only lower it).

**Impact.** The displayed grade can be better than the grade that will settle, so the agent may commit a lot expecting a higher price.

**Fix.** Use `worstGrade` over all entries in the observation, as the sale does.
