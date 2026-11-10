# 11_missing — Gap audit: bees, pollination & forage

Companion to `11_bees_pollination_forage.md`. Same method and verdict scale
as `01_missing_soil_tillage_field_prep.md`.

## Partially supported

- **Spray–pollinator guard.** `checkApplicationLabel` returns a `POLLINATOR`
  refusal (`engine/application-constraints.ts:389-394`); the spray path records
  `spray_pollinator` ($10k violation) plus a `bloom_spray:pollinator_hazard`
  warning; `spray_adjacent` placements take a 10% drift roll at −5 hp
  (`tools/work-order-label-checks.ts:153-174`, `engine/bees.ts:326-370`). Priced
  and warned; whether the application itself hard-blocks was not verified —
  treat as priced, possibly still executable.
- **Forage reporting only.** A `forage`/`forage_report` index with geography
  factor exists (`tools/registry-livestock-bees.ts:866-909`), but no engine
  effect of mowing margins/flower strips on nectar flow was found. B11.3's
  margin-protection advice is unrewarded.

## Missing

- **Hive-move task shape.** `place`/`reposition` take colonyId + site only —
  no field-ID/stand-plan/water-check parameters; no equipment-rot/windbreak/
  stand tool (`tools/registry-livestock-bees.ts:38-88`). The delegation-form
  half of B11.1 (briefed moves with stand plans) has no fields to fill.
- **Extraction/storage/buyer capacity gate.** Harvest succeeds whenever honey
  + cash cover labour; buyer standing is tracked but never blocks sale
  (`tools/registry-apiary-harvest.ts:95-106`). Scaling to 30 colonies with no
  buyer or storage plan is free — the honey-pile-with-nowhere-to-go failure
  cannot occur.
- **Livestock–hive interaction.** No knocked-boxes/stung-stock/handling-hazard
  mechanics for siting hives on stock routes. Stock-proof siting is
  unrewarded.

## Implementation contract (verified gaps only)

Do not reimplement: colony inspection/establish/place/offers/contract/split/feed/treat/requeen/harvest actions already exist; spray-label pollinator hazards and bloom warnings already record violations; honey grading, moisture/floral purity, extraction labour/cost and buyer standing already exist in the apiary harvest path.

Build this next, in this order:

1. **Hive-move task shape:** extend `place`/`reposition` with colony field/site/stand-plan/water-check parameters and add windbreak/stand/equipment-rotation upkeep. Require stand plans for paid pollination and reject placements that block sprayer routes or stock lanes.
2. **Extraction/storage/buyer capacity:** make honey harvest consume extraction labour, dry-storage capacity and buyer/channel capacity; block or downgrade over-capacity harvests instead of succeeding whenever honey plus cash exist.
3. **Livestock–hive interaction:** add knocked boxes, stung stock, handling-hazard and setback rules when hives sit on stock routes or water points. Test that stock-proof siting avoids the hazard and bad siting creates health/labour cost.
4. **Forage linkage:** keep forage reporting informative, but make mowing field margins/flower strips actually change nectar flow and colony intake through the existing forage factor rather than leaving forage cuts unpriced.
