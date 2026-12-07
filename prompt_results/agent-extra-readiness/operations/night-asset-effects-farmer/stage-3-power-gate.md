# Stage 3 - Power gate

Does `powerAvailable` gate the night effect for powered assets only?

## Evidence matrix

| Dimension | Result |
|---|---|
| Tool/schema | `get_power_status`, `report_grid_outage`, `refuel_generator`. |
| Registration/availability | `powerAvailable` exported at `src/farmbench/engine/power-system.ts:215`. |
| Handler | No power seam -> true (legacy). Grid up -> true. Otherwise generator must be usable and capacity (`generatorKw * infrastructureFactor`) >= installed automation load (`src/farmbench/engine/power-system.ts:215-224`). |
| Engine mutation | Power state changes via outage/refuel/advance; automation effects are skipped when false. |
| Scheduler/Night caller | Every automation branch checks `powerAvailable(next)` and `automationLoadWithinBackup(next)` (`src/farmbench/engine/automation.ts:519`, `580`, `649`, `704`, `758`). |
| Persisted state/invariants | `PowerState` persisted; `advancePowerNight` burns fuel and advances outage (`src/farmbench/engine/power-system.ts:342-415`). |
| Observation/alert | `POWER_UNAVAILABLE` / `IRRIGATION_POWER_UNAVAILABLE` notices with enabling tools; `GENERATOR_LOW_RESERVE`. |
| Ledger/NAV | Generator fuel posts `utilities`/`cash`. |
| Source symbol | `src/farmbench/engine/power-system.ts#powerAvailable`; `src/farmbench/engine/automation.ts#runNightAutomations`. |
| Evidence class | source-verified. |

## Trace

Power is required before an asset executes: both the rule loop and the asset loop refuse to run when power is unavailable or the backup cannot carry the load, and they emit notices naming `refuel_generator`/`buy_automation`. The default no-power-seam behaviour is fully available by design (additive seam). A grid outage without a generator stops automation.

This stage is functional (conditional on the power seam being present, which is the documented design).
