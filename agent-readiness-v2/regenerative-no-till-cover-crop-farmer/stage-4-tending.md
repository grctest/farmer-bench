# Stage 4 — Tending

**Question:** with no livestock required, can the agent tend the standing cash crop + cover, and do uptake, water and amendment factors actually settle?

## Intended behavior (design docs)

- `lat.md/crop-operations.md#Crop operations#Nutrient uptake and settlement` — `applyCropNutrientUptake` draws nutrients during growth and `settleCropNutrientsAtHarvest` removes them at harvest.
- `lat.md/nutrient-herd-detail.md#Uptake shapes` — stage-shaped beta uptake curves.
- `lat.md/crops.md#Soil amendments and biologicals` — `amendmentUptakeFactor` multiplies crop quality, `amendmentWaterFactor` prices water holding, `amendmentNitrogenCredit` reports a slow-release N credit; all neutral without a record.
- `lat.md/crops.md#Intercropping and polyculture` — `intercropFactor` is exactly 1 without an active companion.

## What works now (verified, seed 1)

- All four factor consumers are live in the per-tick pass:
  - amendment N credit → `applyNutrientFlux` at `src/farmbench/engine/agronomy.ts:613-624` (RN-1 fix).
  - `amendmentUptakeFactor` → `physicalQualityRaw` at `agronomy.ts:833`, then clamped at `:854` (RN-2 fix); `phenology.ts#addQualitySample` also clamps via `clamp01` at `src/farmbench/engine/phenology.ts:453`.
  - `amendmentWaterFactor` → `waterQuality` at `agronomy.ts:956-961`.
  - `intercropFactor` → `agronomy.ts:835`; 0.93 for the first 60 days, then 1 (`src/farmbench/engine/intercropping.ts:277-290`).
- Neutral defaults hold: `amendmentUptakeFactor`/`amendmentWaterFactor`/`amendmentNitrogenCredit` return 1/1/0 without active records (`src/farmbench/engine/soil-amendments.ts:162-204`); `intercropFactor` returns 1 without a standing cover.
- **Probe evidence:** planted corn + clover + all four amendments, advanced 45 days: `cropStand` still present, all four amendment records retained, no `RangeError`, soil N identity intact (`nitrogenKgHa 3521.6`, `nitrateNitrogenKgHa 3185`). Both v1 crash sites are closed.
- Grazing is not required: the cover's competition factor is applied and removed automatically; `terminate_intercrop` works standalone (Stage 5). No crop/N mechanism calls `graze_cover_crop`.

## What is broken / missing now

- **NEW RN-14 (High):** the "slow-release" N credit is **not** a rate. `amendmentNitrogenCredit` returns the full profile value (compost 18 kg N/ha) for each active record, and `agronomy.ts:613-624` applies that entire amount **every tick** (4 ticks/day) with no per-day or seasonal fraction. In the 45-day probe, soil nitrate rose from the ~35 kg/ha baseline to **3,185 kg/ha** (≈ 18 × 175 ticks). Over a full 365-day year this is ~26,000 kg N/ha from one 4,200¢/acre compost application — an agronomically absurd N mint and a likely free-yield lever, even though the mass-balance invariant no longer throws. This is the most consequential NEW finding for this persona.
- **RN-4 (still-open):** none of these four factors is visible in `buildObservation` field rows (`src/farmbench/engine/observe.ts:149-160,493-510`); the agent can only call `get_amendment_status` / `get_intercrop_status`, whose advertised schemas now do accept `fieldId` (RN-5 FIXED).
- `amendmentNitrogenCredit` remains a flat, date-windowed value with no release curve; `intercropFactor` is a flat 60-day window independent of actual biomass or termination timing.

## Exact fixes

1. Convert `amendmentNitrogenCredit` from a per-tick amount to a per-day mineralization rate, e.g. `creditKgHaPerTick = profile.nitrogenCreditKgHa / (profile.persistenceDays * 4)` (or model a decaying release curve), and cap cumulative credit from one record at the profile's published `nitrogenCreditKgHa`. Add a regression test asserting 365-day cumulative compost N ≤ the published credit × 1.1.
2. Expose the four active factors in `get_field_status`/`buildObservation` (Stage 1 fix) so the agent can see uptake/water/N effects settling.
3. Replace the flat `intercropFactor` 60-day window with a biomass- or GDD-shaped competition curve tied to termination.
