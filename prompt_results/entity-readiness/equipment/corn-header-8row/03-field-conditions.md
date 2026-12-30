# 03 — Best and worst conditions

## Scope

Dry, level, upright corn/sorghum at ≤ 8 kph vs lodged/down corn, wet heavy
ground, tall weedy sunflower, rocky fields and slopes. Weather, trafficability,
lodging and stone state must reach `combineLossFromSettings` /
`applyCombineLoss`, the work-order gate, and `buildObservation` before
commitment.

## Evidence matrix

| Gate | Tool / action | Source symbol | Evidence | Result |
|---|---|---|---|---|
| Trafficability gate | `harvest_field` | `src/farmbench/tools/registry-work-order-harvest.ts` (`!field.trafficable && !trafficOverride` → `FIELD_NOT_TRAFFICABLE`) | source-verified | Pass — refused unless `trafficOverride: true`; override charges mud wear/fuel (`weatherWearMultiplier`, `terrainFuelUplift`) |
| Wet-ground wear/fuel | Night machinery pass | `src/farmbench/engine/machinery.ts#weatherWearMultiplier`, `#terrainFuelUplift`; `machinery-system.ts` `workWeatherContext` | source-verified | Pass — saturated ground multiplies header wear (2.5×) and fuel |
| Frozen-ground pause | Night pass | `machinery-system.ts` frozen-ground pause | source-verified | Pass — active order paused unless trafficOverride |
| Lodging loss reaches lot | harvest completion | `src/farmbench/engine/crop-completion-harvest.ts` (`lodgingPercentFromWeather` → `combineLossFromSettings(..., lodgingPct)`); `src/farmbench/engine/crop-zone-commit.ts` | source-verified; committed-artifact F-10 | Pass — bounded up to 6% rotor loss added; lot quantity reduced |
| Lodging observability | `buildObservation` | `src/farmbench/engine/observe-alerts.ts#environmentalReadinessAlerts` (`crop:lodging:<field>` alert, `enablingTool: get_field_status`) | source-verified; committed-artifact F-12 pattern | Pass — alert emitted when mature stand lodging ≥ 30 |
| Lodging persistence | stand state | `lodgingPercentFromWeather` recomputed from same-day weather | source-verified | **Finding CH-05 (Medium)** — same-day weather only, not a persisted stand field; a storm earlier is forgotten at cut |
| Stone / rock ingestion | harvest completion | `rockIngestionOutcome` (trap engaged vs rock present), `applyHarvestDowntime` | source-verified | Pass — untrapped rock posts bill + downtime |
| Wet ground observation | `buildObservation` | `observe-views.ts` field trafficability projection (`trafficable`, `trafficabilityReason`) | source-verified | Pass — field status publishes trafficability before commit |
| Hail/storm effects | events | `src/farmbench/engine/events.ts` → `applyMachineStormDamage` | source-verified | Pass (stage 08) |
| Field conditions produce different loss | settlement | `combineLossFromSettings` | source-verified | Pass — dry standing crop yields 0 extra; lodged/wet/rocky differ |

## Trace

`harvest_field` reads persisted `field.trafficable` and refuses dry-field
blocking conditions unless the agent explicitly overrides. `buildObservation`
publishes the field trafficability and a pre-commit `crop:lodging` alert when
the matured stand is lodged. At completion, `crop-completion-harvest.ts`
computes `lodgingPercentFromWeather` from the cut day's seeded weather and
passes it into `combineLossFromSettings`, which adds a bounded (≤ 6 points)
rotor loss so the lot is smaller. `weatherWearMultiplier` and
`terrainFuelUplift` run in the Night machinery pass from `workWeatherContext`
and raise header wear/fuel on saturated ground.

The lodging input is not persisted on the stand; it is reconstructed from the
same day's weather at cut. This makes the alert and the settlement consistent
for same-day conditions but forgetful of a storm, and it is the only path by
which lodging reaches the header loss.

## Defects

- **CH-05 (Medium)** — lodging is weather-derived at cut, not a persisted
  stand condition (pre-existing GH-03).

## Runtime status

Not re-probed.
