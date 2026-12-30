# Stage 7 — Profit

## Scope

Reconcile companion seed, grazing labor, feed value, manure/nutrient return, competition,
termination timing, yield and NAV. Repeat plant-graze-terminate cycles and cross a year boundary;
separate technical support from economic viability without relying on seed 1 or the generic
reference year.

## Evidence matrix

| Gate | Evidence | Source symbol | Class |
|---|---|---|---|
| Seed cost | `acres × seedCostCentsPerAcre`, balanced seed/cash ledger posting | `src/farmbench/engine/intercropping.ts#plantIntercrop`, `pay` | source-verified |
| Grazing labor | `max(1, round(consumedKgHa * 0.4))` cents, **not** multiplied by `areaHa`; no capacity hours | `src/farmbench/engine/intercropping.ts#grazeCoverCrop` | source-verified |
| Feed value | `addedFeedKg * 30` cents added to `feedReserveValueCents` with no offsetting expense | `src/farmbench/engine/intercropping.ts#grazeCoverCrop`; `src/farmbench/engine/livestock-reserves.ts#NOMINAL_FEED_VALUE_CENTS_PER_KG` | source-verified |
| Manure/N return | `manureKgHa` total-as-per-ha applied as `manureKgHa * 0.02` N per ha and `manureKgHa * areaHa` to herd; overstates both by `areaHa` | `src/farmbench/engine/intercropping.ts#grazeCoverCrop`; `src/farmbench/engine/soil.ts#applyNutrients` | source-verified |
| Competition cost | `intercropFactor` (0.6–0.97) for the first 60 days reduces the crop quality product and therefore yield; an early termination avoids most of the penalty | `src/farmbench/engine/intercropping.ts#intercropFactor`; `src/farmbench/engine/agronomy.ts#createAgronomySystem` | source-verified |
| Termination credit | fixed per profile (55/70/25/20/43 kg N/ha) regardless of grazing removal and without rye immobilization; free (no cost, no labor) | `src/farmbench/engine/intercropping.ts#terminateIntercrop`; `src/farmbench/engine/nutrient-recommendations.ts#cerealRyeImmobilizationPenaltyLbAc` | source-verified |
| Yield | yield settles through `yieldPotentialPerAcre × cumulativeQuality`; a companion running through the early window lowers cumulative quality | `src/farmbench/engine/yield.ts#harvestedYield`; `lat.md/crops.md` "Yield and harvest" | source-verified |
| NAV | `collectRawSums` adds `feedReserveValueCents` to the inventory bucket; `computeNav` reports it; no costs offset the graze credit | `src/farmbench/engine/scoring.ts#collectRawSums`, `#computeNav` | source-verified |
| Second cycle | After termination the companion is cleared and replant is allowed; however grazed companion forage does **not** regrow (F-60-03), so a second graze without replant is blocked at the 800 kg/ha floor; replanting resets the grazing cap and the N-credit guard | `src/farmbench/engine/intercropping.ts#coverPaddockFor`, `#plantIntercrop` | source-verified |
| Year boundary | `age`, `restDays` and `terminatedYearIndex` all use `(yearIndex)*365 + day`; a companion planted on day 350 of year 0 is eligible to terminate on day 15 of year 1 (age 30) | `src/farmbench/engine/intercropping.ts#terminateIntercrop`, `#coverTerminationReady`, `#coverPaddockFor` | source-verified |
| Guard paths | record cap (8) and rest gate (21 days) fail safely; cash gate and floor fail safely; malformed states fail invariants | `src/farmbench/engine/intercropping.ts#grazeCoverCrop`; `src/farmbench/engine/state/invariants-extra.ts` | source-verified |

## Source-derived economics (source-verified arithmetic, NOT runtime)

For the 40-acre opening field and a 10-head beef cow herd bought at day 1:

| Line | Clover cycle | Notes |
|---|---|---|
| Seed cost | `40 × 3200 = 128,000 c ($1,280)` | engine-priced, ledger balanced |
| Grazing labor | `640 c ($6.40)` | per-ha formula, does not scale with acres |
| Feed credit to NAV | `25,899.9 kg × 30 = 776,997 c (~$7,770)` | 25 kg/head/day vs 12 kg/day intake |
| Herd intake over the bout | `3,600 kg`; ~`$6,690` of unneeded reserve remains | persists as NAV until consumed |
| Manure credit to herd | `58,274 kg` (vs ~`7,500 kg` real) | 7.8× overstated |
| Soil N from grazing | `72 kg N/ha` | follows the same overstated kg/ha |
| Termination N | `55 kg N/ha` for free | fixed, ungrazed and replanted later |
| Net nominal NAV change per cycle | strongly positive (~`+$6,000` net of seed, before yield effects) | **distorted by F-60-01** |

## Technical support vs economic viability

- **Technical support**: the tools exist and execute the loop, but the loop is not repeatable on a
  single planting because `restPaddockGrowth` is called with zero rain/N (F-60-03), and the
  `cover_mix` stand path can be re-grazed from auto-restored biomass (F-60-06).
- **Economic viability**: not established. The positive nominal result is driven by unearned
  feed-reserve NAV and hectare-inflated manure/N credits (F-60-01). Excluding those, the companion
  enterprise would be priced by seed cost plus yield competition against N credit only — a much
  thinner, and unprobed, margin. Seed 1 and the generic reference year are not treated as proof.

## Gate result

**Not verified / economically distorted.** Cannot claim persona profitability from source
derivations; the only measurable source path produces a NAV mint.

