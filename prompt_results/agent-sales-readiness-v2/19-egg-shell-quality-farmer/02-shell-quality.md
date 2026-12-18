# Stage 2 — Shell quality: does `eggShellQualityMultiplier` change payable egg price?

## What the docs promise

- [[lat.md/livestock.md#Livestock and apiary#Poultry lifecycle and hatchery]]
  says `advanceLayerProgramNight` "recovers shell quality after a molt" and
  `layerProductionFactor` applies photoperiod and molt multipliers to egg
  output (livestock.md:117).
- [[lat.md/enterprise-economics.md#Enterprise economics]] says a grade
  downgrade always cuts payable cash (enterprise-economics.md:39-41).

## The live-caller chain

`eggShellQualityMultiplier` (`src/farmbench/tools/livestock/registry-livestock-sales.ts#eggShellQualityMultiplier`,
registry-livestock-sales.ts:260-307) is called by
`sellLivestockProduct` (registry-livestock-sales.ts:651-652) with **only
`state`**:

```
sell_product (src/farmbench/tools/registry/markets.ts:909-918)
  → sellLivestockProduct (registry-livestock-sales.ts:476)
    → eggShellQualityMultiplier(state)            // line 651-652
    → settlementStageMultiplier                   // line 1226-1230
    → baseRevenueCents = settledUnit × qty × stage // line 1242-1245
    → livestockSaleBookValueEntries → cash         // line 1487-1518
```

`settlementStageMultiplier` multiplies
`(productId === 'eggs' ? shellQualityMultiplier * eggHousingPremium : 1)`
(registry-livestock-sales.ts:1226-1230), so yes: the shell multiplier **does**
feed the paid revenue. It is also echoed in the sale response
(registry-livestock-sales.ts:1553-1561).

`sell_direct` reaches the same function through
`src/farmbench/tools/registry/market-channels.ts` (market-channels.ts:1021-1025).

## What the multiplier is made of

`eggShellQualityMultiplier` takes:

1. **Flock average** over every laying batch of every herd with birds
   (registry-livestock-sales.ts:264-287), weighted by `birdCount`, defaulting
   shell to 96 and clamped to `[0.5, 1]`.
2. **Worst stored lot grade** over *all* egg lots with quantity > 0
   (registry-livestock-sales.ts:288-296): grade B → 0.6, C → 0.5
   (`eggLotShellMultiplier`, lines 252-257).
3. **Contamination floor** over all egg lots (registry-livestock-sales.ts:300-306).

The final value is `min(max(0.25, min(flock, lot)), contaminationFloor)`
(lines 303-306). Note the 0.25 floor is inside the contamination min, so
contamination can push the result below 0.25 (even to 0), contrary to the
"floors the price" comment.

## Where shell quality moves

`shellQualityPct` is written only in `src/farmbench/engine/poultry.ts`:

| Write | Line | Effect |
|---|---|---|
| `registerPoultryCycle` seeds a laying batch | poultry.ts:199-200 | `100` |
| `placeChicks` | poultry.ts:496-503 | `96` |
| `startForcedMolt` | poultry.ts:620-625 | `max(60, shell − 6)` |
| `advanceLayerProgramNight` after `MOLT_RECOVERY_DAYS` | poultry.ts:853-865 | `min(100, shell + 4)` |
| batch compaction merge | poultry.ts:273-275 | `min(...)` of merged batches |

There is **no** age, health, litter, nutrition, disease or heat decline of
`shellQualityPct`. `layerLayMultiplier` reads it into egg quantity
(poultry.ts:642-662, shell factor at 653-656) and `layerProductionFactor`
reads that (poultry.ts:692-720).

## Consequence in a 365-day season

`MOLT_RECOVERY_DAYS` is 45 and `MOLT_COST_CENTS` is 2,500
(poultry.ts:33, 43). A molt cycle is `−6` then (45 days later) `+4`, a net
`−2`, and the molt suppresses lay to `0.15` for the recovery window
(poultry.ts:714). At most eight cycles fit in 365 days:

- from 100: `100 − 8×2 = 84`
- from 96: `96 − 8×2 = 80`

The B-grade threshold is `< 80` in both `eggLotGrade`
(`src/farmbench/tools/livestock/registry-livestock.ts`, registry-livestock.ts:1157-1178, specifically 1170)
and the shell alert (poultry.ts:981-987). So a B shell grade from
`shellQualityPct` is **unreachable in one season**, even with unlimited cash.
B/C lots are still reachable through *storage decay* (see Stage 3), not shell
quality.

Runtime probe (pure helper, fixed inputs): shell 100 → 1.0, 96 → 0.96,
80 → 0.8, 60 → 0.6. A stored grade-B lot floored a 100%-shell flock to 0.6.

## Findings for this stage

- **F1 (High):** shell quality is effectively static across a 365-day season;
  the B tier is unreachable and the only writer (molt) is net-negative.
- **F2 (Medium):** the multiplier prices unrelated stored lots and unrelated
  flocks, not the lot/herd being sold.

## Fixes

- F1: give shell quality a live seasonal decline/recovery (age, heat, litter
  moisture, calcium/nutrition) on the Night tick, or retune the B threshold
  and molt arithmetic so a one-season molt can cross it; make a molt reset the
  age/persistency factor it claims to reset (`layerAgeFactor` ignores molt).
- F2: call `eggShellQualityMultiplier(state, lots)` at
  registry-livestock-sales.ts:652 (the filtered `lots` are already in scope at
  line 616), and scope the flock average to the sale's source herd(s).
