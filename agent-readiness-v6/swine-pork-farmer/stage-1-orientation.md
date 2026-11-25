# Stage 1 — Orientation

Stage verdict: Fully supported by source — `get_herd_status`, `get_processor_queue`, `manage_markets weight`, care-due observations, and processing notices are registered; runtime visibility was not probed.

## Scope

Verify actual `manage_markets` actions (`enable`, `calendar`, `bid`, `weight`) rather than a generic market command, plus processing-slot notices.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries` (`manage_markets` with `weight` case at line 63); `src/farmbench/tools/registry/foundation.ts#foundationToolEntries` (`get_herd_status`); `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth` (`get_processor_queue`) | source-verified |
| Provider schema / fallback / aliases | action aliases via `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`; closed schemas via `src/farmbench/tools/registry.ts#exportToolSchemas` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeToolCore`; `src/farmbench/runner/tool-validation.ts#validateToolArgs` | source-verified |
| Handler | `weight` case calls `weightClassAdvice(weightKg, species)`; read-only status handlers | source-verified |
| Engine mutation | none for reads | source-verified |
| Scheduler / Night caller | n/a for reads | source-verified |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock` | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` care-due alerts | source-verified |
| Ledger / NAV / scoring | herd value via `src/farmbench/engine/zone-observability.ts#livestockNavValueCents` | source-verified |

## Positive path

`manage_markets action=weight` returns weight-class advice; processor queue exposes `processorDeliverySlots`; care-due observations name enabling tools.

## Negative / guard path

Read-only tools bypass mutation locks; unknown market actions return a validation rejection.

## Source citations

- `src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries`
- `src/farmbench/engine/livestock-processing.ts#processorDeliverySlots`
- `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth`

## Findings

No stage-specific finding.
