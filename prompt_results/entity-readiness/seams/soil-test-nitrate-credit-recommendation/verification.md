# Verification record: soil test → nitrate credit → recommendation

## What was checked and how

- **Method:** source-first static audit of the current tree. No `bun test`, no full check chain, no CI check, no live model/provider API. **No fixed-seed dispatcher probe was authorized or run; runtime behavior was not re-probed.**
- **Evidence frame (recorded, not executed):** seed 1, `standard` ruleset, default opening scenario, 365-day horizon. This frame was chosen per the prompt's persona step; no claim of seed-1 or reference profitability is made.
- **Labels used:** **source-verified** for every current material claim (derived from current source/docs); **historical** for prior-audit text; **committed-artifact** and **runtime-probed** appear nowhere in this report. Source arithmetic is used to establish a defect/impossibility, never runtime success.

## Design docs read first

All non-test markdown directly under `lat.md/` was treated as the map; the portions material to this seam were read in full:

- `lat.md/precision-agronomy.md#Soil testing` — composites, turnaround, nitrate credit, advisory decision use.
- `lat.md/nutrient-herd-detail.md#Recommendations` — authoritative credited N rate and no-double-count rule.
- `lat.md/crops.md#Nutrients and fertilizer`, `#Yield and harvest`, `#Observation and advisory views` — uptake, sufficiency, grade, biologicalYield.
- `lat.md/validity-evidence.md` — proxy evidence / one-shot credit rules and fixed-seed counterfactual framing.
- Implementation map: `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, plus `lat.md/state-seams.md`, `lat.md/invariants.md`.
- Root `README.md` and `CHANGELOG.md`. `plans/` and `deferred/` were not used to establish current status.

## Source files and symbols inspected (all source-verified)

| File | Symbols / lines |
|---|---|
| `src/farmbench/engine/soil-test.ts` | `SOIL_TEST_NITRATE_HALF_LIFE_DAYS` `:29`; `SOIL_TEST_ERROR_MODEL` `:93-112`; `SoilTestRecord.nitrateCreditSettlement` `:171-174`; `createSoilTestRecord` `:353-437`; `soilTestResultAvailable` `:441-449`; `soilTestAgeDays` `:465-473`; `soilTestNitrateCredit` `:485-526`; `settleSoilTestNitrateCredits` `:528-578`; `assertSoilTestRecord` `:654-775`; `measureComposite` `:777-891`. |
| `src/farmbench/engine/nutrient-recommendations.ts` | `authoritativeCreditedNRecommendation` `:463-483`; `cornNitrogenRecommendation` `:579-731` (credit netting `:627-664`, soybean no-double-count `:643-650`). |
| `src/farmbench/engine/strip-trials.ts` | `settleStripTrialsNight` `:329` (calls `settleSoilTestNitrateCredits` at `:333`); `stripTrialAlerts` `:409`. |
| `src/farmbench/engine/finance-system.ts` | Night system calls `settleStripTrialsNight` at `:189`. |
| `src/farmbench/tools/registry/field-work.ts` | `soil_test` `:1033` (handler `:1068-1376`); `fertilise_field` `:589` → `createFertilizerWorkOrder` `:601-602`. |
| `src/farmbench/tools/registry/observe.ts` | `get_corn_mrtn_n_rate_band` `:690` (credit `:768-798`); `get_soil_report` `:905` (credit `:952-958`); `KG_HA_TO_LB_ACRE` `:167`. |
| `src/farmbench/tools/registry-work-orders.ts` | `createFertilizerWorkOrder` `:1358`; latest test `:1608-1620`; `nitrateCreditDecay` call `:1621-1632`; recommendation call `:1652-1660`. |
| `src/farmbench/engine/nutrient-timing.ts` | `nitrateCreditDecay` `:129-144` (default `halfLifeDays = 60`). |
| `src/farmbench/engine/crop-nutrients.ts` | `nitrogenFruitSetFactor` `:89-122`; `barleyProteinPctFromNitrogen` `:129-147`; `applyCropNutrientUptake` `:189-319`. |
| `src/farmbench/engine/yield.ts` | `biologicalYield` `:29-34`; `nitrogenStressFactor` `:104-111`. |
| `src/farmbench/engine/agronomy.ts` | `applyCropNutrientUptake` call `:1431-1442`; `nutrientQuality` fold `:2017-2018`. |
| `src/farmbench/engine/crop-quality.ts` | `potatoExcessNitrogenGradeFactor` `:122-126`; field-soil-N reads `:971,:1003`. |
| `src/farmbench/engine/soil.ts` | `applyNutrientFlux` `:767-808`; `soilTestPpmToKgHa` `:831-847`. |
| `src/farmbench/core/units.ts` | `kilogramsPerHectareToPoundsPerAcre` `:73-75`. |
| `src/farmbench/engine/ledger.ts` | `accountBalanceCents` `:418-435`; `postLedgerEntry` `:150`. |
| `src/farmbench/engine/state/invariants.ts` | cash/ledger parity `:247,:1235`. |
| `src/farmbench/tools/registry.ts` | `isAgentAdmitted` `:962-964`; `providerVisibleTools` `:968-970`. |
| `src/farmbench/engine/crop-zones.ts`, `src/farmbench/engine/observe-alerts.ts` | `zoneStandPlanterParity` `:603`; `stripTrialAlerts` call `:3013` (resolved-item checks). |

## Findings verification

- Each of F-01 through F-06 in `findings-and-fixes.md` cites the exact current file and symbol; each has one positive and one negative regression scenario.
- Severity counts: Critical 1 (F-01), High 2 (F-02, F-03), Medium 2 (F-04, F-05), Low 1 (F-06).
- The "Resolved since prior audit" subsection records the three prompt-note resolved items as still holding, and records the prior "ledger-bypassing cash update" caveat as **not substantiated** in current source (balanced ledger posting + mirrored cash satisfies the invariant).

## Limits

- No 365-day run proves repeatability, durability across a real year boundary, or economics; no NAV/profit/input-cost claim is made.
- The settlement double-count and the credit-authority split were derived from current source arithmetic and call-site inspection; they were not exercised through a dispatcher.
- The `soil_test` second credit writer (F-04) is **latent**: it is unreachable today because lab turnaround is ≥1 business day, so its severity reflects risk of a future refactor, not an observed runtime effect.
- Quality/grade consumers were verified by call-site and pool-identity inspection (`nitrogenKgHa` = nitrate + ammonium per `state/invariants.ts`), not by executing a harvest.
- Committed artifacts (golden/reference/API manifest) are dated evidence and were not treated as proof of today's behavior.
