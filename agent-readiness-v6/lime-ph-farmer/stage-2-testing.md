# Stage 2: Testing — lime-ph-farmer

## Stage verdict

Partially functional (source-verified)

## Scope

`soil_test` (`*`, mutation blocked during non-interactive Night) with `field_id`/`fieldId`, `sampling_mode`/`samplingMode` (`standard`/`precision_grid`), optional `zone_id`/`zoneId`: composite cost, sampling conditions, seeded results, 1–3 business-day turnaround, nitrate credit and zone/prescription creation.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `soil_test` in `fieldWorkToolEntries` (`*`, order 18) | source-verified |
| Provider schema / fallback / aliases | Fallback keys include `fieldId`/`field_id`, `samplingMode`/`sampling_mode`, `zoneId`/`zone_id`; night mutation refusal in dispatcher | source-verified |
| Dispatcher validation | Closed schema; invalid mode returns `VALIDATION_ERROR`; unknown zone returns `ZONE_NOT_FOUND` | source-verified |
| Handler | `field-work.ts#soil_test` requires run seed, validates mode/zone, calls `createSoilTestRecord`, posts `SOIL_TEST_COST_CENTS_PER_COMPOSITE` per composite, builds a precision-grid prescription | source-verified |
| Engine mutation | `createSoilTestRecord` computes seeded analytes, `availableAt` via `addSoilTestBusinessDays`, `soilTestTurnaroundDays` distribution and warnings; nitrate credit gated by `soilTestResultAvailable` | source-verified |
| Scheduler / Night caller | Result availability is a date comparison; no Night job publishes results | source-verified |
| Persisted state / invariants | `field.soilTests` bounded records; `assertSoilTestRecord` validates | source-verified |
| Observation / alert | `get_soil_report` and `buildObservation` expose sample/result status and nitrate credit | source-verified |
| Ledger / NAV / scoring | Fee posts once to `professional_fees`/`cash`; no NAV change until lime or yield changes | source-verified |

## Positive path

A precision-grid test charges per composite, returns a seeded 1–3-day result, produces zones and a prescription, and credits nitrate only once the result is available.

## Negative / guard path

`INSUFFICIENT_FUNDS` leaves no record; an invalid `sampling_mode` or unknown `zone_id` is rejected; `zoneId` is validated and echoed but does not change fee or lab delay. A replayed test id suppresses nitrate credit.

## Exact source citations

- src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries#soil_test
- src/farmbench/engine/soil-test.ts#SOIL_TEST_COST_CENTS_PER_COMPOSITE#createSoilTestRecord#soilTestResultAvailable#soilTestTurnaroundDays#addSoilTestBusinessDays#assessSoilTestSamplingConditions#soilTestNitrateCredit#interpolateSoilTestIdw
- src/farmbench/tools/registry/observe.ts#get_soil_report

## Evidence labels

**source-verified** for all traced rows. No **runtime-probed** claim.

## Stage-specific findings

- No new finding unique to this stage.
