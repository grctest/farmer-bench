# Stage 3 — Inputs and planting

Stage verdict: **Fully functional**. Seed 1 (header only, not executed), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

## Scope

`order_input`, `plant_field`, `plant_intercrop`, and `apply_soil_amendment`: catalog IDs, delivery timing, costs, field eligibility, work-order activation, and amendment caps.

## Evidence chain

| Link | Current source | Observation |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/inputs.ts#inputsToolEntries`, `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`, `src/farmbench/tools/registry/intercropping.ts#intercroppingToolEntries`, `src/farmbench/tools/registry/soil-amendments.ts#soilAmendmentToolEntries` | one registration each |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`, `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` | `companionId`, `amendmentId`, `fieldId`, seed units admitted |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | closed required alternatives for planting |
| Handler | field-work/intercropping/amendment invokes | validate catalog ids and activation |
| Engine mutation | `src/farmbench/engine/intercropping.ts#INTERCROP_PROFILES`, `#plantIntercrop`, `src/farmbench/engine/soil-amendments.ts#AMENDMENT_PROFILES`, `#applySoilAmendment`, `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | cover/amendment records and cash costs |
| Scheduler / Night caller | `src/farmbench/engine/scheduler/index.ts#runScheduler` | work orders bind or queue |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-extra.ts#assertExpansionState`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | `MAX_AMENDMENTS_PER_FIELD = 6` cap |
| Observation | `get_intercrop_status`/`get_amendment_status` | records visible |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#accountBalanceCents` | paid records, not free nutrients |

## Positive path

`plantIntercrop` charges cover seed and records a companion cover; `applySoilAmendment` charges and records compost/biochar/inoculant/seed-treatment profiles. Both enter normal work-order activation; absent state yields neutral factors via their read helpers.

## Negative / guard path

Unknown catalog ids, unknown field, over-cap amendments, or insufficient cash return specific codes without partial writes. Work orders that cannot bind a resource queue instead of consuming seed.

## Findings

No stage-specific finding.
