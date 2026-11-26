# Stage 04 — Field blocking and work gating — generator

Gate classification: **Partially functional (generic blocking live; entity-specific code absent except pump irrigation)**. Evidence labels: source-verified = read from current src; committed-artifact = dated repo artifact; runtime-probed = executed (none here); historical = prior report/doc. No runtime success is claimed.

## Evidence matrix

| Evidence claim (label) | Source symbol / path |
|---|---|
| source-verified: `infrastructureBlocksField` blocks any failed asset with matching or absent fieldId | `src/farmbench/engine/infrastructure-assets.ts#infrastructureBlocksField:645-654` |
| source-verified: `failedInfrastructureKinds` returns failed kinds for a field | `src/farmbench/engine/infrastructure-assets.ts#failedInfrastructureKinds:632-643` |
| source-verified: four live scheduler gate sites | `src/farmbench/engine/scheduler/index.ts:828,1062,1422,1480` |
| source-verified: pasture gate returns `PASTURE_ASSET_FAILED` with enabling tool | `src/farmbench/engine/housing.ts#canAssignPasture:431-438` |
| source-verified: irrigation gate names only well/pump | `src/farmbench/tools/registry/field-work.ts#irrigate_field:172-179` |
| source-verified: scheduler pause reason is hardcoded to weather, not the failed asset | `src/farmbench/engine/scheduler/index.ts:830-836` |

## Full implementation trace

Public tool/action: work-order creation/activation tools and `lease_pasture`/`assign` pasture paths; no dedicated block tool.
Registration/availability: gates are engine predicates, available in every phase through the scheduler and the relevant tool handlers.
Executed/effective: scheduler pauses proposed/active orders or skips activation when `infrastructureBlocksField(state, order.fieldId)` is true (scheduler/index.ts:824-839,1058-1064,1419-1429,1478-1482). `housing.ts#canAssignPasture` refuses any failed infrastructure kind on the field with code `PASTURE_ASSET_FAILED` and `enablingTool: repair_infrastructure`. `field-work.ts#irrigate_field` refuses only `well`/`pump` failures with `IRRIGATION_ASSET_FAILED`. For `generator` the generic gates still apply, so a failed asset with a matching or absent `fieldId` does stop field work (source-verified), but the scheduler pause reason is `weather`/`field not trafficable` and carries no asset id or repair hint (finding F-04/F-06).
Recovery: the block clears when the asset's `failed` flag is cleared by `repairInfrastructureAsset` (infrastructure-assets.ts:510-561) or `clearLinkedStorageFailure` (:483-508); no separate unfreeze call is needed.
Persisted state/invariants: no new state; work orders are paused via `pauseWorkOrder` and survive the tick.
Evidence class: source-verified; no runtime probe.

## Entity-specific conclusion (generator, due day 100)

NO live consumer of this infrastructure asset. `power-system.ts#generatorUsable` reads `extendedSystems.power` plus the `generator_auto_transfer` AUTOMATION asset (power-system.ts:83-99); `powerAvailable` (:125) reads the same power seam; `refuel_generator` (tools/registry/infrastructure.ts:536) mutates `extendedSystems.power.generatorFuelL`, not the infrastructure `generator` asset. `lowGeneratorReserveAlert` (power-system.ts:523) has NO live caller. The only live consequence of a failed infrastructure generator is the generic work-order/pasture block.

All claims above are source-verified unless a row says otherwise. No dispatcher probe was run, so reachability and success-path outcomes are source-derived only.
