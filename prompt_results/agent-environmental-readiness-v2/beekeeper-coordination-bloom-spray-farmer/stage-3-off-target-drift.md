# Stage 3 — Off-target drift (beekeeper-coordination-bloom-spray farmer)

**Purpose.** Does drift from a neighboring spray reach adjacent hives?

## What works

When an active spray order targets a field, `createApiarySystem` computes `driftSetbackDistanceM` and `driftDepositionFactor` from seeded wind speed/direction and field locations (`bees.ts:998-1023`; `weather.ts`). The resulting deposition (× the siting `driftExposureFactor`) scales `driftProbability`, and a successful roll applies `spray_drift_health_loss_points` (5) and stamps `lastDriftExposureOrdinal` to dedupe per day (`bees.ts:1024-1056`). `SITING_SPRAYER_ROUTE` from `assessHiveSiting` (`apiary-quality.ts:705-714`) carries a proximity-weighted `driftExposureFactor`. `source-verified`.

## What is broken / missing

**OPEN F36-02 (MEDIUM) — hive adjacency is a label, not geometry.** The drift roll only runs when `entry.placement === 'spray_adjacent'` **or** `siting.code === 'SITING_SPRAYER_ROUTE'` (`bees.ts:1026-1028`). A `near_bloom` hive physically beside a sprayed blooming field takes no drift roll at all, even though the deposition geometry was just computed at `:1004-1015` and `siting.code` comes from a caller/siteKind seam rather than measured hive–field distance. `source-verified`.

**OPEN F36-05 (LOW) — field-level notice protects all hives equally.** `pollinatorNoticeActive` keys notices by `fieldId` only (`sprayer-hygiene.ts:591-606`), and both the drift gate (`:1026-1051`) and settlement (`:1501-1521`) grant full protection to every hive targeting that field regardless of placement or distance. `source-verified`.

## How to fix

- Derive `driftExposureFactor` from `driftDepositionFactor` using seeded hive/field locations for **all** placements (not just the two label cases) and gate the roll on that factor.
- Grade notice protection by the same geometry (e.g. a notice reduces exposure proportionally to the drift factor rather than zeroing it for every hive on the field).

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **functional with documented gaps** against current source: Geometry computed but exposure gated by placement label. Governing symbols re-verified in `src/`: `driftExposureForPlacement`, `POLLINATOR_LOW_DRIFT_MIN_BUFFER_M`, `certificationLowDriftTicketRecorded`, `PESTICIDE_STORAGE_CENTS_PER_L`. Leading caveat: [Medium] the bee-hazard yield factor is still a flat boolean and notice protection is field-wide.
