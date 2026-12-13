# Stage 11 - Zonal settlement and NAV

**Stage question:** Do per-zone stands and quality roll into the field lot, sale and `computeDetailedNav` without double-counting the whole-field value?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verifiable | - |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Zone stands price into NAV and the field stand is skipped when zone stands exist | `src/farmbench/engine/realism/zone-nav.ts#zoneCropValues` (20-73, returns null without zone stands); `src/farmbench/engine/scoring.ts` (1498-1516) | source-verified | confirmed |
| Zone stands are summed per zone with acres, not the whole field twice | `zoneCropValues` (44-72); `growingCropValueCents`/`perennialStandValueCents` (`crop-valuation.ts`) | source-verified | confirmed |
| The zone yield-potential factor is embedded at planting and never applied twice | `zone-nav.ts` (68-72); `src/farmbench/engine/crop-zones.ts#plantZone` (505-528) | source-verified | confirmed |
| Zoned harvest settles per zone and appends history | `src/farmbench/engine/crop-zone-commit.ts#settleZonedHarvest` (306+); `crop-zones.ts#harvestZone` (1242), `#appendZoneHistory` (1504) | source-verified | confirmed |
| `rollupZoneScalars`/`fieldZonesYieldFactor` are used only by the reader, not settlement | `field-zones.ts#describeFieldZones` (530-567); no other caller | source-verified | **FZ-05** |
| Detailed NAV includes the zone-valued crop bucket | `scoring.ts#computeDetailedNav` (1950); `#assembleNav` (918-1040) | source-verified | confirmed |

## Trace

Zone stands → `zoneCropValues` → `cropAssetValues` → `collectRawSums` → `assembleNav` → `computeNav`/`computeDetailedNav`; harvest → `settleZonedHarvest` → inventory lot + zone history. No path adds the field stand when zones price it.

## Gaps

- **FZ-05:** the published roll-up factor is a display value, not a settlement input.
