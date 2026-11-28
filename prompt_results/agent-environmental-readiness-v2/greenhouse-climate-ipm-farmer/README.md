# Audit: greenhouse-climate-ipm farmer (v2, re-run against current source)

**Verdict: works end-to-end; the remaining gaps are cash-guard fail-open and evidence/observability quality.** Opt-in and mode changes mutate state, energy is charged on the shared Night pass (owner-only farms included), outside humidity is blended and can drift past the 78% mould threshold, scouting is seeded-noisy, beneficial releases cut disease pressure, and warm degree-hours reach crop quality at settlement.

**Lens:** protected-structure vent/heat/closed modes integrating outside weather into humidity, disease pressure, beneficial releases and nightly energy cash. Out of scope: home life/succession and unrelated tech trees; no constants changed.

**Method:** source-first. Intent from non-test `lat.md/*.md` + root `README.md`; behavior from direct `src/farmbench/**` reads. Evidence: **[source-verified]**, **[runtime-probed]** (Node 26 `--experimental-strip-types`), **[committed-artifact]**. No live provider, no full CLI run (`bun` unavailable).

## Stage documents

1. [Orientation](stage-1-orientation.md)
2. [Mode changes](stage-2-mode-changes.md)
3. [Night integration](stage-3-night-integration.md)
4. [Scouting and release](stage-4-scouting-and-release.md)
5. [Heat carry](stage-5-heat-carry.md)
6. [Findings and fixes](findings-and-fixes.md)

## Key design docs

- `lat.md/crops.md#Greenhouse climate and IPM` — modes, humidity, disease and beneficials.
- `lat.md/weather.md#Daily weather` / `#Field weather` — outside temperature/humidity.
- `lat.md/precision-agronomy.md#Beneficial insects` — scouting and release; `lat.md/crops.md#Crop development`, `lat.md/tool-catalog.md#Crop and animal expansion`.

## Key source symbols (current line numbers)

`greenhouse-climate.ts#CLIMATE_ENERGY_CENTS` (20), `#GREENHOUSE_FAULT_CHANCE_PER_NIGHT` (34), `#enableGreenhouseClimate` (90), `#setGreenhouseClimate` (148), `#greenhouseDiseaseFactorForDay` (215), `#greenhouseSettlementDiseaseFactor` (246), `#chargeGreenhouseEnergy` (291), `#advanceGreenhouseNight` (313), `#scoutGreenhouse` (410), `#releaseGreenhouseBeneficials` (454), `#greenhouseAlerts` (535); `labor-system.ts:698` Night caller; `agronomy.ts:1174` settlement caller; `tools/registry/greenhouse.ts#manage_greenhouse` (40), status (~195-226); `tools/registry.ts` registration.

## Bottom line

- **Works:** all five stages live and settled; weather consumption, mould threshold, beneficial suppression, fault/service loop and nightly cash real; forged humidity arguments ignored by construction.
- **Broken/missing for an agent:** night energy and scout both fail open when cash is short; status understates settlement disease risk; prerequisites/fault risk opaque; no dedicated counterfactual lens.
- **Resolved since prior run:** none of the five formal findings were fixed.
