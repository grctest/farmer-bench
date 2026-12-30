# Stage 10 — Failure modes and recovery

**Verdict for this stage: Partially functional (source-verified).**
Most guards are specific and non-destructive. One silent-success path exists
(FFZ-06): a zone harvest that becomes unready at commit returns state untouched
and still completes the work order with no notice.

## Guard matrix

| Forced guard | Result | Code / behaviour | Evidence |
|---|---|---|---|
| Zone count out of range | pass | `TypeError` in `assertFieldZones`; invariants reject 0 or >6 | `field-zones.ts#assertFieldZones` line 73; `invariants-advanced-systems.ts` ~line 390 |
| Wrong crop / cross-crop seed lot | pass | `VALIDATION_ERROR` `seed lot is not <crop> seed` | `registry-work-order-planting.ts` ~1246 |
| Missing seed lot | pass | `UNKNOWN_ID` with `seedLotId` | `registry-work-order-planting.ts` ~1215 |
| Zone occupied | pass | `ZONE_OCCUPIED` | `validateZonePlant` (crop-zones.ts line 343) |
| Zone not mature / outside cut window | pass | `isZoneHarvestReady` false → `ZONE_NOT_MATURE` in fan-out; whole-field skip line | `zone-fanout.ts#planHarvestFanout`; `phenology.ts#flowerStandHarvestReady` |
| Cut counter exhausted (cut > expected) | pass | `harvestZone` throws `ZONE_NOT_MATURE ... completed all N cuts`; invariant rejects `cutsThisYear > expectedCutsPerYear` | `crop-zones.ts#harvestZone`; `flowerCutLedgerError` |
| Rain / frozen field | pass (field-wide only) | `FIELD_NOT_TRAFFICABLE`; there is no per-zone trafficability | `registry-work-order-harvest.ts` ~570; `agronomy.ts` line 1500 |
| Bushel fallback attempt | pass (not present) | no branch; flower lot is always `bunch` | see stage 6 |
| Duplicate / forged lot id | pass | inventory id uniqueness invariant | `invariants.ts` line 1462 |
| Forged grade | pass | sale reads persisted `flowerQuality.grade` / lot grade; caller aliases ignored | `market-channels.ts#directSaleEffectiveGrade` |
| Stale zone after disposal | pass | `ZONE_NOT_FOUND` | `parseZoneScope` (zone-fanout.ts line 104) |
| Zone harvest unready at commit | **gap** | `applyZoneDECommit` harvest branch returns `state` unchanged, no notice; scheduler marks zone committed → order completes with no lot | `crop-zone-commit.ts` lines ~1352–1362; `index.ts` line 1182 |
| Missing flower quality snapshot | pass | throws `FLOWER_QUALITY_MISSING`; commit path fails closed | `crop-zones.ts#harvestZone`; `crop-zone-commit.ts` line 1410 |
| Cooler missing | pass | order queued (`COOLING_REQUIRED`), notice with enabling tool | `crop-zone-commit.ts` lines 1420–1455 |

## Invariant behaviour

`assertStateInvariants` (`src/farmbench/engine/state/invariants.ts#assertStateInvariants`)
runs on every validated tick and every persisted read; `assertRealismContracts`
re-checks zone structure and `flowerCutLedgerError` on zone stands. A zone counter
that leaves 0..expectedCutsPerYear, a missing flower ledger, or a duplicate
inventory lot fails closed at the boundary.

## Fix for FFZ-06

Emit a per-zone skip notice (code `ZONE_NOT_MATURE` / `ZONE_FAILED`) with an
enabling tool (`get_zone_detail` / `terminate_crop`) and leave the zone
uncommitted (or fail the order) instead of silently completing it.
