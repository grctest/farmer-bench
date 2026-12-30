# Stage 8 — Products and quality grading

## Scope

Milk at the real component/SCC price plus beef-calf, cull-cow and manure; verify
Wood curve output, the 305-day/RHA arithmetic, Class III 1750–1950 ¢/cwt, protein
3.1 % @ 210 ¢/lb, butterfat 3.8 % @ 245 ¢/lb from persisted components, SCC
discount/reject bands, persisted grades, and that temperature/withdrawal block
before grading.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Catalog prices | `catalog/data/products/livestock.json`: `milk` 19 ¢/lb, `beef-calf` 150,000 ¢/head, `cull-cow` 140,000 ¢/head, `manure` 2 ¢/kg | source-verified |
| Catalog note | milk note states Class III midpoint $18.50/cwt = 18.5 ¢/lb rounded to 19, and that the prior 42 ¢/lb value was wrong | source-verified |
| Yield per tick | `livestock-tick-helpers.ts#productUnitsPerHead`: `dailyMilkKg(wood, milkings)` × lb/kg × missed × (1−dumpShare) × 1.1 TMR boost × (1−0.2·mastitis) × yieldMultiplier × wildlife × parlor condition, divided by 4 ticks | source-verified |
| Components | `dairy-operations.ts#deriveMilkComponents`: fat 3.2→4.0 %, protein 2.9→3.15 % by DIM, docked by mastitis/SCC | source-verified |
| Pricing | `#milkSettlementMultiplier` + `#milkComponentPricing`: protein/fat adjustment against the 1,850 ¢/cwt midpoint, SCC adjustment, skill factor; `milkPayableCeiling` 1.25 processor | source-verified |
| Grade | `dairy-operations.ts#milkGrade` (premium/standard/utility) from net multiplier and reasons; persisted on the lot as `grade` alongside `milkFatPct`, `milkProteinPct`, `scc`, `netPriceMultiplier` | source-verified |
| Lot truth at sale | `sellLivestockProduct` reads `settledMilkPricingFromLots` — frozen collection quality; caller `grade`/`milkFatPct`/`scc` are ignored; `aggregateMilkLotQuality` is quantity-weighted / worst SCC | source-verified |
| SCC bands | `sccPriceAdjustmentCentsPerCwt`: +40 ≤100k, −75 in 350–500k, reject ≥750k or positive screen (units converted from thousands) | source-verified |
| SCC conflict | collect gate `sccLimit: 400` dumps before the 500–750k reject tier can be reached | source-verified |
| Temperature / withdrawal order | collect checks hold/screen/withdrawal and `milkAndBlock` BEFORE the lot is minted; sale `milkOutletBlock` rejects `DUMPED`/`SCC_REJECTED`/`LOT_BLOCKED` before settlement; then applies multiplier and dump share | source-verified |
| Warm tank at collect | `milkAndBlock` 4 °C branch drops the full bucket | source-verified |

## Evidence matrix

| Gate | Result | Class |
|---|---|---|
| Exposed / schema | pass — `manage_livestock collect`, `sell_product`, `milk_screen` | source-verified |
| Reachable | pass — parlor + tank + feed allow production; catalog products saleable | source-verified |
| Executed | wired — collect mints a lot, sale settles with persisted multiplier | source-verified |
| Effective | partial — component/SCC math works but collect SCC 400 and warm-tank full dump distort realised revenue (F-01/F-03) | source-verified |
| Observable / recoverable | pass — lot fields and `netPriceMultiplier` exposed; enabling tools named | source-verified |
| Settled / durable | pass — quality persisted on the lot; settlement reads lot truth | source-verified |
| Repeatable / economical | not probed | — |

## Findings

- **F-01 (High):** any tank temp >4 °C dumps the whole stored milk pool at
  collect; the 4–9 °C graded sale multiplier is bypassed.
- **F-03 (High):** collect's 400k SCC dump makes the calibrated 500–750k reject
  tier unreachable and narrows the 350–500k penalty band to 350–400k.
- **F-12 (Low):** prompt's 42 ¢/lb milk price is stale; source is 19 ¢/lb
  (consistent with the Class III midpoint).
- Source-derived arithmetic: 305-day Wood sum at band max = 25,354 lb (inside
  RHA band); midpoint = 23,453 lb (below — see F-08).

**Stage outcome:** source-verified; two high-revenue defects open.
