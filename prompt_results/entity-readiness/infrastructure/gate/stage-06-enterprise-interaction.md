# Stage 6 — Interaction with the enterprise it serves

**Result: Partially functional** (live gate consequences are theft exposure and pasture access; the persisted general field derate has no reader, F-02).

## Evidence matrix

| Candidate consumer | Applies to gate? | Source | Evidence |
| --- | --- | --- | --- |
| `structureProvidesService` | No — structure condition only | `src/farmbench/engine/infrastructure-assets.ts:1150-1154` | source-verified |
| `failedStorageSpoilageFactor` | No — bin/silo/flower_cooler only | `src/farmbench/engine/infrastructure-assets.ts:1172-1200` | source-verified |
| `barnCapacityLossHead` | No — barn/machine_shed only | `src/farmbench/engine/infrastructure-assets.ts:1141-1147` | source-verified |
| `theftExposureFactor` | **Yes** — `THEFT_UPLIFT_BY_ASSET.gate = 0.2` → `theftDeterrenceFactor` → `theftNight` | `src/farmbench/engine/farm-security.ts:76-95`, `:501`; `finance/transfers-night.ts:179` | source-verified |
| `validatePastureAssignment` | **Yes** — failed gate blocks pasture assignment | `src/farmbench/engine/housing.ts:515-522` | source-verified |
| `fieldInfrastructureServiceFactor` | Persisted to `field.infrastructureServiceFactor`, **no reader** | `src/farmbench/engine/infrastructure-service.ts:227-288` | source-verified |
| `drainageAssetServiceFactor` | Not for gate — drainage kinds only | `src/farmbench/engine/infrastructure-service.ts:180-185`, `:212-225` | source-verified |

## Trace

Live gate service reads:

1. **Theft.** `theftExposureFactor` multiplies `infrastructureKindFactor(state,'gate')` (floor 0.7) by `1 + 0.2*(1-service)`, capped 2x, into `theftDeterrenceFactor` and the Night theft loss. Repair restores it.
2. **Pasture.** A failed gate blocks pasture assignment (stage 4).

**Gap (F-02):** `applyInfrastructureServiceDerates` writes `field.infrastructureServiceFactor`, but a full-source search finds no consumer outside `infrastructure-service.ts`; the only read field factor is `field.drainage.assetServiceFactor` (`tile-drainage.ts:194`), populated only from drainage kinds. `gate` is not a drainage kind, so its condition has no agronomic effect - the general derate is dead persisted state.
