# Stage 12 — Profit, invariants and repeatability — tile drainage system

**Verdict: Partially functional.** A full 365-day mechanics loop is structurally present (install → nightly drainage → day-1 decay/maintenance → seeded storm blowout → 8% repair → trafficability/yield relief), and tile/blowout state persists into a second season. NAV omits tile capital (TD-01), maintenance can silently push cash negative (TD-04), and no authorized fixed-seed dispatcher run was performed, so **profitability and terminal-state reachability are not verifiable**. Evidence class: **source-verified** for mechanics; **not verifiable** for economics/runtime.

## Complete trace

- **Public tool/action + exact schema:** `install_tile`, `get_drainage_status`, `repair_tile`, `manage_water_ops`, `irrigate_field`/`schedule_irrigation`, `get_water_status`, `get_field_status`, `get_nav_breakdown` — all as in stages 1–11.
- **Registration & availability predicate:** all single-registered and provider-visible; cash/capacity guards are explicit rejections.
- **Handler:** install (stage 2), repair (stage 7), block/outlet (stage 3), irrigation completion (stage 11).
- **Engine mutation:** full source loop — `validateTileSystem` → `installTile` + `tileInstallationCostCents` (95,000¢/acre) → daily `tileDrainageForSoilWater` into soil water → `drainedWaterloggingFactor`/`drainageTrafficabilityGain` into quality/trafficability → day-1 `decayTileCondition` (floor 0.35) and `tileAnnualMaintenanceCents` (250¢/acre) + `waterwayAnnualMaintenanceCents` (1,200¢/acre) posted by `advanceDrainageNight` → seeded `stormTileBlowoutProbability` roll in `settleFieldWeatherAndSoil` → `applyTileBlowout` (×0.15) → `repairTileBlowout` at 8% of install.
- **Scheduler/Night caller:** `runTick` → `scheduler` system → `runScheduler` → `runNightAutomations` → `advanceDrainageNight`; agronomy system → `settleFieldWeatherAndSoil`; work-order completion → `applyTileRepairCompletion`.
- **Persisted state & invariants:** `field.drainage` (grid, condition, blowout, outlet, inspection stamps, trafficabilityGain, pondDepthMm), ledger/cash, `water.rights`; `assertStateInvariants` / `assertSummaryInvariants` / `invariants-extra.ts` bound all fields and require ledger/cash agreement and valid tile design.
- **Observation/alert:** `DRAINAGE_NIGHT`, `DRAINAGE_MAINTENANCE`, `TILE_BLOWOUT`, `PIVOT_UNIFORMITY`, `get_drainage_status`, `get_water_status`, `get_field_status`.
- **Ledger/NAV settlement:** install 95,000¢/acre once; repair 8% once; annual maintenance once per year; irrigation energy once; NAV **does not** include tile capital (TD-01).
- **Exact source symbols:** `tile-drainage.ts#validateTileSystem#installTile#tileInstallationCostCents#drainageNightEffects#decayTileCondition#tileAnnualMaintenanceCents#waterwayAnnualMaintenanceCents#applyTileBlowout#repairTileBlowout#tileBlowoutRepairCostCents`, `agronomy-field-weather.ts#settleFieldWeatherAndSoil`, `automation.ts#advanceDrainageNight`, `tick.ts#runTick`, `scoring.ts#computeNav`, `state/invariants.ts#assertStateInvariants`.

## Evidence matrix

| Gate | Status | Source evidence | Evidence class |
|---|---|---|---|
| Exposed | Pass | All tools in stages 1–11 exposed once | source-verified |
| Reachable | Pass | No hidden gate prevents the loop from being attempted | source-verified |
| Executed | Pass | Every named helper has at least one live caller (grep-verified) | source-verified |
| Effective | Pass | Soil water, WFPS/yield quality, trafficability and cash all change | source-verified |
| Observable and recoverable | Pass | Notices/status disclose state and next tool (except TD-02, TD-06) | source-verified |
| Settled and durable | **Partial** | Grid and blowout history persist across ticks and year rollover; NAV omits the asset (TD-01) | source-verified |
| Repeatable and economical | **Partial / not verifiable** | Second season sees persisted grid + condition (floor 0.35) + blowout history; but no fixed-seed run, no profitability evidence, and technical support ≠ economic viability | source-verified / not verifiable |

## Findings at this stage

- TD-01 (High) and TD-04 (Medium) carry into repeat economics; technical support is separate from economic viability and neither a reference-year artifact nor one seed establishes tile-system profitability.

## Resolved since prior audit

- The three post-remediation notes (field-derived blowout slope/cover, feature-derived setbacks, Night-written drainage effects with `majorFloodTrafficabilityDays`) are confirmed live in current source; do not re-report as open. Runtime was **not re-probed**; no fixed-seed dispatcher probe was authorized.
