# Stage 6 — Interaction with the enterprise it serves

**Result: Partially functional** (the live fence consequences are theft exposure and pasture access; the persisted general field derate has no reader, F-02).

## Evidence matrix

| Candidate consumer | Applies to fence? | Source | Evidence |
| --- | --- | --- | --- |
| `structureProvidesService` | No — reads `state.structures` condition (barn/shed), not infrastructure assets | `src/farmbench/engine/infrastructure-assets.ts:1150-1154` | source-verified |
| `failedStorageSpoilageFactor` | No — only `grain_bin`/`silo`/`flower_cooler` or cold-store structures | `src/farmbench/engine/infrastructure-assets.ts:1172-1200` | source-verified |
| `barnCapacityLossHead` | No — only `barn`/`machine_shed` structures | `src/farmbench/engine/infrastructure-assets.ts:1141-1147` | source-verified |
| `theftExposureFactor` | **Yes** — `THEFT_UPLIFT_BY_ASSET.fence = 0.35`, multiplied into `theftDeterrenceFactor`, used by `theftNight` | `src/farmbench/engine/farm-security.ts:76-95`, `:501`; `src/farmbench/engine/finance/transfers-night.ts:179` | source-verified |
| `validatePastureAssignment` | **Yes** — failed fence blocks pasture assignment | `src/farmbench/engine/housing.ts:515-522` | source-verified |
| `fieldInfrastructureServiceFactor` | Persisted to `field.infrastructureServiceFactor` but **no reader** anywhere in `src/` | `src/farmbench/engine/infrastructure-service.ts:227-288` | source-verified |
| `drainageAssetServiceFactor` | Not for fence — only `DRAINAGE_ASSET_KINDS` | `src/farmbench/engine/infrastructure-service.ts:180-185`, `:212-225` | source-verified |

## Trace

For a fence the live service reads are:

1. **Theft.** `theftExposureFactor` (`farm-security.ts:86`) multiplies the condition-derived `infrastructureKindFactor(state,'fence')` (floor 0.6) by `1 + 0.35*(1-service)`, capped at 2x, and `theftDeterrenceFactor` feeds the Night theft loss (`transfers-night.ts:179`). A failed fence therefore raises realized loss, and repair restores it.
2. **Pasture.** A failed fence blocks pasture assignment (stage 4).

**Gap (F-02):** `applyInfrastructureServiceDerates` writes `field.infrastructureServiceFactor` on every infrastructure mutation (`infrastructure-service.ts:259-288`), and the prompt's implementation notes claim this makes service "no longer depend only on tile drainage". A full-source search (`grep infrastructureServiceFactor`) finds no consumer outside `infrastructure-service.ts`. The only field-level service factor actually read is `field.drainage.assetServiceFactor` in `tile-drainage.ts:194`, which is populated only from `DRAINAGE_ASSET_KINDS`. Because `fence` is not a drainage kind, its condition has **no agronomic effect**; the general derate is dead persisted state. This is the "helper/state field with no live caller is not an implemented loop" case.
