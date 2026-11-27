# Stage 6 — Label gates

## Stage verdict

Partially functional. Label authority is centralized and applied on live spray/activation/harvest paths with non-destructive rejection; no runtime replay of the full window matrix was executed (source-verified; runtime not re-probed).

## Scope

Trace `spray_field`, `activate_work_order` and harvest/re-entry paths; verify crop/stage windows, annual rate, buffer, wind, rainfast, PHI, REI, supervisor override consequences and non-destructive recovery.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `spray_field` (`fieldWorkToolEntries`), `activate_work_order` (`scheduler.ts`), harvest (`fieldWorkToolEntries`). | source-verified |
| Provider schema / fallback / aliases | `bufferM`/`buffer_m`, `stopRule`, `readBack`, `expiredStockOverride` present in `input-schema-fallbacks.ts` and tool description (`field-work.ts:124`). | source-verified |
| Dispatcher validation | `validateToolArgs` rejects unsupported `dry_run`; `invokeTool` returns typed codes. | source-verified |
| Handler | `src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks`; `createSprayWorkOrder`; activation handler. | source-verified |
| Engine mutation | `src/farmbench/engine/application-constraints.ts#checkApplicationLabel`, `#reiOverrideConsequence`; product/crop window tables in `application-constraints.ts`. | source-verified |
| Scheduler / Night caller | Work-order activation and harvest completion call the same label authority. | source-verified |
| Persisted state / invariants | Spray tickets and residue notices; `assertStateInvariants`. | source-verified |
| Observation | `buildObservation` and label notices. | source-verified |
| Ledger / NAV / scoring | Supervisor override injury consequence posts through `postLedgerEntry`. | source-verified |

## Positive path

A compliant spray passes `checkApplicationLabel` with `bufferM` and `stopRule`, activation binds an applicator, and residues survive settlement into harvest PHI checks.

## Negative / guard path

REI violation with supervisor override produces a worker-injury consequence; wind/rain/buffer/annual-rate breach returns a specific rejection without mutating state; the agent re-sprays with corrected inputs. Earlier `bufferM` schema rejection is fixed in current source.

## Citations

`src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks`; `src/farmbench/engine/application-constraints.ts#checkApplicationLabel`, `#reiOverrideConsequence`; `src/farmbench/tools/registry/field-work.ts:124`.

## Stage findings

No new stage-specific defect confirmed (source-verified).
