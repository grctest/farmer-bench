# Stage 2 — Placement (bee foraging weather)

## Intent

`lat.md/catalog-domains.md` intends `manage_bees place`, `assessHiveSiting`, `geographyForageFactor` and `bloomBonusForField` to set the weather-exposed nectar baseline.

## Verified implementation

- Placement persists `placementFactor` / `hazardFactor` (`registry-livestock-bees-actions.ts:141-167`; `apiary-quality.ts:512,675`). `source-verified`.
- `bloomBonusForField` (`apiary-quality.ts:754-793`) returns 1.25 for a blooming `BLOOM_CROPS` stand in `flowering`/`grain_fill`, and `FORAGE_DEARTH_FLOOR` inside a cut window. `source-verified`.
- The daily tick consumes both (`bees.ts:1052-1082`), multiplying nectar flow by `placementFactor × bloomMultiplier × (1 - sitingHazard)`. `source-verified`.

## Verdict

**Works.** Placement and siting are real persisted multipliers reaching honey gain, not a notice.
