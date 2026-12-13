# Stage 7 - Spatial zones and per-zone truth

**Stage question:** Are zones committed to state and observable, does per-zone truth reach yield/NAV, and does the zone stand respect the field's own soil-class ceiling?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial (FZ-01, FZ-02) | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Partial | source-verified |
| Repeatable & economical | Not verifiable | - |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Commit/validate/roll-up/readers | `src/farmbench/engine/field-zones.ts#assertFieldZones` (72), `#buildFieldZonesFromSamples` (314), `#buildFieldZonesFromPlan` (381), `#fieldZonesYieldFactor` (174), `#rollupZoneScalars` (253), `#createFieldZones` (465) | source-verified | confirmed |
| Zone stand valuation reaches NAV without double counting | `src/farmbench/engine/realism/zone-nav.ts#zoneCropValues` (20-73); `src/farmbench/engine/scoring.ts` (1498-1516) | source-verified | confirmed |
| Zone briefings reach observation | `src/farmbench/engine/realism/zone-observation.ts#zoneBriefingAlerts` (40-58); `src/farmbench/engine/observe-views.ts` (4384) | source-verified | confirmed |
| Zone stands embed `yieldPotentialPct` at planting | `src/farmbench/engine/crop-zones.ts#plantZone` (505-528) | source-verified | confirmed |
| Zone planting hardcodes `soilClassMultiplier: 1` | `#plantZone` (516), `#replantZone` (559) | source-verified | **FZ-01** |
| Whole-field planting applies the field's soil-class multiplier | `src/farmbench/engine/crop-completion.ts` (808, 1037, 1129) | source-verified | **FZ-01** |
| Zone pest/disease spillover is produced at zone spray/irrigation commits | `src/farmbench/engine/crop-zone-commit.ts` (1460, 1503), `#applySpilloverProducer` (1674-1728) | source-verified | confirmed |
| Zone soils diverge but never roll up to field soil/NAV | `#writeZonePlots` (1520-1590); `field-zones.ts#rollupSoilWeighted` (196); `scoring.ts#environmentalQualityBreakdown` (614) | source-verified | **FZ-02** |
| Planter parity helper is exported but unused | `crop-zones.ts#zoneStandPlanterParity` (594-616) | source-verified | **FZ-03** |

## Trace

`define_management_zones` → zones/zoneSoils/zoneHistories → zone-scoped work orders → per-zone commits (`plantZone`, spray E kernels, `harvestZone`) → `zoneCropValues` in NAV + `buildZoneAlerts` in observation. Zone stands price yield from zone potential but with a class multiplier of 1.

## Gaps

- **FZ-01:** a zoned stand on B/C ground is priced as if the soil class were the best class.
- **FZ-02:** zone soil changes stay inside `zoneSoils`.
- **FZ-03:** parity helper unwired.
