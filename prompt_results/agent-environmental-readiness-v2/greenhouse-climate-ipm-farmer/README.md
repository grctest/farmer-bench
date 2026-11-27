# Audit: greenhouse-climate-ipm farmer (v2)

**Verdict: Ready end-to-end.** Opt-in and mode changes mutate state, energy is charged on the shared Night pass (owner-only farms included), outside humidity is blended and can drift past the 78% mould threshold, scouting is seeded-noisy, beneficial releases cut disease pressure and raise alerts, and warm degree-hours reach crop quality at settlement.

**Lens:** protected-structure vent/heat/closed modes integrating outside weather into humidity, disease pressure, beneficial releases and nightly energy cash. Scope excludes home life/succession and unrelated tech trees; no constants were changed.

**Method:** source-first. Intent from non-test `lat.md/*.md` + root `README.md`; behavior from direct `src/farmbench/**` reads plus a Node 26 `--experimental-strip-types` runtime probe of pure helpers (no file writes, no live provider). **`S` = source-verified, `R` = runtime-probed.** No full 365-day CLI run (`bun` unavailable).

## Stage documents

1. [Orientation](stage-1-orientation.md)
2. [Mode changes](stage-2-mode-changes.md)
3. [Night integration](stage-3-night-integration.md)
4. [Scouting and release](stage-4-scouting-and-release.md)
5. [Heat carry](stage-5-heat-carry.md)

## Key design docs

- `lat.md/crops.md#Greenhouse climate and IPM` — modes, humidity, disease and beneficials.
- `lat.md/weather.md#Daily weather` / `#Field weather` — outside temperature and humidity.
- `lat.md/precision-agronomy.md#Beneficial insects` — scouting/release.
- `lat.md/crops.md#Crop development`, `lat.md/tool-catalog.md#Crop and animal expansion`.

## Key source symbols

`engine/greenhouse-climate.ts#CLIMATE_ENERGY_CENTS` (`:20`), `#enableGreenhouseClimate` (`:90`), `#setGreenhouseClimate` (`:148`), `#advanceGreenhouseNight` (`:313`), `#greenhouseDiseaseFactorForDay` (`:215`), `#greenhouseSettlementDiseaseFactor` (`:246`), `#scoutGreenhouse` (`:410`), `#releaseGreenhouseBeneficials` (`:454`), `#greenhouseAlerts` (`:535`), `#MOLD_HUMIDITY_THRESHOLD` (`:27`), `#STICKY_PEST_ALERT_THRESHOLD` (`:32`); `engine/labor-system.ts:698` Night caller; `engine/agronomy.ts:1172-1178` settlement caller; `tools/registry/greenhouse.ts#manage_greenhouse` (`:40`).

## Bottom line

**Works:** all five stages live and settled; weather consumption, mould threshold, beneficial suppression, fault/service loop and nightly cash are real; forged inside-humidity arguments are ignored by construction.

**Gaps:** `chargeGreenhouseEnergy` silently skips the debit when cash is short (no notice), so a broke farm gets free mode energy; no dedicated greenhouse counterfactual lens; `enableGreenhouseClimate` requires an installed protected structure (correct prerequisite, but not discoverable from the tool description alone).
