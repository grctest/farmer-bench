# Stage 01 — Identity, registration and discovery — ditch

Gate classification: **Partially functional (Exposed/Reachable/Executed pass; Observable and Repeatable partial)**. Evidence labels: source-verified = read from current src; committed-artifact = dated repo artifact; runtime-probed = executed (none here); historical = prior report/doc. No runtime success is claimed.

## Evidence matrix

| Evidence claim (label) | Source symbol / path |
|---|---|
| source-verified: `ditch` is in `INFRASTRUCTURE_ASSET_KINDS` | `src/farmbench/engine/infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS:99-112` |
| source-verified: due day 90 | `src/farmbench/engine/infrastructure-assets.ts#infrastructureDueDay:202-229` |
| source-verified: engine registration cost quoted, not caller-set | `src/farmbench/engine/infrastructure-assets.ts#infrastructureRegistrationCostCents:238-246` |
| source-verified: unique id, bounded inventory 1..365 day, 0..100 condition, <=100 assets | `src/farmbench/engine/infrastructure-assets.ts#addInfrastructureAsset:249-288, #assertInfrastructureState:1100-1160` |
| source-verified: status tool is single, provider-visible, phase `*` | `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries:267-282; tools/registry.ts#providerVisibleTools:541` |
| source-verified: no opening asset of this kind; registration is the entry path | `src/farmbench/engine/scenario.ts#OPENING_INFRASTRUCTURE:130-136` |
| committed-artifact: design intent for the inventory | `lat.md/land-water.md#Drainage, #Farm utilities` |

## Full implementation trace

Public tool/action: `register_infrastructure_asset` / action `register_infrastructure`, domain `operations`, phase `M/A/E`; `get_infrastructure_status` / `get_infrastructure`, phase `*`.
Schema/registration: one registry entry each (tools/registry/infrastructure.ts:99,270); generated fallback schema from `input-schema-fallbacks.json#tools.register_infrastructure_asset`; `TOOL_REGISTRY` asserts unique names (tools/registry.ts:401-462) and `providerVisibleTools` excludes placeholders only (:541-543). No `placeholder` or shadow registration is present (source-verified).
Availability: `availableToolsForState` (registry.ts:519-538) filters by phase and active domain; these tools declare no `prerequisite`, so the opening `operations` domain admits them. Cash gate is in the handler (`cashCents < costCents` -> `INSUFFICIENT_CASH`, infrastructure.ts:119-125); dispatcher adds phase/domain/round/idempotency guards (runner/dispatcher.ts:805-875, 973-1201, 1385-1411).
Handler -> engine mutation: handler posts a `structures` debit / `cash` credit, recomputes `finance.cashCents` from the ledger, then calls `addInfrastructureAsset` with `dueDay = infrastructureDueDay(kind)` and `repairCostCents = 15%` of the registration basis (infrastructure.ts:126-170). Caller `conditionPct`/`dueDay`/`repairCostCents` are ignored and echoed in `ignoredArgs`, so a longer due day cannot be forged through the live tool (source-verified). The engine `addInfrastructureAsset` still accepts an optional `dueDay`; its only live callers pass the engine value.
Persisted state/invariants: `extendedSystems.infrastructure.assets` (module augmentation at infrastructure-assets.ts:15-23); `assertInfrastructureState` is wired into `assertStateInvariants` (state/invariants.ts:26,165), which `runTick` calls after every system (tick.ts:99-104).
Observation/ledger: status returns raw asset array; registration cash leaves NAV with no matching asset bucket (finding F-03).
Evidence class: all source-verified; no runtime probe.

## Entity-specific conclusion (ditch, due day 90)

NO live consumer of the ditch condition for drainage service. Tile drainage reads `state.fields[*].drainage.waterwayCondition` inside `effectiveDrainageCoefficientMmPerDay` (src/farmbench/engine/tile-drainage.ts), which is a separate field seam with no link to `extendedSystems.infrastructure.assets`. The only live consequences of a failed ditch are the generic work-order block (`infrastructureBlocksField`) and the generic pasture gate (`housing.ts#canAssignPasture`). `ditch_mowing` is an advisory chore (task-assignments.ts#TASK_KIND_SPECS) with no condition read.

All claims above are source-verified unless a row says otherwise. No dispatcher probe was run, so reachability and success-path outcomes are source-derived only.
