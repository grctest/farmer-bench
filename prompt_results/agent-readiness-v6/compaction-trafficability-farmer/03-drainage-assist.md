# 03 Drainage assist

Public tools: `install_tile` (`M/A/E`), `manage_water_ops` (`M/A/E`) with `outlet|block|unblock`, `repair_tile` (`M/A/E`).

## Evidence matrix

| Gate | Public tool / action | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | `install_tile` (field_work, order 19, `M/A/E`) | one registration; provider schema exposes `field_id`, `depthM`, `drainageCoefficientMmPerDay`, `tileCondition`, `waterwayCondition`, `waterwayFraction`, `wetSpotFraction` | `field-work.ts` → `installTile`, validates frozen ground, bounds, cash | none directly (agronomy consumes `field.drainage`) | writes `field.drainage`; `assertDrainageState` checks fractions, tile bounds, conditions and `trafficabilityGain ≤ 0.25` | `get_drainage_risk` / `get_field_status` | `structures` debit / `cash` credit via `postLedgerEntry`; tile capital also valued into NAV inside `structures` | `src/farmbench/engine/tile-drainage.ts#installTile` | source-verified |
| Exposed | `manage_water_ops` (water, order 105.1, `M/A/E`) | one registration; action enum `frost\|trough\|heater\|pivot\|outlet\|block\|unblock\|status\|winterise` | `water-operations.ts` → `setDrainageOutlet` / `setDrainageBlocked` | `advanceWaterOpsNight` (Night, labor-system pass) resolves frost arms, not outlets | writes `drainage.outletControl`, `outletSetDay`, `outletBlocked` | `outletBlocked`/`outletControl` in `get_drainage_risk`, `manage_water_ops action=status` | free (cost 0) | `src/farmbench/engine/water-operations.ts#setDrainageOutlet` | source-verified |
| Exposed | `repair_tile` (operations, order 60.02, `M/A/E`) | one registration | `infrastructure.ts` → `repairTileBlowout` | clears any bound `repair_tile` work order | writes `tileBlowout:false`, condition ≥0.9, waterway ≥0.9 | `repair_tile` OK; `get_drainage_risk` | `structures` debit / `cash` credit; `tileBlowoutRepairCostCents` = 8% of install | `src/farmbench/engine/tile-drainage.ts#repairTileBlowout` | source-verified |
| Reachable | all three | require only fields/cash; `manage_water_ops outlet/block/unblock` require `field.drainage` (returns `NOT_FOUND` naming `install_tile` when absent) | — | — | — | `enablingTool` pointers | — | `water-operations.ts#setDrainageBlocked` | source-verified |
| Executed | dispatcher | `validateToolArgs` enforces numeric bounds before handlers; `install_tile` validates design bounds in-handler | — | — | — | — | — | `tile-drainage.ts#validateTileSystem` | source-verified |
| Effective | daily drainage | `dailyTileDrainageMm` = min(excess, effective coefficient × hours/24); effective = design × condition × (blowout?0.15:1) × (blocked?0.25:1) × outlet control × asset service factor | `agronomy-field-weather.ts#settleFieldWeatherAndSoil` → `tileDrainageForSoilWater` → `updateSoilWithFlux` (sole soil-water writer) | — | `field.soil.waterMm` changes; WFPS recomputed | `DRAINAGE_NIGHT` notice once per field-night | none | `src/farmbench/engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay` | source-verified |
| Effective | trafficability gain | `drainageTrafficabilityGain` = min(0.25, 0.25×effective/design); consumed by `tileReopensField` and `pondDepthMmForField` | agronomy tick recomputes `field.trafficable`; Night persists gain via `drainageNightEffects` | `advanceDrainageNight` in `runNightAutomations` | `drainage.trafficabilityGain` persisted; invariants cap it at 0.25 | `get_field_status.trafficable` | none | `tile-drainage.ts#tileReopensField` | source-verified |
| Effective | blowout | `stormTileBlowoutProbability` rolls only on storm nights (rain ≥25 mm or wind ≥15 m/s) and at most once per crop year (`tileBlowoutCooldownActive`) | `agronomy-field-weather.ts` Night branch → `applyTileBlowout` + `stampTileBlowoutSeason` | agronomy tick | writes `tileBlowout`, tile condition ×0.6, waterway ×0.7, `lastBlowoutYearIndex`, `tileBlowoutDetail`, queues a `repair_tile` work order | `NOTICE-TILE-BLOWOUT-<field>-<yr>-<day>` (deduped) with `code: TILE_BLOWOUT` | no direct ledger charge until `repair_tile` | `src/farmbench/engine/tile-drainage.ts#applyTileBlowout` | source-verified |
| Observable & recoverable | alerts | blowout notice names `repair_tile`; `get_drainage_risk` sets `enablingTool` to `install_tile` / `repair_tile` / `manage_water_ops` | — | — | — | — | — | `agronomy-field-weather.ts` notice block | source-verified |
| Settled & durable | maintenance | annual maintenance on crop-year day 1 (`acres×250` + `acres×waterwayFraction×1200` cents) posted to `utilities`; condition decay on day 1 is offset by the same upkeep write | `advanceDrainageNight` → `postLedgerEntry` | Night | `drainage` persists across tick/year | — | ledger `utilities`/`cash` | `src/farmbench/engine/automation.ts#advanceDrainageNight` | source-verified |
| Effective | waterway constraint | `waterwayConveyanceShare` and `waterwaySedimentLossKgHa` feed erosion; `waterwayCondition` falls on blowout | agronomy erosion pass | — | `erosionLossKgHa` | `get_erosion_status` | soil debit only | `tile-drainage.ts#waterwaySedimentLossKgHa` | source-verified |
| Repeatable | second wet-spell | cooldown key allows one blowout per crop year; repair clears state and does not re-arm | — | — | survives repair | — | repair cost posted once | `tile-drainage.ts#tileBlowoutCooldownActive` | source-verified |

## Trace

- **Installation cost**: `tileInstallationCostCents(acres, system)` = `acres × system.installCostCentsPerAcre`. The handler builds `design` from `DEFAULT_TILE_SYSTEM` (12 mm/day, 95,000 c/ac) and only overrides `spacingM`, `depthM`, `drainageCoefficientMmPerDay` from caller input; `installCostCentsPerAcre` is never caller-controlled. Cash is checked before the ledger posting; a refusal leaves state untouched.
- **Daily drainage**: the quarter-day flux in `settleFieldWeatherAndSoil` computes `tileDrainageForSoilWater` and passes it as `tileDrainageMm` into `updateSoilWithFlux`, which is the sole writer. The Night drainage seam computes the same curve as advice but does not write soil water a second time (documented and enforced).
- **Effective coefficient**: design × tile condition × blowout (0.15) × blocked outlet (0.25) × controlled-outlet retention × infrastructure asset service factor.
- **Trafficability gain**: capped at 0.25; `tileReopensField` accepts a field whose excess over 0.95 plant-available water fits within `min(effective coefficient, drainageCoefficient × gain/0.25)`.
- **Blowout probability**: bounded ≤0.95; zero on dry/calm nights; once per field per crop year; `applyTileBlowout` reduces tile condition ×0.6 and waterway condition ×0.7 and queues a `repair_tile` work order; `NOTICE-TILE-BLOWOUT` is emitted; `repair_tile` charges 8% of install and restores both assets.
- **Outlet**: `manage_water_ops action=block|unblock` toggles `outletBlocked` (effective coefficient ×0.25, blowout probability +0.08); `action=outlet mode=controlled|free` writes `outletControl` and `outletSetDay`.
- **NAV**: installed tile is valued in `scoring.ts` inside `structures` at install basis × condition × (effective/design), with the forced-liquidation structures haircut of 0.5.

## Defect (High)

- **CT-04a (High) — caller-chosen drainage design at a flat price.** The handler accepts `drainageCoefficientMmPerDay` anywhere in 1..50 and `spacingM`/`depthM` within bounds, but prices every design at the default 95,000 c/ac (`installCostCentsPerAcre` never changes). An agent can set 50 mm/day — 4.17× the default capacity — for the same cost, then immediately receive the maximum 0.25 trafficability gain and ~4× daily drainage. This is a caller-controlled economic advantage of exactly the kind the box-gates policy forbids; the tool description advertises "at catalog cost" while the design is caller-selected.

## Other defects

- **CT-05 (Low).** `get_field_status.trafficabilityReason` / `get_drainage_risk.trafficabilityReason` use raw `soilTrafficabilityReason`, so a tile-reopened field reports `saturated` while `trafficable` is true.
- **CT-08 (Low).** Tile condition never degrades across years: `decayTileCondition` subtracts 0.015 on day 1 and `advanceDrainageNight` immediately adds 0.015 back as "upkeep". The maintenance posting is unconditional (no service choice) and happens even with negative cash, so the only condition loss is a storm blowout.
- **CT-09 (Low).** `install_tile` error code for a missing field is `VALIDATION_ERROR` while `repair_tile` returns `NOT_FOUND`, and `manage_water_ops` returns `NOT_FOUND` for missing `field.drainage` — three different codes for the same precondition.

## Status

- Evidence class: `source-verified`; no runtime probe.
- Outcome: **partial** — the whole settlement chain is live and durable, but the design-price mismatch is a real exploit and the tile-reopen benefit is lost at two booking gates (see stage 02).
