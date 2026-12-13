# Stage 3 - Critical load

Generator auto-transfer and fuel burn must keep required chores alive on carried outage nights; a notice-only standby switch would be a finding.

## Trace

- **Exposed.** `buy_automation` installs a `generator_auto_transfer` asset (`AUTOMATION_ASSET_PROFILES`) and `buy_infrastructure` registers a `generator` infrastructure asset; `refuel_generator`, `get_power_status` and `powerLoadSheddingPolicy` are the operator surface.
- **Reachable.** Installing a generator calls `installGenerator(state, kw, fuelL)`, which sets `autoTransfer: true` and preserves meter fields. `refuel_generator` tops up fuel; the infrastructure path seeds `GENERATOR_REGISTRATION_KW = 20` and `GENERATOR_REGISTRATION_FUEL_L = 100`.
- **Executed.** On each Night, `runNightAutomations` evaluates rules, skips automation when `powerAvailable(next)` or `automationLoadWithinBackup(next)` is false with reason `power_unavailable`, then calls `advancePowerNight`, which burns `generatorNightFuelLitres` when the outage is carried and posts the fuel cost to `utilities`/`cash`.
- **Effective.** `powerAvailable` = grid up OR (usable generator with capacity >= installed automation load). `generatorUsable` requires `autoTransfer`, positive kW and fuel, a non-failed generator infrastructure asset, and a serviced `generator_auto_transfer` asset when one exists. Herd-work cold chain warms the vaccine fridge when unpowered, cutting vaccine efficacy; security, irrigation and drying rules also skip.
- **Observable.** `OUTAGE_FUEL_EXHAUSTED` names `refuel_generator`; `lowGeneratorReserveAlert` reports nights remaining; `pausedAutomationAssetsForState` lists paused assets; `powerLoadSheddingPolicy` publishes `skip_all`.
- **Settled.** Fuel cost posts once per carried night; no chore cash is minted by a standby notice.

## Evidence matrix

| Gate | Public tool/action | Handler | Engine mutation | Scheduler/Night | Persisted state | Observation | Symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Install | `buy_automation` / `buy_infrastructure` | `installGenerator` | kW, fuel, autoTransfer | - | `power` | - | [[src/farmbench/engine/automation-assets.ts]], [[src/farmbench/engine/power-system.ts#installGenerator]] | source-verified |
| Usability | status/rules | `generatorUsable` | - | - | - | paused assets | [[src/farmbench/engine/power-system.ts#generatorUsable]] | source-verified |
| Carry | Night | `advancePowerNight` | fuel burn, countdown | `runNightAutomations` | fuel L, gridUp | `OUTAGE_FUEL_EXHAUSTED` | [[src/farmbench/engine/power-system.ts#advancePowerNight]] | source-verified |
| Skip | Night rules | automation effects | no execution | `runNightAutomations` | execution log | `power_unavailable` | [[src/farmbench/engine/automation.ts#runNightAutomations]] | source-verified |
| Cold chain | Night | `advanceHerdWorkNight` | fridge temp | herd-work Night | `fridgeTempC` | excursion alerts | [[src/farmbench/engine/herd-work.ts#advanceHerdWorkNight]] | source-verified |

## Findings in this stage

- **MEX-01 (Low):** `generatorUsable` returns `true` when automation assets exist but contain no `generator_auto_transfer` asset, so the transfer switch is only enforced when one was bought; `installGenerator` asserts `autoTransfer: true` regardless.

## Result

**Functional.** Outages really stop chores and really warm the cold chain when backup cannot carry load; fuel is consumed and priced. The transfer-switch requirement is inconsistent (MEX-01). Not runtime-probed.
