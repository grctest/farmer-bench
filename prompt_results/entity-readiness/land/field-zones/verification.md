# Verification — field zones

## Fixed evidence setup

- Seed `42`, ruleset `realism_v1` (cell size 5 m; `--cellM 1|5|10` supported by the
  spatial grid), opening scenario `standard diversified farm`, horizon 365 days.
- **Runtime not re-probed** (no dispatcher probe, tests, check chain, model
  provider, or lat CLI).

## Verified from source

- Zone bounds/validator: `src/farmbench/engine/field-zones.ts:31-40,72-171`.
- Zone builders and atomic commit: `field-zones.ts:314-363,381-399,465-527`.
- Yield factor / soil / scalar roll-up: `field-zones.ts:174-189,196-240,253-271`.
- Zone commit tool: `src/farmbench/tools/registry/advanced-systems.ts:2221,2247`.
- Zone NAV: `src/farmbench/engine/realism/zone-nav.ts:26-75`.
- Zone observation: `src/farmbench/engine/realism/zone-observation.ts:20-55`;
  `src/farmbench/engine/zone-observability.ts:544`.
- Zone work-order slicing and spray blocking:
  `src/farmbench/tools/registry-work-orders.ts:2041`;
  `src/farmbench/tools/work-order-label-checks.ts:363,433`;
  `src/farmbench/engine/application-constraints.ts:129-168`.
- Harvest zone history: `src/farmbench/engine/crop-zones.ts:991`;
  `src/farmbench/engine/crop-zone-commit.ts:488`.
- Zoned rotation penalty: `src/farmbench/engine/field-history.ts:538`;
  `src/farmbench/engine/agronomy.ts:2035`.
- History merge: `field-zones.ts:428-455`.

## Queries used

- `grep -rln "<symbol>" src/farmbench` for `zoneStandPlanterParity`,
  `rotationPenaltyForZonedStore`, `plantingRotationQuality`,
  `withPlantingHistoryQuality`, `zonedRotationPenaltyFactor`,
  `mergeZonedStoreToFieldHistory`, `createFieldZones`, `harvestZone`,
  `zoneWorkOrderSlice`, `zoneSpray`, `checkZoneSprayBlocks`.
- `grep -nE "^export (function|const)"` over the zone/history/drainage modules.

## Not verified

- Whether `fieldZonesYieldFactor` double-applies zone potential on top of zone
  stand valuation (needs a runtime NAV probe).
- A full 365-day `realism_v1` run, second-season persistence, and the rolled-up
  sale economics.
- `--cellM 1|5|10` behaviour differences (grid-tick not exercised).

## Evidence classes

source-verified (all findings); committed-artifact (`lat.md/spatial-realism.md`,
`lat.md/precision-agronomy.md`); runtime-probed none; historical none relied on.

## Enhancement pass

Re-verified against current source; runtime still not re-probed.

- ZONE-F01 confirmed: `crop-zones.ts:575` `zoneStandPlanterParity` has no
  reference outside its definition.
- ZONE-F02 confirmed: `field-history.ts:497,644,669` are test-only. It is the
  same set reported by `field-rotation-history` F-02/F-04 (cross-report
  duplicate; one canonical fix).
- ZONE-F03 corrected: `mergeZonedHistoryToField` (`field-zones.ts:432`) and
  `mergeZonedStoreToFieldHistory` (`field-history.ts:314`) have no production
  caller; the live latest-per-year collapse is
  `mergeFieldZoneHistoriesToField` (`field-history.ts:339-359`) via
  `withFieldZoneHistories` (`crop-zone-commit.ts:502`) and `createFieldZones`
  (`field-zones.ts:504-512`).
- ZONE-F04 confirmed: `field-zones.ts:90-96` dedupes ids, `:163-170` only
  upper-bounds acres; no ordering check.
- NEW-01 found: zone potential is folded into the stand at
  `crop-zones.ts:484-502`, then multiplied again by
  `fieldZonesYieldFactor` at `zone-nav.ts:70-73` (annual only; perennials at
  `:59-65,74` are not scaled). Source arithmetic, no probe needed.
- Could not verify: the full 365-day `realism_v1` run, second-season
  persistence, and whether the double-counted NAV changes a scored outcome
  (no runtime probe authorized).
- Queries used: grep tool for `zoneStandPlanterParity`,
  `mergeZonedHistoryToField`, `appendZonedHistory`,
  `mergeZonedStoreToFieldHistory`, `plantingRotationQuality`,
  `withPlantingHistoryQuality`, `rotationPenaltyForZonedStore`; reads of
  `field-zones.ts`, `zone-nav.ts`, `crop-valuation.ts`, `crop-zones.ts`,
  `field-history.ts`, `invariants-extra.ts`.
- Evidence-class summary of this pass: source-verified 5 (3 confirmed, 1
  corrected, 1 new); runtime-probed 0; committed-artifact 0; historical 0.
