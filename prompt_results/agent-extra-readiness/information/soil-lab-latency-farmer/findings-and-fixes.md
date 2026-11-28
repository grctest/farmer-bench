# Findings and fixes — soil-lab-latency farmer

Severity order: High → Low. Current-source line numbers are from this session's reads; all legacy claims were re-checked.

Evidence labels: **source-verified** = direct file/symbol read plus live-caller chain on current source; **runtime-probed** = fixed-seed `--seed 1` probe executed this session (see `evidence/probe-log.md`); **committed-artifact** = design contract from committed `lat.md`/`README.md`/source definitions.

---

## S1 — High: available nitrate credit never settles

**File/symbol:** `src/farmbench/tools/registry/field-work.ts#soil_test:863-907`; `src/farmbench/engine/soil-test.ts#soilTestNitrateCredit:461-502`; `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER:26-43`

**Live-caller chain:** `invokeTool → soil_test.invoke:863` → `soilTestResultAvailable(test, clock)` is **false** at submit (turnaround ≥1) → `creditedKgHa=0` → `applyNutrientFlux` skipped at `:901`. No Night system reads `field.soilTests`; `observe.ts:894` computes a read-only credit.

**Evidence:** source-verified + runtime-probed (`appliedNitrateCreditKgHa:0` at seed 1; cash moves only −fee).

**Impact:** The delayed, decision-relevant value never reaches soil N or cash; the only season effect is the lab fee.

**Fix:** Persist the computed credit on `SoilTestRecord` once availability is reached: add a Night system (or explicit `apply_soil_test_credit` tool) that stamps the consumed test id and applies `applyNutrientFlux` once after `soilTestResultAvailable`; assert at-most-once via the stamp.

---

## S2 — Medium: credit reaches an advisory band only

**File/symbol:** `src/farmbench/tools/registry/observe.ts#get_corn_mrtn_n_rate_band:659-823` (subtraction at `:771,775`); `src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder:903-972`

**Live-caller chain:** `invokeTool → get_corn_mrtn_n_rate_band.invoke:661` → completed-test filter `:718` → `soilTestNitrateCredit:729` → adjusted band. `fertilise_field` (`field-work.ts:363`) → `createFertilizerWorkOrder:903` → rate from args/prescription `:942-969`; no soil-test read.

**Evidence:** source-verified; runtime probe confirms band `OK` with `previousCropId` (the old validation blocker is gone) but no real-rate delta.

**Impact:** An agent cannot turn an available credit into a changed nitrogen application through the public tool surface.

**Fix:** Pass the available credit into `createFertilizerWorkOrder` as an optional `nCreditKgHa` recorded on the work order, or publish `get_soil_n_credit` as the documented input to `fertilise_field`; add a seed-1 assertion that band min and work-order rate both move.

---

## S3 — Medium: scout_field_visit does not change the soil reading

**File/symbol:** `src/farmbench/tools/registry/info-economy.ts#scout_field_visit:535-634`; `src/farmbench/tools/registry/field-work-advisory.ts#soilTestSamplingConditions:183-252`

**Live-caller chain:** `scout_field_visit.invoke → createScoutingRecord → appendFieldScoutingObservation`; `soil_test.invoke:776 → soilTestSamplingConditions:183` reads weather/work orders/manure/soil only — no edge from scouting records.

**Evidence:** source-verified; explicit `samplingConditions` arg is runtime-probed working, scouting linkage is not.

**Impact:** The prompt's specific test (vary scouting, expect a different reading) still fails; scouting cash buys no soil information.

**Fix:** Have nutrient/moisture scouting write a bounded dated condition observation that `soilTestSamplingConditions` merges (with provenance) when no explicit arg is supplied.

---

## S4 — Medium: soil dates bypass the shared information-date contract

**File/symbol:** `src/farmbench/engine/soil-test.ts#SoilTestDate:124-128`/`#toAbsoluteRunDay:1110-1113` vs `src/farmbench/engine/info-state.ts#infoDate:257`/`#addInfoDays:268`/`#compareInfoDates:280`/`#infoNotExpired:285`

**Live-caller chain:** Info helpers are live in `info-sensors.ts`, `info-subscriptions.ts`, `imagery.ts`, `letters.ts`; `soil-test.ts` imports none. `observe.ts:932,967-971` publishes `ageDays` and a non-enforcing status.

**Evidence:** source-verified + committed-artifact (`lat.md/information-programs.md#Information dating`).

**Impact:** A stale credit can still be applied to an advisory recommendation with no `needs_retest` signal.

**Fix:** Type `SoilTestDate` as `InfoDate`, route age/availability through the info helpers, call `infoNotExpired` in both credit consumers, and emit one `staleness:{state,ageDays,expiresAt}` field.

---

## S5 — Low: IDW raster is diagnostic-only and absent for standard sampling

**File/symbol:** `src/farmbench/engine/soil-test.ts#interpolateSoilTestIdw:512-575`; `src/farmbench/tools/registry/observe.ts:901-919`; `src/farmbench/tools/registry/field-work.ts#precisionGridPrescription:858`

**Live-caller chain:** Only caller `observe.ts:910` (precision_grid + available). `precisionGridPrescription` builds from composite ppm, not the raster.

**Evidence:** source-verified.

**Impact:** Interpolation cannot change a prescription; standard mode emits no raster.

**Fix:** Consume the raster in `precisionGridPrescription` or add `get_soil_idw_prescription`; emit a coarse raster for standard mode.

---

## S6 — Low: get_soil_status is a module-level alias

**File/symbol:** `src/farmbench/tools/registry/observability.ts#getSoilStatus:2098-2115`

**Live-caller chain:** `soilReportTool` resolved at module load (`:2107-2114`); returns `TOOL_NOT_AVAILABLE` if registration order changes.

**Evidence:** source-verified; alias works in today's registration order.

**Impact:** Registration-order fragility for a documented public tool.

**Fix:** Extract the report body in `observe.ts` into a shared function called by both tool entries.

---

## Now-fixed / verified-passing (not open findings)

- **Stale F1 (sampling conditions dead) — fixed:** explicit validated `samplingConditions` now flows to the reading (`field-work.ts:110-142,747-782`); runtime-probed with `waterFilledPoreSpace:0.97`.
- **Stale F2 (waterlogging gate unreachable) — fixed** via `waterFilledPoreSpace` (`soil-test.ts:270-288`); state-derived fallback still unit-mismatched (minor residual in S3).
- **Stale claim (early credit at submission) — not present:** current source gates credit on availability; the defect is now the missing late application (S1).
- **Stale probe blocker (`previous_crop` validation) — fixed:** `observe.ts:662-666` accepts `previousCropId`.

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| S1 | High | Available credit never settles into soil/cash |
| S2 | Medium | Credit adjusts advisory band only, not fertilise_field |
| S3 | Medium | Scouting still does not feed sampling conditions |
| S4 | Medium | Soil dates bypass info-state; staleness unenforced |
| S5 | Low | IDW raster diagnostic-only |
| S6 | Low | get_soil_status module-level alias |
