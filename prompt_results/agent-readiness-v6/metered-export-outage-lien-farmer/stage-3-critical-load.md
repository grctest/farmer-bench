# Stage 3 — Critical load

## Scope

Generator auto-transfer and fuel burn keep required chores alive on carried outage nights; a notice-only standby switch is a finding.

## Run parameters

Seed `mex104-lien-2026`, ruleset `realism_v1`, default opening scenario, 365-day horizon. Runtime not re-probed (`source-verified` only).

## Gate outcomes

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | `buy_automation` (kind `generator_auto_transfer`), `refuel_generator` (`infrastructure.ts` order 59.99), `get_power_status` (order 80), `get_automation_status`, `buy_infrastructure` (kind `generator`), `service_automation`, `sell_automation`. |
| Reachable | PASS | `buyAutomationAsset` creates the `generator_auto_transfer` asset and calls `installGenerator(..., 20 kW, 200 L)` → `autoTransfer: true`. `buy_infrastructure('generator')` registers kW + fuel with `grantAutoTransfer: false` (the switch stays its own asset). |
| Executed | PASS | `powerAvailable` requires `generatorUsable` and `generatorKw × generatorInfrastructureFactor ≥ installedAutomationLoadKw`. `runNightAutomations` evaluates rules under that gate; `advancePowerNight` then decrements the outage and burns `generatorNightFuelLitres(kW, fuel)` per carried night, posting `utilities` debit / `cash` credit (`fuelDeliveryCostCents`) and wearing the switch one point/night. |
| Effective | PASS | `automationLoadWithinBackup === powerAvailable`; a generator with enough kW/fuel keeps powered automation (irrigation, feeders, ventilation) running through carried outage nights; low fuel stops it and emits `OUTAGE_FUEL_EXHAUSTED` / `GENERATOR_LOW_RESERVE`. |
| Standby switch is not notice-only in effect | PASS (with nuance) | `AUTOMATION_ASSET_EFFECTS.generator_auto_transfer = 'notice_only'` and `applyAutomationEffect` only returns a standby note, but capacity/fuel are installed at purchase (`installGenerator`) and consumed by `advancePowerNight`; `powerAvailable` reads the asset (`generatorUsable` / `generatorInfrastructureFactor`). The effect table entry is honest (the Night rule itself mutates nothing). |
| Observable and recoverable | PARTIAL | `get_power_status` publishes `available`, `generatorKw`, `generatorFuelL`, `autoTransfer`, `installedSwitchConditionPct`, `lowReserveAlert`, `lastNightExecutions`; `get_automation_status.criticalLoads` publishes `powered`; alerts name `refuel_generator`. The `power_outage` incident's `start_generator` action does **not** restore power (MEX-07). |
| Settled and durable | PASS | Fuel/kW/outage counters persist on the power seam; `assertPowerAvailabilityParity` checks the opt-in bucket; `sellAutomationAsset` rebuilds capacity from remaining sources. |
| Repeatable and economical | PASS | `refuel_generator` refills to the published tank cap (yard diesel first, then bought delivery); `service_automation` restores switch condition; second outage after refuel works. |

## Evidence matrix

| Claim | Public tool | Registry & availability | Handler | Engine mutation | Night caller | Persisted state | Observation | Ledger / NAV | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Buy auto-transfer generator | `buy_automation` kind `generator_auto_transfer` | `automation-assets.ts` profile (`generationKw 20`, `fuelReserveL 200`, `capitalCents 2_800_000`) | `buyAutomationAsset` | creates asset + `installGenerator(purchased, 20, 200)` (autoTransfer true) | — | `automationAssets.assets`, `power` | `get_automation_status`, `get_power_status` | `equipment` debit / `cash` credit; `automationCapitalCents` NAV bucket | source-verified |
| Register infra generator (no auto-transfer) | `buy_infrastructure` kind `generator` | `infrastructure.ts` | `addInfrastructureAsset` + `installGenerator(..., { grantAutoTransfer: false })` | `GENERATOR_REGISTRATION_KW=20`, `GENERATOR_REGISTRATION_FUEL_L=100`; `autoTransfer` stays prior/false | — | `infrastructure.assets`, `power` | `get_infrastructure_status` | structures debit / cash credit | source-verified |
| Usable backup gate | — | — | — | `generatorUsable`: autoTransfer, kw>0, fuel>0, infra factor, and (populated seam) healthy switch or healthy infra generator | — | `power`, `automationAssets` | `get_power_status.available` | — | source-verified |
| Load gate keeps chores alive | `set_automation` rule | `availability` | `runNightAutomations` | rule executes only when `powerAvailable && automationLoadWithinBackup`; otherwise records `power_unavailable` + `POWER_UNAVAILABLE` notice naming `refuel_generator` | `createSchedulerSystem` (Night) | `lastAutomationNight` | `get_automation_status.criticalLoads[].powered` | `AUTOMATION_EXECUTED` notice | source-verified |
| Fuel burn on carried outage nights | — | — | — | `advancePowerNight`: `generatorNightFuelLitres`, `fuelDeliveryCostCents`, wear switch `-1` | `runNightAutomations` (every Night) | `generatorFuelL`, `outageNights`, `outageFuelUsedL`, `outageFuelCostCents`, `lastOutage` | `get_power_status.generatorFuelL`, `lowReserveAlert` | `utilities` debit / `cash` credit | source-verified |
| Refuel recovery | `refuel_generator` | phase `M/A/E` | handler → tank cap, yard diesel first, buy shortfall | `generatorFuelL` raised, `applyPowerAvailabilityBucket` | — | `power.generatorFuelL`, inventory | `get_power_status` | inventory consume value + cash | source-verified |
| Selling switch clears backup (edge) | `sell_automation` | — | `sellAutomationAsset` | `clearedPower.autoTransfer = transferKw + infraKw > 0`; removes the `automationAssets` seam when empty | — | `power`, seam removed | `get_power_status.autoTransfer` | equipment credit / cash debit | source-verified (MEX-06) |
| Incident start_generator does not start it | `respond_to_incident` | `emergency-response.ts` | `respondToIncident` | `applyPlaybookAssetEffect` has no `power_outage` case | — | incident action list | `powerAvailable` unchanged | 1,800c `repairs` charge | source-verified (MEX-07) |

## Stage findings

- **MEX-07 (Medium)**: the incident's `start_generator` action is cost-only; the agent is told an action mitigated the outage that in fact did not change power state.
- **MEX-06 (Low)**: after selling the only `generator_auto_transfer` asset, `sellAutomationAsset` sets `autoTransfer: true` whenever an infrastructure `generator` remains and then removes the `automationAssets` seam, so `generatorUsable` treats a farm with no transfer-switch asset as auto-transfer capable. This is consistent with GAT-04's "healthy infrastructure generator supplies the same seam" intent, but conflicts with the registration contract (`grantAutoTransfer: false`) and the `lat.md` wording that selling the generator clears the transfer switch.

## Outcome

**Mostly functional** — purchase, capacity, load gate, nightly fuel burn, refuel and alerts work; the incident recovery action is misleading and a transfer-switch sale edge leaves auto-transfer reported true.

