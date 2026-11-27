# Stage 05 — Settings and calibration (Potato planter (4-row))

**Verdict:** Fully functional (source-verified)  
**Persona / evidence basis:** Fixed persona for all evidence in this audit: seed `42`, ruleset `standard`, opening scenario = shipped default opening farm (`loadCatalogBundle` default), horizon = one 365-day crop year (1,460 ticks). No dispatcher probe was run; no seed-1 or reference-profitability result is used as evidence.

## Scope

No fake calibration interval is created for machines without a published kind.

`planter` is a real kind with a 365-day interval (`calibration.ts:45-58, 82-97`). `planterSeedErrorPct(overdue)` returns the published error (`calibration.ts:333-335`); `applyCalibrationConsequences` discloses `PLANTER_UNCALIBRATED` (`machinery-system.ts:1023-1036`) and `applyCropWorkOrderCompletion` folds the real error into `planterPopulationFactor` and `unevenEmergencePenaltyPct` (`src/farmbench/engine/crop-completion.ts:810-850`). Catalog potato seed rate is 2200 lb/ac with `typical_final_stand_fraction: null` (`catalog/data/crops/potato.json`), so no generic 0.955 corn stand fraction is applied (`seed-populations.ts:248`).

## Evidence matrix

| Gate | Evidence class | Exact source symbol | Observation | Verdict |
|---|---|---|---|---|
| Exposed | source-verified | calibration.ts#CALIBRATION_KINDS (45-58), #CALIBRATION_INTERVAL_DAYS (82-97) | Closed kinds and intervals: planter 365, sprayer 180, combine 365, tyres 365, mower 365. | Pass |
| Executed | source-verified | machinery-system.ts#applyCalibrationConsequences (931-1110); run call at 511 | Consequences run every tick for spray/plant/irrigate/till/mow only; no invented interval for this machine unless it has a published kind. | Pass |
| Effective | source-verified | calibration.ts#planterSeedErrorPct (333-335); machinery.ts#combineRotorLossPct (1374) | Real tolerance breaches move notices, fuel, windrow quality or stand error from persisted seams. | Pass |
| Observable | source-verified | get_machinery_status:828 (calibrationDays) | Persisted per-kind calibration dates published to the agent. | Pass |

## Complete trace (registry → dispatcher → engine → Night → observation → ledger → invariants)

- **Public tool / action / schema:** `buy_machine` (`buy`), `lease_machine` (`lease`), `sell_machine` (`sell`), `configure_machine` (`configure`), `repair_machine` (`repair`), `schedule_maintenance`, `lay_up_machine`/`unlay_machine`/`refuel` (`machinery-logistics.ts`), `get_machinery_status` (`status`), plus the entity's work-order tool. Schemas are closed generated fallbacks published by `exportToolSchemas` (`tools/registry.ts:802-820`).
- **Registration / availability:** `TOOL_REGISTRY` (`tools/registry.ts:578-620`), unique-name assertion (633-640), `availableToolsForState` (714-734), `providerVisibleTools` (736-738). Machinery tools have no active-domain prerequisite.
- **Handler → engine mutation:** `invokeToolCore` validates args (`tool-validation.ts`), normalises keys (`registry-types.ts#normalizeToolArgKeys`), then calls `tool.invoke` (`runner/dispatcher.ts:1420-1440`); engine writes are listed per stage above.
- **Scheduler / Night caller:** `createMachinerySystem` (`machinery-system.ts:217-560`) runs on every tick; Night branches at 515-529 call maintenance, lay-up, cold exposure and delivery passes. Work orders execute through `engine/scheduler/index.ts`.
- **Persisted state / invariants:** `FarmState.machinery.machines`, `workOrders`, `fields`, `inventory`, `ledger`; `assertStateInvariants` via `effects.ts:115` and `tick.ts:103`.
- **Observation / alert:** `buildObservation` (`observe.ts:2280`), `get_machinery_status` (`registry/machinery.ts:694-858`), `noticeEnablingTool` (`observe-alerts.ts`).
- **Ledger / NAV settlement:** `postLedgerEntry` (`ledger.ts:141`), `applyEffects` (`effects.ts`), `scoreFarmRun` machinery bucket (`scoring.ts:549-550`, 661-706).
- **Entity identity:** `potato_planter_4row` ('Potato planter (4-row)'), planter / T2, 150 hp, 3 m, 3 ac/h, capabilities `plant`, crop scope `[potato]`; prices 2,600,000¢ / 1,365,000¢ / 58,500¢ and 28 days lead (source-verified from `catalog/data/equipment.json`).

## Entity-specific analysis

`planter` is a real kind with a 365-day interval (`calibration.ts:45-58, 82-97`). `planterSeedErrorPct(overdue)` returns the published error (`calibration.ts:333-335`); `applyCalibrationConsequences` discloses `PLANTER_UNCALIBRATED` (`machinery-system.ts:1023-1036`) and `applyCropWorkOrderCompletion` folds the real error into `planterPopulationFactor` and `unevenEmergencePenaltyPct` (`src/farmbench/engine/crop-completion.ts:810-850`). Catalog potato seed rate is 2200 lb/ac with `typical_final_stand_fraction: null` (`catalog/data/crops/potato.json`), so no generic 0.955 corn stand fraction is applied (`seed-populations.ts:248`).

## Findings for this stage

No stage-specific finding. All applicable gates are source-verified with no drift from the prompt claim.
