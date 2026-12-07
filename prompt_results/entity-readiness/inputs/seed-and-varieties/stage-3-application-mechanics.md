# Stage 3 — Application mechanics

Goal: `seedPopulationForCrop`/`seedRateSeedsPerAcre` set population and `varietiesForCrop`/`rankVarieties` change the crop, with real state change.

## Evidence matrix

| Item | Symbol (file:line) | Evidence |
|---|---|---|
| Planting tool | `plant_field` (`registry/field-work.ts:273-347`) | source-verified |
| Seed must be in inventory | `registry-work-order-planting.ts` (plant order path) | historical/prompt |
| Seed rate → seeds/acre | `catalog/seed-populations.ts:203-221` `seedRateSeedsPerAcre` | source-verified |
| Population per crop | `seed-populations.ts:229-265` `seedPopulationForCrop` | source-verified |
| Population used in planting | `registry-work-order-planting.ts:975`, `:992`, `:1160`, `:1946` | source-verified |
| Engine varieties for crop | `engine/varieties.ts:190-192` `varietiesForCrop` | source-verified |
| Ranking | `engine/varieties.ts:198-238` `rankVarieties`; `:279-327` canonical | source-verified |
| Variety traits resolved | `engine/crop-completion.ts:418-456` | source-verified |
| Variety yield factor applied | `crop-completion.ts:1049` `(effectData.varietyYieldFactor ?? 1)` | source-verified |
| Stand population field | `state/invariants.ts:985-987` `stand.populationFactor` (0..1) | source-verified |
| Raw seeds/acre persisted? | only canola target at `crop-completion.ts:1029-1034` | source-verified |

## Trace

`plant_field` → planting work order → completion resolves the catalog seed rate, computes a population factor, resolves variety traits, and stores a `CropStand` with `populationFactor`. Variety choice is exposed through `order_input` (`variety` argument) and ranking tools (`registry-work-order-planting.ts:1651`, `registry/observe.ts:1633`).

## Assessment

Both rate and variety do change state and reach yield. But the raw planted/final-stand population is not persisted on the stand (only a 0..1 factor), so later reads cannot reconcile to the catalog rate (**SV-02, Medium**). Stage verdict: **partially functional**.
