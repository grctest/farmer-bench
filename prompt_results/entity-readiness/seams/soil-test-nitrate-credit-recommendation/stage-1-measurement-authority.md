# Stage 1: Measurement authority

Verdict: **Pass** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `soil_test` tool (field_work, phase `*`) | `src/farmbench/tools/registry/field-work.ts:1033` |
| Reachable | Real field, cash for composites, optional worker | `field-work.ts:1070-1093`, `:1167-1192` |
| Executed | `createSoilTestRecord` derives composites from `field.soil` and the seed | `src/farmbench/engine/soil-test.ts:353-437` |
| Effective | No caller nitrate input; sampling conditions are state-derived and caller values echoed | `field-work.ts:1131-1153`; `lat.md/precision-agronomy.md#Soil testing` |
| Observable | Result carries composites, uncertainty, warnings and invalidated analytes | `soil-test.ts:420-436` |
| Settled | Test cost posts once at request | `field-work.ts:1193+` |
| Repeatable | Test id includes year, day and sequence | `field-work.ts:1154` |

## Trace and notes

- Nitrate ppm comes from generated composites, not the caller.
- Availability is gated by seeded business-day turnaround (`soilTestTurnaroundDays`, `soil-test.ts:318`; `soilTestResultAvailable`, `:441-449`).
- Freshness is a half-life decay (`SOIL_TEST_NITRATE_HALF_LIFE_DAYS`, `soil-test.ts:485-526`), applied only under active growth.

Findings: none.
