# Stage 1: Orientation — harvest-logistics-farmer

## Stage verdict

Partially functional (source-verified reads; runtime not re-probed)

## Scope

Read-only availability of harvest readiness, slots, cart/crew records, regional capacity and alerts in Phase M/A/E.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `manage_harvest` at `M/A/E` in `field_work` (`harvestLogisticsToolEntries`), `get_contractor_market` in `machinery` (`machineryToolEntries`) — single entries, no placeholders | source-verified |
| Provider schema / fallback / aliases | `manage_harvest` status action reads `logisticsFor(state).carts`, `.crews`, field `strawFate` and `harvestLogisticsAlerts`; `get_action_capacity` and `get_machinery_status` are registered reads | source-verified |
| Dispatcher validation | `status` reads only; `get_contractor_market` uses `contractorWeekQuote(seed, service, week)` from state/seed, not caller prices | source-verified |
| Handler | `src/farmbench/engine/harvest-logistics.ts#logisticsFor#harvestLogisticsAlerts`; `src/farmbench/engine/contractor-capacity.ts#contractorWeekQuote` | source-verified |
| Engine mutation | None (read-only). Advisory records consume no scheduler slots; `capacityResourcesForState` derives slots only from hands/fleet. | source-verified |
| Scheduler / Night caller | `harvestLogisticsAlerts` are merged into observations; contractor index is read via `observe-views.ts` | source-verified |
| Persisted state / invariants | Optional `extendedSystems.harvestLogistics` seam; bounded carts/crews; no ledger effect on status read | source-verified |
| Observation / alert | `src/farmbench/engine/observe-views.ts#...harvestLogisticsAlerts` (line ~1787); `src/farmbench/engine/observe.ts#buildObservation` | source-verified |
| Ledger / NAV / scoring | No posting on orientation reads; NAV/scoring unchanged by status | source-verified |

## Positive path

An agent calls `get_field_status`, `get_action_capacity`, `get_machinery_status`, `get_contractor_market` and `manage_harvest {action:'status'}` in any interactive phase and sees fields, real scheduler slots, cart/crew records and starvation alerts.

## Negative / guard path

In Night/reflection the mutation-capable `manage_harvest` tool is filtered out by `availableToolsForSession`; only read tools remain. `status` on a fresh farm returns empty arrays and no alerts; no hidden capacity is assumed.

## Exact source citations

- src/farmbench/tools/registry/harvest-logistics.ts#harvestLogisticsToolEntries
- src/farmbench/engine/harvest-logistics.ts#harvestLogisticsAlerts
- src/farmbench/engine/contractor-capacity.ts#contractorWeekQuote
- src/farmbench/engine/observe.ts#buildObservation
- src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState

## Evidence labels

**source-verified** for all registry, handler, mutation, Night, observation and scoring rows; **historical** for any prior `agent-readiness*/` lead; **committed-artifact** for the published reference baseline. No row is **runtime-probed**: no dispatcher run, test, script, provider or seed probe was executed.

## Stage-specific findings


- **L-33-6 (Low)** — Doc drift on the dry-run domain allowlist; no source defect at this stage.
