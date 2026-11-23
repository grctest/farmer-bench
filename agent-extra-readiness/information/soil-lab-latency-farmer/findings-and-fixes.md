# Findings and fixes — soil-lab-latency farmer

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher/script probe that produced the observed result. Probe outputs are summarized in [README.md](README.md).

---

## F1 — Critical: the nitrate credit is applied to soil at submission, before the result is available

**File/symbol:** `src/farmbench/tools/registry/field-work.ts#soil_test` (tool entry 675-868; invoke 682; credit 790-799; `applyNutrientFlux` 817-822; result field `appliedNitrateCreditKgHa` 850). The helper itself is `src/farmbench/engine/soil-test.ts#soilTestNitrateCredit:452-494`.

**Live-caller chain:** `src/farmbench/runner/dispatcher.ts#invokeTool` → `src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `fieldWorkToolEntries` order 18 → `soil_test.invoke` (`field-work.ts:682`) → `createSoilTestRecord` (`:742`) and `soilTestNitrateCredit` (`:795`) → `applyNutrientFlux` (`:817-822`). There is **no** `soilTestResultAvailable` call anywhere on this chain.

**`--seed 1` probe (P1):** `soil_test({fieldId:'F-001'})` on day 1 returned `turnaroundBusinessDays:2`, `availableAt:{yearIndex:0,day:3}` and `appliedNitrateCreditKgHa:30.375`. Field nitrate moved **35 → 65.375 in the same call**. `get_soil_report` on days 1-2 returned `status:'pending'`, no `composites`, no `nitrateCredit`; the report flipped to `complete` only on day 3, by which time the soil number had not changed further. `get_corn_mrtn_n_rate_band` showed the credit only after day 3 (min 135 → 107.900062875).

**Impact:** `lat.md/precision-agronomy.md#Soil testing:15-17` promises a gated, delayed result. The real state mutation is instant ground truth; the `availableAt` gate only governs reads. An agent never needs to wait for the lab.

**Fix:** (1) delete the immediate `applyNutrientFlux` block at `field-work.ts:817-822`; (2) add an optional `nitrateCreditKgHa` field to `SoilTestRecord`, validated by `soil-test.ts#assertSoilTestRecord:569-679`, and store the submission-time computation there; (3) apply that stored credit once in a Night settlement pass (or a `apply_soil_test_credit` tool) whose precondition is `soilTestResultAvailable(test, clock)`, recomputing freshness at that moment and stamping the test id as consumed; (4) add a seed-1 regression test asserting no soil-N change while the report is `pending` and exactly one change on `availableAt`.

---

## F2 — High: `scout_field_visit` sampling conditions never reach the soil-test reading, and the agent cannot declare conditions

**File/symbol:** `src/farmbench/tools/registry/field-work.ts#soilTestSamplingConditions:1458-1527` derives conditions from weather, completed `fertilize` work orders, manure records, and `soil.waterMm`/`soil.saturation`; `src/farmbench/tools/registry/info-economy.ts#scout_field_visit:522-626` writes scouting records only. `soil_test.invoke` (`field-work.ts:682-758`) reads only `fieldId`, `zoneId`, and `samplingMode` from args.

**Live-caller chain:** `invokeTool` → `scout_field_visit.invoke` → `createScoutingRecord` → `withInfo`/`appendFieldScoutingObservation` (info seam, no edge to soil-test). Separately `invokeTool` → `soil_test.invoke` → `soilTestSamplingConditions(state, …)` → `createSoilTestRecord:335` → `assessSoilTestSamplingConditions:246` → `measureComposite:682` → `applyNutrientError:798`. The two chains never meet.

**`--seed 1` probe (P2):** two fresh runs — one with `scout_field_visit(focus='nutrient')` and `focus='moisture'`, one without — produced identical `appliedNitrateCreditKgHa:30.375`, `uncertaintyMultiplier:1`, and post-availability composites `{ph:6.1, phosphorusPpm:9, potassiumPpm:41, nitrateNitrogenPpm:15, ammoniumNitrogenPpm:10, organicMatterPct:3.2}`. Passing `samplingConditions` directly to `soil_test` was ignored: `warnings:[]`, stored conditions still state-derived. A direct engine call with flagged conditions *does* work (warnings `recent_fertilizer_or_manure` + `recent_heavy_rain`, `uncertaintyMultiplier:2`, nitrate `14→13`, credit `null`), proving the mechanic exists but is unreachable through the intended tool.

**Impact:** the audit's explicit test — differing `scout_field_visit` conditions must visibly change the reading — fails. The agent pays for scouting that cannot alter its soil value.

**Fix:** (1) add an optional, validated `samplingConditions` argument to `soil_test` and pass it to `createSoilTestRecord`; (2) have `scout_field_visit` with `focus:'nutrient'|'moisture'` write a bounded, dated sampling-condition observation on the field and have `soilTestSamplingConditions` merge it with state-derived values, recording provenance; (3) add a seed-1 regression test that the two scouting variants produce different `uncertaintyMultiplier` or analytes.

---

## F3 — High: the waterlogging warning is unreachable from state-derived conditions (unit mismatch)

**File/symbol:** `src/farmbench/tools/registry/field-work.ts#soilTestSamplingConditions:1522-1523` sets `waterContentFraction: soil.waterMm / 1_000`; `src/farmbench/engine/soil-test.ts#assessSoilTestSamplingConditions:268-281` compares it with `saturationFraction` (dimensionless). `SOIL_TEST_SAMPLE_DEPTH_CM` is 15 (`soil-test.ts:13`), so volumetric content should divide mm by ~150, not 1000.

**Live-caller chain:** `invokeTool` → `soil_test.invoke:752` → `soilTestSamplingConditions` → `createSoilTestRecord:360` → `assessSoilTestSamplingConditions` → `warnings`/`invalidatedAnalytes` → `measureComposite` noise and `get_soil_report:867-871`.

**`--seed 1` probe (P2):** F-001 soil `waterMm:140`, `saturation:0.463`; derived `waterContentFraction:0.14` vs waterlog gate `0.9 × 0.463 = 0.4167`. No waterlogging warning was recorded. Hand-supplying `{waterContentFraction:0.95, saturationFraction:0.5}` to `assessSoilTestSamplingConditions` does produce the warning, confirming the gate itself works.

**Impact:** a documented sampling-condition uncertainty (`lat.md/precision-agronomy.md#Soil testing:17`) is silently dead in the only production wiring.

**Fix:** divide `waterMm` by the 15 cm sample depth in mm (150) — or compute volumetric water content in `createSoil` — before the comparison; add a seed-1 probe that a saturated field raises the `waterlogging` warning and invalidates `nitrateNitrogenPpm`.

---

## F4 — Medium: no post-availability settlement consumes the stored result; a full seed-1 season shows only the fee

**File/symbol:** `src/farmbench/tools/registry/field-work.ts#soil_test:790-823` (sole state effect) and `src/farmbench/tools/registry/observe.ts:628-644, 800-917` (read-only consumers). No Night system or tool reads a stored `soilTests` record to post value after availability.

**Live-caller chain:** `invokeTool` → `soil_test.invoke` → `applyNutrientFlux` (the only writer); on later days `invokeTool` → `get_soil_report` / `get_corn_mrtn_n_rate_band` → `soilTestResultAvailable` → read-only credit display. `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` contains no soil-test settlement system.

**`--seed 1` probe (P5):** two 1,460-phase seasons via `createSession`/`advanceSessionPhase`/`scoreFarmRun`: control `profitCents:-1760487`, `terminalNavCents:24825513`; soil-test-all `-1763487`, `24822513`. The delta is exactly −3,000 cents, the test fee. `P1` likewise showed soil nitrate unchanged after availability.

**Impact:** the delayed value never reaches cash except as a cost; the paid information changes a read surface and an early soil number, not settlement.

**Fix:** land F1's settlement pass, then wire the available credit into `createFertilizerWorkOrder` so it can change a real N rate; add a planted-field seed-1 comparison asserting an NAV delta greater than the fee when the credit is applied.

---

## F5 — Medium: soil tests bypass the information-date contract; staleness is disclosed but not enforced, and `compareInfoDates` has no caller

**File/symbol:** `src/farmbench/engine/soil-test.ts#SoilTestDate:122-126` and private `#toAbsoluteRunDay:1090-1094` vs `src/farmbench/engine/info-state.ts#compareInfoDates:178-181` and `#infoNotExpired:183-192` (documented at `lat.md/information-programs.md#Information dating:39-43`).

**Live-caller chain:** `infoDate`/`addInfoDays`/`infoNotExpired` are live in `info-sensors.ts:150`, `info-subscriptions.ts:128`, `info-advice.ts:245`. `compareInfoDates` has **no** caller in `src/` (definition only). `soil-test.ts` imports neither helper. `get_soil_report:878-883` publishes `validityWindowDays` whose status literally says "age is reported without expiry enforcement".

**`--seed 1` probe (P1):** report returned `ageDays:0→1→2` and `validityWindowDays.status:'provisional guidance; age is reported without expiry enforcement'`; no expiry field and no `needs_retest` alert appeared.

**Fix:** type `SoilTestDate` as `InfoDate`, route availability/age through `addInfoDays`/`compareInfoDates` (giving the latter a real caller), apply `infoNotExpired` to the credit in both advisory tools, and publish a single `staleness:{fresh|aging|expired, ageDays, expiresAt}` field.

---

## F6 — Medium: `fertilise_field` schema and handler disagree on the nitrogen-rate key

**File/symbol:** `src/farmbench/tools/registry.ts#TOOL_ARG_ALIASES:263-267` and generated schema accept `rate_lb_ac` / `rateLbPerAc`; `src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder:422-446` reads `rateLbPerAcre` / `rate_lb_ac`.

**Live-caller chain:** `invokeTool` → `validateToolArgs` (schema) → `normalizeToolArgKeys` (`registry-types.ts:247`, which maps `product_id`→`productId` but leaves `rate_lb_ac` unchanged) → `createFertilizerWorkOrder` → inventory reservation.

**`--seed 1` probe (P3):** `rate_lb_ac` reached the handler (`INSUFFICIENT_INVENTORY` with 2,000 lb available before buying more); `rateLbPerAc` passed schema but handler saw no rate (`VALIDATION_ERROR 'rate must be finite and positive, or a planned zone prescription must exist'`); `rateLbPerAcre` was handler-valid but schema-rejected (`must have required property 'rate_lb_ac' …`). With `rate_lb_ac` and purchased inventory, `P4` created `WO-001 rate:103.3834066875 status:'active'`.

**Impact:** a native tool caller following the published camelCase schema cannot set the rate, blocking the credit-adjusted N decision from Stage 7.

**Fix:** make `rateLbPerAc` and `rateLbPerAcre` both schema-valid and read all three spellings in `createFertilizerWorkOrder`; add a seed-1 probe per key form to `tests/unit/tools/`.

---

## F7 — Low: the IDW raster is diagnostic-only and absent for standard sampling

**File/symbol:** `src/farmbench/engine/soil-test.ts#interpolateSoilTestIdw:503-567`; `src/farmbench/tools/registry/observe.ts:812-830` (only consumer); `src/farmbench/tools/registry/field-work.ts#precisionGridPrescription:1317-1365` builds P/K prescriptions from composite ppm, not from the raster.

**Live-caller chain:** `invokeTool` → `get_soil_report` → `interpolateSoilTestIdw` → report field `idwSurface`; no tool or settlement system reads `idwSurface`.

**`--seed 1` probe (P2):** precision_grid produced 25 points after availability; standard mode produced no `idwSurface`; the same field with/without scouting produced the same composites, so the raster does not move with agent sampling choices.

**Fix:** consume the raster in `precisionGridPrescription` (or add a `get_soil_idw_prescription` tool), and emit a labelled coarse raster for standard mode using field-centre sample locations.

---

## F8 — Low: `get_soil_status` is a fragile module-level alias

**File/symbol:** `src/farmbench/tools/registry/observability.ts#getSoilStatus:1216-1234` delegates to `soilReportTool`, resolved from `findTool` at module load (`:51`).

**Live-caller chain:** `invokeTool` → `observabilityToolEntries` → `getSoilStatus.invoke` → `soilReportTool.invoke`.

**`--seed 1` probe (P1):** alias returned `ok:true` and the same pending/complete history as `get_soil_report`, so it works today; if registration order changes it returns `TOOL_NOT_AVAILABLE` instead of a read.

**Fix:** extract the pure report body into a shared function in `observe.ts` and call it from both tool entries; drop the module-level `findTool` lookup.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Critical | `soil_test` applies the nitrate credit at submission (soil N 35→65.375 on day 1) while the result is `pending` until day 3 |
| F2 | High | `scout_field_visit` conditions never reach the reading; soil-test conditions are state-derived and the arg is ignored |
| F3 | High | Waterlogging gate compares `waterMm/1000` to a dimensionless saturation fraction; dead in production wiring |
| F4 | Medium | No post-availability settlement; a seed-1 season differs from control only by the −3,000 cent fee |
| F5 | Medium | Soil tests bypass `info-state.ts`; staleness reported but not enforced; `compareInfoDates` has no caller |
| F6 | Medium | `fertilise_field` schema accepts `rateLbPerAc` but the handler ignores it; handler's `rateLbPerAcre` is schema-invalid |
| F7 | Low | IDW raster is diagnostic-only and missing for standard sampling |
| F8 | Low | `get_soil_status` is a fragile module-level alias of `get_soil_report` |
