# Stage 05 — Settings and calibration (Stone picker)

**Verdict:** Fully functional (source-verified)  
**Persona / evidence basis:** Fixed persona for all evidence in this audit: seed `42`, ruleset `standard`, opening scenario = shipped default opening farm (`loadCatalogBundle` default), horizon = one 365-day crop year (1,460 ticks). No dispatcher probe was run; no seed-1 or reference-profitability result is used as evidence.

## Scope

No fake calibration interval is created for machines without a published kind.

No planter/sprayer/combine setting is invented for this picker: `CALIBRATION_KINDS` (`src/farmbench/engine/calibration.ts:45-58`) has no stone-picker kind, and `applyCalibrationConsequences` (`machinery-system.ts:931-1110`) branches only on spray, plant, irrigate_run, till and mow_forage. A picker therefore cannot be reported overdue under a fake interval; the published 365/180/365/365 planter/sprayer/combine/tyres intervals (`calibration.ts:82-97`) belong to other machines only.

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
- **Entity identity:** `stone_picker` ('Stone picker'), stone_picker / T1, 75 hp, 2.4 m, 3 ac/h, capabilities `stone_pick`, crop scope (no crop scope published); prices 1,500,000¢ / 787,500¢ / 33,750¢ and 0 days lead (source-verified from `catalog/data/equipment.json`).

## Entity-specific analysis

No planter/sprayer/combine setting is invented for this picker: `CALIBRATION_KINDS` (`src/farmbench/engine/calibration.ts:45-58`) has no stone-picker kind, and `applyCalibrationConsequences` (`machinery-system.ts:931-1110`) branches only on spray, plant, irrigate_run, till and mow_forage. A picker therefore cannot be reported overdue under a fake interval; the published 365/180/365/365 planter/sprayer/combine/tyres intervals (`calibration.ts:82-97`) belong to other machines only.

## Findings for this stage

No stage-specific finding. All applicable gates are source-verified with no drift from the prompt claim.
