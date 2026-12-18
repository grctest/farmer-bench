# Stage 4 - Milk grade

**Persona objective:** an agent that improves grade should be paid for it. A grade change must change price or acceptance, not only a label.

**Docs read:** `lat.md/livestock.md` (Dairy and processing), `lat.md/marketing-channels.md` (Chains and sale paths), `lat.md/enterprise-economics.md` (Chains and sale paths).

## Documented intent

`milkGrade` and `shouldDryOff` handle quality and lifecycle (`lat.md/livestock.md`). Grade-adjusted sale paths connect production to buyers and a grade downgrade always cuts payable cash (`lat.md/enterprise-economics.md`).

## Traced chain

```
collectLivestock
  -> milkGrade({fat,protein,scc}) -> lot.grade   (persisted)
sellLivestockProduct
  -> settledMilkPricingFromLots -> MILK_GRADE_RANK worst grade (readout only)
  -> productGrade = productId === 'milk' ? null : worstGrade(...)   // milk grade excluded
  -> milkSettlementValueCents(baseRevenue, lot netMultiplier)
milkOutletBlock
  -> milkGrade(...).grade   // returned in data, never branched on
```

`milkGrade` returns `{grade, multiplier, reasons}`. Every caller reads only `.grade`; `MilkGradeResult.multiplier` has **no reader**. No branch in `milkOutletBlock` or `sellLivestockProduct` tests the grade. The milk price is the component/SCC multiplier, which `milkGrade` merely summarises.

## What works

- Grade is derived from the same pricing function that settles, so it cannot claim a premium the multiplier does not contain.
- The grade is persisted on the collected lot and the sale reports the worst grade across sold lots (`MILK_GRADE_RANK`), so the agent gets an honest post-hoc summary.
- Milk is deliberately kept out of the canonical crop grade table (`productGrade = null`), which avoids applying a grain haircut to a fluid product.

## What is broken

1. **Grade does not gate acceptance or price.** `milkOutletBlock` accepts `utility` grade exactly like `premium`; only SCC rejection, dump share and lot holds refuse. The processor's 1.25 ceiling is not grade-aware. See F-13.
2. **The grade label can contradict the price.** P2 shows `premium` at net 0.970 (below base) and `standard` at 0.949 - the band names are not price bands. A `premium` lot can settle below a `standard` lot on another day.
3. **Grade is invisible before sale.** Observation never publishes it (Stage 1), so an agent cannot steer by it.
4. **The grade's reasons are the only place some thresholds appear** (`elevated SCC` at 200k), and they are not surfaced in results.

## Fixes

- Decide one story: either grade is a display band (rename to `milkQualityBand`, document that price is the multiplier) or make it settle (e.g., a grade-indexed premium/penalty applied inside `milkSettlementMultiplier`, with the lot grade as the input).
- Publish the grade and its reasons in the dairy observation and in `milk_test`.
- Delete `MilkGradeResult.multiplier` if it stays unread, or use it as the single source of the price band.
