# Stage 06 — Crop history and rotation memory

**Stage verdict:** Field-level memory fully functional; per-zone memory inert (**source-verified**).

| Claim | Source | Evidence |
| --- | --- | --- |
| 4-season `fieldHistory` | `field-history.ts:17-29` | source-verified |
| `rotationAcceptance`: 0.12 gap, 0.04/yr capped 0.15, floor 0.7 | `field-history.ts:107-158` | source-verified |
| `rotationDiversityIndex` | `field-history.ts:161-171` | source-verified |
| `ROTATION_INTERVAL_YEARS` | `crop-quality.ts` (imported at `field-history.ts:2`) | source-verified |
| Refined quality factor live | `agronomy.ts:1503-1506` | source-verified |
| Soybean legume N credit live | `crop-zones.ts:1132`; `crop-completion.ts` | source-verified |
| `plantingRotationQuality` / `withPlantingHistoryQuality` unwired | caller search; no production caller | **F-04** — source-verified |
| Per-zone penalty reads a store harvest never refreshes | `agronomy.ts:1507` vs `crop-zone-commit.ts:388` | **F-04** — source-verified |

**Trace:** harvest history → `field.fieldHistory` → `refinedRotationQualityFactor` → stand `managementQuality` → yield/quality → next season. The per-zone branch multiplies by `zonedRotationPenaltyFactor`, which returns 1 on the stale store.

**Findings:** [F-04](../findings-and-fixes.md).

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Partially functional — L-04/F-04 per-zone history does not refresh on harvest**. Current authority/authorities: `field-history.ts#zonedRotationPenaltyFactor`, `crop-zones.ts#harvestZone (zoneHistoryContributions not consumed)`. No dispatcher probe, live provider, `bun test` or full suite was run.
