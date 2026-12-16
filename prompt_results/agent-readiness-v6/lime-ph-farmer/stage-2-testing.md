# Stage 2 - Testing (soil_test)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `soil_test` registered once (phase `*`; mutation blocked during non-interactive Night). |
| Reachable | pass | Requires field, cash for composites and sampling conditions. |
| Executed | pass | `src/farmbench/engine/soil-test.ts#createSoilTestRecord` creates the record; `#assessSoilTestSamplingConditions` gates timing; `#addSoilTestBusinessDays` schedules turnaround; `#soilTestResultAvailable` gates reads; `#interpolateSoilTestIdw` builds zone values.
| Effective | pass | `standard` and `precision_grid` modes produce seeded results; nitrate credit is applied only when the result is available.
| Observable / recoverable | pass | Turnaround and availability are published; a blocked sampling window names the reason.
| Settled / durable | pass | Composite cost posts once; records persist.
| Repeatable / economical | pass | Multiple tests per field.

## Trace

- Tool: `soil_test {field_id, sampling_mode, zone_id?}`.
- Engine: `createSoilTestRecord`, `soilTestResultAvailable`, `soilTestTurnaroundDays`, `addSoilTestBusinessDays`, `assessSoilTestSamplingConditions`, `interpolateSoilTestIdw`, `SOIL_TEST_COST_CENTS_PER_COMPOSITE`.
- Persisted state: `field.soilTests`.
- Observation/alert: field status.
- Ledger/NAV: test cost.
- Exact symbols as above.

## Notes

No defect found; completed-result gating is enforced.
