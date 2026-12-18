# Stage 1 — Identity, catalog and discovery (`lime_capable_spreader`)

**Stage verdict: Fully functional.** Evidence: source-verified + committed-artifact. No runtime probe.

One catalog row exists with the exact literals: id `lime_capable_spreader`, name `Lime-capable spreader`, kind `spreader`, tier `T1`, mount `tractor`, `required_power_hp 75`, `working_width_m 12.2`, sole capability `fertilize`, `purchase_price_cents 2400000`, `used_price_cents 1260000`, `lease_cents_per_month 54000`, `lead_time_days 7`, `crop_scope []`, fuel fields null. `starting_fleet` does not contain it; the opening 75 hp tractor can pull it.

## Evidence matrix

| Gate | Verdict | Primary source symbol | Evidence class | Note |
|---|---|---|---|---|
| Exposed | Pass | `catalog/equipment.ts#parseEquipmentCatalog`, `#EQUIPMENT_OPERATIONS`; `tools/registry.ts#TOOL_REGISTRY`, `#TOOL_BY_NAME` | source-verified | One entry; duplicate id throws `Duplicate machine ID`; duplicate tool name throws at module load; `fertilize` is a published operation. |
| Reachable | Pass | `tools/registry/machinery.ts#machineryToolEntries` (status 43); `#availableToolsForState` | source-verified | `get_machinery_status` phase `'*'` publishes `equipmentCatalog` with leadTimeDays and all three prices before any purchase. |
| Executed | Pass | `tools/registry.ts#invokeTool`; `runner/dispatcher.ts#invokeToolCore` | source-verified | `buy_machine`/`lease_machine` resolve the id against `context.catalog.equipment.machines`. |
| Effective | Pass | `catalog/data/equipment.json` lime row | committed-artifact | Literals match the prompt exactly; residual = used price, lease = monthly figure. |
| Observable/recoverable | Pass | `get_machinery_status` description and `equipmentCatalog` projection (lines 673–690) | source-verified | lead time, prices, width, power requirement, capabilities disclosed pre-purchase. |
| Settled/durable | Pass | `catalog/equipment.ts#assertOperationCoverage` (283–304) | source-verified | Every operation including `fertilize` has a direct or implement chain; catalog load validates at startup. |
| Repeatable/economical | Pass (technical) | `assertNoOrphanImplements` (262–280) | source-verified | 75 hp opening tractor satisfies the requirement; economic viability not claimed. |

## Complete trace

- **Public tool/action + exact schema.** `get_machinery_status` (domain `machinery`, action `status`, phase `'*'`); `buy_machine`/`lease_machine` (domain `machinery`, actions `buy`/`lease`, phase `M/A/E`). Schemas are generated from `tools/input-schema-fallbacks.ts` plus handler keys; `buy_machine` fallback admits `options`, `optionIds`/`option_ids`, `recommendationId`, `used` (`DEALER_HANDLER_ARG_KEYS` 1365–1375), with `recommendation_id` normalized to `recommendationId` (`registry-types.ts#TOOL_ARG_ALIASES` 313).
- **Registration and availability.** `machineryToolEntries` contributes status at order 43, buy at 44, lease at 68; `TOOL_REGISTRY` sorts and wraps; `TOOL_BY_NAME` rejects duplicates; `providerVisibleTools()` filters placeholders; `availableToolsForState(state, phase)` filters by phase/`available`/`prerequisite`. No placeholder or shadow registration for these names.
- **Handler.** `get_machinery_status.invoke` maps the catalog into `equipmentCatalog` rows; `buy_machine.invoke` finds the catalog machine by `equipmentId`; `lease_machine.invoke` likewise.
- **Engine mutation.** None for status; buy/lease mutate machinery + ledger (traced in Stage 2).
- **Scheduler/Night caller.** `applyDeliveryNotices` in `engine/machinery-system.ts` emits a once-keyed `MACHINE_DELIVERED` notice when `machineAvailableOrdinal` equals today, while `machineDelivered` gates binding.
- **Persisted state and invariants.** Catalog is immutable committed data; machine records carry `equipmentId`, `leadTimeDays`, `availableYearIndex`/`availableDay`. `assertStateInvariants` runs on post-invoke dispatcher state.
- **Observation/alert.** `equipmentCatalog` rows are read-only projections; `get_machinery_status` also reports each owned machine's `delivered`, `availableDay` and `installedOptions`.
- **Ledger/NAV settlement.** Catalog prices feed the buy/lease postings and the residual/auction basis; see Stages 2 and 11.
- **Exact source symbols.** `src/farmbench/catalog/data/equipment.json:636-661`; `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS`, `#parseEquipmentCatalog`, `#assertNoOrphanImplements`, `#assertOperationCoverage`; `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` (636–690); `src/farmbench/tools/registry.ts#TOOL_REGISTRY`/`#TOOL_BY_NAME`/`#providerVisibleTools`/`#availableToolsForState`/`#exportToolSchemas`; `src/farmbench/engine/machinery.ts#machineDelivered`/`#applyDeliveryNotices` caller.
- **Evidence class.** source-verified (registry/loader math) + committed-artifact (catalog literals). No runtime probe.

## Findings / resolved

- No open finding in this stage.
- Resolved from prior audit: COMMON-06 (`recommendationId` admitted with snake_case alias) — see `findings-and-fixes.md` "Resolved since prior audit".

Back to the [pack index](README.md).
