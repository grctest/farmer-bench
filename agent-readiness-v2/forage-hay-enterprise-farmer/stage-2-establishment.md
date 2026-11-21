# Stage 2 — Establishment

Agent goal: plant an eligible forage crop via `plant_field`, check `FORAGE_CROPS` bands and catalog access.

## Intended behavior (design intent)

`lat.md/crops.md#Forage enterprise` publishes `FORAGE_CROPS` bands and says a cut starts "from seeded weather". `lat.md/catalog-domains.md#Schema and validation` fixes supported crops as a closed union `CROP_IDS`. The persona plants a forage crop, then cuts it. `lat.md/crops.md#Yield and harvest` describes yield coming from the agronomy stand rather than an orphan constant, so establishment ought to matter.

## What works now (verified on seed 1)

- `FORAGE_CROPS` still publishes three crops with yield/quality bands: `alfalfa` (18% target moisture, quality 92, 6,000 kg/ha), `grass_hay` (18%, 82, 4,500), `corn_silage` (35%, 88, 14,000) — `src/farmbench/engine/forage.ts:18-37`.
- `plant_field {field_id:'F-001', crop:'alfalfa', ...}` succeeds: creates an active `plant` work order, posts seed cost, and (after ticks) establishes a crop stand. Planting mutates real state through the standard work-order path.
- `forage` is now a visible profit lever that requires a forage crop stand (`src/farmbench/engine/profit-opportunities.ts:46-51`, `:160-165`), so an agent can discover the plant-then-cut option.

## What is broken or missing now (current source)

- **S7 (still-open):** establishment is cosmetic for the forage enterprise. `beginForageCut` (`src/farmbench/engine/forage.ts:183-229`) checks only `fieldId`, `isForageCropId(cropId)`, duplicate-active-windrow and record caps. It **never reads `field.cropStand`, `field.forageKgHa`, soil state or the planted crop id**. Yield at baling comes from `FORAGE_CROPS[cropId].yieldKgHa × acres × 2.47105 × 0.85 × qualityFactor` (`src/farmbench/engine/forage.ts:358-363`), not from the agronomy system. An agent that tends an alfalfa stand gets no benefit over one that cuts on day 1.
- `CROP_IDS` (`src/farmbench/catalog/schemas.ts:43-59`) is unchanged: `alfalfa` is present, but `grass_hay` and `corn_silage` are **not** catalog crops. Two of the three published forage ids remain unplantable dead ends in the tool surface. The `forage` profit-lever gate at `src/farmbench/engine/profit-opportunities.ts:160-165` can therefore only ever surface for alfalfa.
- `FORAGE_CROPS` bands remain provisional constants, not sourced to the catalog (`src/farmbench/engine/forage.ts:17-37`), so yield/quality estimates can drift from catalog truth.

## Exact fixes

- Gate `beginForageCut` (`src/farmbench/engine/forage.ts:183-229`) on a compatible established stand: require `field.cropStand?.cropId === cropId` and a stage/GDD threshold, or explicitly document the seam as "standing forage from `field.forageKgHa`" and consume/deplete that field.
- Reconcile the id sets: either add `grass_hay` and `corn_silage` to `CROP_IDS` (`src/farmbench/catalog/schemas.ts:43`) plus crop catalog JSON, or remove them from `FORAGE_CROPS` and reject them at `manage_forage` schedule time (`src/farmbench/tools/registry-work-order-forage.ts:45-49`).
- Source `FORAGE_CROPS` yields/qualities from the catalog (`src/farmbench/catalog/economics.ts`) so the bands are not orphan constants.

## Citations

- `lat.md/crops.md#Forage enterprise` → `src/farmbench/engine/forage.ts#FORAGE_CROPS`, `#beginForageCut`
- `lat.md/catalog-domains.md#Schema and validation` → `src/farmbench/catalog/schemas.ts#CROP_IDS`
- `lat.md/tool-catalog.md#Field and animals` → `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`
