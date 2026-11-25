# Stage 3 — Planting execution

**Stage verdict:** Partially functional · **Technical:** Partially functional · **Economic:** Not verifiable (source-only; no persona season run).

**Evidence labels:** source-verified (current tree) · committed-artifact (repo docs/reference) · historical (prior audit, leads only). No runtime-probed claims.

**Audit frame:** seed: not probed (source-only) · rulesetId: standard (default per root README) · opening scenario id: not probed · horizon: 365 days.

## Scope

plant_field (*) with real seed units, machine and operator; proposed/queued/active states, activate_work_order, seed consumption, establishment factors, intended planting day and scheduler completion.

## Evidence chain

| Link | Current source | What it establishes | Label |
|---|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/field-work.ts#plant_field; src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries` | entries present with declared phases | source-verified |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.json#plant_field` | seedUnits/seedLotId/machineId/operatorId/intended day aliases admitted | source-verified |
| Dispatcher validation | `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` | plant_field required alternatives present | source-verified |
| Handler | `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` | validates seed/SKU/frost/final-date and binds or queues | source-verified |
| Engine mutation | `src/farmbench/engine/input-market.ts#requireSeedInventoryForPlantOrder` | real seed inventory gating | source-verified |
| Scheduler / Night caller | `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder` | activation binds qualified resources; creates work order | source-verified |
| Persisted state / invariants | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | completion writes stand and intendedPlantingDay | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | proposed orders surface activate_work_order enabling tool | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | seed/input cost posted once on consumption | source-verified |

## Positive path

A bound plant order consumes the exact qualified seed lot once and completes into a stand with intendedPlantingDay; a queued order stays executable via activate_work_order.

## Negative / guard path

INSUFFICIENT_INVENTORY prevents a booked order from paying for absent seed; rejected frost/SKU gates return specific codes without mutating seed inventory.

## Exact citations

- `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`
- `src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder`
- `src/farmbench/engine/input-market.ts#requireSeedInventoryForPlantOrder`
- `src/farmbench/engine/phenology.ts#createCropStand`

## Stage findings

No stage-specific defect confirmed in the current tree; see `findings-and-fixes.md` for cross-stage items.
