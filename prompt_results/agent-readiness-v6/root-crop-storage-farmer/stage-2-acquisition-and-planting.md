# Stage 2 — Acquisition and planting

Stage verdict: **Fully functional**. Seed 1 (header only, not executed), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

## Scope

`order_input` and `plant_field` with `seed-potato`/`seed-sugar_beet`: catalog IDs, seed units, rotation spacing, soil preparation, work-order activation, and field eligibility.

## Evidence chain

| Link | Current source | Observation |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/inputs.ts#inputsToolEntries`, `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` | one registration each |
| Provider schema / fallback / aliases | `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS`, `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | `field_id/fieldId`, crop, seed units admitted |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | closed required alternatives |
| Handler | field-work/input invokes | validate catalog ids and activation |
| Engine mutation | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`, `src/farmbench/engine/field-history.ts#rotationAcceptance` | plant completion creates a stand with history |
| Scheduler / Night caller | `src/farmbench/engine/scheduler/index.ts#runScheduler` | work orders bind or queue |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | stand/rotation state valid |
| Observation | `get_field_status` | stand and rotation visible |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeDetailedNav` | seed cost posted once |

## Positive path

`order_input` schedules seed delivery; `plant_field` activates a work order that completes into a potato/sugar_beet stand with rotation spacing checked. `seed-potato` and `seed-sugar_beet` are catalog inputs, not invented ids.

## Negative / guard path

Unknown seed id, rotation conflict, or unbound work order returns specific codes without consuming seed. Proposed orders that never run do not charge.

## Findings

No stage-specific finding.
