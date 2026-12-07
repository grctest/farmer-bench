# Stage 3 — Night failure and notices

Night must roll failure for uninspected overdue generators, mutate state, and emit `INFRASTRUCTURE_FAILED` / `INFRASTRUCTURE_INSPECTION_DUE` notices; the power seam must burn fuel and warn on low reserve.

## Verdict

**Partially functional.** Failure and fuel mechanics are live; notice suppression is missing and the risk input is inflated by the overdue defect.

## Evidence matrix

| Claim | Location | Class |
|---|---|---|
| `advanceInfrastructureNight` runs from `runNightAutomations` | `src/farmbench/engine/automation.ts:501` | source-verified |
| Night risk `min(0.9, ((100−condition)/100)*0.2 + overdue*0.002)` | `src/farmbench/engine/infrastructure-assets.ts:3112-3115` | source-verified |
| Failure sets stamps and `conditionPct − 15` | `src/farmbench/engine/infrastructure-assets.ts:3123-3131` | source-verified |
| `INFRASTRUCTURE_FAILED`/`INFRASTRUCTURE_INSPECTION_DUE` with `enablingTool` | `src/farmbench/engine/infrastructure-assets.ts:3187-3208` | source-verified |
| Failure notices repeat nightly (ids embed day) with no suppression | `src/farmbench/engine/infrastructure-assets.ts:3162-3225` | source-verified |
| `advancePowerNight` is called each Night | `src/farmbench/engine/automation.ts:797` | source-verified |
| Fuel burn `0.05 L/kW-night` with a 1 L floor | `src/farmbench/engine/power-system.ts:85,313-335` | source-verified |
| Fuel cost is posted to `utilities`/`cash` when the generator carries load | `src/farmbench/engine/power-system.ts:350-414` | source-verified |
| Exhaustion notice names `refuel_generator` | `src/farmbench/engine/power-system.ts:382-404` | source-verified |
| Low-reserve alert (<2 nights) is published | `src/farmbench/engine/power-system.ts:776-799`; wired at `observe-views.ts:3391`, `operations.ts:866` | source-verified |

## Trace

- **Public tool/action:** Night engine; `get_power_status`; `refuel_generator`.
- **Registration/availability predicate:** asset/power seam exists.
- **Handler:** `advanceInfrastructureNight`, `advancePowerNight`.
- **Engine mutation:** asset condition/failure; `PowerState.outageDaysRemaining`, `gridUp`, `generatorFuelL`.
- **Scheduler/Night caller:** `runNightAutomations`.
- **Persisted state/invariants:** failure dates; power state.
- **Observation/alert:** notices + reserve alert.
- **Ledger/NAV settlement:** fuel expense ledger posting.
- **Exact symbols:** `advanceInfrastructureNight`, `advancePowerNight`, `generatorNightFuelLitres`, `lowGeneratorReserveAlert`.
- **Evidence class:** source-verified.

## Notes

For a 20 kW unit the burn is 1 L/night; a 100 L reserve lasts 100 carried nights. A failed generator sets `carrying=false`, so no fuel is burned, but powered automation stops and the outage still advances.
