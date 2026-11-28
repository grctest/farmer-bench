# Stage 06 — Interaction with the enterprise it serves (gate)

**Intent.** Gate condition must change a persisted service variable, not only publish a notice.

| Gate | Current source | Result |
|---|---|---|
| Condition-derived service | `infrastructureKindFactor` (infrastructure-service.ts 178-187); `INFRASTRUCTURE_SERVICE_DERATES.gate = 0.7` (line 155) | Pass |
| Live consumer | `theftExposureFactor` (farm-security.ts 86-95) with `THEFT_UPLIFT_BY_ASSET.gate = 0.2` (line 78) | Pass |
| Settlement | `theftDeterrenceFactor` (line 425) and realized loss (line 487) | Pass |
| Perimeter ids | `failedPerimeterAssetIds` (lines 98-106) lists failed gate/fence | Pass |
| Scope checks | `structureProvidesService` -> barn/shed; `failedStorageSpoilageFactor` -> bin/silo; neither reads gate condition (correct) | Pass (N/A) |

**Evidence matrix:** live reader (farm-security.ts 91) [source-verified Pass]; realized-loss consequence [source-verified Pass]; published derate [source-verified Pass].

**Findings:** none. The prompt's conditional finding ("if no live read consumes this condition") does not apply: `theftExposureFactor` is a live reader that changes realized theft loss. **Regression:** + failed gate raises theft exposure/loss; - repair restores factor 1 with no notice-only effect.
