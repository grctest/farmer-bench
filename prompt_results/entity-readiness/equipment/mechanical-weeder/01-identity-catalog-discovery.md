# Stage 1 — Identity, catalog and discovery (`mechanical_weeder`)

**Stage verdict: Fully functional.** **Evidence class: source-verified / committed-artifact.** No runtime probe was performed.

**Run frame recorded for this audit (not executed):** fixed seed `'MW-AUDIT-7'`, ruleset `standard`, opening scenario = default 365-day full-season opening, horizon 365 days / 4 phases / 1,460 ticks. Runtime behavior is **not re-probed**; every claim below is derived from current source or the checked-in catalog.

## Evidence matrix

| Gate | Status | Evidence (file / symbol / literal) | Class |
|---|---|---|---|
| Exactly one catalog entry | Pass | `src/farmbench/catalog/data/equipment.json` line 663 `id: "mechanical_weeder"` (single occurrence in `src/`); `row_hoe` is a distinct entry (line 690) | committed-artifact |
| Display name / class / tier / mount | Pass | `name: "Mechanical weeder"`, `kind: "weeder"`, `tier: "T1"`, `mount: "tractor"` (lines 664–667) | committed-artifact |
| 75 hp / 6.1 m / 0-day lead | Pass | `required_power_hp: 75`, `working_width_m: 6.1`, `lead_time_days: 0` (lines 669, 670, 686) | committed-artifact |
| Sole operation `weed` | Pass | `capabilities: ["weed"]` (line 680); `EQUIPMENT_OPERATIONS` includes `'weed'` at `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` line 13 | source-verified |
| Price triplet | Pass | `purchase_price_cents: 900000`, `used_price_cents: 472500`, `lease_cents_per_month: 20250` (lines 677–679); consumed as new/used price by `buy_machine` and as monthly lease by `lease_machine` | source-verified |
| No duplicate ID / orphan | Pass | `parseEquipmentCatalog` throws on duplicate machine ID (`equipment.ts#parseEquipmentCatalog` lines 197–203); `assertNoOrphanImplements` requires a ≥75 hp tractor (lines 262–279); `assertOperationCoverage` requires a `weed` chain (lines 283–301) | source-verified |
| Provider-visible, no shadow | Pass | `machineryToolEntries` is spread once into `TOOL_REGISTRY` (`tools/registry.ts` line 189); duplicate names throw at construction (`registry.ts` lines 908–917); no `placeholder: true` in the machinery registry file | source-verified |

## Complete trace

- **Public tool/action + exact schema.** Discovery is via the catalog and `machineryToolEntries#buy_machine` / `#lease_machine` (phase `M/A/E`, domain `machinery`). `buy_machine` has a generated provider schema whose handler keys are registered in `src/farmbench/tools/input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS` (`equipmentId`, `used`, `options`, `optionIds`, `option_ids`, `recommendationId`); `lease_machine` likewise. There is no standalone "inspect catalog" tool for the weeder; the catalog row is provider-visible through the machine acquisition tools and `get_observation`.
- **Registration/availability predicate.** One entry in `TOOL_REGISTRY`; `availableToolsForState` (`tools/registry.ts#availableToolsForState`) applies phase and domain gates but no machinery-domain prerequisite, so the weeder acquisition tools are available from the opening state. `providerVisibleTools()` hides only `placeholder: true` entries (`registry.ts` lines 959–968).
- **Handler.** `machineryToolEntries#buy_machine.invoke` resolves `equipmentId` against `context.catalog.equipment.machines` lines 840–852 and reads the catalog's price/lead fields directly; `lease_machine.invoke` reads `lease_cents_per_month` at lines 1716–1723.
- **Engine mutation.** None at identity stage; catalog load is read-only. `parseEquipmentCatalog` validates the whole catalog once at load.
- **Scheduler/Night caller.** Not applicable at this stage; the exposed operation `weed` is consumed later by `WORK_ORDER_OPERATIONS` (`engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS` line 76).
- **Persisted state & invariants.** Catalog is immutable committed data; no farm-state mutation. `assertStateInvariants` runs post-invoke from `runner/dispatcher.ts` line 1620 and on every tick (`engine/tick.ts`).
- **Observation/alert.** `machineryToolEntries` exposes `get_machine_status` (order 43) reading persisted fleet rows; no separate weeder identity notice is required.
- **Ledger/NAV settlement.** None at this stage.
- **Exact source symbols.** `catalog/equipment.ts#EQUIPMENT_OPERATIONS`, `#parseEquipmentCatalog`, `#assertNoOrphanImplements`, `#assertOperationCoverage`; `catalog/data/equipment.json` (mechanical_weeder row); `tools/registry/machinery.ts#machineryToolEntries`; `tools/registry.ts#TOOL_REGISTRY`, `#TOOL_BY_NAME`, `#providerVisibleTools`.

## Findings for this stage

None. The identity, literals, operation wiring and provider visibility are exact. See [findings-and-fixes.md](findings-and-fixes.md) for the two open cross-stage findings (used-unit NAV and weeder calibration).

Back to [index](README.md).
