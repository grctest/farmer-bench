# 01 — Orientation

## Scope

`get_protected_structure_status`, `manage_greenhouse` `status`, `get_field_status`, `get_postharvest_status`, and `get_observation`. Can the agent see covered acres, climate/humidity, sticky counts, disease factor, transplant alerts, line capacity, and the next enabling tool?

## Verdict

**Pass with minor observability defects** (source-verified). Every readout named by the prompt is backed by a live handler over persisted state. GRH-08 (generic `PREREQUISITE`, no enabling tool on `manage_greenhouse enable`) and GRH-09 (field observation disease factor uses the bare humidity curve while settlement uses the day-blended curve) are minor.

## Evidence matrix

| Gate | Result | Source evidence |
|---|---|---|
| Exposed | yes | `src/farmbench/tools/registry/greenhouse.ts#greenhouseToolEntries` (`manage_greenhouse`, order 110.1, domain `field_work`, phase `M/A/E`); `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` (`get_protected_structure_status` 145, `get_postharvest_status` 143, both phase `*`); `get_field_status` and `get_observation` in `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` / `src/farmbench/tools/registry/observe.ts#observeToolEntries` |
| Reachable | yes | all five entries carry no `prerequisite`/`available` predicate; `availableToolsForState` (`src/farmbench/tools/registry.ts:1092`) admits them by phase (`*` or `M/A/E`) |
| Executed (handler) | yes | `manage_greenhouse` `status` branch; `get_protected_structure_status` handler; `get_postharvest_status` handler; observation built by `src/farmbench/engine/observe.ts#buildObservation` |
| Effective (persisted truth) | yes | reads `field.greenhouseClimate`, `extendedSystems.protectedStructures`, `extendedSystems.postharvest`, `extendedSystems.transplants`; no caller-supplied observations |
| Observable / recoverable | partial | `greenhouseAlerts`, `postharvestAlerts`, `transplantAlerts` surface ids, severity and enabling tools; `manage_greenhouse status` emits `nextTool`; but `enable` failure returns bare `PREREQUISITE` (GRH-08) |
| Settled / durable | n/a (read-only) | status reads persisted state; no ledger move |
| Repeatable | yes | read-only, phase-gated, deterministic |

## Complete trace

| Public tool / action | Schema & registration | Availability predicate | Handler | Engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV settlement | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| `manage_greenhouse action=status` | single entry `greenhouse.ts#greenhouseToolEntries`, order 110.1, `M/A/E`, description lists every action; generated fallback schema covers `action/verb`, `fieldId/field_id`, `mode`, `setpointC`, `targetHumidityPct`, `beneficialId/beneficial_id/beneficial`, `lotId/lot_id` (`input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS`) | phase `M/A/E`; no domain prerequisite | `greenhouse.ts` invoke `status` branch | none | none | reads `field.greenhouseClimate` (`mode`, `setpointC`, `humidityPct`, `targetHumidityPct`, `degreeHours`, `stickyCount`, `beneficialReleases`, `fault`), `extendedSystems.transplants.batches` | returns `fields[]` with `coveredAcres` (`protectedCoverAcres`), `diseaseFactor` (`greenhouseSettlementDiseaseFactor`), `nextTool`, plus `alerts` ids and full `transplantAlerts` | none | `src/farmbench/tools/registry/greenhouse.ts#greenhouseToolEntries`; `src/farmbench/engine/greenhouse-climate.ts#greenhouseSettlementDiseaseFactor` | source-verified |
| `get_protected_structure_status` | `crop-animal-expansion.ts#cropAnimalExpansionToolEntries`, order 145, phase `*` | phase `*`; no prerequisite | `crop-animal-expansion.ts` invoke | none | none | reads `extendedSystems.protectedStructures`, `state.structures` (asset condition/resale), field | `structures[]` with `conditionPct`, `resaleValueCents`, `protectedYieldFactor`, `frostBufferC`, `seasonExtensionDays`; `profiles` | none | `src/farmbench/engine/protected-cultivation.ts#protectedYieldFactor`, `#frostBufferC`, `#protectedSeasonExtensionDays` | source-verified |
| `get_postharvest_status` | `crop-animal-expansion.ts#cropAnimalExpansionToolEntries`, order 143, phase `*` | phase `*`; no prerequisite | `crop-animal-expansion.ts` invoke | none | none | reads `extendedSystems.postharvest.lines` / `processedKg`, `state.inventory` graded lots | `lines`, `processedKg`, `profiles`, `capacityRemainingKgByLine`, `gradedLots` with age, shelf life, `spoiled`, `enablingTool` | none | `src/farmbench/engine/postharvest.ts#POSTHARVEST_LINES`, `processHarvestLot` stamps | source-verified |
| `get_field_status` | `observability.ts#observabilityToolEntries` (order 1.5) | phase `*` | observability handler | none | none | field record + `observe.ts` field view | field `greenhouse` block: `humidityPct`, `mode`, `setpointC`, `targetHumidityPct`, `degreeHours`, `stickyCount`, `beneficialReleases`, `diseaseFactor` (bare curve), `enablingTool` | none | `src/farmbench/engine/observe.ts:6117-6142` | source-verified |
| `get_observation` | `observe.ts#observeToolEntries` (order 0) | phase `*` | `buildObservation` | none | none | same persisted seams | top-level `protected` view (structure rows, covered field ids, enabling tool), `postharvest` view (line capacity, graded lots), `transplants` view (batch count, ready batches, per-batch alerts), plus `greenhouseAlerts` and `postharvestAlerts` in `alerts` | none | `src/farmbench/engine/observe-views.ts:8585-8780`; `src/farmbench/engine/observe.ts:6545-6547` | source-verified |

## Observations

- Covered acres are exposed through both `get_protected_structure_status` (`PROTECTED_STRUCTURES[kind].coveredAcres`) and `manage_greenhouse status` (`protectedCoverAcres`).
- `diseaseFactor` is exposed in two forms: the field observation uses `greenhouseDiseaseFactor` (stored humidity only), while `manage_greenhouse status` and harvest settlement use `greenhouseSettlementDiseaseFactor` (weather-blended + heat degree-hours). This is recorded as GRH-09 (Low).
- `transplantAlerts` are published both on `manage_greenhouse status` and inside the observation's `transplants.alerts`; the resolved GRH-05 half is present.
- `manage_greenhouse action=enable` on an unprotected field returns bare `PREREQUISITE` with no `enablingTool: build_protected_structure`; `manage_greenhouse action=scout` inside the 3-day cooldown returns bare `PREREQUISITE` (GRH-08).

## Evidence class

`source-verified` only. No runtime probe was run.
