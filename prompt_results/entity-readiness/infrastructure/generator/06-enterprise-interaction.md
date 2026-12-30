# 6. Interaction with the enterprise it serves

## Scope

Determine whether a live read consumes the generator asset's condition and changes persisted
service state (not just a notice). In particular check that `structureProvidesService` (barn/shed)
and `failedStorageSpoilageFactor` (bin/silo/flower cooler) do not silently stand in for a generator
service.

## Evidence matrix

| Consumer | Source symbol | Result | Evidence |
|---|---|---|---|
| Power seam reads generator condition + failed | `src/farmbench/engine/power-system.ts#generatorInfrastructureFactor` filters `kind === 'generator'`, returns 1 only if one is `failed !== true && conditionPct > 20` | pass | source-verified |
| Backup usability | `src/farmbench/engine/power-system.ts#generatorUsable` requires `autoTransfer`, `generatorKw > 0`, `generatorFuelL > 0`, and `generatorInfrastructureFactor > 0` | pass | source-verified |
| Power gate | `src/farmbench/engine/power-system.ts#powerAvailable` requires `generatorKw * factor >= installedAutomationLoadKw` | pass | source-verified |
| Automation Night gate | `src/farmbench/engine/automation.ts#runNightAutomations` checks `powerAvailable(next)` and `automationLoadWithinBackup(next)` for every rule/asset | pass | source-verified |
| Security cameras / theft | `src/farmbench/engine/automation-assets.ts#installedSecurityCameras` requires `powerAvailable`; `src/farmbench/engine/farm-security.ts#theftDeterrenceBreakdown` uses it | pass | source-verified |
| Power continuity NAV | `src/farmbench/engine/power-system.ts#derivePowerAvailabilityFactor` feeds `applyPowerAvailabilityBucket`; `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` prices `powerContinuityCents` when opt-in | pass | source-verified |
| `structureProvidesService` | `src/farmbench/engine/infrastructure-assets.ts#structureProvidesService` is called only for `state.structures` barn/shed (`registry/housing.ts`, `registry/machinery-logistics.ts`) | not applicable to generator | source-verified |
| `failedStorageSpoilageFactor` | `src/farmbench/engine/infrastructure-assets.ts#failedStorageSpoilageFactor` checks linked `grain_bin`/`silo`/`flower_cooler` only | not applicable to generator | source-verified |
| Condition-proportional capacity | `generatorInfrastructureFactor` returns 0 or 1, not a linear factor | **partial / gap** | source-verified |
| Persisted field derate | `infrastructure-service.ts#applyInfrastructureServiceDerates` writes `field.infrastructureServiceFactor` for the generator but no engine consumer reads it | dead persisted state | source-verified |

## End-to-end trace

- **Public tools/actions:** `get_power_status`, `report_grid_outage`, `refuel_generator`,
  `buy_automation` (the companion `generator_auto_transfer`), `get_infrastructure_status`,
  `repair_infrastructure_asset`.
- **Availability predicate:** always registered; automation rules execute only when
  `powerAvailable` and `automationLoadWithinBackup` are true.
- **Handler / engine mutation:** no generator-specific handler. The mutation that changes service
  outcome is the Night automation pass (`runNightAutomations`), which evaluates rules and, for an
  unpowered rule/asset, logs `reason:'power_unavailable'` and emits a `POWER_UNAVAILABLE` notice.
- **Scheduler/Night caller:** `createSchedulerSystem` → `runNightAutomations` at Night;
  `advancePowerNight` burns fuel and advances the outage after rules evaluate.
- **Persisted state and invariants:** `extendedSystems.power` (`gridUp`, `generatorKw`,
  `generatorFuelL`, `autoTransfer`, `outageDaysRemaining`), automation assets and
  `lastAutomationNight.executions`. `assertInfrastructureState` validates the generator asset.
- **Observation / alert:** `get_power_status` publishes `available`, `generatorKw`,
  `generatorFuelL`, `installedAutomationLoadKw`-driven automation view, and
  `lowGeneratorReserveAlert`; `projectAssetWatch` exposes the generator row under kind `power`.
- **Ledger / NAV settlement:** a carried outage night posts one `utilities`/`cash` fuel entry
  (`fuelDeliveryCostCents(litres)`). The opt-in `powerContinuityCents` bucket prices
  `automationCapitalCents × (1 − availabilityFactor)`.
- **Actual conclusion:** a live consumer exists. The generator condition changes persisted power
  availability and blocks automated Night effects; it is not notice-only. However the condition is
  consumed only as a binary >20% gate (F-GEN-06), and the coupling is a "lockout" — one failed
  infrastructure generator zeros `generatorInfrastructureFactor` even if a healthy
  `generator_auto_transfer` automation asset is installed.

## Service-state evidence

- A failed generator with `autoTransfer:true` and 50 L returns `powerAvailable === false` and
  `generatorUsable === false` (source chain above; mirrored by the unit test
  `tests/unit/final-assets-infrastructure.test.ts` "a failed generator disables backup power").
- During an outage, `runNightAutomations` skips rules with `reason:'power_unavailable'`; security
  camera deterrence via `installedSecurityCameras` also goes to zero.
- There is no separate "generator service" structure; `structureProvidesService` and
  `failedStorageSpoilageFactor` are correctly irrelevant.

## Gate assessment

| Gate | Result |
|---|---|
| Exposed | pass (power and infrastructure tools) |
| Reachable | pass (register + buy_automation; outage/storm rolls) |
| Executed | pass |
| Effective | **partial** — binary threshold only; condition 21–100 does not change capacity |
| Observable/recoverable | **partial** — F-GEN-05 names `refuel_generator` on a failed generator |
| Settled/durable | pass (`power` state persists across ticks) |
| Repeatable/economical | not runtime-verified |

## Status

**Partially functional.** The generator condition genuinely reaches persisted service state via
`generatorInfrastructureFactor → generatorUsable → powerAvailable → automation/security`. Its
deadband (F-GEN-06) reduces the "decaying state" effect to a threshold.

**Evidence class:** `source-verified`. **Runtime probe:** none.
