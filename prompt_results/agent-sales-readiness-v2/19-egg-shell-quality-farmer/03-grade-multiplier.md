# Stage 3 — Grade multiplier: is the egg shell grade actually consumed?

## What the docs promise

- [[lat.md/enterprise-economics.md#Enterprise economics#Chains and sale paths]]
  says `settledLotPriceCents` makes the engine quote authoritative, applies
  the grade table, and that caller prices cannot override them
  (enterprise-economics.md:39-41).
- [[lat.md/livestock.md#Livestock and apiary#Herds#Herd detail and withdrawal chain]]
  says a successful product sale reports lot lineage (livestock.md:31).

## Two different grade authorities

1. **`gradeMultiplier`**
   (`src/farmbench/engine/market-sale-paths.ts#gradeMultiplier`,
   market-sale-paths.ts:744-748) converts a label through
   `GRADE_MULTIPLIERS` (market-sale-paths.ts:729-737), which is derived from
   `GRADE_DISCOUNTS` (`src/farmbench/engine/grade-discounts.ts`,
   grade-discounts.ts:15-67).
2. **`qualityAdjustedPriceCents`**
   (`src/farmbench/engine/market-sale-paths.ts#qualityAdjustedPriceCents`,
   market-sale-paths.ts:397-405) applies `1 − gradeDiscountRate(grade)`
   directly from the same `GRADE_DISCOUNTS` table.

`gradeMultiplier` is **not on the egg sale path**. Its live callers are wool
(`animal-enterprises.ts:286`, `animal-care.ts:658`), carcass/processor grades
(`registry/markets.ts:1693-1713`, `registry-livestock-depth.ts:410/495/784/897`,
`livestock-processing.ts:1098`), and honey grade comparisons
(`registry-livestock-sales.ts:245`, `registry-apiary-harvest.ts:283-308`).

The egg grade is consumed through the second authority:

```
egg lot grade (registry-livestock.ts:1996-2012)
  → settledLotGrade = worstGrade(lots)         // registry-livestock-sales.ts:653-670
  → productGrade                              // line 673-676
  → settledLotPriceCents({grade})             // line 678-683
    → qualityAdjustedPriceCents               // market-sale-paths.ts:572-575
      → gradeDiscountRate                    // market-sale-paths.ts:379-381
```

So the answer to "is the shell grade consumed?" is **yes, via
`GRADE_DISCOUNTS`/`qualityAdjustedPriceCents`, not via `gradeMultiplier`**.
The two helpers agree numerically because both derive from the same table.

## The double discount

The same lot grade is applied a second time, through a private hard-coded
table, in `eggShellQualityMultiplier`:

- `eggLotShellMultiplier` (registry-livestock-sales.ts:252-257): B → 0.6,
  C → 0.5, anything else → 1.
- `GRADE_DISCOUNTS` (grade-discounts.ts:43-44): B → 0.1 discount (×0.9),
  C → 0.28 discount (×0.72).

For a grade-B lot the payable factor is `0.9 × 0.6 = 0.54`; for C it is
`0.72 × 0.5 = 0.36` before welfare/housing stages. The `eggLotShellMultiplier`
table is a second grade authority that is *not* derived from
`grade-discounts.ts`, contradicting the "one canonical grade table" design.

## Reachability of B/C lots

B/C lots are reachable even though shell quality cannot reach them: the egg
cold-chain/staleness pass steps stored lots down after 21 days (or 7/14 warm
days) in `src/farmbench/engine/species-husbandry.ts`
(species-husbandry.ts:1027-1072; constants at 64-70). A stored grade-B lot then
also poisons every later sale through the worst-lot floor (Stage 2 / F2).

## Assessment

- **Exposed:** lot grade in inventory, sale response.
- **Functional:** grade discounts reach cash.
- **Broken:** the grade is counted twice at two different rates, and the
  worst-lot aggregation means a lot that is not being sold sets the grade of
  the sale.

## Findings for this stage

- **F3 (Medium):** egg B/C lots are discounted twice (canonical table × the
  private `eggLotShellMultiplier` table).
- **F2 (Medium):** worst-lot aggregation across all stored eggs, not the lots
  sold.

## Fixes

- F3: delete `eggLotShellMultiplier` from `eggShellQualityMultiplier` (keep the
  canonical `settledLotPriceCents` haircut), or replace the private table with
  `gradeMultiplier` and remove the duplicate grade input from
  `settledLotPriceCents` for eggs. One table, one application.
- F2: pass the sale's `lots` into `eggShellQualityMultiplier` and aggregate only
  those lots.
