# Stage 4 - Yield contribution

Goal: `pollinationFactor` and `pollinationSensitivity` read rented colonies at bloom; the no-delivery booking-fee share settles only as a booking fee.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | engine path only; crop benefit reaches harvest settlement through `canonicalPollinationFactor` |
| Reachable | pass | needs a blooming pollinated crop and effective hives |
| Executed | pass | `pollinationFactor` converts effective hives into crop benefit; `effectiveHives` accounts for placement |
| Effective | pass | flowering-stage tick and harvest completion call the same `canonicalPollinationFactor` with the same hive count and field weather, so service is identical at either gate | committed-artifact |
| Observable / recoverable | pass | `pollinationPct` in the field observation explain block | committed-artifact |
| Settled / durable | pass | booking-fee fallback pays only `round(fee x colonies x 0.25)` with kind `booking` | committed-artifact |

## Trace

- Owner symbols: `src/farmbench/engine/bees.ts#pollinationFactor`, `#effectiveHives`, `#requiredHivesPerAcre`; `src/farmbench/engine/agronomy-field-weather.ts#canonicalPollinationFactor`.
- Ledger: booking fee versus full delivery settlement.

## Findings

None.
