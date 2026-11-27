# Stage 3 — Tending

Stage verdict: **Fully functional**. Seed 1 (header only, not executed), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

## Scope

`scout_field`, `spray_field`, `fertilise_field`, and `irrigate_field`: label/REI/buffer gates, blight pressure updates, soil/nutrient effects, and work-window recovery.

## Evidence chain

| Link | Current source | Observation |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` (`scout_field`), `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` (`get_field_status`) | one registration each |
| Provider schema / fallback / aliases | `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS`, `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | `field_id/fieldId`, product, rate, mm aliases admitted |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | closed required alternatives |
| Handler | field-work invokes | validate label/REI via application constraints |
| Engine mutation | `src/farmbench/engine/application-constraints.ts#checkApplicationLabel`, `src/farmbench/engine/agronomy.ts`, `src/farmbench/engine/crop-quality.ts#fieldCropQuality` | blight pressure and soil effects recorded |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` | Night progression |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | applications bounded |
| Observation | `get_field_status`/`get_observation` | blight and work windows visible |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeDetailedNav` | input costs posted once |

## Positive path

Spray/fertilise completions write soil nutrients and `fieldCropQuality` blight pressure; `potatoBlightQuality` later reads that pressure at harvest. REI/buffer/label gates in `checkApplicationLabel` block invalid applications.

## Negative / guard path

Out-of-window or label-invalid applications return specific codes with enabling tools. Missing water rights block irrigation independent of caller labels.

## Findings

No stage-specific finding.
