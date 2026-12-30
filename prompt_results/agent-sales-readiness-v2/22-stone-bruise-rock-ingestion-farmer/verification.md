# Verification

Re-verified 2026-12-29 against the current `src/` and `lat.md/` tree. Evidence classes:
`source-verified` (symbol + live caller chain) and `runtime-probed` (seed-1 dispatcher probe,
[probes/probe-stone-bruise-season.ts](probes/probe-stone-bruise-season.ts)).

## Source symbol anchors

| Anchor | Live callers (file:symbol) | Evidence class |
|---|---|---|
| `src/farmbench/engine/soil-grading.ts#stoneBruiseDockagePct` | `stoneQualityFactor` (249), `stoneBruiseRiskPct` (372), `crop-completion-harvest.ts:998`, `crop-zone-commit.ts:456` | source-verified |
| `src/farmbench/engine/soil-grading.ts#stoneDamageProbability` | `crop-completion-harvest.ts:576`, `crop-zone-commit.ts:1020` | source-verified |
| `src/farmbench/engine/soil-grading.ts#soilGradingQualityFactor` | `crop-completion-harvest.ts:1001`, `observe-views.ts:4471` | source-verified |
| `src/farmbench/engine/soil-grading.ts#stoneCeilingByCrop` | `observe-views.ts:5324`, `observe-alerts.ts:1831`, `registry-work-orders.ts:979` | source-verified |
| `src/farmbench/engine/harvest.ts#rockIngestionOutcome` | `crop-completion-harvest.ts:1137`, `crop-zone-commit.ts:458` | source-verified + runtime-probed |
| `src/farmbench/engine/harvest.ts#applyHarvestDowntime` | `crop-completion-harvest.ts:1150`, `crop-zone-commit.ts:1004` | source-verified + runtime-probed |
| `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | `scheduler/index.ts:2706`, `coop-system.ts:1082`, `hire-contractor.ts:1187`, `custom-job-market.ts:309` | source-verified |
| `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` | called from `crop-completion.ts:1838` | source-verified + runtime-probed |
| `src/farmbench/engine/observe.ts#buildObservation` | dispatcher `get_observation`; `observe-views.ts:5315` stone block | source-verified + runtime-probed |
| `src/farmbench/engine/markets.ts#spotQuoteForLot` | `sellSpotLot` (951), `get_spot_quote` tool | source-verified + runtime-probed |
| `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | `spotQuoteForLot` (895) | source-verified + runtime-probed |
| `src/farmbench/engine/crop-zone-commit.ts#settleZonedHarvest` | `applyZoneDECommit` harvest path | source-verified + runtime-probed |
| `src/farmbench/engine/crop-zone-commit.ts#settleZonedRockIngestion` | `applyZoneDECommit` (1699) | source-verified + runtime-probed |

## lat.md references used

- `lat.md/enterprise-economics.md` — soil grading table, chains and sale paths, single-authority settlement
- `lat.md/crops.md` — stone load / stone dockage, yield and harvest, engine-authoritative settlement
- `lat.md/machinery-labor.md` — machinery wear, repair/downtime, scheduling capacity
- `lat.md/marketing-channels.md` — contract gates and sale paths
- `lat.md/scoring.md` — NAV, settlement posting, stone bucket

## Seed-1 dispatcher probe

`probe-stone-bruise-season.ts` — five arms on the same seed-1 run shape, all through
`invokeTool`/`endPhase` from `src/farmbench/runner/dispatcher.ts`:

| Arm | stoneLoad | Result summary |
|---|---|---|
| STONY (zoned) | 2 | harvest OK; 2 lots × 4,609 cwt @ 917; 2 × 25,000c rock repair; no outOfService; till accepted; sale OK cash +4,215,887c; caller price rejected; NAV 28,466,077c |
| CLEAN (zoned) | 0 | harvest OK; 2 lots × 5,238 cwt @ 917; no repair; sale OK cash +4,791,238c; NAV 29,700,771c |
| PICKED (zoned) | 2 → 1 | stone_pick completed; stoneLoad 1; harvest lot 4,924 cwt; outOfService true readyTick 769 (order paused mid-harvest) |
| STONY_WHOLEFIELD | 2 | lot 9,504 cwt @ 824; 1 × 25,000c; `harvestReport.rockIngestionDowntimeDays: 2`; no outOfService; NAV 27,744,168c |
| CLEAN_WHOLEFIELD | 0 | lot 10,800 cwt @ 936; no repair; NAV 30,060,608c |

Raw output: `probes/probe-stone-bruise-season.output.jsonl`.

## Runtime checks

| Check | Result |
|---|---|
| Stone load visible before fieldwork | yes (`stoneLoad`, `stoneBruiseRiskPct`, `stoneStrikeOddsPct`) |
| Stone ceiling / risk correct for crop on zoned field | **no** (ceiling 1, 8% instead of 0, 12%) |
| Stone alert fires on stony zoned field | **no** |
| `stoneBruiseDockagePct` applied to lot quantity | yes (4,609 / 5,238 = 0.88) |
| Stone price factor on zoned lot | **no** (917 both) |
| Stone price factor on whole-field lot | yes (824 vs 936) |
| Engine quote used, caller price refused | yes (`CALLER_PRICING_IGNORED`, `INVALID_SALE`) |
| `rockIngestionOutcome` repair reaches cash | yes (25,000c posting) |
| Rock repair billed once per field | **no** on zoned (2 × 25,000c) |
| Rock downtime blocks the machine | **no** (`outOfService` null; till accepted) |
| Rock trap engageable from public tools | **no** (no writer for `machine.rockTrap`) |
| `stone_pick` reduces stone load | yes (2 → 1) |
| Stony vs clean year differs in cash/NAV | yes (NAV −1,234,694c) |

## Limits of this verification

- A full 1,460-tick year was not simulated (≈3.5 s per phase tick on this host). The growth
  phase was fast-forwarded to a mature stand on day 190; all settlement, quote and sale calls
  after `harvest_field` are real dispatcher calls on unchanged engine code.
- No live model provider was invoked (per operator constraint).
