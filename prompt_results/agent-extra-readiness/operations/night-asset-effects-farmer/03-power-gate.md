# Stage 3 — Power gate

**Question:** does `powerAvailable` gate the night effect for powered assets only?

**Evidence:** source-verified (contract in `lat.md/land-water.md#Farm utilities`, `lat.md/scheduler.md#Capital automation`).

## What works

- **Authority.** `engine/power-system.ts#powerAvailable` (`:233-242`) returns `true` when there is no power seam, the grid is up, or `generatorUsable` and effective generator kW ≥ `installedAutomationLoadKw`. `generatorUsable` also checks the physical generator asset's condition and auto-transfer switch. Callers: `automation.ts#runNightAutomations`, `automation-assets.ts#automationLoadWithinBackup`/`installedSecurityCameras`, `farm-security.ts#theftDeterrenceFactor`, `operations.ts#report_grid_outage`/`#get_power_status`.
- **Gate before effect and wear.** `automation.ts#runNightAutomations`:
  - irrigation controller tuning: `if (powerAvailable(next) && automationLoadWithinBackup(next))` before `executeAutomationAsset` (`:574`);
  - irrigation work-order proposal: `if (!powerAvailable(next))` → `IRRIGATION_POWER_UNAVAILABLE` notice + `power_unavailable` execution (`:635-661`);
  - non-irrigation rules: `if (!powerAvailable(next) || !automationLoadWithinBackup(next))` → `POWER_UNAVAILABLE` notice + refusal, **before** `executeAutomationAsset` (`:768-783`);
  - bound-asset sweep: same gate before execution (`:820-834`).
- **Live caller chain:** `facade.ts#endPhase` → `tick.ts#runTick` → `systems.ts#createStandardSystems` (scheduler always) → `scheduler/index.ts#createSchedulerSystem.run` (`:2307-2314`, Night only) → `runNightAutomations`. No other live caller of `runNightAutomations` exists in `src/`.
- **Outage bookkeeping.** `advancePowerNight` runs *after* rule evaluation (`:859`) so all executions see the down grid; it burns generator fuel, posts the cost, and emits `OUTAGE_FUEL_EXHAUSTED` naming `refuel_generator`.

## What is broken / missing for an agent

- **No seam = no gate.** A default run has no `extendedSystems.power`, so `powerAvailable` is true and automation runs without power as a physical prerequisite. The negative probe only becomes meaningful after `report_grid_outage` or a generator asset is installed. This is a documented default, but it means "power-gated" is conditional on the agent creating the seam.
- **Repeated refusal records.** On an outage the same asset can be refused once per bound rule (`POWER-UNAVAILABLE-RULE-<ruleId>`) and again in the asset sweep (`POWER-UNAVAILABLE-ASSET-<id>`); no `refusedAssets` dedupe exists.

## Fix

- Publish a `powerSeamActive` flag on `get_automation_status`/observation so the agent knows whether its power gate is live.
- Dedupe power refusals per asset per Night with a `refusedAssets` set in `runNightAutomations`, mirroring `wornAssets`; keep the existing `uniqueNoticeId` idempotency as a backstop.
