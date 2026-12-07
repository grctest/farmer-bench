# Stage 2 — Capital / setup

Tools: `build_protected_structure`, `manage_greenhouse enable/climate` with `vent`/`heat`/`closed`.

## Evidence matrix
| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `cropAnimalExpansionToolEntries` (`tools/registry/crop-animal-expansion.ts:70`); `greenhouseToolEntries` |
| Reachable | PASS | Cash + field eligibility |
| Executed | PASS (source) | `buildProtectedStructure` (`engine/protected-cultivation.ts:210`), `enableGreenhouseClimate` (`greenhouse-climate.ts:108`), `setGreenhouseClimate` (`:167`) |
| Effective | PASS | `frostBufferC` (`protected-cultivation.ts:93`), `protectedYieldFactor` (`:127`) |
| Observable | PASS | Structure status |
| Settled/durable | PARTIAL | Night energy billing runs (`advanceGreenhouseNight`), but a dead guard exists (GRH-L1) |
| Repeatable/economical | NOT VERIFIED | GRH-01: capital/energy repayment unproven |

## Trace
- Tool/schema: structure kind + climate mode/setpoint.
- Registration/availability: expansion + greenhouse groups.
- Handler: `buildProtectedStructure`, `enableGreenhouseClimate`, `setGreenhouseClimate`.
- Engine mutation: protected structure records; field climate seam.
- Scheduler/Night caller: `advanceProtectedNight` (`protected-cultivation.ts:293`), `advanceGreenhouseNight` (`greenhouse-climate.ts:390`).
- Persisted state/invariants: `assertGreenhouseState` (`invariants-extra.ts:1002`) owns protected-field bounds.
- Observation/alert: structure condition and climate status.
- Ledger/NAV: capital debit; nightly energy `chargeGreenhouseEnergy` (`greenhouse-climate.ts:454`).
- Evidence class: source-verified.
