# 04 — Housing guide: `HOUSING_GUIDE_MATRIX` / `eggPremiumMultiplierFor` compliance pay

Docs: `lat.md/community-welfare.md#Housing and pasture` (the doc claims `HOUSING_GUIDE_MATRIX` "encodes the live trade-off: free-range feeds at 1.08× with a 1.12× egg premium and 20 welfare points, pasture at 0.9× … confinement at 1× with 2 cents/head/day and only 12 welfare points").
Source: `src/farmbench/engine/housing.ts#HOUSING_GUIDE_MATRIX` (line 188), `#eggPremiumMultiplierFor` (line 299), `#herdHousingSeams` (line 52), `src/farmbench/tools/livestock/registry-livestock-sales.ts#eggHousingPremiumMultiplier` (line 318), `src/farmbench/engine/observe-alerts.ts` (eggLay block, line 5199–5223), `src/farmbench/engine/livestock-welfare.ts:117`, `src/farmbench/tools/registry/foundation.ts:431`.

## Live callers (source-verified)

- `HOUSING_GUIDE_MATRIX` is read by:
  - `eggHousingPremiumMultiplier` via `eggPremiumMultiplierFor` → `sellLivestockProduct` (live sale);
  - `observe-alerts.ts` eggLay readout (advertises `eggPremiumMultiplier` and `housingGradeLabel`);
  - `livestock-welfare.ts:117` → `welfareHousingPoints` → `welfareMultiplier` (also live settlement);
  - `registry/foundation.ts:431` → `get_herd_guide` (read-only table).
- `eggPremiumMultiplierFor` is read by `eggHousingPremiumMultiplier`, the eggLay readout, and `grazing.ts#RANGE_EGG_PREMIUM_PCT` (default-only, see 05).
- The live tick does **not** read the matrix's `feedMultiplier`, `diseaseMortalityPerDay`, `predationTakeSharePerNight` or `nightHealthBonus` rows; it reads the separate constants `RANGE_HEALTH_BONUS`, `FOX_RAID_TAKE_SHARE`, `CONFINED_OUTBREAK_MORTALITY_PER_DAY` directly (`livestock-tick.ts:1307`, `livestock-tick-helpers.ts:33/111`).

## Does guide compliance pay? — yes, via the sale stage and welfare

- `sellLivestockProduct` resolves the producing herd (`eggSourceHerd`, from the lot `origin.herdId`), calls `eggHousingPremiumMultiplier(state, herd)` and multiplies it into `settlementStageMultiplier` (line 1352). Runtime `eggHousingPremium: 1.12` on every free-range sale and `1` on confinement.
- `welfareHousingPoints` 20 (freerange) vs 12 (confinement) flows through `livestock-welfare.ts#herdWelfare` → `welfareMultiplier` (1.057 vs 1.041 in the seed-1 legs).
- Same-seed comparison (seed 1, day 3): confinement lot 78 eggs → 2,165 c at `eggHousingPremium 1`, welfare ×1.041; free-range lot 72 eggs → 2,273 c at `eggHousingPremium 1.12`, welfare ×1.057. The range leg pays more per egg even though it laid fewer.

## What is broken or missing

**1. `create_housing {predatorProofed: true}` is inert for the fox raid.**
`applyFoxRaid` (`livestock-tick-helpers.ts:42`) checks `herd.predatorProofed === true` on the *herd*, not the housing. `create_housing` stores `housing.predatorProofed` (`registry/housing.ts:371`), but `herdHousingSeams(kind)` only returns `{housing, shelterKind}`, so `move_herd` never copies the flag onto the herd. The only setter is `manage_livestock action=microclimate predatorProofed:true`.
- Runtime: a full free-range season that set `create_housing {predatorProofed:true}` still lost head night by night (60 → 35 → 12 → 0 by day 120). A separate run that called `manage_livestock action=microclimate predatorProofed:true` paid 5,000 c and set `herd.predatorProofed: true`, but head still went 60 → 35 at day 30 (the head loss was instead driven by health collapse; see 08).

**2. Documented feed trade-off is not live.**
`HOUSING_GUIDE_MATRIX.freerange.feedMultiplier = 1.08` and `pasture.feedMultiplier = 0.9` are never read by the tick (`rg feedMultiplier src/farmbench` returns only the matrix declaration). The live range feed uplift is a separate `RANGE_FEED_UPLIFT = 0.1` that is only used inside the test fixture `runHousingPairFixture` (`grazing.ts:133,1009`). So free-range does not actually cost 8 % more feed; the docs' "live trade-off" is only half true.

**3. Pasture housing is advertised at 1.0× but pays 1.12×.**
`eggHousingPremiumMultiplier` maps `herd.housing === 'range'` to `eggPremiumMultiplierFor('freerange')`, ignoring the housing row's own `eggPremiumMultiplier`. Runtime helper check: with a `pasture` housing (advertised `eggPremiumMultiplierFor('pasture') = 1`), `eggHousingPremiumMultiplier` returned **1.12**. The eggLay readout uses the facility kind directly and shows 1, so the observation and the settlement disagree.

**4. The guide table shadows the live constants.**
`diseaseMortalityPerDay`, `predationTakeSharePerNight`, `nightHealthBonus` in `HOUSING_GUIDE_MATRIX` are dead data except for the read-only `get_herd_guide` output and the welfare points. Changing the guide would not change the tick, which contradicts the doc claim that the matrix is the single live trade-off.

## Fixes

1. In `callers` / `move_herd`/`herdHousingSeams`, propagate `housing.predatorProofed` into `herd.predatorProofed` (and keep `manage_livestock action=microclimate` as the per-herd override). Or make `applyFoxRaid` read the bound housing's flag as well as the herd's. Regression: create a freerange house with `predatorProofed:true`, move layers in, advance a raid night, assert no `FOX_RAID` head loss.
2. In `eggHousingPremiumMultiplier`, pass the actual facility kind to `eggPremiumMultiplierFor(kind)` rather than collapsing every `range` seam to `'freerange'`; then pasture pays its published 1.0.
3. In the live tick, read `HOUSING_GUIDE_MATRIX[kind].feedMultiplier` (or delete the dead column and update `lat.md/community-welfare.md`). Do not keep two authorities for the same trade-off.
4. Expose the effective `predatorProofed` flag in the eggLay readout so an agent can see whether the range flock is protected.
