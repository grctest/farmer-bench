# Stage 2 — Establishment

Agent goal: plant an eligible forage crop via `plant_field`, check `FORAGE_CROPS` bands and catalog access.

## Intended behavior (design intent)

`lat.md/crops.md#Forage enterprise` publishes `FORAGE_CROPS` (alfalfa, grass_hay, corn_silage) with yield/quality bands; `lat.md/crops.md#Crop development` and `lat.md/tool-catalog.md#Field and animals` expose `plant_field` through `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`. `lat.md/catalog-domains` pins `CROP_IDS` as the canonical planting ids. The v2 audit recorded that `beginForageCut` ignored the stand and that two published forage ids were unplantable.

## What works now (verified seed 1 / current source)

- `alfalfa` is a canonical crop id (`src/farmbench/catalog/schemas.ts#CROP_IDS:57`) and has a crop catalog entry, so `plant_field {crop:'alfalfa', ...}` is expressible and can create a plant work order that a foraged stand can later be cut from.
- `FORAGE_CROPS` is published through `manage_forage status` (stage 1) and validated by the forage tool's `isForageCropId` check at `src/farmbench/tools/registry-work-order-forage.ts:48-52`.
- **S7 partial fix:** `beginForageCut` now calls `standCanBeCut(field.cropStand)` (`src/farmbench/engine/forage.ts:61-65, 211-212`), which accepts bare fields, failed stands, forage-compatible cover crops (`cover_mix`, `clover`, `vetch`, `cereal_rye`) and any mature stand. A bare field — the seed-1 opening — is cuttable without planting, so establishment is no longer a hard prerequisite for the hay loop. Verified: mow on bare `F-001` succeeded and minted a windrow on day 1.

## What is broken or missing now (current source)

- **S7 still-open — two published forage ids cannot be planted.** `FORAGE_CROPS` publishes `grass_hay` and `corn_silage` (`src/farmbench/engine/forage.ts:29-40`), but `CROP_IDS` (`src/farmbench/catalog/schemas.ts:43-59`) lists neither. Any `plant_field {crop:'grass_hay'|'corn_silage'}` fails catalog validation; no crop catalog files exist for them. The status bands advertise these unplantable options.
- **`FORAGE_CROPS` yield bands are orphan constants.** `baleForage` computes `quantityKg` from `profile.yieldKgHa` (`src/farmbench/engine/forage.ts:420-442`) rather than from the planted stand's biomass or soil state. There is still no path where a planted alfalfa stand's real GDD/yield feeds the bale tonnage; the `forageKgHa` field is only zeroed on cut (`src/farmbench/engine/forage.ts:238-250`).
- **Lever gate mismatch (see stage 1):** the forage opportunity only fires for planted forage stands, so an agent that takes the working bare-field route never sees the lever.

## Exact fixes

- Either add `grass_hay` and `corn_silage` to `src/farmbench/catalog/schemas.ts#CROP_IDS` plus validated crop catalog files, or restrict `FORAGE_CROPS` / the status `bands` payload to `alfalfa` and the compatible cover ids until those crops are implemented.
- Source bale tonnage from the standing crop's matured biomass: in `baleForage` (`src/farmbench/engine/forage.ts:432-442`), when `field.cropStand` exists, derive kilograms from `harvestedYield`/`forageKgHa` and use `FORAGE_CROPS[].yieldKgHa` as a documented floor only for bare/grazed fields.
- Document in `lat.md/crops.md#Forage enterprise` that a bare or failed stand is a supported cut entry point, or gate cuts on `forageKgHa > 0` so establishment is genuinely required.

## Citations

- `lat.md/crops.md#Forage enterprise` → `src/farmbench/engine/forage.ts#FORAGE_CROPS`, `#beginForageCut`, `#standCanBeCut`
- `lat.md/catalog-domains#Catalog domains` → `src/farmbench/catalog/schemas.ts#CROP_IDS:43-59`
