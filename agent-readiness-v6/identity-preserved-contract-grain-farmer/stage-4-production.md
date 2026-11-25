# Stage 4 — Production

**Stage verdict:** Partially functional · **Technical:** Partially functional · **Economic:** Not verifiable (source-only; no persona season run).

**Evidence labels:** source-verified (current tree) · committed-artifact (repo docs/reference) · historical (prior audit, leads only). No runtime-probed claims.

**Audit frame:** seed: not probed (source-only) · rulesetId: standard (default per root README) · opening scenario id: not probed · horizon: 365 days.

## Scope

plant_field (*) with contractId and real seedLotId, fertilise_field (M/A/E) staged N, get_malting_n_guidance (*), spray_field/manage_sprayer (M/A/E) hygiene where applicable.

## Evidence chain

| Link | Current source | What it establishes | Label |
|---|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries + src/farmbench/tools/registry/sprayer-hygiene.ts#sprayerHygieneToolEntries` | plant/fertilise/spray and hygiene tools registered with phases | source-verified |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.json#plant_field` | contractId, seedLotId, savedTraitSeed and machine/operator aliases admitted | source-verified |
| Dispatcher validation | `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` | plant_field/spray_field/fertilise_field required alternatives present | source-verified |
| Handler | `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` | rejects unapproved SKU for a signed programme; binds/queues with capacity | source-verified |
| Engine mutation | `src/farmbench/engine/crop-nutrients.ts#barleyProteinPctFromNitrogen; src/farmbench/engine/crop-operations.ts#applySprayWorkOrder` | protein response and spray/nutrient effects persisted | source-verified |
| Scheduler / Night caller | `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder` | saved trait seed fine/licence gate at activation | source-verified |
| Persisted state / invariants | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | plant work order completion writes stand and intended day | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | work-order alerts and paused-order recovery surfaced | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | seed/input costs post at ordering and completion charges where applicable | source-verified |

## Positive path

A conforming plant order with a contractId and approved, licensed seedLotId binds a machine/operator and completes into a cropStand carrying seedLotId, variety and intended planting day; get_malting_n_guidance reports the protein band.

## Negative / guard path

createPlantingWorkOrder returns UNKNOWN_PRODUCT for an unapproved SKU; activateOperationWorkOrder returns PLANTING_BLOCKED/LICENSE_REQUIRED with a 50,000c fine for saved trait seed; queued orders surface activate_work_order rather than silently paying for an unexecutable order.

## Exact citations

- `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`
- `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder`
- `src/farmbench/engine/specialty-contracts.ts#seedSkuGateMet`
- `src/farmbench/engine/specialty-contracts.ts#programmeIdForContract`
- `src/farmbench/tools/registry/observability.ts#get_malting_n_guidance`

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| V25-02 | High | attested refuge can be persisted before this stage. |
| V25-05 | Medium | free relicense defeats the licence gate. |
