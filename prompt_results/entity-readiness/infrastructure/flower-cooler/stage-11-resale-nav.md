# Stage 11 — Resale and NAV


**Verdict: Not functional (source-verified).**

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| NAV has no cooler bucket | source-verified | scoring.ts:557-565,626,725; scoring-nav-helpers.ts:35-48 (only infrastructure assets/manure) |
| `resaleValueAtCondition` / auction paths are machinery/structure based | source-verified | machinery.ts, market-sale-paths.ts |
| No disposal/recovery of a cooler asset | source-verified | no cooler record |

## Trace

`collectRawSums` prices structures, infrastructure assets and manure facilities (scoring.ts:557-565); none is a cooler. `infrastructureAssetNavValueCents` iterates registered infrastructure assets, which exclude a cooler. `resaleValueAtCondition`/`auctionRealisedGrossCents` price machines/structures, not a cooler. A build cost therefore cannot enter NAV or be recovered on sale (**F-C4**).
