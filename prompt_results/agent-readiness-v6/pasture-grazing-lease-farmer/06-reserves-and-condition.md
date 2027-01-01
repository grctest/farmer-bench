# Reserves and condition

## Scope

Verify grazed feed reaches feed sufficiency, reserve cover and condition; verify milk/wool/meat outcomes where relevant and the winter stored-forage fallback without double counting pasture intake.

**Stage status: Partial — pasture intake, feed sufficiency, condition drift and winter stored-forage top-up are wired; the paddock water heater is not wired to the live tick, and field-level intake bypasses paddock rotation.**

## Evidence matrix

Evidence classes: `SV` = source-verified; `CA` = committed-artifact lead; no `RP` claim is made. Baseline for all evidence: seed `scenario-farm-year` (canonical `farm-year-1y`; no persona seed exists), ruleset `realism_v1`, opening `buildStartingState` (`home_place_40`, 40 leased acres, 60 layers, no paddocks), horizon 365 days.

| Gate | Tool / action and relevant provider schema | Registration / availability | Handler → engine mutation | Scheduler / Night caller | Persisted state / invariants | Observation / alert | Ledger / NAV | Source symbol / class |
|---|---|---|---|---|---|---|---|---|
| Pasture feed intake | `graze_paddock` / `rotate_pasture` for paddocks; automatic field intake every tick | Housing tools live in `M/A/E`; field intake is tick-driven | `pastureIntake` draws standing forage from fields; `creditGrazedIntake` adds paddock intake to herd feed reserve | Every `advanceHerdForTick`; paddock intake direct | `FieldState.forageKgHa`, `HerdState.feedReserveKg`, `feedReserveValueCents` | `get_herd_status.reserves` and `grazingReserve` | Feed consumed posts `feed`/`inventory`; paddock credits are non-ledger reserve moves | `src/farmbench/engine/livestock-tick-helpers.ts#pastureIntake`; `src/farmbench/engine/housing.ts#creditGrazedIntake` — SV |
| Feed sufficiency / reserve cover | No direct caller input; read via `get_herd_status` (`feedDaysRemaining`) | `reserveQualityReport`, `herdSufficiency` | `feedSufficiency = (pastureFeedKgPerHead + reserveIntakePerHead) / feedNeedPerHead`, reserveIntake limited to remaining need; `reserveCoverageDays` reports stored feed cover | Tick and readout | `feedReserveKg`, `waterReserveL`; no separate pasture reserve | `get_herd_status` shows `feedDaysRemaining`, `waterDaysRemaining`, alerts for <1 day cover, low feed quality, frozen water | Feed consumed posts inventory/feed; mortality write-off if starvation | `src/farmbench/engine/livestock-tick-helpers.ts#herdSufficiency`; `src/farmbench/engine/livestock-reserves.ts#reserveCoverageDays` — SV |
| Condition drift | No direct caller input; state-derived from `feedSufficiency`, `waterSufficiency`, `healthPct`, thermal/disease | `conditionDrift`, `herdSufficiency`, `updateLivestock` | `updateLivestock` applies `conditionDrift` (+0.02/day baseline, up to −0.25 feed, −0.35 water, disease/thermal); exports `conditionScore` and `healthDelta` | Every tick / Night | `HerdState.conditionScore`, `conditionScoreHistory` | `get_herd_status` shows current condition and `bcsTrend` | No direct posting; terminal NAV `livestock` bucket reads live herd condition | `src/farmbench/engine/livestock-reserves.ts#conditionDrift`; `src/farmbench/engine/livestock.ts#updateLivestock` — SV |
| Winter stored-forage fallback | No direct calling tool for the fallback; `get_winter_ration` is a readout | Tick-driven, seasons day 246–365 | `winterRationForHousing` computes hay/silage need; `topUpWinterReserve` debits inventory into reserve only for remaining need after pasture and reserves; `feedSufficiency` does not add pasture twice | Night tick | `inventory`, `HerdState.feedReserveKg/ValueCents`, `winterTopUpKg`; top-up never sets `feedLot` | `get_herd_status.reserves` / `get_winter_ration`; ration-incomplete notices | Only consumed inventory value posts `feed`/`inventory`; top-up not counted twice in gain | `src/farmbench/engine/grazing.ts#winterRationForHousing`; `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` — SV |
| Water sufficiency | `heat_paddock_water` sets paddock flag; `waterSystemStatus` is read-only | `heat_paddock_water` `M/A/E` | `waterAvailabilityForHerd` uses `herd.waterQuality?.heated` and `tick.heatedTroughs` only; paddock `waterHeated` is not included in live tick; `stockWaterHeated` (status) treats any paddock as heated | Night tick (water reserve fraction) | `HerdState.waterReserveL`, `waterQuality`; `PaddockState.waterHeated` | `get_herd_status` uses `waterSystemStatus` (different authority); `get_observation.graze` shows heater flag | Heater purchase posts `utilities`/cash 2,500c; no additional post from tick | `src/farmbench/engine/livestock-tick-helpers.ts#waterAvailabilityForHerd`; `src/farmbench/engine/water-operations.ts#stockWaterHeated` — SV |
| Milk/wool/meat outcomes | `sell_product` etc. read herd state; not a grazing tool | Existing livestock tools | Herd production scales by feed/water sufficiency; no direct pasture label | Night production ticks | `HerdState.productUnits`, wool/meat valuation via livestock value | `get_herd_status`/production readouts | Sales and processing paths use ledger and NAV livestock values | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`; `src/farmbench/engine/livestock.ts#updateLivestock` — SV |

## Complete trace

1. On each tick, `pastureIntake` draws up to 60% of daily feed need from pasture fields (ruminant species only). The result is passed as `pastureFeedKgPerHead` into `herdSufficiency`.
2. `herdSufficiency` computes the stored-reserve gap after pasture and winter top-up, avoiding double counting: `reserveIntakePerHead` is capped at `max(0, feedNeed - pastureFeed)`, and `feedSufficiency` is the capped ratio of pasture + reserve to need.
3. `updateLivestock` applies `conditionDrift` from feed/water sufficiency and health; `finalizeHerdTick` uses the same consumed feed for gain and production. The live tick's `conditionScore` and `conditionScoreHistory` are recomputed and persisted.
4. In winter (outside days 1–245), `winterRationForHousing` replaces the baseline need with stored hay/silage; `topUpWinterReserve` draws only the remaining shortage from inventory and does not double count pasture.
5. `reserveQualityReport` publishes `feedDaysRemaining`/`waterDaysRemaining` and alerts, but these cover stored reserves, not standing pasture; `grazingReserve.coverDays` is the pasture-specific readout in `get_observation`.
6. `heat_paddock_water` writes a paddock heater and posts 2,500c, but the live tick's `waterAvailabilityForHerd` does not read it; only `rotationGate`/`grazePaddock` and `waterSystemStatus` see the flag. The `waterSufficiency` consequence in the tick can therefore still penalize the herd (F8).
7. There is no direct ledger posting for pasture consumption; only consumed stored inventory posts `feed`/`inventory`. Terminal livestock NAV reads health, condition and surviving head, so the grazing economics flow through herd state and mortality.

## Findings touched

- **F8 (High):** paid paddock heater is ignored by live `waterAvailabilityForHerd`; status helper also applies any paddock heater globally.
- **F9 (High):** field pasture intake and paddock grazing can both supply feed, and field intake bypasses rotation.
- **F1 (Medium):** sequential field consumption with aggregate density.

Runtime behaviour was not re-probed; all statements are source-verified.

## Post-remediation status (2026-12-31)

**Functional.** The live tick resolves trough heating through the shared per-herd authority (paddock heater, herd heater, water-ops list, same-day thaw), so a paid paddock heater now feeds the tick's water sufficiency; a heated paddock only heats its standing herd (F8). Paddock herds no longer double-draw field pasture (F9). Verified by the F8/F9 regression tests.

