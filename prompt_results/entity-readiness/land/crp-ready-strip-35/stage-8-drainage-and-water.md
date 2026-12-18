# Stage 8 — Drainage and water interaction

**Verdict: Fully functional.** Tile install/drainage/trafficability/blowout/repair/Night effects are live and change persisted water state; a failed outlet or blowout is visible and repairable. Evidence: source-verified. Persona: seed `1`, standard, 365 days; runtime not re-probed.

## Complete trace

| Gate | Symbol / path | Registration | Handler → mutation | Persisted state / invariants | Observation | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|
| Exposed | `install_tile`, `get_drainage_status`, `repair_tile`, `manage_water_ops` (block/unblock) | `field-work.ts:1382` (M/A/E), `infrastructure.ts:956,1044`, `water-operations.ts` | — | — | tile condition, effective capacity, storm blowout odds | — | `tool-plumbing.md#Land and manure`; `lat.md/land-water.md#Drainage` | source-verified |
| Executed | `installTile` | `field-work.ts#install_tile:1439`; `coop-system.ts:917` | adds `field.drainage.tile` from `DEFAULT_TILE_SYSTEM` or bounded design; debits cash | `field.drainage` persisted | result reports cost/capacity | one-time install posting | `tile-drainage.ts:161`; `field-work.ts:1439` | source-verified |
| Effective | `DEFAULT_TILE_SYSTEM` | design authority | 15 m spacing, 1.1 m depth, 12 mm/day, 95,000¢/acre install; bounded by `TILE_DESIGN_BOUNDS` | — | — | — | `tile-drainage.ts:70–91` | source-verified |
| Effective | `tileDrainageForSoilWater`, `dailyTileDrainageMm`, `effectiveDrainageCoefficientMmPerDay` | field weather / soil flux | drains `field.soil.waterMm`; blocked outlet derate 0.25; failed ditch/culvert/lane/entrance derate via `drainageAssetServiceFactor` | persisted water + drainage state | soilWaterMm/WFPS | — | `tile-drainage.ts:185,206,230`; `lat.md/land-water.md#Drainage` | source-verified |
| Effective | `drainedWaterloggingFactor` | yield condition | improves waterlogging factor between WFPS **0.55–0.8** | — | — | yield effect | `tile-drainage.ts:294–298` | source-verified |
| Effective | `drainageTrafficabilityGain` | trafficability | reopens drained fields sooner, capped at **0.25** scaled by effective coefficient | `drainage.trafficabilityGain` (0..0.25) | trafficabilityReason | — | `tile-drainage.ts:369–424`; `invariants-extra.ts#assertDrainageState` | source-verified |
| Effective | `tileBlowoutProbability`, `applyTileBlowout` | agronomy field weather Night | seeded blowout probability; blowout cuts effective capacity/gain | blowout state | visible via drainage status + notice | priced consequence | `tile-drainage.ts:466,573`; `agronomy-field-weather.ts:188` | source-verified |
| Recoverable | `repairTileBlowout` | `crop-interventions.ts:189`, `infrastructure.ts#repair_tile:1088` | restores tile at **8% of install cost** | repaired `drainage` state | status shows repaired capacity | one-time repair posting | `tile-drainage.ts:568,592` | source-verified |
| Effective | `drainageNightEffects`, `setOutletBlocked` | `automation.ts#advanceDrainageNight:357`; `manage_water_ops` | Night decay of gain; block/unblock outlet changes coefficient | persisted drainage/water state | notices; `get_drainage_status` | — | `tile-drainage.ts:171,750`; `automation.ts:357` | source-verified |
| Durable | `assertDrainageState` | invariant hub | bounds tile design and trafficability gain 0..0.25 | survives tick/year | — | — | `invariants-extra.ts#assertDrainageState` | source-verified |

## Evidence matrix

| Claim | Source | Class | Verdict |
|---|---|---|---|
| `installTile` / `DEFAULT_TILE_SYSTEM` = 15 m, 1.1 m, 12 mm/day, 95,000¢/acre | `tile-drainage.ts:70–75,161` | source-verified | Pass |
| `tileDrainageForSoilWater` changes persisted water | `tile-drainage.ts:230` | source-verified | Pass |
| `drainedWaterloggingFactor` WFPS 0.55–0.8 | `tile-drainage.ts:294–298` | source-verified | Pass |
| `drainageTrafficabilityGain` cap 0.25 | `tile-drainage.ts:369–377` | source-verified | Pass |
| `tileBlowoutProbability`, `applyTileBlowout`/`repairTileBlowout` (8% of install) | `tile-drainage.ts:466,568,573,592` | source-verified | Pass |
| `drainageNightEffects` live via Night automation | `automation.ts:357` | source-verified | Pass |
| Failed outlet / blowout visible and repairable | `infrastructure.ts:956,1044`; `tile-drainage.ts:171,592` | source-verified | Pass |

## Findings

- None in this stage. `drainageAssessmentCents` remains advisory-only in `get_field_status#landRightsAdvisory` (`observability.ts:620–622`), matching the docs — no drift finding.

## Resolved since prior audit

- `setOutletBlocked` is the pure seam reached through `manage_water_ops` block/unblock; `drainageNightEffects` has a single Night caller, so the formerly dormant drainage helpers are wired (`lat.md/land-water.md#Drainage`).
