# Stage 7: Power and load

**Stage verdict: Partially functional** - evidence class **source-verified** unless a row says otherwise.

Reasoning basis: fixed seed `entity-irrigation-1`, ruleset `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks. No runtime probe; runtime behaviour is **not re-probed**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `buy_automation` (generator), `refuel_generator`, `report_grid_outage`, `get_power_status` are registered; `get_power_status` is phase `'*'`. |
| Reachable | PARTIAL | The generator and refuel paths are expressible; `report_grid_outage` is not, because its provider schema drops `days` (IC-H2). Outages still arrive from the event system. |
| Executed | PASS | `powerAvailable` gates both the tuning and the work-order branch; `advancePowerNight` advances the outage and burns fuel once per Night. |
| Effective | PASS | One controller draws 2 kW (`installedAutomationLoadKw` sums `AUTOMATION_POWER_KW` over assets with condition > 0). With a grid outage and insufficient backup, the rule records `power_unavailable` and emits `IRRIGATION_POWER_UNAVAILABLE`. |
| Observable and recoverable | PASS | `get_power_status` publishes grid/generator state, `available`, `lowReserveAlert` (enabling `refuel_generator`), `lastNightExecutions`; the observation publishes `pausedAutomationAssetIds`, `generatorReserveHours` and per-order `automation: { loadKw, withinBackup }`. |
| Settled and durable | PASS | `PowerState` persists on `extendedSystems.power`; `assertLeverageState` bounds outage days, kW, fuel and export counters; the opt-in power-availability bucket is parity-checked by `assertPowerAvailabilityParity`. |
| Repeatable and economical | N/A | Stage 12. |

## Trace

1. **Load.** `src/farmbench/engine/automation-assets.ts#automationLoadKw` -> `src/farmbench/engine/power-system.ts#installedAutomationLoadKw` sums `AUTOMATION_POWER_KW[kind]` for assets with `conditionPct > 0`. One `irrigation_controller` = 2 kW; a `generator_auto_transfer` adds 0.
2. **Supply.**
   - `powerAvailable`: no power seam => `true`; `gridUp` => `true`; otherwise `generatorUsable && generatorKw * generatorInfrastructureFactor >= installedAutomationLoadKw`.
   - `generatorUsable`: power seam present, `autoTransfer`, `generatorKw > 0`, `generatorFuelL > 0`, infrastructure factor > 0, and if a `generator_auto_transfer` asset exists at least one with condition > 0.
3. **Alias.** `automationLoadWithinBackup(state)` is literally `powerAvailable(state)`; the two names never disagree.
4. **Night gate.** The irrigation branch skips tuning without power, and skips the work order with `power_unavailable` plus a notice. Non-irrigation kinds emit `POWER_UNAVAILABLE`. Assets the outage pauses are published by `pausedAutomationAssetsForState` (serviced assets with a positive rated draw).
5. **Outage clock.** `advancePowerNight` decrements `outageDaysRemaining`, burns `generatorNightFuelLitres` while carrying, posts diesel cost once, sets `gridUp` at zero, and emits `OUTAGE_FUEL_EXHAUSTED` with `refuel_generator` when fuel hits zero during a live outage.
6. **Tool gap.** `report_grid_outage` (`operations.ts` order 79) reads `days`, `cause` and `extend`, but the committed provider schema `docs/reference/tools/operations-7.json` lists only `action, daysRemaining, head_count, hiveCount, nightMove, payForSandbags, verb, dry_run`. A schema-conforming call cannot pass `days`; `Number.NaN` reaches `reportGridOutage` and returns `VALIDATION_ERROR` (IC-H2).

## Entity-specific checks from the prompt

- `automationLoadKw`, `automationLoadWithinBackup`, `generatorUsable` and `powerAvailable` gate 2 kW against grid or generator: yes.
- A grid outage with insufficient backup returns `power_unavailable`: yes.
- The agent can see the load and the next enabling tool (`buy_automation`, `service_automation`, `report_grid_outage`): load and status yes; `buy_automation`/`refuel_generator` appear in messages and the reserve alert; `report_grid_outage` is advertised but unusable with a day count (IC-H2).

## Findings

- **IC-H2** - `report_grid_outage` provider schema omits `days`, `cause` and `extend`.
