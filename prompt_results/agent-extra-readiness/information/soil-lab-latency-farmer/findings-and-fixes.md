# Findings and fixes — soil-lab-latency farmer

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` probe I actually ran (commands in [README.md](README.md)). Current-source line numbers are from this session's reads.

---

## F1 — High: agent-supplied and scouted sampling conditions never reach the reading

**File/symbol:** `src/farmbench/tools/registry/field-work.ts#soil_test:620-696` reads only `fieldId`, `zoneId`, `samplingMode`, `workerId`; `src/farmbench/tools/registry/field-work-advisory.ts#soilTestSamplingConditions:183-252` derives conditions from weather/work orders/manure/soil; `src/farmbench/tools/registry/info-economy.ts#scout_field_visit:535-629`.

**Live-caller chain:** `dispatcher.invokeToolCore:1218` → `soil_test.invoke:620` → `soilTestSamplingConditions:690` → `createSoilTestRecord:680` → `assessSoilTestSamplingConditions:368` → `measureComposite` noise. The scouting chain (`scout_field_visit.invoke` → `createScoutingRecord` → `withInfo`/`appendFieldScoutingObservation`) has no edge into that derivation.

**Probe:** two fresh seed-1 runs (one with nutrient+moisture scouting and explicit `samplingConditions{...waterContentFraction:0.95,saturationFraction:0.5,...}`) → `warnings:[]`, `uncertaintyMultiplier:1`, stored `precipitationPastSevenDaysMm:0`, `waterContentFraction:0.14`.

**Impact:** the lens's explicit test — differing scouting conditions must visibly change the reading — fails; scouting cash buys no soil information.

**Fix:** (1) read/validate an optional `samplingConditions` arg in `soil_test.invoke` and pass it into `createSoilTestRecord`; (2) have `scout_field_visit(focus:'nutrient'|'moisture')` write a bounded dated condition observation and merge it in `soilTestSamplingConditions` with provenance; (3) add a seed-1 regression asserting different `uncertaintyMultiplier` or analytes between scouting variants.

---

## F2 — Medium: waterlogging warning is unreachable from production wiring

**File/symbol:** `field-work-advisory.ts#soilTestSamplingConditions:247` sets `waterContentFraction: soil.waterMm / 1_000`; `soil-test.ts#assessSoilTestSamplingConditions:270-288` computes `waterFilledPoreSpace = waterContentFraction / saturationFraction` and warns only when `>0.9`.

**Live-caller chain:** `soil_test.invoke:690` → `soilTestSamplingConditions:247` → `createSoilTestRecord:368` → `assessSoilTestSamplingConditions:278` → `warnings`/`invalidatedAnalytes` → `measureComposite` and `get_soil_report`.

**Probe (seed 1, F-001):** `waterMm`-derived `0.14` vs `saturation 0.4` → `0.35` WFPS; no `waterlogging` warning. Hand-supplied flagged conditions are ignored at the tool boundary (F1), so the gate cannot fire at all through `soil_test`.

**Fix:** convert water depth to volumetric content over `SOIL_TEST_SAMPLE_DEPTH_CM` (divide mm by 150) or expose an explicit `waterFilledPoreSpace` field through the validated arg; add a seed-1 saturated-field regression.

---

## F3 — Medium: the delayed nitrate credit never settles; only the fee reaches cash

**File/symbol:** `src/farmbench/tools/registry/field-work.ts#soil_test:777-789,815-823`; `src/farmbench/engine/soil-test.ts#soilTestNitrateCredit:461-502`; `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER:26-44`.

**Live-caller chain:** `invokeTool` → `soil_test.invoke:777` → `soilTestResultAvailable(test, state.clock)` is **false** for a freshly created test (turnaround ≥1), so `creditedKgHa:0` and `applyNutrientFlux` is skipped. Later days: `invokeTool` → `get_soil_report`/`get_corn_mrtn_n_rate_band` → `soilTestResultAvailable` → read-only credit; no Night system reads `field.soilTests`.

**Probe:** soil N `95→95` at submit; report at day 3 shows `nitrateCredit.creditedKgHa:47.5875` with soil N still 95 and cash changed only by −3,000¢.

**Note on stale claim:** older folders claimed an early credit at submission. Current source gates it; the defect is now the opposite — no late application.

**Fix:** store the computed credit on `SoilTestRecord` at submission (validated in `assertSoilTestRecord`), then apply it once after `soilTestResultAvailable` in a new Night settlement system or an explicit `apply_soil_test_credit` tool that stamps the test id consumed; wire the available credit into `createFertilizerWorkOrder` so it can change a real rate; add a seed-1 season comparison showing an NAV delta beyond the fee.

---

## F4 — Medium: credit reaches an advisory band only; `fertilise_field` never reads the test

**File/symbol:** `src/farmbench/tools/registry/observe.ts#get_corn_mrtn_n_rate_band:716-808` (credit subtraction at `:768-775`); `src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder:422-446`.

**Live-caller chain:** `invokeTool` → `get_corn_mrtn_n_rate_band.invoke:661` → completed-test filter `:717` → `soilTestNitrateCredit:728` → adjusted band `:784-785`. No caller of `createFertilizerWorkOrder` reads `field.soilTests` or `soilTestNitrateCredit`.

**Probe (blocker):** `get_corn_mrtn_n_rate_band({field_id})` → `VALIDATION_ERROR field='previous_crop'`; the required key is `previousCropId` (`observe.ts:661-671`), so no observed rate delta is claimed.

**Fix:** either pass the available credit into `createFertilizerWorkOrder` as an optional N-credit adjustment (recorded in work-order data), or publish a dedicated `get_soil_n_credit` tool whose output is the documented input to `fertilise_field`; add a seed-1 probe with a valid `previousCropId` asserting the band min moves with the credit.

---

## F5 — Medium: soil tests bypass the shared information-date contract

**File/symbol:** `src/farmbench/engine/soil-test.ts#SoilTestDate`/`#toAbsoluteRunDay` (local arithmetic) vs `src/farmbench/engine/info-state.ts#infoDate`/`#addInfoDays`/`#compareInfoDates`/`#infoNotExpired`.

**Live-caller chain:** info helpers are live in `info-sensors.ts:147`, `info-subscriptions.ts:125`, `imagery.ts:93-106`, `letters.ts`; `soil-test.ts` imports none of them. `get_soil_report:931,966` publishes `ageDays` and `validityWindowDays.status='provisional guidance; age is reported without expiry enforcement'`.

**Probe:** seed-1 report at day 1→3 returned `ageDays:0→2` and that literal status; no expiry field or `needs_retest` notice.

**Fix:** type `SoilTestDate` as `InfoDate`, route age/availability through `addInfoDays`/`compareInfoDates`, and apply `infoNotExpired` to the credit in both advisory consumers; publish one `staleness:{state, ageDays, expiresAt}` field.

---

## F6 — Low: `get_soil_status` is a module-level alias

**File/symbol:** `src/farmbench/tools/registry/observability.ts#getSoilStatus:2092-2109` delegates to `soilReportTool` resolved at module load (`:2102`); returns `TOOL_NOT_AVAILABLE` if registration order changes.

**Probe:** alias returned `ok:true` and the same pending/complete history as `get_soil_report` — works today.

**Fix:** extract the report body into a shared function in `observe.ts` and call it from both tool entries.

---

## F7 — Low: IDW raster is diagnostic-only and absent for standard sampling

**File/symbol:** `src/farmbench/engine/soil-test.ts#interpolateSoilTestIdw:512-575`; only consumer `observe.ts:909`; `field-work.ts#precisionGridPrescription:772` builds prescriptions from composite ppm, not the raster.

**Probe:** standard mode produced no `idwSurface`; scouting variants produced identical composites, so the raster does not reflect agent choices.

**Fix:** consume the raster in `precisionGridPrescription` or add a `get_soil_idw_prescription` tool; emit a coarse raster for standard mode from field-centre locations.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | High | Scouting/`samplingConditions` cannot change the reading; conditions are state-derived |
| F2 | Medium | Waterlogging gate compares `waterMm/1000` to dimensionless saturation; unreachable |
| F3 | Medium | Available credit never settles; season effect is only the −3,000¢ fee |
| F4 | Medium | Credit adjusts an advisory band only; `fertilise_field` never reads the test |
| F5 | Medium | Soil-date arithmetic bypasses `info-state.ts`; staleness reported, not enforced |
| F6 | Low | `get_soil_status` is a fragile module-level alias |
| F7 | Low | IDW raster is diagnostic-only and missing for standard sampling |
