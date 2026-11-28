# Stage 2 — Placement (bloom calendar)

## Intent

`lat.md/catalog-domains.md` intends `manage_bees place`, `bloomBonusForField` and `near_bloom_placement_factor` to raise the nectar baseline when hives sit beside anthesis crops.

## Verified implementation

- `bloomBonusForField` (`apiary-quality.ts:754-793`) returns `nectarMultiplier: 1.25` for a standing `BLOOM_CROPS` crop at `flowering`/`grain_fill`, subject to the cut-window override (`:764-775`). `source-verified`.
- `bees.ts:1059-1082` applies the bonus to `bloomMultiplier`, multiplying daily nectar flow at `:1107-1111`. `source-verified`.
- Placement persists a `placementFactor` consumed at `:1052,1108`. `source-verified`.

## Verdict

**Works.** Near-bloom placement is a real multiplier reaching honey gain.
