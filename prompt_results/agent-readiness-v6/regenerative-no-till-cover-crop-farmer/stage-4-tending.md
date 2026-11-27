# Stage 4 — Tending

Stage verdict: **Fully functional**. Seed 1 (header only, not executed), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

## Scope

`scout_field`, `spray_field`, `fertilise_field`, `irrigate_field`, and `get_amendment_status`: trace `amendmentUptakeFactor`, `amendmentWaterFactor`, slow N release, cover competition, and work-window/label gates. `graze_cover_crop` is out of scope and not required.

## Evidence chain

| Link | Current source | Observation |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`, `src/farmbench/tools/registry/soil-amendments.ts#soilAmendmentToolEntries` | one registration each |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | `fieldId`, rate/aliases admitted |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | closed required alternatives |
| Handler | field-work invokes | work orders bind or queue |
| Engine mutation | `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`, `#amendmentNitrogenCreditPerTick`, `src/farmbench/engine/intercropping.ts#intercropFactor`, `src/farmbench/engine/soil-amendments.ts#amendmentUptakeFactor`, `#amendmentWaterFactor` | nutrient ledger and factors |
| Scheduler / Night caller | `src/farmbench/engine/agronomy.ts#createAgronomySystem` consumes factors on work-order completion | confirmed live consumers at lines with `amendmentUptakeFactor`, `amendmentWaterFactor`, `intercropFactor` |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | amendment/cover bounds |
| Observation | `get_amendment_status` | factors and records visible |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeDetailedNav` | one nutrient ledger, no per-tick inflation |

## Positive path

`amendmentUptakeFactor`/`amendmentWaterFactor` and `intercropFactor` are read by `createAgronomySystem` at work-order completion, so paid amendments and cover competition change realized yield inputs. Slow N release is amortized via `amendmentNitrogenCreditPerTick`, preventing per-tick inflation.

## Negative / guard path

Work-window and label gates reject out-of-window or label-invalid applications with specific codes. `graze_cover_crop` is not a prerequisite for cover effects, so a no-livestock persona can complete the loop.

## Findings

No stage-specific finding.
