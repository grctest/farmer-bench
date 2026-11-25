# Stage 2 — Establishment

Stage verdict: **Fully functional**. Seed 1 (header only, not executed), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

## Scope

`order_input` and `plant_field` for an eligible forage crop: catalog access, seed units, field work activation, stand establishment, and the actual `FORAGE_CROPS` set.

## Evidence chain

| Link | Current source | Observation |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/inputs.ts#inputsToolEntries`, `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` | one registration each |
| Provider schema / fallback / aliases | `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS`, `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | `field_id/fieldId`, seed units admitted |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | closed required alternatives |
| Handler | field-work/input invokes | validate catalog and work-order activation |
| Engine mutation | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`, `src/farmbench/engine/forage.ts#FORAGE_CROPS` | plant completion creates a stand; only `alfalfa` is a forage crop id |
| Scheduler / Night caller | `src/farmbench/engine/scheduler/index.ts#runScheduler` | work orders bind or queue |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | stand state valid |
| Observation | `get_field_status`, `manage_forage status` | stand and eligible id visible |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeDetailedNav` | seed cost posted once |

## Positive path

`order_input` schedules seed delivery; `plant_field` with `crop: 'alfalfa'` activates a work order that completes into a stand. `FORAGE_COMPATIBLE_STANDS` also allows cutting cover_mix/clover/vetch/cereal_rye stands, but only alfalfa is plantable as a forage crop.

## Negative / guard path

A non-forage crop id cannot be scheduled through `manage_forage action=schedule` (`UNKNOWN_PRODUCT` via `isForageCropId`). Missing cash, delivery, or machine/operator returns specific codes; proposed orders do not consume seed.

## Findings

Eligibility discovery limitation is tracked at [stage 1](stage-1-orientation.md) as F23-01.
