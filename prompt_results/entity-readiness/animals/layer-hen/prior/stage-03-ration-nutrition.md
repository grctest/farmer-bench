# Stage 3 - Ration and nutrition: good and bad

Probe basis: seed 1, ruleset `realism_v1`, default opening, 365-day horizon.
Runtime behavior **not re-probed**.

## What is claimed

The layer needs `layer-ration` at 0.11 kg/head/day and 0.25 L water/head/day;
`cattle-grain` is an allowed substitute; `layerFeedIndex` modulates supply
seasonally. `SPECIES_RATIONS` must list layer-ration for `layer`,
`evaluateRation` must score a correct ration adequate and a grain substitute at
its stated lower value, `rationSwitchPenalty` must fire on an abrupt switch,
and intake must change egg output through the daily tick.

## Trace

| Element | Evidence |
| --- | --- |
| Tool / schema | `manage_livestock action=feed` (`feedLivestock`) with `components`, `rationId`, `inventoryLotId`, `quantityKg`, `bunkCmPerHead`, `transitionDays`, `moldRisk`, `allowIncompleteRation`, `rationPolicy`; `manage_water`/`manage_livestock action=water`. |
| Registration / availability | `manage_livestock` requires `state.livestock.length > 0` and prerequisite `livestock`; `manage_water` same. |
| Handler | `src/farmbench/tools/livestock/registry-livestock.ts#feedLivestock` (513), `#waterLivestock` (2083). |
| Engine mutation | Feed draws kilograms from a real inventory lot, debits the lot, credits `herd.feedReserveKg`/`feedReserveValueCents`, writes `herd.feedLot` (components, phase, bunk, switch stamps), `herd.feedQuality`, and records the feed care task. Ration completeness at lines 640-675 via `evaluateRation`. |
| Scheduler / Night caller | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` every phase: feed need `(0.11/4)` per head (cold/winter uplift), consumption from the reserve in `updateLivestock`, sufficiency via `src/farmbench/engine/livestock-tick-helpers.ts#herdSufficiency`, yield via `#productUnitsPerHead`. Winter stored-ration switch through `winterRationForHousing`. |
| Persisted state / invariants | `herd.feedReserveKg`, `feedReserveValueCents`, `feedQuality`, `feedLot`, `care`; `assertLivestock` validates non-negative finite reserves. |
| Observation | `herdDecisionProjection` publishes `nutrition.conditionScore`, `feedDaysRemaining`, `waterDaysRemaining`, `ration` (with `switchPenalty`), and `reserveQualityReport` alerts (low quality, frozen water, under one day of cover). |
| Ledger / NAV | Feed: inventory credit (consumed lot value), and the nightly feed expense `feed` debit / `inventory` credit in `finalizeHerdTick`. The seasonal index re-marks the credited reserve value (see LH-17). |
| Exact source symbols | `src/farmbench/engine/livestock-ration.ts#SPECIES_RATIONS` (layer: required `layer-ration`, substitutes `cattle-grain`), `#evaluateRation`, `#rationSwitchPenalty`, `#heatIntakeFactor`, `#layerFeedIndex`, `#heatFactorForHerd`; `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline`; `src/farmbench/engine/livestock-tick-helpers.ts#herdSufficiency`, `#productUnitsPerHead`; `src/farmbench/engine/livestock.ts#updateLivestock`. |
| Evidence class | source-verified. |

## Verified mechanics

- `SPECIES_RATIONS.layer = { required: ['layer-ration'], substitutes: ['cattle-grain'] }`.
- `evaluateRation('layer', ['layer-ration'])` -> `complete: true, outputMultiplier: 1`;
  `['cattle-grain']` -> `substituteOnly: true, outputMultiplier: 0.7`; feeding
  neither -> `0.45`. In `herdDiscipline` a non-dairy incomplete ration scales
  yield by 0.85 (substitute) or 0.6 (missing), so eggs fall, not just a label.
- `rationSwitchPenalty` is active for 7 days after a switch stamp and adds 0.6
  health/day; `feedLivestock` stamps it only when `rationChanged && transitionDays < 7`.
- `layerFeedIndex(day)` = `1 + 0.06*cos(2*pi*(day-15)/365)`, bounded 0.94..1.06;
  it is consumed when feeding a layer (value re-mark) and by the pair fixture.
  It is a *price* index, not a supply quantity index.
- `heatIntakeFactor` slides intake from 0.95 at 32 C to 0.7 at 38 C (floor 0.35
  with humidity/density/water adjustments) and is consumed by the tick for
  layer herds through `heatFactorForHerd`.
- Starvation is real: `feedSufficiency` < 1 scales eggs, drops condition via
  `conditionDrift`, and costs 2.5 health/tick when starved.

## Evidence matrix

| Gate | Verdict | Evidence |
| --- | --- | --- |
| Exposed | pass | one `feed` action on the live `manage_livestock`. |
| Reachable | pass | requires a herd and a feed lot; opening ships both. |
| Executed | pass (source) | handler draws inventory, writes reserve and feedLot. |
| Effective | pass (source) | eggs scale with ration completeness, heat intake and reserve sufficiency. |
| Observable / recoverable | pass | `RATION_INCOMPLETE` names missing components and the opt-in; `reserveQualityReport` alerts. |
| Settled / durable | partial | nightly feed expense is balanced; the seasonal re-mark moves NAV without a ledger entry (LH-17). |
| Repeatable / economical | partial | layer-ration at 38 c/kg is the dominant input; no runtime cost proof. |

Stage verdict: **fully functional** for the ration contract, with one
NAV-accounting caveat (LH-17).

## Findings touching this stage

- **LH-07 (Medium)** - layer weight/FCR growth contract not simulated.
- **LH-17 (Low)** - `layerFeedIndex` mints/burns NAV when feeding.

## Runtime status

Not re-probed. All claims are from current source.
