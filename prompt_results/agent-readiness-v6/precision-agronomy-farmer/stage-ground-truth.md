# Stage 3 — Ground truth

Tools: `scout_field`, `scout_field_visit`, `soil_test`.

## Evidence matrix
| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `fieldWorkToolEntries` (`field-work.ts:269`) |
| Reachable | PASS | Sampling conditions |
| Executed | PASS (source) | `createSoilTestRecord` (`engine/soil-test.ts:353`), `soilTestResultAvailable` (`:440`), `addSoilTestBusinessDays` (`:326`), `interpolateSoilTestIdw` (`:580`) |
| Effective | PASS | `buildManagementZones` (`engine/soil-variable-rate.ts:74`), `variableRatePrescription` (`:216`) |
| Observable | PASS | Turnaround and nitrate credit |
| Settled/durable | PASS | Composite/grid modes |
| Repeatable/economical | PARTIAL | Nitrate credit value unproven |

## Trace
- Tool/schema: `samplingMode`, grid, composite.
- Registration/availability: field-work group.
- Handler: scout/soil_test handlers.
- Engine mutation: soil test records.
- Scheduler/Night caller: business-day turnaround.
- Persisted state/invariants: management zones.
- Observation/alert: `NO_MANAGEMENT_ZONES` should name `soil_test` with `samplingMode:precision_grid`.
- Ledger/NAV: test cost.
- Evidence class: source-verified.
