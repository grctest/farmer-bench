# Stage 4 — Field blocking and work gating

A failed generator must affect the work it powers with a specific rejection, and must not silently pass.

## Verdict

**Partially functional.** Generator failure correctly disables powered automation through `powerAvailable`, which is a real execution gate. But it does not pause field work through the scheduler's field-block path (that path is drainage-only), and the pasture gate treats a failed generator like a failed access asset (over-broad, with an unregistered enabling tool).

## Evidence matrix

| Claim | Location | Class |
|---|---|---|
| `powerAvailable` is false during an outage when `generatorUsable` is false or capacity < load | `src/farmbench/engine/power-system.ts:215-224` | source-verified |
| `generatorUsable` requires kW, fuel, auto-transfer and `generatorInfrastructureFactor > 0` | `src/farmbench/engine/power-system.ts:132-152` | source-verified |
| Automation rules check `powerAvailable` before executing | `src/farmbench/engine/automation.ts:519` (and rule loop) | source-verified |
| Scheduler field pause consults only `infrastructureBlocksField` (drainage kinds) | `src/farmbench/engine/scheduler/index.ts:894,1157,1627,1707`; `infrastructure-assets.ts:1216-1226` | source-verified |
| Pasture gate blocks on any failed kind and returns unregistered `repair_infrastructure` | `src/farmbench/engine/housing.ts:515-522` | source-verified |
| `failedInfrastructureKinds` includes generator when scoped | `src/farmbench/engine/infrastructure-assets.ts:1203-1214` | source-verified |

## Trace

- **Public tool/action:** automation execution; `assign_pasture`; `get_power_status`.
- **Registration/availability predicate:** power seam present.
- **Handler:** `powerAvailable`, `generatorUsable`, pasture gate.
- **Engine mutation:** rules skipped when unpowered.
- **Scheduler/Night caller:** `runNightAutomations`.
- **Persisted state/invariants:** power/asset state.
- **Observation/alert:** `OUTAGE_FUEL_EXHAUSTED`, `GENERATOR_LOW_RESERVE`, automation no-power notice (`automation.ts:769`).
- **Ledger/NAV settlement:** none extra.
- **Exact symbols:** `powerAvailable`, `generatorUsable`, `generatorInfrastructureFactor`.
- **Evidence class:** source-verified.

## Notes

The "field blocking" framing fits pumps and drainage better than generators: a generator's real consequence is load shedding, which is implemented. The over-broad pasture block is a shared defect (also listed under pump P-07).
