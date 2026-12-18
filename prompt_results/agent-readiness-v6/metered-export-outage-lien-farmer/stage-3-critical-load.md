# Stage 3 — Critical load

**Claim under test:** generator auto-transfer and fuel burn keep required chores alive on carried outage nights; a notice-only standby switch is a finding.
**Verdict:** **Fully functional.** The `generator_auto_transfer` asset is classified `notice_only` in the automation-effect table, but that notice is **not** the whole effect: purchase installs real generator capacity and fuel, `powerAvailable` gates chore execution on the generator, and `advancePowerNight` burns fuel on each carried night. I explicitly tested the "notice-only standby switch" hypothesis and reject it as a finding at the current source.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Public tool / exact schema | `buy_automation` (generator asset), `refuel_generator`, `get_power_status`, `report_grid_outage`; `GENERATOR_REGISTRATION_KW = 20`, `GENERATOR_REGISTRATION_FUEL_L = 100` (`power-system.ts:103-104`) | source-verified |
| Registration / availability predicate | Automation/status tools are normal registry entries; no hidden prerequisite for the power seam | source-verified |
| Handler | `buyAutomationAsset` → `installGenerator` (`automation-assets.ts:232-239`); `runNightAutomations` (`automation.ts:768-859`); `applyAutomationEffect` standby case (`automation-effects.ts:1035-1045`) | source-verified |
| Engine mutation | `installGenerator` sets `generatorKw/fuelL/autoTransfer` (`power-system.ts:477-521`); `advancePowerNight` burns `generatorNightFuelLitres` and posts fuel cost (L361-434); `useAutomationAsset` wears condition one point/night (`automation-assets.ts:247-259`) | source-verified |
| Scheduler / Night caller | `runNightAutomations` → `advancePowerNight` (`automation.ts:859`); `applyAutomationEffect` per executed asset (`automation.ts:836`) | source-verified |
| Persisted state / invariants | `PowerState.generatorKw/generatorFuelL/autoTransfer/outageDaysRemaining`; `generatorInfrastructureFactor` derates a failed generator to 0 (`power-system.ts:125-136`); selling the asset clears capacity/fuel/switch (`automation-assets.ts:582-594`) | source-verified |
| Observation / alert | `lowGeneratorReserveAlert` → `GENERATOR_LOW_RESERVE` (`power-system.ts:805-828`); `OUTAGE_FUEL_EXHAUSTED` with `enablingTool:'refuel_generator'` (L406-423); `pausedAutomationAssetsForState` (`automation-assets.ts:300-314`); standby notice `AUTOMATION_GENERATOR_READY` | source-verified |
| Ledger / NAV | Fuel cost posts `utilities` debit / `cash` credit at `fuelDeliveryCostCents(litres)` (`power-system.ts:375-391`); opt-in NAV continuity bucket `derivePowerAvailabilityFactor` (L193-213) | source-verified |

## Complete trace (source-verified)

1. **Exposed.** `buy_automation` lets the agent buy a `generator_auto_transfer` asset; the profile carries `generationKw`/`fuelReserveL` and `buyAutomationAsset` calls `installGenerator(purchased, profile.generationKw ?? 0, profile.fuelReserveL ?? 0)` (`automation-assets.ts:232-239`). The published registration constants are `GENERATOR_REGISTRATION_KW = 20` and `GENERATOR_REGISTRATION_FUEL_L = 100` (`power-system.ts:103-104`).
2. **Reachable.** No hidden state: a fresh opening has no power seam, but buying the generator creates it. The asset is gated by enterprise scale in `scaleForAsset` (lat.md/machinery-labor.md), which is a declared, observable gate.
3. **Executed.** For each automation asset the Night pass checks `!powerAvailable(next) || !automationLoadWithinBackup(next)` (`automation.ts:820`, `768`, `574`); if power is unavailable it records `power_unavailable` and a `POWER_UNAVAILABLE` notice naming `refuel_generator`/`buy_automation`, otherwise it executes the asset's real effect (`automation.ts:836`) and wears it one point. After rule evaluation, `advancePowerNight(next)` runs (`automation.ts:859`).
4. **Effective.** `powerAvailable` (`power-system.ts:233-242`) returns true during an outage only when `generatorUsable(state)` and `generator.generatorKw × generatorInfrastructureFactor >= installedAutomationLoadKw`. With a serviced generator and fuel, automated chores (feed, milking, irrigation, etc.) keep executing on carried nights. `advancePowerNight` burns `generatorNightFuelLitres` (L347-354 = `ceil(min(burn,fuelL))`, at least 1 L; burn = `max(1, round(kW × 0.05 × 100)/100)` so 20 kW → 1 L/night) and posts the fuel cost (L370-391). With 100 L, a 3-day outage is covered with ample reserve.
5. **Observable and recoverable.** `get_power_status` publishes `generatorKw`, `generatorFuelL`, `autoTransfer`, `installedSwitchConditionPct`, `lowReserveNights = 2`, `lowReserveAlert`, `available`, and the `lastAutomationNight.executions` log. `lowGeneratorReserveAlert` fires below two nights of fuel with `enablingTool:'refuel_generator'`; exhaustion emits `OUTAGE_FUEL_EXHAUSTED`. `pausedAutomationAssetsForState` names exactly which serviced loads are paused.
6. **Settled and durable.** Each carried night burns and posts exactly once (`advancePowerNight` is called once per Night from `runNightAutomations`). The opt-in NAV bucket writes `availabilityFactor` only when `powerAvailabilityBucketEnabled(state.runConfig)` (`power-system.ts:217-230`), so the default path stays neutral.
7. **Repeatable and economical.** Condition wears one point per executed night; `serviceAutomationAsset` restores it; selling the generator clears its capacity, fuel and switch (`automation-assets.ts:582-594`) so backup cannot outlive the asset. Technical repeatability is source-verified; fuel-cost economics is not re-probed.

## "Notice-only standby switch" hypothesis — tested and rejected

`AUTOMATION_ASSET_EFFECTS.generator_auto_transfer = 'notice_only'` (`automation-assets.ts:718`) and `applyAutomationEffect` returns only `AUTOMATION_GENERATOR_READY` ("this notice alone changes no state") (`automation-effects.ts:1035-1045`). A shallow read could call this a dead standby switch. It is not: the same asset's **purchase** installs capacity/fuel/auto-transfer (`automation-assets.ts:232-239`), `generatorUsable` consults its condition (`power-system.ts:150-156`), `powerAvailable` gates the Night chores, and `advancePowerNight` performs the fuel burn. The notice is supplementary disclosure of an indirect gate, exactly as lat.md/scheduler.md describes ("generator standby ... through existing inventory and herd seams rather than a notice alone"). **Not a finding at current source.**

## Resolved item confirmed at this stage (do not re-report)

`advancePowerNight` lives in `power-system.ts` and is the single Night carry caller, invoked from `automation.ts:859` — the "shared power-system.ts Night carry" cross-lens fix is present (source-verified).

## Gap at this stage

**MEX-01 (Low)** — `generatorUsable` (`power-system.ts:137-157`) fails open when `assets === undefined` or when no `generator_auto_transfer` asset exists: it returns `true` at L149-152. A power state with `autoTransfer`, kW and fuel but no installed automatic-transfer asset is therefore treated as usable backup. The normal `buy_automation` path always installs the asset, so this is a latent helper/validation gap, not a default-path blocker. See `findings-and-fixes.md`.

**Evidence class for all source claims above: source-verified.** No runtime claim is made.
