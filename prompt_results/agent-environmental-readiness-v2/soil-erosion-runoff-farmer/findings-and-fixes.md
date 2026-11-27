# Findings and fixes — soil-erosion runoff farmer

## Severity-ranked findings

### H-1 (High) — Read-side runoff/sediment uses `slopePct: 0` while settlement uses real slope
**Evidence:** Live settlement derives slope from soil class (1/3/6%) at `src/farmbench/engine/agronomy-field-weather.ts:79-83` and passes it to `phosphorusPotassiumRunoffKgHa` at `:218-224` and `waterwaySedimentLossKgHa` at `src/farmbench/engine/agronomy.ts:772-779`. Read tools hardcode `slopePct: 0`: `get_erosion_status` (`src/farmbench/tools/registry/observability.ts:1142`), `get_drainage_risk` (`:1162`), `buildObservation` runoff block (`src/farmbench/engine/observe-views.ts:1189-1195`).
**Why it blocks:** An agent sees a smaller P/K and sediment loss than the engine settles, so every cover/tillage/complaint decision is based on a wrong externality reading.
**Fix:** Add a shared `slopePctForField(field)` helper in `soil.ts` and use it in `agronomy-field-weather.ts`, `observability.ts` and `observe-views.ts`.

### M-1 (Medium-High) — Erosion/water-stress alerts name nonexistent `get_soil_report`
**Evidence:** `src/farmbench/engine/observe-alerts.ts:872-877` sets `enablingTool: 'get_soil_report'` for the crop water-stress alert; `src/farmbench/tools/registry/observability.ts:1157` sets `enablingTool: 'get_soil_report'` in `get_erosion_status`. No tool with that name is registered (only `get_erosion_status`, `get_soil_status`, `get_nutrient_status`).
**Why it blocks:** A tool-following agent cannot act on the erosion/water-stress alert.
**Fix:** Replace with `get_erosion_status` / `get_nutrient_status` and add a registry assertion validating every published `enablingTool`.

### M-2 (Medium) — Waterway conveyance credit bypassed in settlement
**Evidence:** `src/farmbench/engine/tile-drainage.ts#waterwaySedimentLossForField` (`:513-528`) applies `waterwayConveyanceShare`; `agronomy.ts:772-779` calls the raw `waterwaySedimentLossKgHa` (`:488`) instead. The seam has only test callers (`tests/unit/w3-land-water.test.ts`).
**Why it blocks:** Maintaining a grassed waterway cannot reduce settled sediment loss through the documented lever.
**Fix:** Call `waterwaySedimentLossForField` in `agronomy.ts:772` with real `runoffMm`/`slopePct`.

### M-3 (Medium) — No standalone erosion yield/NAV line; no erosion counterfactual
**Evidence:** Erosion enters yield via `soilMemoryYieldFactor` (`agronomy.ts:984-993`) and NAV only through P/K sufficiency and standing (`scoring.ts:285-341`); `ENVIRONMENTAL_LENSES` (`lifecycle-drivers-environmental.ts:6-12`) omits erosion. Seed 1 is unprofitable (`docs/reference/scripted-year-baseline.json:16-21`).
**Why it blocks:** The agent cannot attribute or prove the profitability of a conservation choice.
**Fix:** Add `erosionYieldFactor` telemetry and an `erosion_cents` NAV component, plus an `erosion_runoff` counterfactual lens on a profitable seed.

### L-1 (Low) — Tillage lever not budgeted and multiplier not published
**Evidence:** `set_tillage_system` is a record-only mutation (`tools/registry/field-work.ts:1127-1150`); `TILLAGE_POLICIES` multipliers (`tillage-policy.ts:23`) are applied (`agronomy.ts:768`) but not returned to the agent.
**Why it blocks:** The agent cannot price or quantify the cover decision from tools alone.
**Fix:** Include `erosionMultiplier`, residue and compaction bands in the tool result and `get_field_status`.

## Resolved since the prior audit

- **P/K runoff thresholds unreachable / erosion dead; now live.** `erosionLossKgHaPerYear` and `phosphorusPotassiumRunoffKgHa` are called in the live agronomy tick (`agronomy.ts:763`, `agronomy-field-weather.ts:218`) with real state mutation; CHANGELOG Unreleased notes the P/K burn thresholds are calibrated to reachable pools.
- **Externality cosmetic; now standing-affecting and priced.** Causal runoff complaint (`community.ts:439-467`, `:843-877`) docks standing; `respond_to_complaint` charges cash; `environmentalQualityBreakdown` prices standing and soil P/K into NAV (`scoring.ts:330-341`, `:438`).
- **No tillage lever; now wired.** `set_tillage_system` tool (`:1127`) + `tillagePolicyFor().erosionMultiplier` in settlement (`agronomy.ts:768`).
- **No sediment routing; now live.** `waterwaySedimentLossKgHa` called in `agronomy.ts:772`; `install_tile` exposed (`field-work.ts:832`).
- **No perception; now present.** `get_field_status`, `get_erosion_status`, `get_drainage_risk` and `environmentalReadinessAlerts` surface the state with enabling tools.

## Recommended fix order

1. H-1 (align read-side slope with settlement).
2. M-1 (fix enabling-tool strings + registry assertion).
3. M-2 (waterway conveyance lever).
4. M-3 (erosion yield/NAV line and counterfactual).
5. L-1 (publish/publish-price tillage multiplier).
