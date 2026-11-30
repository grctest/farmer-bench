# Stage 09 — Rotation-aware planning

**Stage verdict:** Field-level planning penalty live; per-zone planning bonus inert (**source-verified**).

| Claim | Source | Evidence |
| --- | --- | --- |
| `rotationAcceptance` computed before planting | `rotationAcceptance` called at `crop-zones.ts:1118` | source-verified |
| Too-short / consecutive crop carries published factor, not hard refusal | `field-history.ts:131-157` (`accepted: true`) | source-verified |
| History-driven penalty visible before commitment | `observability.ts:975` (`fieldHistory`) + `get_field_status` | source-verified |
| `plantingRotationQuality` used by planting | No production caller | **F-04** — source-verified |

**Trace:** `get_field_status` → agent reads `fieldHistory` → planting order → `agronomy.ts` stand quality (`refinedRotationQualityFactor` × `zonedRotationPenaltyFactor`) → yield. The documented "refused or penalised by published factors" is satisfied as a penalty; no hard refusal exists by design (`lat.md/land-water.md:53`, agent free will).

**Findings:** [F-04](../findings-and-fixes.md).

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Partially functional — L-04/F-04 per-zone history does not refresh on harvest**. Current authority/authorities: `field-history.ts#zonedRotationPenaltyFactor`, `crop-zones.ts#harvestZone (zoneHistoryContributions not consumed)`. No dispatcher probe, live provider, `bun test` or full suite was run.
