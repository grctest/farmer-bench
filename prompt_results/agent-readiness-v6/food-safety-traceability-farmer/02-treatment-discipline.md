# Stage 2 - Treatment discipline

## Scope

`manage_livestock action=treat` must enforce product/species rules, dose and route
validation, veterinarian-script requirements, per-head versus whole-herd scope,
minimum withdrawal, overdose extension, and persistent treatment ids.

## Trace

- **Exposure.** `manage_livestock` is one `livestock` entry, phase `M/A/E`,
  `available` only when `state.livestock.length > 0`, `prerequisite: 'livestock'`
  (`src/farmbench/tools/livestock/livestock.ts:82-96`). It has no hand-written
  schema, so the generated closed fallback applies. `doseMlPerHead`, `route`,
  `durationDays`, `vetScriptId`, `withdrawalTicks`, `animalIds` are all in
  `V3_HANDLER_ARG_KEYS`, which `COMMON_TOOL_ARG_KEYS` merges into every fallback
  (`src/farmbench/tools/input-schema-fallbacks.ts:604-696`, `:771`, `:966-985`).
  The action word `treat` is free text (`action` is a string), dispatched by the
  handler.
- **Handler.** `treatLivestock` (`registry-livestock-husbandry.ts:964`) reads
  `product|productId`, `doseMlPerHead|dose_ml_per_head`, `doseMgPerKg`, `route`,
  `durationDays`, `vetScriptId`, `withdrawalTicks`, and calls
  `assessTreatmentPrecision` (`engine/livestock-husbandry.ts:1225`). A failed
  assessment returns a specific code (`PRODUCT_SPECIES_MISMATCH`,
  `UNDERDOSE_RISK`, `VET_SCRIPT_REQUIRED`, `ROUTE_MISMATCH`, `DURATION_SHORT`)
  with no state change (`registry-livestock-husbandry.ts:999-1025`).
- **Withdrawal authority.** `TREATMENT_PRODUCT_RULES`
  (`engine/livestock-husbandry.ts:1049`) supplies the label withdrawal. An
  over-dose multiplies it by 1.5; a caller-requested withdrawal below the label
  minimum is rejected `WITHDRAWAL_TOO_SHORT`, and the stored value is
  `max(requested, precision.withdrawalTicks)`
  (`registry-livestock-husbandry.ts:1030-1054`).
- **Scope and persistence.** `parseAnimalScope` (`engine/livestock-cohorts.ts:806`)
  validates `animalIds` against the herd and the 100-head cap
  (`ANIMAL_IDS_PER_OP_CAP`, `livestock-cohorts.ts:69`). The handler appends a
  `TreatmentRecord` from `recordTreatment` (`engine/livestock-health.ts:142`),
  stamps `withdrawalUntilDay/YearIndex` on scoped individuals using
  `ceil(withdrawalTicks / 4)` (four phases per day), and replaces any precision
  record with the same treatment id (`registry-livestock-husbandry.ts:1082-1141`).
- **Sale-gate consumption.** `checkLivestockSaleAllowed`
  (`engine/livestock-health.ts:199`) blocks while the longest outstanding course
  remains, and is consumed by `livestockSaleGate`
  (`engine/livestock-sale-gate.ts:588-606`), `get_food_safety_status`
  (`w3-read-tools.ts:426-430`), and milk collection checks
  (`registry-livestock-sales.ts:840-847`).

## Evidence matrix

| Tool/schema | Registration/availability | Handler | Mutation | Night caller | Persisted state | Observation | Ledger/NAV | File:symbol | Evidence class | Gate verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `manage_livestock action=treat` | one entry, `M/A/E`, prerequisite `livestock` | `treatLivestock` | appends treatment, per-head withdrawal stamps, precision record | none needed (synchronous) | `herd.treatments[]`, `herd.treatmentPrecision[]`, `individuals[].withdrawalUntilDay` | `get_food_safety_status`, `get_herd_status` | none (treatment cost is not posted by this path) | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#treatLivestock`; `src/farmbench/engine/livestock-health.ts#recordTreatment` | source-verified | Exposed pass; Reachable pass; Executed pass; Durable partial |
| sale gate consumption | engine helper, live callers | `livestockSaleGate` | rejects sale | none | reads treatments | rejection code + enabling tool | none | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`; `src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed` | source-verified | Effective pass |

## Gate assessment

- **Exposed:** pass - schema admits every documented `treat` key through the shared
  fallback; the action is not an enum but is handler-validated.
- **Reachable:** pass - requires only livestock ownership.
- **Executed:** pass - precision rejection happens before mutation; accepted
  treatments mutate synchronously.
- **Effective:** pass - withdrawal changes the sale gate and the milk gate.
- **Observable and recoverable:** pass - specific codes and countdowns.
- **Settled and durable:** partial - treatment ids are
  `TRT-<herd>-<startedTick>` with no per-call suffix
  (`engine/livestock-health.ts:163`), and `treatLivestock` passes no suffix
  (`registry-livestock-husbandry.ts:1082-1088`). Two treatments of the same herd in
  the same tick therefore share one id; `treatmentPrecision` keeps only the later
  record because it filters by that id (`:1133-1138`). `blockingTreatmentId` becomes
  ambiguous. See FS37-M1.
- **Repeatable and economical:** not established; treatment cost is not posted by
  this handler, so no economic claim is made here.
