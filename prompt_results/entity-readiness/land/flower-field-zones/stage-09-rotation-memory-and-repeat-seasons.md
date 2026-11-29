# Stage 09 — Rotation memory and repeat seasons

**Stage verdict:** Partial (**source-verified**).

| Claim | Source | Evidence |
| --- | --- | --- |
| `appendZoneHistory`, `rotationPenaltyForZone`, `legumeNCreditForCrop` | `crop-zones.ts:1089-1134` | source-verified |
| `fieldRollupCropId`, `isHeterogeneousField` | `crop-zones.ts:1136+` | source-verified |
| Seasonal history folded into field rotation | `crop-zone-commit.ts:150` `mergePriorCropHistoriesToField` | source-verified |
| Per-zone history carried into next stand | `plantZone` receives `priorHistory` from `zone.priorCropHistory` (`crop-zone-commit.ts:256-258,300-302`) | source-verified |
| `withStandTelemetry`/`CropStandTelemetry` expose per-zone stand state | `crop-zones.ts#withStandTelemetry`; `agronomy.ts:1527` | source-verified |
| Non-final cuts skip history | `crop-zones.ts:1031-1044` | **F-07** — source-verified |

**Trace:** final cut → `appendZoneHistory` → `zone.priorCropHistory` → `mergePriorCropHistoriesToField` → `field.fieldHistory` → next-season rotation quality. Per-zone series in `field.zoneHistories` follow the field-entity caveat (F-04 there).

**Findings:** [F-07](../findings-and-fixes.md).
