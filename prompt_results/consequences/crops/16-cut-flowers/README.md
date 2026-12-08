# Consequence audit — annual cut flowers (`cut_flowers`)

## Scope
The annual repeat-cut `cut_flowers` crop (4 cuts/yr), its stand cut-cycle,
bunch lots into the `flower_cooler`, florist demand settlement and cooler/frost
couplings.

## Run identity
- seed `1` (2, 3); `standard`; "standard diversified farm"; `full`; `herd`; `baseline`; `standard`; `pragmatist`
- horizon `365` days (`730` for year-boundary); `realism_v1` where zone/weather matters
- **Runtime behaviour: not re-probed.** No probe/tests/lint/typecheck/lat CLI.

## Overall verdict
**Fully functional (technical) / Partially functional (economic).**

**Original verdict -> enhanced verdict: Fully functional (technical) / Partially functional (economic) -> unchanged.**

**Enhancement pass:** three findings re-verified against current source - 1 confirmed, 2 corrected,
0 invalidated, 1 new. CF-01's frost authority was corrected (the +2 °C provisional entry feeds the
planting gate and frost-protection eligibility; stand kill uses a separate 0 °C default), and
NEW-01 records that nutrient/residue settlement uses field-total pounds as a per-acre yield.
Runtime not re-probed.

The cut loop is implemented end-to-end: `applyFlowerHarvestCompletion`
(`src/farmbench/engine/crop-completion.ts:1368`) re-checks the cut window and
cycle at settlement (`:1390`), refuses without a serviceable cooler by queueing
the order with the stand intact (`:1445`), mints a bunch lot
(`bunches = harvestedYieldPerAcre × acres`, `:1507`), increments
`cutsThisYear` (`:1518`), resets GDD/quality for regrowth or clears the stand on
the final cut (`:1560`), and prices each bunch at
`base_price × quality.valueFactor × bookedHoursFactor` (`:1531`). Florist
settlement is capped by a seeded demand draw and de-duplicated per
crop/year/day (`src/farmbench/engine/flower-enterprise.ts:219`, `:285`), and
`persistedFlowerSaleGrade` floors to `cull` when no valid grade is stamped
(`src/farmbench/engine/flower-quality.ts:240`).

Economic caveats: frost hardiness is provisional (`cut_flowers: 2 °C`,
`src/farmbench/engine/water-rights.ts:1175`, listed in
`FROST_HARDINESS_PROVISIONAL_CROP_IDS` `:1192`), and the florist demand cap is a
random draw that can strand surplus into paid disposal.

## Technical-support result
Fully functional on the traced paths (cut counter, cooler gate, grade, settlement).

## Economic result
Partially functional: grading and demand-cap settlement are real, but hardiness
is provisional and surplus can be unsellable.

## Files
`gate-01..gate-10`, `causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`.
