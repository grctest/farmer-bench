# 11_missing — Gap audit: bees, pollination & forage

Companion to `11_bees_pollination_forage.md`. Same method and verdict scale
as `01_missing_soil_tillage_field_prep.md`.

All other gaps from this audit are integrated (hive-move task shape with
stand/forage/contract plans, extraction labour with moisture grading and
buyer/channel capacity caps, livestock–hive drift/setback interaction, one
bloom record feeding grazing lots and apiary nectar — see CHANGELOG
Unreleased). Only the item below remains open.

## Partially supported

- **Spray–pollinator guard.** `checkApplicationLabel` returns a `POLLINATOR`
  refusal (`engine/application-constraints.ts`); the spray path records
  `spray_pollinator` ($10k violation) plus a `bloom_spray:pollinator_hazard`
  warning; `spray_adjacent` placements take a 10% drift roll at −5 hp
  (`tools/work-order-label-checks.ts`, `engine/bees.ts`). Priced
  and warned; whether the application itself hard-blocks was not verified —
  treat as priced, possibly still executable.
