# 4. Physics

## Scope

`controlledDrainageRetention` and the tile coefficient must change soil water and trafficability on the documented tick, with the outlet state as the single source of truth.

## Gate

**Partial (source-verified).** The retention path runs on the agronomy tick and moves soil water, but `effectiveDrainageCoefficientMmPerDay` cannot see the documented age ramp (F-O1). Runtime path not re-probed; audit configuration seed `scenario-farm-year`, ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365 days.

## End-to-end trace

| Trace element | Current source | Evidence class |
|---|---|---|
| Retention law | `controlledDrainageRetention` returns 0 for non-controlled, 0 for wet water (`waterMm >= fieldCapacityMm`), otherwise `min(0.6, 0.35 + min(age,30)/100)` (`src/farmbench/engine/water-operations.ts:825-852`) | source-verified |
| Per-quarter soil flux | `agronomy-field-weather.ts:295-303` computes `drainageRetentionFactor = controlledDrainageRetention(field.drainage, completedClock.day, {waterMm, fieldCapacityMm})` | source-verified |
| Tile drainage | `tileDrainageForSoilWater` raises the excess threshold by `fieldCapacity * (1 - retention)` then caps at `effectiveDrainageCoefficientMmPerDay × hours/24` (`tile-drainage.ts:311-325`, `:287-297`) | source-verified |
| Soil water write | `updateSoilWithFlux` holds gravity drainage by `(1 - retention)` and subtracts `tileDrainageMm`, then applies ET (`src/farmbench/engine/soil.ts:541-569`) | source-verified |
| Effective coefficient | `effectiveDrainageCoefficientMmPerDay = design × condition × blowout(0.15) × outlet(0.25) × control × assetServiceFactor` (`tile-drainage.ts:266-280`) | source-verified |
| Coefficient/control mismatch (F-O1) | `outletControlFactor(field)` is called with no `currentDay`, so its `currentDay ?? field.outletSetDay ?? 0` default makes `age = 0` and `retention = 0.35` for the life of the setting (`tile-drainage.ts:8-17`, `:274`) | source-verified |
| Trafficability gain | `drainageTrafficabilityGain = 0.25 × effective/design`, rounded (`tile-drainage.ts:450-460`), persisted nightly by `drainageNightEffects` (`:905-943`) | source-verified |
| Blowout coupling | Blocked adds 0.08 and controlled adds `retention × 0.08` to storm blowout odds (`tile-drainage.ts:582-586`), again at the fixed 0.35 retention (`:585`, `outletSetDay ?? 0`) | source-verified |
| Infrastructure derate | Failed ditch/culvert/lane/entrance assets multiply `assetServiceFactor` (`src/farmbench/engine/infrastructure-service.ts:215-253`, applied at `:283-287`) | source-verified |
| Ledger effect | No drainage ledger posting from the outlet; Night posts annual tile/waterway upkeep on day 1 (`automation.ts:400+`) | source-verified |

## Source-derived arithmetic (no runtime probe)

Default tile system: `drainageCoefficientMmPerDay = 12`, `installCostCentsPerAcre = 95,000` (`tile-drainage.ts:96-101`), condition 1, service factor 1, 100 acres.

| State | Coefficient factor | Effective mm/day | Trafficability gain | Tile value in NAV |
|---|---|---|---|---|
| Free outlet | 1.00 | 12.0 | 0.25 | 9,500,000c |
| Controlled (current source, fixed 0.35 hold) | 0.65 | 7.8 | 0.1625 | 6,175,000c |
| Controlled (if documented 0.60 hold reached the coefficient at age ≥25) | 0.40 | 4.8 | 0.10 | 3,800,000c |
| Blocked | 0.25 | 3.0 | 0.0625 | 2,375,000c |

Source arithmetic proves the effective coefficient is a constant 0.65× under `controlled` regardless of age, while `get_drainage_status.retentionPct` reports a ramp up to 60% and agronomy's `drainageRetentionFactor` does ramp to 0.6. This is the F-O1 disagreement.

## Evidence matrix

| Gate item | Required | Observed | Class |
|---|---|---|---|
| Controlled state changes soil water on next tick | Retention factor + reduced coefficient + gravity hold | yes: `agronomy-field-weather.ts:295-320` → `soil.ts:541-569` | source-verified |
| Blocked state changes soil water | Coefficient × 0.25 | yes: `tile-drainage.ts:273` | source-verified |
| Trafficability follows the coefficient | Persisted gain clamps `tileReopensField` | yes: `tile-drainage.ts:469-509`, `automation.ts:363` | source-verified |
| Observation matches physics | Retention readout vs coefficient | **No** — readout ramps to 60%, coefficient fixed at 35% (F-O1) | source-verified |
| Wet-period release works | Water at/above field capacity releases | Partial — threshold clears retention, but coefficient stays 0.65× | source-verified |
| Durable across tick/year | Outlet state not reset by tick; season rollover yields `age ≤ 0` | yes: `tile-drainage.ts:254-258`, `water-operations.ts:774-778` | source-verified |

## Verdict for this stage

**Partial.** The outlet does change soil water and trafficability through one persisted state, and the blocked path is correctly priced at 25%. The Medium defect F-O1 means the advertised age ramp and the "release in a wet period" promise do not reach `effectiveDrainageCoefficientMmPerDay`, so the coefficient (and therefore NAV, trafficability gain and blowout push) contradicts the observation readout. Runtime not re-probed.
