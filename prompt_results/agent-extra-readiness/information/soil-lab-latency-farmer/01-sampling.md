# Stage 1 — Sampling

## Question

Does `soil_test` charge the composite cost and record sampling conditions the agent can vary?

## Intended contract

`lat.md/precision-agronomy.md#Soil testing:17-24` promises composite costs, sampling-condition uncertainty, turnaround, nitrate credit and IDW interpolation. `lat.md/information-programs.md#Information dating:47-54` says info artifacts carry their own date arithmetic.

## Evidence

- **Source-verified, works:** `soil_test` is registered (`tool-catalog`) and reachable via `invokeTool`. `src/farmbench/engine/soil-test.ts#createSoilTestRecord:417` sets `costCents = compositeCount × SOIL_TEST_COST_CENTS_PER_COMPOSITE` (1,500, `:11`). Handler `src/farmbench/tools/registry/field-work.ts#soil_test:614-696` posts a balanced `professional_fees`/`cash` ledger entry (`:753-769`) and decrements `finance.cashCents` (`:795`).
- **Runtime-probed:** `probe-info.ts` seed 1, F-001 (40 acres): `compositeCount:2`, `costCents:3000`, `cashDelta:-3000`, `turnaroundBusinessDays:2`, `availableAt:{0,3}`.
- **Source-verified, broken:** the handler reads only `fieldId`, `zoneId`, `samplingMode`, `workerId` (`:620-697`); it never reads a `samplingConditions` argument. Conditions come from `src/farmbench/tools/registry/field-work-advisory.ts#soilTestSamplingConditions:183-252`, derived from weather, completed `fertilize` work orders, manure records and `soil.waterMm/saturation`. `src/farmbench/tools/registry/info-economy.ts#scout_field_visit:535-629` writes scouting records/field observations only; no edge reaches the soil-test derivation.
- **Runtime-probed:** two fresh seed-1 runs — one with `scout_field_visit(focus='nutrient'|'moisture')` and an explicit `samplingConditions{daysSinceFertilizerApplication:3, precipitationPastSevenDaysMm:120, waterContentFraction:0.95, saturationFraction:0.5}` — returned `uncertaintyMultiplier:1`, `warnings:[]`, and the same stored state-derived conditions (`precipitationPastSevenDaysMm:0`, `waterContentFraction:0.14`).
- **Source-verified:** `precision_grid` mode is real (`soil-test.ts#soilTestGridLocations`, `field-work.ts#precisionGridPrescription`); it changes composite count/cores but is not driven by scouting.

## Verdict

Cost and record-keeping work. **The agent cannot vary the sampling conditions that are supposed to add noise** — the declared arg is ignored and scouting does not feed the derivation. Fix: F1/F2 in [findings-and-fixes.md](findings-and-fixes.md).
