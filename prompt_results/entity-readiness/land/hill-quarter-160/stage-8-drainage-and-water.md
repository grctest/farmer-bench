# Stage 8 — Drainage and water interaction

Run identity: `seed = "1"`, `rulesetId = "realism_v1"`, opening scenario `standard`, horizon 365 days. Evidence class: **source-verified** (no probe run).

## Gate assessment

| Gate | Status | Evidence |
|---|---|---|
| Exposed | pass | `install_tile` (order 19, field_work, M/A/E), `get_drainage_status` (infrastructure, read), `repair_tile` (M/A/E), `manage_water_ops` block/unblock (`water-operations.ts`) |
| Reachable | pass | `hill_quarter_160` field has no drainage seam until `install_tile`; install needs non-frozen soil and cash |
| Executed | source-verified only | `installTile` builds the persisted drainage record; Night drains and rolls blowout |
| Effective | pass | tile drains water, improves `drainedWaterloggingFactor`, raises trafficability, and its cost is carried as `fieldTileNavCents` |
| Observable & recoverable | pass | `get_field_status` publishes drainage, tile condition, blowout, effective mm/day; `get_drainage_status` and `repair_tile` name the repair |
| Settled & durable | pass | drainage persisted on `FieldState.drainage`; `assertDrainageState` bounds; blowout cooldown per year |
| Repeatable & economical | pass (source) | tile install cost 95,000¢/ac (15.2M¢ on 160 ac), blowout repair 8% (1,216,000¢) |

## Evidence matrix

| Step | Public tool/action | Registration | Handler / engine | Scheduler / Night | Persisted state / invariants | Observation | NAV / ledger | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Install tile | `install_tile` | field_work, M/A/E | `createTile` path calls `installTile` and `tileInstallationCostCents`; validates `TILE_DESIGN_BOUNDS` | — | `field.drainage` (acres, tile, condition, geometry) | result includes cost, design; `get_field_status.drainage` | cash debit; `fieldTileValueCents` adds to NAV | `tools/registry/field-work.ts:1419-1600`, `tile-drainage.ts#installTile`, `#DEFAULT_TILE_SYSTEM` | source-verified |
| Default system | — | — | 15 m / 1.1 m / 12 mm/day / 95,000¢/acre | — | validated | — | — | `tile-drainage.ts` | source-verified |
| Daily drain | auto | — | `dailyTileDrainageMm`, `tileDrainageForSoilWater`, `effectiveDrainageCoefficientMmPerDay` | `agronomy-field-weather.ts` (per tick, Night capacity) | soil water + `tileDrainageMm` flux | — | — | `tile-drainage.ts#dailyTileDrainageMm`, `#tileDrainageForSoilWater` | source-verified |
| Waterlogging relief | — | — | `drainedWaterloggingFactor` (WFPS 0.55–0.8, capped relief 0.05) | agronomy settlement | yield factor | — | yield | `tile-drainage.ts#drainedWaterloggingFactor` | source-verified |
| Trafficability gain | — | — | `drainageTrafficabilityGain` (cap 0.25) | `agronomy-field-weather.ts` | `field.trafficable` derived | `trafficabilityReason` | — | `tile-drainage.ts#drainageTrafficabilityGain`, `#tileReopensField` | source-verified |
| Blowout | auto | — | `tileBlowoutProbability`, `stormTileBlowoutProbability`, `applyTileBlowout`, `stampTileBlowoutSeason` | `agronomy-field-weather.ts` (once per crop year) | `field.drainage.tileBlowout`, `tileCondition`, `lastBlowoutYearIndex` | `get_drainage_status` / `get_field_status` tileBlowout | `tileBlowoutRepairCostCents` = 8% of install | `tile-drainage.ts#tileBlowoutProbability`, `#applyTileBlowout`, `#tileBlowoutCooldownActive` | source-verified |
| Repair | `repair_tile` | infrastructure, M/A/E | `repairTileBlowout`; cash charge | — | condition restored to ≥0.9; blowout cleared; cooldown stays | result `restoredDrainageMmPerDay` | cash debit (repair cost) | `tools/registry/infrastructure.ts:1149-1240`, `tile-drainage.ts#repairTileBlowout` | source-verified |
| Outlet block | `manage_water_ops` | water_operations, M/A/E | `setOutletBlocked` | Night effective coefficient | `field.drainage.outletBlocked` | `get_drainage_status` | — | `water-operations.ts:814`, `tile-drainage.ts#setOutletBlocked` | source-verified |
| Night drainage effects | auto | — | `drainageNightEffects` | `automation.ts:363` | writes water + `DRAINAGE_NIGHT` notice | notice | — | `tile-drainage.ts#drainageNightEffects`, `automation.ts:363` | source-verified |

## Notes

- `installTile`/`DEFAULT_TILE_SYSTEM` match the prompt values: 15 m spacing, 1.1 m depth, 12 mm/day, 95,000¢/acre.
- `drainageTrafficabilityGain` returns `round(min(0.25, 0.25 * eff/design) * 10000) / 10000`, capped at 0.25.
- `applyTileBlowout` drops tile condition to 60% and waterway condition to 70%; `repairTileBlowout` restores both to ≥0.9. The `lastBlowoutYearIndex` cooldown prevents repeat blowouts within a crop year.
- `fieldTileValueCents` prices installed tile into NAV from `installCostCentsPerAcre × acres × condition × eff/design`, so the installation cost is recoverable book value, not an immediate NAV loss.

## Stage verdict

**Fully functional (source-verified)** — install, drain, trafficability, blowout, repair, outlet block and drainage night effects are all wired and observable.

