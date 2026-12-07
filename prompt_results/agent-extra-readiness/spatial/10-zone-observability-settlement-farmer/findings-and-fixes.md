# Findings and fixes — 10 zone observability settlement

Fixed setup: seed 42, standard diversified farm, 365 days; runtime not re-probed. Each finding
cites a file/symbol pair and its live-caller chain.

## Critical

None.

## High

None.

## Medium

### F10-01 Harvest zone is marked committed but silently not harvested
- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` harvest case
  (`:433-447`), called from `src/farmbench/engine/scheduler/index.ts:1084` after
  `applyZoneCompletion` (`:1064`)
- **Why:** `applyZoneCompletion` sets the zone commit bit first. The harvest effect then returns
  `state` unchanged when `isZoneHarvestReady` is false or `isZonePhiBlocked` is true
  (`crop-zone-commit.ts:438-447`). Because the bit is already set, the zone will never be
  harvested by that order and the agent receives no settlement-time notice (the booking-time
  notice is the only signal). A whole-field harvest booked when no zone was ripe
  (`registry-work-order-harvest.ts:724-725`) can thus settle zero lots.
- **Exact fix:** in the harvest branch, when the zone is skipped, emit a zone outcome notice
  (e.g. `ZONE_SETTLE_SKIPPED` with `ZONE_NOT_MATURE`/`ZONE_PHI_BLOCKED`) and do not commit the
  bit for that zone (return the order unchanged), or revalidate in `newlyCompletedZones` before
  committing.
- **Positive regression scenario:** book a whole-field harvest with one immature zone; after the
  order completes assert the immature zone is still uncommitted and a skip notice is present.
- **Negative regression scenario:** a ready zone harvests exactly once and its lot appears once.

## Low

### F10-02 Redundant second `commitZone` after `applyZoneCompletion`
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `scheduler/index.ts:1071`
- **Why:** `applyZoneCompletion` already returns `order: commitZone(order, zoneId)`
  (`zone-commit.ts:92`), but the caller discards it and commits `committed` again. Idempotent,
  so no double count, but it hides the authoritative return value.
- **Exact fix:** `committed = result.order;` and drop the extra `commitZone` call.
- **Positive regression scenario:** `committedZones` contains each zone once.
- **Negative regression scenario:** no zone is dropped.

### F10-03 A harvest with no ripe zone books every requested zone
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `tools/registry-work-order-harvest.ts:720-727`
- **Why:** `bookedIds = harvestable.length > 0 ? harvestable : scope.zoneIds` books even when
  nothing is harvestable, which combined with F10-01 produces a committed-but-empty settlement.
- **Exact fix:** refuse with `ZONE_NOT_MATURE` when `harvestable` is empty (or keep the booking
  but fix F10-01).
- **Positive regression scenario:** all-immature harvest is refused or fully explained.
- **Negative regression scenario:** a mixed field still books the ripe subset.

### F10-04 Mixed-field notice is response-only, not persisted
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `registry-work-order-harvest.ts:948-970` (and planting analogue)
- **Why:** `mixedFieldNotice` is placed in `data.notices`, not `state.notices`, so it is not
  available in later turns or in the observation. A skipped zone can be forgotten.
- **Exact fix:** also push the notice into the order/state notices (with an enabling tool).
- **Positive regression scenario:** the notice appears in `get_notices` after booking.
- **Negative regression scenario:** no duplicate notice.

### F10-05 Plant/harvest effect spans two functions
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `scheduler/zone-commit.ts#applyZoneCompletion` and
  `crop-zone-commit.ts#applyZoneDECommit`
- **Why:** the commit bit is owned by one function and the agronomic effect by another; the
  idempotency contract is split across a call boundary. A DE exception aborts the tick but the
  in-memory order is already committed (not persisted until tick return).
- **Exact fix:** pass the committed order into the DE commit and document the ordering contract
  (already partly documented at `crop-zone-commit.ts:186-190`).
- **Positive regression scenario:** a thrown DE commit leaves persisted state unchanged.
- **Negative regression scenario:** normal commit applies exactly once.
