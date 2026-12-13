# Stage 7 — Settlement

Question: drive `applyZoneCompletion`; is the per-zone commit idempotent with no double-counted settlement?

## What the source shows

- `applyZoneCompletion` (`src/farmbench/engine/scheduler/zone-commit.ts:66`) throws unless the zone is complete, returns the identical state/order when `committedZones` already contains the zone (`zone-commit.ts:75-77`), applies the C-owned proportional effect, and returns `commitZone(order, zoneId)` plus a `ZONE_COMPLETE` event.
- `commitZone` is idempotent (`src/farmbench/engine/scheduler/work-orders.ts:1372-1384`), and `newlyCompletedZones` only yields zones crossing 100% between snapshots (`work-orders.ts:1355-1365`), so the commit loop (`src/farmbench/engine/scheduler/index.ts:1137-1167`) cannot re-commit a zone in a later tick.
- C-owned proportional effects compose exactly to the legacy multiplier: each zone applies `legacy^(zoneAcres/orderAcres)` normalised by the covered fraction (`zone-commit.ts:99-121`), and the product over all zones is `legacy^1`.
- The legacy whole-field completion is skipped for zoned C-owned ops (`scheduler/index.ts:2513-2525`) and for zoned D/E ops (`scheduler/index.ts:2604-2648`), preventing double application.

## Gaps

- For D/E ops `applyZoneCompletion` commits the bit and emits `ZONE_COMPLETE` **before** `applyZoneDECommit` runs; if the D/E commit skips, the bit stays set (see `04-plant.md`, `06-harvest.md`). The idempotency guarantee protects against double settlement but also prevents a later retry.
- The commit loop ignores the `order` returned by `applyZoneCompletion` and calls `commitZone` again (`scheduler/index.ts:1140-1148`); harmless but redundant.
- `applyZoneCompletion` commits the bit even when the field is unknown ("Unknown fields leave state unchanged (bit still commits)", `zone-commit.ts:62-65`), so a vanished field can consume a zone without effect.

## Verdict

**PASS** for no double-counting (bits + legacy-skip guards). **Partial** for exactly-once settlement: the bit is a "commit attempted" marker, not a "settled" marker, so a skipped settlement is permanently consumed.
