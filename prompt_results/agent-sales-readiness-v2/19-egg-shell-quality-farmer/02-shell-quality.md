# Stage 2 — Shell quality

**Question:** trace `eggShellQualityMultiplier`; does it change the payable egg
price?

## What the source shows

- `src/farmbench/tools/livestock/registry-livestock-sales.ts#eggShellQualityMultiplier`
  averages `shellQualityPct` across active laying batches weighted by bird count,
  clamps to `[0.5, 1]`, takes the **minimum** stored-lot shell grade
  (`eggLotShellMultiplier`: B→0.6, C→0.5, else 1), and floors by the worst
  contamination share (`1 - eggLotContaminationShare`), with an overall floor of
  0.25.
- In `sellLivestockProduct` the value is folded into
  `settlementStageMultiplier` for `productId === 'eggs'`:
  `shellQualityMultiplier * eggHousingPremium`.
- `baseRevenueCents` multiplies the settled unit cents by that stage multiplier,
  so the shell quality changes cash.
- It is not a caller argument: the handler derives it from state.

## Verdict

**Works, with an aggregation flaw (F1, Medium).** The multiplier reaches the paid
amount, but because it takes the minimum across *all* egg lots, a single bad lot
in storage reduces the price of every egg sale.

## Evidence

Source-verified: `tools/livestock/registry-livestock-sales.ts#eggShellQualityMultiplier`,
`#sellLivestockProduct` (line ~1215).
