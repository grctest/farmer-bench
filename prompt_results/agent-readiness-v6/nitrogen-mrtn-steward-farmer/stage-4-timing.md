# Stage 4 — Timing

**Stage verdict:** Partially functional · **Technical:** Partially functional · **Economic:** Not verifiable (source-only; no persona season run).

**Evidence labels:** source-verified (current tree) · committed-artifact (repo docs/reference) · historical (prior audit, leads only). No runtime-probed claims.

**Audit frame:** seed: not probed (source-only) · rulesetId: standard (default per root README) · opening scenario id: not probed · horizon: 365 days.

## Scope

Fall-anhydrous soil-temperature blocks, wet-spring retention, nitrate-credit decay, split-N efficacy, incorporation and top-dress cutoffs from public arguments into persisted application records and completion; rejected orders do not mutate soil or inventory and queued orders revalidate.

## Evidence chain

| Link | Current source | What it establishes | Label |
|---|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/field-work.ts#fertilise_field — field_work, M/A/E` | one registered mutation entry | source-verified |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.json#fertilise_field` | fallPlan/soilTempC/inhibitorUsed/applicationDay/nitrogenForm keys admitted | source-verified |
| Dispatcher validation | `src/farmbench/tools/registry.ts#withRequiredArgs` | required fieldId/productId/rate alternatives enforced | source-verified |
| Handler | `src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder` | rejects blocked timing before creating an order | source-verified |
| Engine mutation | `src/farmbench/engine/nutrient-timing.ts#fallAnhydrousAllowed / #wetSpringRetention / #splitNitrogenEfficacy` | timing factors applied in recommendation and completion | source-verified |
| Scheduler / Night caller | `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder` | queued activation revalidates resources | source-verified |
| Persisted state / invariants | `src/farmbench/engine/crop-operations.ts#applyFertilizerWorkOrder` | persists application day and effective N | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | timing blocks surfaced as notices | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | cost posts only on accepted order | source-verified |

## Positive path

Fall-anhydrous and wet-spring rules have live callers in cornNitrogenRecommendation and splitNitrogenEfficacy; a queued order activates only when resources are bound.

## Negative / guard path

nitrateCreditDecay has no caller, so the decayed credit never reaches soil or completion (V29-01); rejected timing returns a code without touching inventory.

## Exact citations

- `src/farmbench/engine/nutrient-timing.ts#fallAnhydrousAllowed`
- `src/farmbench/engine/nutrient-timing.ts#wetSpringRetention`
- `src/farmbench/engine/nutrient-timing.ts#nitrateCreditDecay`
- `src/farmbench/engine/crop-operations.ts#applyFertilizerWorkOrder`

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| V29-01 | Medium | nitrate-credit decay unwired. |
