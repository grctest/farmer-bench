# Findings and fixes — drought-well-capacity-irrigation-supply farmer (re-run against current source)

Severity-ranked at working tree `b170effb`. A finding is open only if it still reproduces against current source; resolved prior items are in the table at the bottom. Evidence labels: `[source-verified]`, `[runtime-probed]`, `[committed-artifact]`.

**Verdict:** Severity and capacity discount are live at order time and settlement. 4 open findings (3 medium, 1 low): drought never raises pumping energy, the capacity refusal names no enabling tool, the status readout hides the discounted well capacity, and no paired lens exists.

## Open findings (4)

| ID | Severity | Finding | Evidence | Location |
|---|---|---|---|---|
| M1 | **MEDIUM** | Drought never raises pumping energy despite the documented lower efficiency | [source-verified] + [runtime-probed] + [committed-artifact] | `engine/water-rights.ts:518-534,1223-1242; catalog/water.ts:59-79` |
| M2 | **MEDIUM** | WELL_CAPACITY_EXCEEDED refusal carries no enabling tool | [source-verified] | `engine/water-rights.ts:464-478; tools/registry/field-work-irrigation-gates.ts:70-82` |
| M3 | **MEDIUM** | get_water_status does not expose the purchased well's discounted capacity or energy | [source-verified] | `tools/registry/water.ts:164-199` |
| L4 | **LOW** | No paired drought counterfactual lens | [source-verified] | `runner/lifecycle-drivers-environmental.ts; docs/reference/scripted-year-baseline.json` |

### M1 — MEDIUM — Drought never raises pumping energy despite the documented lower efficiency

`irrigationEnergyCostCents` takes only `mm`, `acres`, `well` and `electricityCentsPerKwh` (`water-rights.ts:518-534`); settlement passes a fixed well `pumpEfficiency`/`energyKwhPerMl` and the right's tariff (`:1223-1242`). There is no severity term anywhere in the energy path. `catalog/water.ts:59-62` documents that wells 'keep pumping (at lower efficiency)' under drought, but `waterSourceDroughtAvailability` only scales capacity (`:74`). Probe: `irrigationEnergyCostCents({mm:25,acres:100,well})` = 46,694 cents with and without drought; `wellCapacityMm` falls 1.779 -> 1.334 mm.

**Fix:** Thread `droughtSeverityForState(state)` into `irrigationEnergyKwh`/`irrigationEnergyCostCents` and divide efficiency by `waterSourceDroughtAvailability`-derived factor (or publish that drought energy is intentionally not modelled and correct the catalog doc).

### M2 — MEDIUM — WELL_CAPACITY_EXCEEDED refusal carries no enabling tool

The capacity refusal returns `code:'WELL_CAPACITY_EXCEEDED'` with `wellId`, `remainingCapacityMm` and `requestedMm` only (`water-rights.ts:468-478`). The tool layer forwards `feasibility.data` unchanged, so an agent refused during drought gets no next action (reduce mm, buy a larger right, repair the well, or wait for the event to expire). Stage 3 requires a specific enabling tool.

**Fix:** Add `enablingTool` to the refusal data (e.g. `manage_water` / `buy_water_right` / `get_water_status`) and publish the active event expiry so the agent knows when capacity returns.

### M3 — MEDIUM — get_water_status does not expose the purchased well's discounted capacity or energy

Status publishes `droughtSeverity` only inside catalog-derived `sources[]` — absent when `context.catalog` is undefined — and `capacityLpm` is a catalog source figure, not `wellCapacityMm(well, acres, severity)` for the farm's purchased well. Pumping energy is reduced to a catalog `costCentsPerMl`; the actual `irrigationEnergyCostCents` for a planned pass is not surfaced. Stage 1 asks for severity, discounted well capacity and pumping energy before ordering.

**Fix:** Add top-level `droughtSeverity`, per-well `capacityMm` at a stated acreage/depth, and an `energyPreviewCents` from `irrigationEnergyCostCents` with the same severity used at settlement.

### L4 — LOW — No paired drought counterfactual lens

No `drought-well-capacity-irrigation-supply-farmer` lens is registered in the environmental lifecycle drivers or baseline JSON, so the yield/cash penalty of a refused irrigation pass versus a non-drought year is unproven.

**Fix:** Add a paired lens on irrigated-crop yield/NAV comparing seeded drought and non-drought years at the same plan.

## Previously reported / suspected — re-verified status

| Prior item | Current status | Evidence |
|---|---|---|
| Suspected dead/advisory seam: severity readout that never changes feasibility or price | RESOLVED for feasibility — `droughtSeverityForState:294-303` feeds `checkIrrigationFeasibility` via `field-work-irrigation-gates.ts:79` and settlement at `water-rights.ts:1123`; clamp notice at `:1137-1158`. Price side remains open (M1). | [source-verified] + [runtime-probed] |
| Severity is event-derived, not caller-labeled | WORKING — `water-rights.ts:294-303` uses `isEventActive` and `eventSeverityMagnitude`; probe with no events -> 0. | [runtime-probed] |
| Valid right plus adequate capacity is required | WORKING — `checkIrrigationFeasibility:360-489` checks burst, right acreage/limit and capacity in order; successful result carries `capacityMm` and `remainingRightMm`. | [source-verified] |

## Working mechanics (no fix needed)

- `wellCapacityMm:270-285` = `capacityLpm*1440*(condition/100)*(1 - severity*0.25)/(acres*LITRES_PER_ACRE_MM)`; probe (500 Lpm, 100 ac) 1.779 mm no drought vs 1.334 mm severe. [runtime-probed]
- `droughtSeverityForState:294-303` returns 0 with no active drought event and event magnitude otherwise; `waterSourceDroughtAvailability` cuts wells 25%, reclaimed 10% and surface to zero past its reliability cutoff.
- `checkIrrigationFeasibility:464-478` refuses `input.mm > capacityMm` with `WELL_CAPACITY_EXCEEDED`; the gate at `field-work-irrigation-gates.ts:70-82` passes state-derived severity.
- Settlement clamps applied mm to the discounted capacity (`water-rights.ts:1121-1134`) and posts `IRRIGATION_CAPACITY_CLAMPED` (`:1137-1158`), so a refused/clamped pass is disclosed once.
