# Stage 3: Drainage assist

## Verdict

**Partially functional.** Tile installation, daily drainage, trafficability gain, blowout and repair are live with Night/field callers; outlet and waterway constraints are handler-side.

## Public surface and trace

- **Public tool / action:** install_tile (*; mutation blocked during non-interactive Night); manage_water_ops outlet|block|unblock (M/A/E); repair_tile (M/A/E)
- **Exact schema / aliases:** tile depth/spacing/cost args; outlet/block/unblock actions.
- **Registration & availability predicate:** infrastructureToolEntries, waterOpsToolEntries.
- **Handler:** installTile (tile-drainage.ts:154) at field-work.ts:1000; repairTileBlowout (:574) at infrastructure.ts:922.
- **Engine mutation:** Writes field.drainage; dailyTileDrainageMm (:199) drains water at Night.
- **Scheduler / Night caller:** agronomy-field-weather.ts:154 applyTileBlowout; drainage applied per day.
- **Persisted state & invariants:** field.drainage, blowout state, tiles.
- **Observation / alert:** drainageRisk view; blowout notices.
- **Ledger / NAV settlement:** Capital cost on install; repair cost on repair.

## Gate matrix

| Gate | Status / evidence |
| --- | --- |
| Exposed | Distinct tools (source-verified). |
| Reachable | Cash/field prerequisites (source-verified). |
| Executed | Handlers live (source-verified). |
| Effective | Drainage changes trafficability (source-verified). |
| Observable | Drainage risk (source-verified). |
| Settled | Costs once (source-verified). |
| Repeatable | No probe. |

## Evidence matrix

| Claim | Evidence class | Exact source symbol |
| --- | --- | --- |
| Effective drainage coefficient and gain live | source-verified | tile-drainage.ts:178, :354 |
| Blowout probability and application live | source-verified | tile-drainage.ts:451, :555; agronomy-field-weather.ts:154 |
| Tile install cost handler | source-verified | tools/registry/field-work.ts:1000 |
| Repair handler | source-verified | tools/registry/infrastructure.ts:922 |

## Notes

No additional stage-specific notes.
