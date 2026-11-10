# 02_missing — Gap audit: planting & crop establishment

Companion to `02_planting_establishment.md`. Same method and verdict scale as
`01_missing_soil_tillage_field_prep.md`.

All other gaps from this audit are integrated (named seed lots with trait
enforcement, planter plate/meter and tender-cleanout checks, down-force via
`plantingSeedbedFactor`, final-planting override with uninsured/void pricing,
contract-gated 0.8× fallback, malting N→protein→settlement chain, calibration
debits wired into seeding error — see CHANGELOG Unreleased). Only the items
below remain open.

## Partially supported

- **Planting windows cover 8 crops.** `PLANTING_SLOPES` covers corn, soybean,
  winter wheat and five others (`engine/timing-curves.ts`); uncovered crops
  fall back outside the slope table. Cold seedbed is a non-blocking
  `cold_seedbed` warning; post-deadline planting without override voids
  coverage at 0.7×. Late/early planting is committable and priced for covered
  crops, unpriced elsewhere.
- **Winter wheat in spring.** Committable, but vernalization/photoperiod
  throttles GDD via `quarterlyCropGdd` (`engine/agronomy.ts`). Slowed,
  never refused.
