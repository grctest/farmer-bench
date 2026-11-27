# Stage 6 — Predation/pasture

Stage verdict: Fully supported by source — controls, permits, decay, disposal, pasture rest/residual, stocking mortality, and Night effects reach live herd state and observation.

## Scope

`manage_predation` register/install/risk/hygiene/dispose/status, guardian-dog or other controls, `manage_pasture`, `checkRotation`/`grazePaddock`, paddock rest/residual, stocking density, and `manage_forage` budget/status.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/predation.ts#predationToolEntries`; `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries`; livestock pasture handlers | source-verified |
| Provider schema / fallback / aliases | control id/permit aliases via `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeToolCore`; `src/farmbench/runner/tool-validation.ts#validateToolArgs` | source-verified |
| Handler | predator handlers call engine control install/hygiene/dispose; pasture handlers assign/cut/check rotation | source-verified |
| Engine mutation | `src/farmbench/engine/grazing.ts#checkRotation`, `#grazePaddock`, `#PADDOCK_REST_DAYS_REQUIRED`, `#RESIDUAL_MIN_CM`; `src/farmbench/engine/housing-grazing.ts#stockingDensityAuHa`, `#overstockingMortalityUplift`; `src/farmbench/engine/housing.ts#checkHousingCapacity`; `src/farmbench/engine/predation.ts#advancePredationNight` | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` calls `advancePredationNight` (line 558) | source-verified |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-livestock.ts#assertPredationState` | source-verified |
| Observation | `manage_predation status`, observation alerts for predation/pasture | source-verified |
| Ledger / NAV / scoring | control/hygiene/disposal costs post cash; mortality and condition feed herd NAV | source-verified |

## Positive path

Installing `guardian_dog` control on a registered working-dog herd reduces raids; `checkRotation` enforces rest days and residual limits before grazing; timed disposal avoids compounding fines; overstocking raises mortality in the live herd tick.

## Negative / guard path

Trap control requires `permit: true`; premature grazing returns a rest/residual rejection; stale disposal posts a compounding fine; housing over capacity is rejected at move-in.

## Source citations

- `src/farmbench/engine/predation.ts#advancePredationNight`
- `src/farmbench/engine/grazing.ts#checkRotation`, `#grazePaddock`
- `src/farmbench/engine/housing-grazing.ts#stockingDensityAuHa`, `#overstockingMortalityUplift`
- `src/farmbench/engine/housing.ts#checkHousingCapacity`

## Findings

No stage-specific finding.
