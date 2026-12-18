# Stage 1 — Orientation

**Persona:** harvest-operations coordinator · **Run record:** seed = not run (source-only; no dispatcher probe authorized) · rulesetId = `realism_v1` · opening scenario = `standard` · horizon = 365 days (1,460 ticks).

**Stage verdict: Fully functional for orientation reads.** All five required reads are registered once, provider-visible, phase-admitted and backed by real handlers. Only Low schema/visibility drift was found (HLF-13).

## Evidence matrix

| Gate | Status | Evidence class | Source symbols | Notes |
| --- | --- | --- | --- | --- |
| Exposed | Pass | source-verified + committed-artifact | `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`, `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries`, `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`, `src/farmbench/tools/registry/harvest-logistics.ts#harvestLogisticsToolEntries`, `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | One registry entry each; `TOOL_BY_NAME` throws on duplicates. Schemas read from `docs/reference/tools/*.json`. |
| Reachable | Pass | source-verified | same entries; `src/farmbench/tools/registry.ts#availableToolsForState` | `get_field_status`/`get_action_capacity`/`get_machinery_status`/`get_contractor_market` are phase `*`; `manage_harvest` is `M/A/E`. None carries an `available` predicate or prerequisite domain. |
| Executed | Pass | source-verified | `getFieldStatus` (`observability.ts`), capacity handler (`scheduler.ts`), status/market handlers (`machinery.ts`), `harvestLogisticsToolEntries` status branch | Reads only; no caller-forged values. |
| Effective | Pass (for reads) | source-verified | `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`, `src/farmbench/tools/registry/machinery.ts#getContractorMarketToolEntry`, `harvestLogisticsAlerts` | Capacity is the same state-derived budget dispatch uses; the contractor market is the same seeded pool the booking path uses. |
| Observable / recoverable | Pass | source-verified | the five handlers | Each returns a structured readout. `manage_harvest status` returns alert **ids** only (HLF-09/HLF-10). |
| Settled / durable | n/a | source-verified | — | No mutation in this stage. |
| Repeatable / economical | Pass | source-verified | phase `*`/`M/A/E` | Reads can be repeated freely; no round-budget or cash charge. |

## Complete trace

| Aspect | Trace |
| --- | --- |
| Public tool/action and exact schema | `get_field_status` (observe, `*`): `cursor`, `field_id`, `field_ids`, `from_day`, `item_id`, `limit`, `offset`, `seasonId`, `standPlanId`, `stand_id`, `to_day`, `year_index`, `zone_id`. `get_action_capacity` (scheduler, `*`): `cursor`, `from_day`, `limit`, `to_day`, `year_index`, `zone_id`, `dry_run`. `get_machinery_status` (machinery, `*`): `cursor`, `from_day`, `implement_id`, `limit`, `machine_id`, `to_day`, `year_index`, `zone_id`, `dry_run`. `get_contractor_market` (machinery, `*`): `fromDay`, `limit`, `rate_card_id`, `toDay`, `yearIndex`, `zone_id`, `dry_run`. `manage_harvest` (field_work, `M/A/E`): `action`, `cart_id`, `cartCapacityBu`, `crewSize`, `crew_id`, `crop_id`, `fate`, `field_id`, `verb`, `year`, `yearIndex`, `dry_run` and other shared migration keys. |
| Registration / availability predicate | `observabilityToolEntries` (order 1.5 for `get_field_status`), `schedulerToolEntries` (`get_action_capacity`), `machineryToolEntries` (`get_machinery_status`, `get_contractor_market` at 71.9), `harvestLogisticsToolEntries` (`manage_harvest` at 115.1). No `available` predicate on any of them; `hire_contractor`, not these reads, is the external-labour-gated tool. |
| Handler | `getFieldStatus`; the capacity entry in `schedulerToolEntries`; the status and market entries in `machineryToolEntries`; `harvestLogisticsToolEntries` action `status`. |
| Engine mutation | None (read-only). `get_action_capacity` derives `capacityResourcesForState` + `phaseCapacity` + `resolveOverheadReserveHours`, the same values the scheduler uses. |
| Scheduler / Night caller | `get_action_capacity` shares `capacityResourcesForState` with `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem`; `get_contractor_market` shares `contractorMarketView`/`contractorWeekQuote` with `hire_contractor`. No Night caller for reads. |
| Persisted state and invariants | None written. Field status reads persisted field/zone state; `manage_harvest status` reads `extendedSystems.harvestLogistics` and `state.harvestSummaries` (validated by `assertHarvestLogisticsState` and `assertHarvestSummaryState`). |
| Observation / alert | `manage_harvest status` returns `carts`, `crews`, `strawFates`, `alerts` (ids), `harvestSummaries`, `harvestSummaryRetentionYears`. Cart alerts also enter the observation alert fan-in (`src/farmbench/engine/observe-views.ts`, `harvestLogisticsAlerts`). |
| Ledger / NAV settlement | None. |
| Exact source symbols | `observabilityToolEntries`, `getFieldStatus`, `schedulerToolEntries`, `machineryToolEntries`, `getContractorMarketToolEntry`, `harvestLogisticsToolEntries`, `capacityResourcesForState`. |
| Evidence class | source-verified; schemas additionally committed-artifact (`docs/reference/tools/observe.json`, `scheduler.json`, `machinery.json`, `machinery-3.json`, `field-work-17.json`). |

## What the orientation actually reveals

- Harvest readiness is visible through `get_field_status` (per-field stand, stage, establishment factors, seven-day predicted harvest moisture) and through the general observation's field record.
- Real scheduler slots: `get_action_capacity` returns the same reserve-adjusted crew slots dispatch books; carts and crews are advisory records and do **not** consume those slots (source-verified: no capacity call site reads `harvestLogistics`).
- Cart/crew records: visible through `manage_harvest status`; they are not part of `get_action_capacity`.
- Regional capacity: `get_contractor_market` and `get_machinery_status` publish the same eight-week seeded pool/rate rows that `hire_contractor` checks.
- Alerts: cart starvation alerts are surfaced, but without an enabling tool and only as ids in the status payload.

## Stage findings

- **HLF-13 (Low)** — read-surface schema/visibility drift: `get_contractor_market` is not gated by `externalLaborAllowed` even though `hire_contractor` is; read-only machinery/scheduler tools advertise `dry_run`; `get_field_status` advertises `include_zones` in its description but the exported schema omits it. Details and fixes in [findings-and-fixes.md](findings-and-fixes.md#hlf-13).

No other findings: the four reads plus `manage_harvest status` are a working orientation surface.
