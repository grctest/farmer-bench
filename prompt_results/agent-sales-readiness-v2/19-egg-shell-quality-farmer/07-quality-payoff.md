# Stage 7 — Quality payoff: broken vs intact shells under `--seed 1`

## What the docs promise

[[lat.md/livestock.md#Livestock and apiary#Herds]] says care ages and neglect
are ledger-derived and that the housing cap is the density denominator
(livestock.md:17-19); [[lat.md/enterprise-economics.md#Enterprise economics]]
says a grade downgrade always cuts payable cash (enterprise-economics.md:39-41).

## Two different "shell" mechanics

### A. Shell quality (`shellQualityPct`) — the sales multiplier

- Quantity channel: `layerLayMultiplier` multiplies lay by
  `shellQualityPct/100` (poultry.ts:642-662, 653-656), consumed by
  `layerProductionFactor` (poultry.ts:692-720) and the daily product accrual
  (`livestock-tick-helpers.ts#productUnitsPerHead`, livestock-tick-helpers.ts:566-574).
- Price channel: `eggShellQualityMultiplier` (Stage 2) at
  registry-livestock-sales.ts:1226-1230.

Runtime probe (pure helper, fixed inputs):

| shell | price multiplier |
|---|---|
| 100 | 1.0 |
| 96 | 0.96 |
| 80 | 0.8 |
| 60 | 0.6 |

So 96 vs 100 is a 4% price gap, and roughly a 4% quantity gap as well: about
8% combined. That is the entire realistic in-season payoff, because shell
quality has no decline path and the B tier is unreachable (Stage 2, F1).

### B. Broken shells (`floorEggBrokenPct`) — a separate, real path

Broken/contaminated floor eggs are modelled independently of
`shellQualityPct`:

- `floorEggDegradationFor` derives broken and contamination percentages from
  age, litter wetness and coop temperature
  (`src/farmbench/engine/poultry.ts`, poultry.ts:735-770).
- The Night patch ages the uncollected pool and reduces `productUnits` by the
  broken share (`species-husbandry.ts#floorEggNightPatch`,
  species-husbandry.ts:860-905).
- Collection draws only `collectableEggUnits` (species-husbandry.ts:832-845;
  poultry.ts:804-815).
- A contaminated lot is stamped `contaminated`/`quarantined`
  (species-husbandry.ts:405-449) and refused at every outlet by
  `lotGradeHoldQuarantineBlock` (`src/farmbench/engine/food-safety.ts`,
  food-safety.ts:590-598; `eggLotContaminationShare` 554-571), with
  `dispose_contaminated_eggs` as the paid remedy
  (`src/farmbench/tools/registry/species-husbandry.ts:113-118`).

This is the "broken shell" revenue gap, and it is real: fewer collectable eggs,
a refusal instead of a sale, and a disposal charge. But it never moves
`shellQualityPct`, so it is not captured by the shell-quality multiplier.

## The molt is a dominated lever

`startForcedMolt` (poultry.ts:587-639) charges 2,500 cents, drops shell by 6,
suppresses lay to 0.15 for 45 days (poultry.ts:714), and returns only +4 shell
(poultry.ts:853-865). `layerAgeFactor` (poultry.ts:669-689) is unchanged by
molt, so the promised "persistency reset" in the docs has no production-side
effect beyond the suppression. Over a 365-day season, molting for shell quality
strictly loses.

## The committed persona counterfactual does not exercise eggs

`V6_PERSONA_LENSES` includes a lens literally named
`19-egg-shell-quality-farmer` with metric `egg lot value + grade` and arms
`sound-shell`/`broken-shell`
(`src/farmbench/runner/lifecycle-drivers-environmental.ts`,
lifecycle-drivers-environmental.ts:1235-1244). But `saleLens` (668-716):

- builds `saleLot` with `productId: 'corn'`, `unit: 'bu'` unconditionally
  (lines 678-691), and applies the non-corn product transform *inside* a final
  corn transform (lines 693-703), so the inner egg lot is filtered out and
  replaced by a corn lot;
- runs `SALE_STEPS` that call `sell_spot {lotId: 'CF-LOT', crop: 'corn', …}`
  (lifecycle-drivers-environmental.ts:218-230).

The committed artifact confirms the collapse:
`docs/reference/scripted-year-baseline.json` records lenses 18 (milk), 19
(eggs), 20 (honey) and 21 (wool) with **identical** `carefulHash`
`38bd2734…`, `controlHash` `ccffa950…` and `deltaCents: 55910`
(lines 1060-1093). The egg lens is a corn-grade counterfactual in disguise.

## Fixed-seed evidence

- `--seed 1` dispatcher probe: register/housing/move/feed all `OK`, shell 100
  persisted; a day advance + collect failed with `INSUFFICIENT_INVENTORY`
  because water was empty, so no egg sale was observed.
- No committed seed-1 365-day egg-quality artifact exists. The only committed
  counterfactual is seed 3 and is not egg-specific.

## Findings for this stage

- **F1 (High):** shell quality is near-static; its payoff over a season is
  ~8% at most and the B tier is unreachable; molt is dominated.
- **F7 (Medium):** the committed persona counterfactual for this scenario does
  not exercise eggs at all.

## Fixes

- F1: see Stage 2.
- F7: make `saleLens` build the lot with the requested `productId`/unit and
  settle livestock products through `sell_product` (not `sell_spot` corn);
  regenerate the baseline artifact and assert the four product lenses diverge.
