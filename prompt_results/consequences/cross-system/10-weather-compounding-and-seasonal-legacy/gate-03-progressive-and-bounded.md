# Gate 3 - Progressive and bounded

**Verdict: PASS** (bounded and progressive; two economic-shape caveats recorded
as F-10-06 and F-10-10).

Evidence class: **source-verified** for every bound below; **committed-artifact**
for the design intent.

## Trace tuple

| Tuple field | Value | Evidence |
|---|---|---|
| Public tool/action and schema | `arm_disaster_campaign`, `respond_to_incident`, `get_events_summary`, `get_disaster_campaign` | `src/farmbench/tools/registry/events.ts#eventsToolEntries` |
| Registration/availability predicate | phase and state predicate via `availableToolsForState` | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | registry handler -> engine settlement | `src/farmbench/tools/registry/events.ts` |
| Engine mutation | each compound step appends an event record and each tick settles against already-degraded state | `src/farmbench/engine/events.ts#createEventSystem` (874-915) |
| Scheduler/Night caller | events system per tick; campaign steps at Night; agronomy reads the event set | `src/farmbench/engine/agronomy.ts` 1620-1631 |
| Persisted state | `cropStand.qualityHistory`, `cumulativeQuality`, `floweringHotDays`, field soil, perennial stamps | `src/farmbench/engine/phenology.ts#advanceCropStandTick` (700) |
| Observation/alert | `COMPOUND_EVENT_FACTOR` notice; incident notices; `get_disaster_campaign` compound factor | `src/farmbench/engine/events.ts` 1076-1087 |
| Recovery action | `respond_to_incident`; replant; repair | `src/farmbench/engine/emergency-response.ts#respondToIncident` (443) |
| Buyer/disposal gate | lowered `cumulativeQuality` -> test weight/grade/value; `saleRefusalFor` | `src/farmbench/engine/crop-completion-harvest.ts` 1360-1469 |
| Ledger/NAV settlement | incident loss postings, repair costs; NAV via `computeNav` | `src/farmbench/engine/emergency-response.ts#advanceIncidentsNight` (622); `src/farmbench/engine/scoring.ts#computeNav` (1032) |
| Exact source symbol and evidence class | `src/farmbench/engine/events-breadth.ts#eventMagnitude` (56), `#EVENT_MAGNITUDE_CEILING` (77), `#eventLossCents` (128) - **source-verified** | this session |

## Published clamps

| Quantity | Bound | Source |
|---|---|---|
| Event magnitude multiplier | `EVENT_MAGNITUDE_CEILING` = 1.5, rounded to 2 dp | `events-breadth.ts#eventMagnitude`, `#EVENT_MAGNITUDE_CEILING` |
| Compound co-occurrence factor | `min(2, 1 + (active - 1) * 0.25)` | `events.ts#compoundEventFactor` (1444) |
| Event cash loss compound | clamped to 2 | `events-breadth.ts#eventLossCents` |
| Hazard severity magnitude | `min(1, band * max(1, compoundFactor))` | `events.ts#eventSeverityMagnitude` (444) |
| Pest pressure | cap 10,000 bp, daily accrual 2,500 bp | `pests.ts#PEST_PRESSURE_CAP_BASIS_POINTS` (23), `#PEST_MAX_DAILY_ACCRUAL_BASIS_POINTS` (22) |
| Perennial block factor | clamp `[0.6, 1.2]`; winter injury drag capped at 0.5 | `perennial-blocks.ts#perennialBlockFactor` (1466) |
| Root frost exposure | `clamp(-tMin * 0.005, 0, 0.05)` per night | `crop-quality.ts#rootFrostExposureLossPct` (474) |
| Frost floor | `clamp(-2.2 + offset, -5.5, -0.5)` C | `agronomy-field-weather.ts#settleFieldWeatherAndSoil` (143) |
| Hail intensity | 0..1 by construction; kill threshold 0.6 | `weather.ts#hailDamageForField` (1628); `crop-kill-gates.ts#HAIL_KILL_THRESHOLD` (16) |
| Unmitigated incident losses | `MAX_UNMITIGATED_LOSSES` = 4 | `emergency-response.ts` (166) |
| Winter burst | one per field per crop year (notice id is year-scoped) | `agronomy-field-weather.ts` 277-298 |
| Tile blowout repair | one queued repair while a repair is pending | `agronomy-field-weather.ts` 166-173 |

## Progressive, no instant reset

- Compound campaign steps land one at a time on the same `FarmState`; the
  agronomy tick reads the union of active events every tick and never clears
  prior damage between steps. `cumulativeQuality` is a season index over the
  whole `qualityHistory` (`phenology.ts#seasonQualityIndex`, private, 1027), so
  a later good day cannot erase an earlier bad day.
- Repeated exposure worsens the mean: a second hazard multiplies another low
  daily quality into the same history.
- Compound amplification in the crop fold is bounded to the thermal channel:
  `thermalQuality` is `1 - (1 - thermal * frost * gradedFrost * floweringHeat) *
  compoundFactor` (`agronomy.ts` 2020-2031). Physical (hail/flood) compounding is
  emergent through the season mean, not through an explicit amplifier.
- Incidents escalate through deadlines and post at most four once-keyed losses
  (`emergency-response.ts#advanceIncidentsNight`), so loss cannot run unbounded.

## Caveats

- F-10-10: because season quality averages per category, a 1-2 day hazard on a
  mature stand moves final quality only slightly (for example a mature hail hit
  at `hailDamageFactor` 0.75 for two days among a ~100-day season). The kill gate
  is the only large hail consequence and it applies only to young stands.
- F-10-06: the `replant_field` playbook action writes `cumulativeQuality: 0.85`
  and clears `qualityHistory`, which is the one path that replaces rather than
  compounds season quality.

No unbounded snowball was found in source.
