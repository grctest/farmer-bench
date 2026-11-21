# Stage 2 — Testing: composite costs, conditions, turnaround, result availability

## Intended behavior

Soil tests are priced information: composites cost money, sampling conditions can invalidate analytes, lab results arrive after business-day turnaround, and results feed decisions (`lat.md/precision-agronomy.md#Precision agronomy#Soil testing`, `src/farmbench/engine/soil-test.ts`). The agent tests pH before liming so the amendment is not wasted on neutral ground and verifies sufficiency afterwards.

## What works now

- **Exposed and reachable.** `soil_test` is registered in the `field_work` domain, phases M/A/E (`src/farmbench/tools/registry/field-work.ts:668`). Probe calls with `{fieldId:'F-001'}` returned `OK`.
- **Cost is real and settled.** `SOIL_TEST_COST_CENTS_PER_COMPOSITE = 1500` (`src/farmbench/engine/soil-test.ts:11`); composite count is `ceil(acres / 20)` standard or `ceil(acres / 2.5)` grid (`:215-234`). Probe: standard on 40 acres → 2 composites, `costCents: 3000`; precision_grid → 16 composites, `costCents: 24000`. `soil_test` posts a balanced `professional_fees` debit / `cash` credit and subtracts cash (`src/farmbench/tools/registry/field-work.ts:751-799`); inventory/cash in the probe dropped by exactly the test cost.
- **Conditions are assessed.** `assessSoilTestSamplingConditions` (`src/farmbench/engine/soil-test.ts:246-297`) emits severe warnings and invalidated analytes for fertilizer/manure within 28 days (`all`), waterlogging and >50 mm rain in 7 days (`nitrateNitrogenPpm`). The handler supplies conditions from live state, and `samplingConditions` + warnings + `decisionValidity` are reported (`src/farmbench/tools/registry/observe.ts:831-877`). Probe showed `invalidatedAnalytes: []`, `warnings: []`.
- **Turnaround and availability are real.** `soilTestTurnaroundDays` maps a seeded uniform draw to 1/2/3 business days (25/60/15) (`src/farmbench/engine/soil-test.ts:299-305`); `addSoilTestBusinessDays` skips weekends on the no-leap calendar (`:308-332`); `createSoilTestRecord` draws the turnaround from the `agronomy.soil_test` stream and computes `availableAt` (`:335-419`); `soilTestResultAvailable` gates the result (`:422-430`). Probe standard test: `turnaroundBusinessDays: 2`, `availableAt: {yearIndex:0,day:3}`, `status` moved `pending` → `complete` as days advanced.
- **Measured pH reaches the agent.** `measureComposite` adds seeded normal sampling (SD 0.2) + lab (SD 0.05) noise to true pH (`src/farmbench/engine/soil-test.ts:682-730`), and `get_soil_report` publishes `composites[].analytes` once available (`src/farmbench/tools/registry/observe.ts:876-909`). Probe confirmed `status:"complete"` and a `coarseEstimate:null` after the window elapsed.
- **Precision-grid extras are functional.** A grid test builds 3 management zones and P/K prescriptions into `field.managementZones` / `field.prescriptions` (`precisionGridPrescription`, `src/farmbench/tools/registry/field-work.ts:1305-1354`), and the test result reports per-zone pH (probe: Z-01 6.34, Z-02 6.42, Z-03 6.60). `interpolateSoilTestIdw` produces a 5×5 IDW surface for grid tests (`src/farmbench/engine/soil-test.ts:504-567`) and is surfaced by `get_soil_report`.
- Nitrate credit now mutates soil (`applyNutrientFlux` in the soil-test handler, `src/farmbench/tools/registry/field-work.ts:792-830`) — the v2 "advisory-only" note is obsolete.

## What is broken / missing now

- **Buffer pH is not measured.** `get_soil_report` lists `notMeasured: ['buffer pH','calcium','magnesium','sodium','CEC']` and `methodLimitations` explicitly state buffer-pH selection is unimplemented (`src/farmbench/tools/registry/observe.ts:855-856,909-913`). `limeRecommendationTonsPerAcre` accepts `bufferPh` but silently defaults it to 6.8 (`src/farmbench/engine/soil-variable-rate.ts:162`), so any recommendation would be a guess. This is LIME-4.
- **Sampling conditions are supplied by the handler, not the agent.** The agent cannot express `samplingConditions` arguments through `soil_test` (args are field/zone/mode only, `src/farmbench/tools/registry/field-work.ts:668-750`). It cannot deliberately sample pre-plant or avoid a recent broadcast; the assessment is still computed from live state, so the reliability rule applies regardless.
- **Test-result age is reported but never expires.** `validityWindowDays` says 730–1460 days with status "provisional guidance; age is reported without expiry enforcement" (`src/farmbench/tools/registry/observe.ts:859-865`). Within a single 365-day run this is harmless, but it is not a real staleness gate. Related to LIME-8.
- **The grid's zones are invisible to the zone-reporting tools** under the default ruleset (see stage 3 / LIME-7), even though the test result itself reports them.

## Exact fixes

- Expose `samplingMode`, `zoneId`, and an optional `samplingConditions` argument on `soil_test` with a hand-written schema, and route caller-supplied conditions through `createSoilTestRecord` while still deriving fertilizer/manure age from live work-order history. Keep the current severe-warning taxonomy (`src/farmbench/engine/soil-test.ts:246-297`).
- Add a measured or explicitly derived buffer-pH field to `SoilTestAnalytes` / `measureComposite` if variable-rate lime is to be wired (LIME-4); otherwise document that `limeRecommendationTonsPerAcre` is illustrative only.
- Enforce, or clearly label as advisory, the soil-test validity window in `get_soil_report` (`src/farmbench/tools/registry/observe.ts:859-865`).
- Keep the current cost posting and turnaround math; it is correctly settled and seeded. Do not change it while fixing the recommendation stage.
