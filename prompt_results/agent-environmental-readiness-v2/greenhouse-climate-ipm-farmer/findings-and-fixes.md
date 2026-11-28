# Findings and fixes — greenhouse-climate-ipm farmer (re-run)

Severity-ranked, source-first; no prior-folder claims reused. Evidence: **[source-verified]**, **[runtime-probed]**, **[committed-artifact]**.

## Medium — night energy silently fails open when cash is short [source-verified]

`greenhouse-climate.ts#chargeGreenhouseEnergy:291-311` returns the state unchanged when `state.finance.cashCents < energyCents`, with no notice or alert. `advanceGreenhouseNight:371-379` therefore lets a broke farm run vent/heat/closed modes for free.
**Fix:** emit a `GREENHOUSE_ENERGY_UNPAID` notice and enabling alert when the cash guard skips the charge.

## Medium — no greenhouse counterfactual evidence [source-verified]

`runner/lifecycle-drivers-environmental.ts` contains no `greenhouse-climate-ipm-farmer` lens in either the published or v6 persona specs, unlike sibling environmental prompts. Season-level reward for climate/IPM management is unproven.
**Fix:** add a `cropLens` on crop quality/NAV with paired careful (vent + beneficials) vs humid/overheated arms.

## Low — scout also fails open [source-verified]

`scoutGreenhouse:434-450` charges via `chargeGreenhouseEnergy` but reports `costCents:0` and still writes `stickyCount` when the charge is skipped.
**Fix:** return `INSUFFICIENT_FUNDS` in `scoutGreenhouse` when the charge cannot be posted.

## Low — status understates settlement disease risk [source-verified]

`manage_greenhouse status` publishes `greenhouseDiseaseFactorForDay` only (`tools/registry/greenhouse.ts:206-213`), omitting the heat-night term from `greenhouseSettlementDiseaseFactor` that actually hits crop quality (`agronomy.ts:1174`).
**Fix:** publish both factors in status.

## Low — prerequisites/fault risk opaque [source-verified]

`enableGreenhouseClimate:97-99` requires an installed protected structure (`field.protectedStructure`) but the tool description does not name it and the result has no enabling tool; the seeded `GREENHOUSE_FAULT_CHANCE_PER_NIGHT = 0.004` (`:34`) is not published.
**Fix:** add `enablingTool:'build_structure'` on `PREREQUISITE` and a `faultRiskPctPerNight` status field.

## Non-findings (verified working)

State-mutating enable/mode changes with validation (`enableGreenhouseClimate`, `setGreenhouseClimate`), unconditional shared-Night energy charging including owner-only farms (`labor-system.ts:698`), weather-blended humidity past the 78% mould threshold (`advanceGreenhouseNight`, `greenhouseDiseaseFactorForDay`, runtime-probed), seeded noisy scouting with beneficial suppression and high-count alerts (`scoutGreenhouse`, `releaseGreenhouseBeneficials`, `greenhouseAlerts`), and warm degree-hours reaching crop quality with forged arguments ignored (`greenhouseSettlementDiseaseFactor`, `agronomy.ts:1174`) are all live. **[source-verified]**

## Previously reported, now resolved

None — all five formal findings still reproduce against current source.

**Current finding count: 5** (2 Medium, 3 Low).
