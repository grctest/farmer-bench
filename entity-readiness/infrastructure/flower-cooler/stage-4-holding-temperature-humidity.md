# Stage 4 — Holding temperature and relative humidity

Verdict: **Not functional**. No persisted temperature/RH setpoints exist for a structure, no cool action moves stems through an entry gate, and grain-moisture logic is the only storage quality driver available.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Fail | No temperature/RH schema arguments |
| Reachable | Fail | No cooler structure to set |
| Executed | Fail | No `coolBunches` handler |
| Effective | Fail | No setpoint influences quality |
| Observable and recoverable | Fail | No warmer-than-target alert |
| Settled and durable | Fail | No setpoint state |
| Repeatable and economical | Fail | No second hold to repeat |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Weather humidity is live | `src/farmbench/engine/weather.ts#relativeHumidityForDay` | Daily RH for grain drydown; no cooler setpoint | source-verified |
| Structure state has no setpoints | `src/farmbench/engine/state/storage-state.ts#StructureState:9` | No temperature/RH field | source-verified |
| Drydown moisture logic is grain-specific | `src/farmbench/engine/drying.ts#safeStorageMoisture`, `#aerationEquilibriumMoisturePct` | 13–15% grain moisture bands | source-verified |
| Stored quality uses storability records | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality:935` | Grain/forage storability, not RH/temperature curve for bunches | source-verified |
| Design intent names holding conditions | `lat.md/crops.md:35`, `lat.md/crop-operations.md:23` | Storage quality documented generically | committed-artifact |

## Full trace

1. **Public tool/action + schema.** No holding-condition tool arguments.
2. **Registration / availability.** Generic registry only.
3. **Handler.** No cool handler.
4. **Engine mutation.** No setpoint write.
5. **Scheduler / Night caller.** No nightly setpoint consumption.
6. **Persisted state + invariants.** No temperature/RH fields.
7. **Observation / alert.** No warmer-than-target notice.
8. **Ledger / NAV settlement.** No energy consequence.
9. **Exact symbols / evidence class.** Source rows **source-verified**, doc rows **committed-artifact**.

## Findings

FCOOL-02 and FCOOL-03 (Critical). Fix: add `holdingTemperatureC`/`holdingRhPct` to `StructureState:9` and a `cool_bunches` handler that validates against `storageCapacityAvailable:371`; keep grain moisture logic out of the bunch path. See `findings-and-fixes.md`.
