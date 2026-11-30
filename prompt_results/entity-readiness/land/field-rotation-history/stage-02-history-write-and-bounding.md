# Stage 02 — History write and bounding

**Stage verdict:** Field-level write/bounding fully functional; per-zone write partial (**source-verified**).

| Claim | Source | Evidence |
| --- | --- | --- |
| `withFieldHistory` appends dated entry, `.slice(-4)` | `field-history.ts:17-29` | source-verified |
| Live harvest writes | `crop-completion-harvest.ts:157,181`; `crop-completion.ts:1330` | source-verified |
| `withFieldAndZoneHistory` / `withZonedHistory` bound to 4 | `field-history.ts:344-372`, `:218-244` | source-verified |
| `mergeFieldZoneHistoriesToField` rolls up, latest per year, no duplicates | `field-history.ts:275-295` | source-verified |
| `withFieldAndZoneHistory` / `withZonedHistory` have no production caller | caller search this session | **F-06** — source-verified |
| Harvest commit discards `zoneHistoryContributions` | `crop-zone-commit.ts:375-388` vs `crop-zones.ts:1084` | **F-04** — source-verified |

**Trace:** harvest → `harvestZone` → `appendZoneHistory` (zone inline) → `writeZones` → `mergePriorCropHistoriesToField` → `field.fieldHistory` → `refinedRotationQualityFactor`. `field.zoneHistories` is only written by zone creation (`field-zones.ts:504-516`). Fifth-season drop is implemented by `.slice(-4)` in each helper.

**Findings:** [F-04](../findings-and-fixes.md), [F-06](../findings-and-fixes.md).

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Partially functional — L-04/F-04 per-zone history does not refresh on harvest**. Current authority/authorities: `field-history.ts#zonedRotationPenaltyFactor`, `crop-zones.ts#harvestZone (zoneHistoryContributions not consumed)`. No dispatcher probe, live provider, `bun test` or full suite was run.
