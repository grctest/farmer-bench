# Stage 1 — Measurement authority

The composite result comes from state and `soilTestNitrateCredit` weights
freshness, not a caller-declared nitrate value.

## Evidence matrix

| Attribute | Value | Evidence |
|---|---|---|
| Public tool | `soil_test` (field_work, phase `*`) | source-verified `src/farmbench/tools/registry/field-work.ts:1014` |
| Handler call | `createSoilTestRecord({ soil: field.soil, ... })` | source-verified `field-work.ts:1131-1142` |
| Record builder | `createSoilTestRecord` | source-verified `src/farmbench/engine/soil-test.ts:353` |
| Caller nitrate input | none in the input interface | source-verified `soil-test.ts:353-364` |
| Composite measurement | `measureComposite` reads `soil.nitrateNitrogenKgHa` (+ seeded lab error) | source-verified `soil-test.ts:770-883`, nitrate at `:783-786`, `:846-857` |
| Turnaround | `soilTestTurnaroundDays` 1–3 business days, `availableAt` | source-verified `soil-test.ts:318`, `:398-402` |
| Credit | `soilTestNitrateCredit` | source-verified `soil-test.ts:484` |
| Freshness | `activeGrowingConditions ? 0.5**(age/30) : 1` | source-verified `soil-test.ts:514-524` |
| Invalidated analytes | null if `all` or nitrate invalidated | source-verified `soil-test.ts:489-505` |
| Cost / cash | `compositeCount * 1,500c`, debited to professional_fees | source-verified `soil-test.ts:427`, `field-work.ts:1208-1234` |
| Sampling labour | optional `workerId`; hours recorded only if a worker is bound | source-verified `field-work.ts:1143-1207` |

## Trace

`soil_test` → `createSoilTestRecord` (`soil-test.ts:353`) → composite analytes
from `field.soil` (`:408-415`, `measureComposite:770`) → record persisted on the
field. `soilTestNitrateCredit` (`:484`) converts the mean composite ppm to
kg/ha using depth and bulk density (`:506-513`) and multiplies by a freshness
factor (`:514-517`). No handler accepts a nitrate number from the caller.

## Gates

- Exposed: **pass** (one tool; schema admits sampling mode, worker and conditions).
- Reachable: **pass** (needs a field, cash and a business-day turnaround).
- Executed: **partial** see F3 (sampling labour is optional; no work order binds it).
- Effective: **pass** for the measurement itself (state-derived, error-modelled).
- Observable: **pass** (result availability via `availableAt`; advice readout discloses credit).
