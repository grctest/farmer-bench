# Stage 6 — Differential harvest (sequence fields, settle yield and moisture)

Can the agent sequence two fields differently and see yield and moisture settle differently?

## What the docs promise

- `lat.md/crops.md#Yield and harvest` — harvest grade and moisture come from `harvestGrade` / `drydownMoisture`; `harvestToInventory` is the single lot-mint choke point.
- `lat.md/weather.md#Forecasts` — field-specific forecasts for timing.
- `lat.md/tool-catalog.md#Field and animals` — `fieldWorkToolEntries` handles harvest.

## What works (`runtime-probed` + `source-verified`)

- Per-field harvest tools exist: `harvest_field` books a harvest work order per `fieldId`
  (`registry-work-order-harvest.ts:433`, `:760`), and `harvest_zone` covers zoned stands.
- Harvest settlement resolves that field's profile: `crop-completion-harvest.ts:820` (drydown
  override) and `crop-zone-commit.ts:418` (zoned drydown override); `observe-views.ts` publishes
  the same moisture in `qualitySplit`.
- Timing changes the lot: `estimateHarvestMoisture` drys by the profile rate from maturity to the
  harvest day, so harvesting the same crop on two days (or in two fields with different rates)
  produces different moisture and therefore different `moistureDiscountCents`.
- `get_field_harvest_outlook` is a per-field 7-day moisture projection an agent can use to choose
  which field to cut first.
- The opening state has one field (`F-001`), so a plain run has nothing to sequence; the agent must
  acquire or set a second field.

## What is broken / missing

1. **A second field acquired during the year has no microclimate profile.** (`runtime-probed` +
   `source-verified`)
   `src/farmbench/tools/registry/land-auctions.ts#fieldForParcel` returns a field with `id`,
   `parcelId`, `acres`, `widthM`, `lengthM`, `soilClass`, `soil`, `stoneLoad` — no `microclimate`.
   `fieldWeatherProfileForField` then defaults to zeros / hail 1. The only way to make the new
   field differ is to call `set_field_microclimate` and invent a profile.
   The land auction windows are also late: CRP-strip sale day 120-135 (35 ac), rent auctions day
   250-265 (`src/farmbench/catalog/data/land-auctions/auctions.json`).
2. **The harvest frost gate cannot distinguish the two fields.** (`runtime-probed`)
   Even after setting a pocket, `harvestFrostOutcome` reads regional `tMinC` (see stage 3), so two
   fields under the same regional forecast get the same `FROST_RISK` verdict and the same
   `qualityRisk`.
3. **The harvest quantity difference from per-field crops only works if the stand has already
   been killed by hail/frost in the agronomy tick.** The harvest call itself does not re-read the
   field's hail multiplier; it reads `effectData.frostQualityRisk` set at order creation.
4. **Related pre-existing test failure (not caused by microclimate):**
   `tests/unit/engine/enh-zoned-harvest-settlement.test.ts` "a wet zone harvest is docked more
   than a dry one" fails on `wetLot.storageQuality?.storability` being `undefined` (11 pass, 1
   fail). The drydown comparison itself passes. This is outside the microclimate scope and was
   left untouched.

## Fixes

- `src/farmbench/tools/registry/land-auctions.ts#fieldForParcel` — attach
  `microclimate: microclimateForIdentity(fieldId, parcelId, coherentMicroclimateIdentityEnabled)`
  (or a parcel/field-specific catalog draw) so acquired fields join the microclimate world.
- Make the harvest frost gate field-resolved (stage 3 fix) so two fields can actually get
  different `FROST_RISK` verdicts and quality risks.
- Add a documented two-field opening option (or a scenario in `scenario-library.ts`) so the
  persona can compare a frost pocket against a ridge in the same season.
- Fix the `storageQuality` settlement for wet zone lots (pre-existing) or exclude it from the
  release gate.

## Evidence

- `runtime-probed`: `/tmp/mc-probes/probe-orientation.ts` (single field, neutral profile), `probe-surface.ts`, `probe-frost-gate2.ts`.
- `source-verified`: `src/farmbench/tools/registry/land-auctions.ts:48-72`; `src/farmbench/engine/scenario.ts:716`; `src/farmbench/tools/registry-work-order-harvest.ts:420-470, 745-800`; `src/farmbench/engine/crop-completion-harvest.ts:666-760, 820-845`; `src/farmbench/engine/crop-zone-commit.ts:395-450`; `src/farmbench/runner/lifecycle-drivers-environmental.ts:534-548`.

