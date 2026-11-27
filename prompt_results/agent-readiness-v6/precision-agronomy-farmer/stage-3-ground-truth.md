# Stage 3 — Ground truth

Verdict: **Fully supported by source** (runtime not re-probed).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `soil_test` (`field-work.ts`), `scout_field`, `scout_field_visit` — one entry each (source-verified) |
| Reachable | Pass | Composite/grid modes, lab turnaround 1–3 business days, cash/owner hours (source-verified) |
| Executed | Pass | `createSoilTestRecord` produces a lab record; `addSoilTestBusinessDays` schedules `availableAt` (source-verified) |
| Effective | Pass | `buildManagementZones`/`variableRatePrescription` persist zones and prescriptions; nitrate credit applied to soil (source-verified) |
| Observable/recoverable | Pass | `resultAvailable`, `availableAt`, `warnings`, `invalidatedAnalytes` published (source-verified) |
| Settled/durable | Pass | Records persist on `field.soilTests`; `soilTestResultAvailable` gates reads (source-verified) |
| Repeatable/economical | Pass | Re-sampling replaces/ages records with specific codes (source-verified) |

## Trace

`createSoilTestRecord` (`engine/soil-test.ts:343`) is engine-only; the public `soil_test` handler in `field-work.ts` calls it, books cash and owner hours, and writes `field.soilTests` plus optional `managementZones`/`prescriptions` from `field-work-advisory.ts#buildZonePlan`. `addSoilTestBusinessDays` (`:316`) skips weekends on the no-leap calendar; turnaround is 1–3 business days, so results arrive inside 365 days. `soilTestNitrateCredit` (`:463`) attenuates credit by age/growth and applies it through `applyNutrientFlux`. `scout_field` uses `scoutingSensorMultiplier` for observation noise only. No helper is presented as a public tool. No runtime probe was run.
