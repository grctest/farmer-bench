# Stage 3 — Completion

Question: does `applyZoneCompletion` fold exactly one zone into the field result?

## What works

- **source-verified** `zone-commit.ts#applyZoneCompletion` (zone-commit.ts:57-93) validates
  completeness, returns early when the zone is already committed, computes
  `fraction = zone.acres/order.acres`, applies the C-owned proportional effect only for
  `ZONE_COMMITTABLE_OPS`, and returns `{ state, order: commitZone(order, zoneId), committed: true, event: ZONE_COMPLETE }`.
- **source-verified** the live caller is the scheduler tick
  (`engine/scheduler/index.ts:1153`), which loops `newlyCompletedZones(order, advanced)` and
  then applies the D/E commit (`crop-zone-commit.ts#applyZoneDECommit`) for the same zone.
- **source-verified** the C/D-E split: `isZoneCommittableOp` covers till/mulch/roll/weed/stone_pick/bale_straw;
  plant/fertilize/spray/harvest/irrigate are applied by `applyZoneDECommit` (crop-zone-commit.ts:756).

## Gaps

- The zone is committed twice on the live path: `applyZoneCompletion` already returns a
  committed order, and `scheduler/index.ts:1163` calls `commitZone(committed, zoneId)` again.
  `commitZone` is idempotent so state is correct, but the duplication is a latent double-apply if
  `commitZone` ever gains a side effect.

## Fix

- Use `result.order` from `applyZoneCompletion` instead of re-committing:
  `committed = result.order`.
