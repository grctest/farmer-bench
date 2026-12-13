# Stage 6 — Harvest

Question: drive `harvestZone` per planned zone; does each planted zone settle a harvest?

## What the source shows

- `harvestZone` (`src/farmbench/engine/crop-zones.ts:1242`) targets one zone, gates on stand/`ZONE_NOT_MATURE`/`ZONE_FAILED`/`ZONE_PHI_BLOCKED`, and returns that zone's own lot plus zone-history contributions. Grade and value derive from the zone's integral, not a field mean.
- Live settlement: `applyZoneDECommit` case `harvest` (`src/farmbench/engine/crop-zone-commit.ts:984-1160`) re-checks readiness and PHI and returns state unchanged when either fails (`crop-zone-commit.ts:1004-1012`), computes the zoned settlement, calls `harvestZone`, writes zones, mirrors histories and posts the lot/residue/nutrient effects.
- Booking only includes harvestable zones when at least one is ready (`bookedIds = harvestable.length > 0 ? harvestable : scope.zoneIds`, `src/farmbench/tools/registry-work-order-harvest.ts:723-725`).

## Gaps

- When no zone is harvestable, the order books every requested zone anyway. At completion each zone is committed and emits `ZONE_COMPLETE` while the harvest case returns early, so no crop is harvested and no durable record says why. The mixed-field notice only names the skips in the immediate response.
- `applyZoneDECommit` harvest does not consult `committedZones`; its idempotency relies on `harvestZone` clearing the stand. A caller that invokes it twice on a still-ready zone (e.g. an unzoned fan-out over a field whose zone was also committed in the same tick) would create a second lot.
- Flower cuts: a zone that has exhausted its annual cuts throws `ZONE_NOT_MATURE` from `harvestZone` (`crop-zones.ts:1290-1295`) after the commit bit was set.

## Verdict

**Partial.** A ready zone settles exactly one harvest under the shipped call graph, but the "each planted zone settles a harvest" claim fails for zones that commit while not ready, and the skip is not observable after the fact.
