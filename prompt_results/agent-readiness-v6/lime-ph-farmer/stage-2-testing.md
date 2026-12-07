# Stage 2 -- Testing

`soil_test` with `field_id`/`fieldId`, `sampling_mode`/`samplingMode`
(`standard`|`precision_grid`), optional `zone_id`/`zoneId`.

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime: not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | pass | `soil_test` registered `field-work.ts:1014` (`action: 'soil_test'`) |
| Reachable | pass | field-work domain; mutation tool |
| Executed | pass | `createSoilTestRecord` (`field-work.ts:1131`; `soil-test.ts:353`) |
| Effective | pass | records composites, seeded analytes, turnaround |
| Observable/recoverable | pass | `soilTestResultAvailable` gating (`soil-test.ts:440`) |
| Settled/durable | pass | soil tests persist on the field |
| Repeatable/economical | not verified | no run |

## Trace

- Tool/action: `soil_test`.
- Handler: `fieldWorkToolEntries` -> `createSoilTestRecord` (`src/farmbench/engine/soil-test.ts:353`).
- Cost: `SOIL_TEST_COST_CENTS_PER_COMPOSITE = 1_500` (`soil-test.ts:17`).
- Sampling conditions: `assessSoilTestSamplingConditions` (`:258`).
- Turnaround: `soilTestTurnaroundDays` 25/60/15 -> 1/2/3 days (`:318`),
  `addSoilTestBusinessDays` skipping weekends (`:326`).
- Result availability: `soilTestResultAvailable` (`:440`).
- Zone interpolation: `interpolateSoilTestIdw` (`:580`).
- Persisted state: `field.soilTests[]`.
- Source symbol: `src/farmbench/engine/soil-test.ts#createSoilTestRecord`,
  `#soilTestResultAvailable`, `#soilTestTurnaroundDays`.
- Evidence class: **source-verified**.

## Notes

Nitrate credit timing is gated on a completed result: `recommend_lime` filters tests with
`soilTestResultAvailable` (`w3-read-tools.ts:298`).
