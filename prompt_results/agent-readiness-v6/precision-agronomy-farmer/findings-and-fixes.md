# Findings and fixes — precision agronomy (source-only; regressions proposed, none executed)

## F08-01 (High, historical) — Strip-trial recommendation unreachable inside 365 days
- **Evidence:** `engine/strip-trials.ts#stripTrialYearReady` (start-year day 300) now makes the *estimate* appear in-year — the prompt-note "skips a 1-year trial's only season" half is fixed. Remaining: `stripTrialEstimate` confidence `high` needs ≥3 years; `stripTrialVarietyDecision`/`settleStripTrialsNight` only publish `recommendedVarietyId` for high-confidence complete trials. A 1-year trial ends `low`, a 2-year `moderate` (decision null), 3-year exceeds horizon.
- **Fix:** Publish a decision-grade readout for 1-year trials (e.g. `provisionalRecommendation` when 80% CI excludes 0 at ≥4 replicates, labelled low-confidence), and/or allow `stripTrialVarietyDecision` at moderate confidence with explicit basis tagging. Symbols: `strip-trials.ts#stripTrialEstimate/#stripTrialVarietyDecision/#settleStripTrialsNight`.
- **Positive:** 1-year trial (6 replicates, strong varietal gap) yields a tagged provisional variety recommendation by day ~300 usable for next planting.
- **Negative:** noisy trial (CI spans 0) yields **no** recommendation; 3-year-mid-run trials never claim high confidence early.

## F08-02 (High economic / Medium technical, historical) — Noise reduction not priced in settlement
- **Evidence:** Sensors/subscriptions multiply observation noise (`info-economy.ts#scout_field_visit`, `imagery.ts#orderImagery` weather multiplier), but spray efficacy reads scouting boolean only (`crop-operations.ts:950-955` `hasRecentScouting` → `scoutingEfficacyFactor`), and no yield/cash term reads `noiseMultiplier`. Prompt note: "F08-02's 'noise is advisory, not priced' half is NOT resolved" — re-verified.
- **Fix:** Grade the scouting factor by the persisted record's noise multiplier (e.g. efficacy bonus scaled by `1−noiseMultiplier`), and/or price subscription-covered advice timeliness into advice-led sale decisions beyond the 1% cap with published bands. Symbols: `engine/crop-operations.ts` spray completion, `engine/application-constraints.ts#scoutingEfficacyFactor`, `engine/scouting.ts#createScoutingRecord`.
- **Positive:** spray after a sensor+subscription scout (noise ~0.3) shows measurably higher efficacy/quality than after a coarse scout (noise 1.0), same product/rate.
- **Negative:** no scout at all keeps today's penalty; forged `noiseMultiplier` args are ignored (state-derived only).

## F08-03 (High) — `variable_rate_apply` lines invisible to `fertilise_field`
- **Evidence:** `tools/registry/observability-variable-rate.ts#variableRateApply` persists prescriptions with `status:'applied'` and no ledger/inventory movement; `tools/registry-work-orders.ts#createFertilizerWorkOrder:1213` only reads `status==='planned'`. Soil-test lines (`planned`) work; VRA-tool lines don't feed fertilise despite the tool description.
- **Fix:** Persist VRA lines as `planned` (settlement at fertilise completion flips them), or make fertilise also accept `applied` VRA lines with rate/inventory checks. Also bound caller `ratePerAcre` (positive finite only today — no max vs label) in `variableRateApply`. Symbols: `observability-variable-rate.ts#variableRateApply`, `registry-work-orders.ts#createFertilizerWorkOrder`, `soil-variable-rate.ts#prescriptionRatePerAcre`.
- **Positive:** VRA-persisted per-zone rates drive a zoned `fertilise_field` with per-zone lb/ac and inventory debit.
- **Negative:** re-applying same rates same day remains idempotent (no duplicate lines/logs); rate above product max still rejects `RATE_ABOVE_MAX` at fertilise.

## F08-04 (Medium) — Precision-grid zones usable before lab turnaround
- **Evidence:** `field-work.ts#soil_test` builds `zonePlan=precisionGridPrescription(...)` and writes `managementZones`+`prescriptions` in the submission tick, while `soilTestResultAvailable` is false for 1–3 business days and nitrate credit correctly waits.
- **Fix:** Defer zone/prescription persistence until first tick where `soilTestResultAvailable(test,clock)` (hook in Night settlement alongside `settleSoilTestNitrateCredits`). Symbols: `field-work.ts#soil_test`, `soil-test.ts#settleSoilTestNitrateCredits`.
- **Positive:** zones/prescriptions appear automatically after turnaround; expired/invalid tests produce none.
- **Negative:** sampling-condition-invalidated grid tests produce no zones (analytes voided).

## F08-05 (Medium) — Imagery prescription is uniform; nitrogen factor dropped
- **Evidence:** `imagery.ts#applyImageryPrescription` maps one `irrigationFactor` to all zones; `imageryAdvice.nitrogenFactor` is never consumed. Single field-level reading cannot differentiate zones as stored today.
- **Fix:** Either store per-zone imagery values (zone composites) and write differentiated factors, or relabel tool/status as field-uniform and apply `nitrogenFactor` via a planned N prescription line. Symbols: `engine/imagery.ts#orderImagery/#applyImageryPrescription/#imageryAdvice`.
- **Positive:** two zones with different moisture readings receive different VRI factors; N factor lands as a planned prescription.
- **Negative:** stale reading still rejects `PRECONDITION_FAILED` with zero charge; no-zone field still `NO_MANAGEMENT_ZONES`→`soil_test{precision_grid}`.

## F08-06 (Medium) — `stripAcres` accepted but ignored for pricing
- **Evidence:** `info-economy.ts#run_strip_trial` reads `stripAcres` (validated positive) but `createStripTrialRecord` costs from `field.acres`; stripAcres only lands on the mirrored public trial state.
- **Fix:** Pass strip acres into `createStripTrialRecord` cost/hours (or reject the arg as ignored/echo it). Symbols: `info-economy.ts#run_strip_trial`, `strip-trials.ts#createStripTrialRecord/#stripTrialCostCents`.
- **Positive:** 10ac trial strips on a 100ac field cost 10ac-based pricing.
- **Negative:** stripAcres > field acres rejects; cost never below base fee.

## F08-07 (Low) — Doc drift + sensor residual kind mapping
- **Evidence:** Prompt lat-map files absent (glob). `info-sensors.ts#sensorResidualCents` maps by kind (`field_sensor`→rain_gauge 18,000c) so a yield_monitor (42,000c, kind field_sensor) residuals at 18,000c; `soil_moisture`/`imagery` kinds don't exist in the catalog.
- **Fix:** Residual by `sensorId` when present (installed records store it); restore lat map files or fix prompt templates.
- **Positive:** NAV residual equals min(catalog cost, depreciated) per actual device.
- **Negative:** unknown kind residuals 0 (never mints).

## F08-08 (Low) — Length-derived ids + imagery order cap dead-end
- **Evidence:** Imagery id/scout id/trial id use `records.length+1` (safe while retained, fragile if pruned); `orderImagery` caps at 12 retained orders with no eviction — the 13th order ever rejects `RECORD_CAP_EXCEEDED` permanently.
- **Fix:** Monotonic persisted sequences (transplant pattern) + imagery eviction of expired orders beyond cap. Symbols: `imagery.ts#orderImagery`, `info-economy.ts` scout/trial id templates.
- **Positive:** 13th imagery order succeeds after oldest expires; ids never collide after pruning.
- **Negative:** fresh orders are never evicted to make room.
