# Stage 07 — Wear, service and breakdown (Forage cutter/mower)

**Verdict:** Fully functional (source-verified)  
**Persona / evidence basis:** Fixed persona for all evidence in this audit: seed `42`, ruleset `standard`, opening scenario = shipped default opening farm (`loadCatalogBundle` default), horizon = one 365-day crop year (1,460 ticks). No dispatcher probe was run; no seed-1 or reference-profitability result is used as evidence.

## Scope

Wear, service and hazard maths are live on every tick through `createMachinerySystem`.



## Evidence matrix

| Gate | Evidence class | Exact source symbol | Observation | Verdict |
|---|---|---|---|---|
| Executed | source-verified | machinery.ts#applyMachineWear (232-255) | min(5, hours × wearFactor × 0.1 × weatherWearMultiplier) persists hours/condition and recomputes resale. | Pass |
| Service | source-verified | machinery.ts#machineHoursUntilService (213-220), MACHINE_SERVICE_INTERVAL_HOURS=100, MACHINE_SERVICE_DISTANCE_KM=500; #machineServiceOverdue (603-611) | Both intervals counted down from persisted hours/odometer. | Pass |
| Night caller | source-verified | machinery-system.ts:511-521, #runScheduledMaintenance (1724) | Night debits 2% of machine value + 12,000¢ (`machineMaintenanceCostCents`, 222-229); insufficient cash defers with a notice, no partial posting. | Pass (with COMMON-02) |
| Breakdown | source-verified | machinery.ts#breakdownHazard (266-276), #rollBreakdown (340-357); machinery-system.ts:367-408 | min(0.25, 0.01 + 0.15 × ((100−condition)/100) × min(1,hours/10)) plus neglect/cold uplift, combined cap 0.6, `outOfService` + notice. | Pass |

## Complete trace (registry → dispatcher → engine → Night → observation → ledger → invariants)

- **Public tool / action / schema:** `buy_machine` (`buy`), `lease_machine` (`lease`), `sell_machine` (`sell`), `configure_machine` (`configure`), `repair_machine` (`repair`), `schedule_maintenance`, `lay_up_machine`/`unlay_machine`/`refuel` (`machinery-logistics.ts`), `get_machinery_status` (`status`), plus the entity's work-order tool. Schemas are closed generated fallbacks published by `exportToolSchemas` (`tools/registry.ts:802-820`).
- **Registration / availability:** `TOOL_REGISTRY` (`tools/registry.ts:578-620`), unique-name assertion (633-640), `availableToolsForState` (714-734), `providerVisibleTools` (736-738). Machinery tools have no active-domain prerequisite.
- **Handler → engine mutation:** `invokeToolCore` validates args (`tool-validation.ts`), normalises keys (`registry-types.ts#normalizeToolArgKeys`), then calls `tool.invoke` (`runner/dispatcher.ts:1420-1440`); engine writes are listed per stage above.
- **Scheduler / Night caller:** `createMachinerySystem` (`machinery-system.ts:217-560`) runs on every tick; Night branches at 515-529 call maintenance, lay-up, cold exposure and delivery passes. Work orders execute through `engine/scheduler/index.ts`.
- **Persisted state / invariants:** `FarmState.machinery.machines`, `workOrders`, `fields`, `inventory`, `ledger`; `assertStateInvariants` via `effects.ts:115` and `tick.ts:103`.
- **Observation / alert:** `buildObservation` (`observe.ts:2280`), `get_machinery_status` (`registry/machinery.ts:694-858`), `noticeEnablingTool` (`observe-alerts.ts`).
- **Ledger / NAV settlement:** `postLedgerEntry` (`ledger.ts:141`), `applyEffects` (`effects.ts`), `scoreFarmRun` machinery bucket (`scoring.ts:549-550`, 661-706).
- **Entity identity:** `forage_cutter` ('Forage cutter/mower'), mower / T1, 75 hp, 4.6 m, 5.5 ac/h, capabilities `harvest`, `terminate_cover`, `mow_forage`, `rake_forage`, crop scope `[alfalfa, cover_mix]`; prices 1,200,000¢ / 630,000¢ / 27,000¢ and 7 days lead (source-verified from `catalog/data/equipment.json`).

## Entity-specific analysis

No additional entity-specific deviation from the shared machinery chain was found in current source.

## Findings for this stage

No stage-specific finding. All applicable gates are source-verified with no drift from the prompt claim.
