# Stage 3 — Ground truth (precision agronomy)

**Stage verdict:** Partially functional.

**Scope:** `scout_field`, `scout_field_visit`, `soil_test`; sampling conditions, turnaround, nitrate credit, composite/grid modes, management-zone creation, `buildManagementZones`, `variableRatePrescription`, `variable_rate_apply`; helpers are not public tools.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`, `src/farmbench/tools/registry/observability-variable-rate.ts#variableRateApply` (17) | source-verified | Scouting/soil-test/VRA registered. |
| Provider schema / aliases | `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` (520) | source-verified | Generated keys. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeToolCore` | source-verified | Phase gate. |
| Handler | `src/farmbench/tools/registry/observability-variable-rate.ts:17` | source-verified | Persists audited plans. |
| Engine mutation | `src/farmbench/engine/soil-test.ts#createSoilTestRecord` (343), `#soilTestResultAvailable` (430), `#addSoilTestBusinessDays` (316), `#interpolateSoilTestIdw` (512), `src/farmbench/engine/soil-variable-rate.ts#buildManagementZones` (74), `#variableRatePrescription` (216) | source-verified | Zones/prescriptions live. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` | source-verified | Result latency advances at Night. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Plan records bounded. |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | source-verified | `soil_test` lever published. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | Test/application costs post. |

## Positive path

Sampling creates a dated soil-test record; after the business-day latency, results build management zones and a prescription that `variable_rate_apply` persists; normal `fertilise_field` consumes them with catalog nutrient units.

## Negative / guard path

Zone-scoped `soil_test` validation under `realism_v1` is source-verified but not probed. `NO_MANAGEMENT_ZONES` rejection from the engine is dropped by the imagery tool (PRC-01), not by the soil-test path.

## Findings

- None stage-unique source-verified; see [findings-and-fixes.md](findings-and-fixes.md).
