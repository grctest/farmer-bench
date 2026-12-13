# Stage 3 - Per-zone GDD, maturity and repeat-cut parity

**Stage question:** Does each zone advance through its Celsius GDD cycles to bloom with a persisted per-zone cut counter (1..4), and is a four-cut parity or documented skip enforced?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Partial (no cross-zone parity) | source-verified |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Per-zone GDD advance and kill gates | `src/farmbench/engine/crop-zones.ts#advanceZoneTick` (695-861), `#advanceAllZones` (863-890); caller `src/farmbench/engine/agronomy.ts` (2078-2120) | source-verified | confirmed |
| Maturity rule | `#isZoneMature` (892-902) | source-verified | confirmed |
| Remaining-season GDD | `#remainingSeasonGdd` (957-...) | source-verified | confirmed |
| Flower GDD defaults exist per crop | `#ZONE_GDD_TARGETS` (153-170), `#ZONE_GDD_BASE_C` (172-189) - **no flower entries** | source-verified | **FFZ-04** |
| The work-order commit path passes catalog GDD target and base temperature | `src/farmbench/engine/crop-zone-commit.ts` (plant branch, `clampVarietyGddTarget`/`baseTempC`) | source-verified | confirmed |
| Flower cut readiness is the shared whole-field helper | `src/farmbench/engine/phenology.ts#flowerStandHarvestReady` (330-350); `crop-zones.ts#isZoneHarvestReady` (908-920) | source-verified | confirmed |
| Persisted per-zone cut counter increments on each non-final cut and is bounded | `#harvestZone` (1449-1486); `flower-contract.ts#FlowerCuttingState` (145-160); `src/farmbench/engine/state/invariants.ts` (1063-1070) | source-verified | confirmed |
| The counter rolls over at the year boundary from persisted cycle year | `phenology.ts#flowerCutCycleForYear` (314-328); `crop-zones.ts#assertFlowerCutRolloverReplay` (1151-1180) | source-verified | confirmed |
| Each zone advances independently; no cross-zone parity or skip record exists | `#harvestZone` (1449-1486); no parity symbol in `crop-zones.ts`/`zone-fanout.ts` | source-verified | **FFZ-05** |

## Trace

Plant → stand with `flowerCutting{cutsThisYear:0, expectedCutsPerYear, windows}` → Night GDD ticks per zone → flowering → `isZoneHarvestReady` (stage flowering, window, cuts remaining) → cut → non-final cut resets GDD/quality and sets `cutsThisYear+1`; final cut clears the stand. Year boundary resets the counter from `cycleStartYearIndex`.

## Gaps

- **FFZ-04:** flower GDD table entries missing (direct strip path).
- **FFZ-05:** no cross-zone lockstep/skip record; the constraint is not documented in source either.
