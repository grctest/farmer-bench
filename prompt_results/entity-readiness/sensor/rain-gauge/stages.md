# Stages — end-to-end trace and gate summary

Fixed context: ruleset `realism_v1`, opening `standard` (`CANONICAL_OPENING_ID`),
horizon 365 days, no seed used (no runtime probe). Every row below is
`source-verified` on 2026-12-29.

## Stage gate matrix

| Gate | Stage 1 acquisition | Stage 2 install/bind | Stage 3 error band | Stage 4 decision reach | Stage 5 settlement/recurrence |
|---|---|---|---|---|---|
| Exposed | pass — one `buy_sensor` + `get_sensors` entry, phase `/ *`, domain `observe` | pass — `fieldId` required and validated | pass — 0.72 published on row and in catalogue | partial — gauge affects pest/weed/stand, irrigation and trials; not moisture scouting (RG-04) | pass — residual and expiry fields are published |
| Reachable | pass — no domain prerequisite, cash/hours/field checks name enabling tools | pass — opening field exists; no hidden state | pass — computed from persisted installs | partial — moisture capability not predictable pre-purchase (RG-04, RG-05) | pass |
| Executed | pass — real handler, validates id/field/dupes before money | pass — `createInstalledSensor` writes both seams | pass — live multipliers in scouting, irrigation, trial | pass — real boolean/threshold/depth consumers | pass — one ledger post, one NAV bucket |
| Effective | pass — persisted installs drive later reads | pass — field binding filters coverage | partial — three moisture authorities (RG-04) | partial — indirect at settlement (agent mediated) | pass — residual ≤ cost, no mint |
| Observable & recoverable | partial — `get_sensors` omits per-focus multipliers (RG-05); `list_sensors` description stale (RG-06) | pass — `get_observation` sensorCoverage, `expired` tail | pass — scouting/irrigation/observation report the applied multiplier | pass — `treatment`, `advisedMm`, `confidencePct` returned | pass — `get_nav_breakdown` shows the bucket; replacement after expiry |
| Settled & durable | pass | pass — invariant-checked, unique ids | pass — recomputed from state | pass | pass — 1,825-day lifetime survives year boundary; 0.5 liquidation grade |
| Repeatable & economical | pass — second field legal | pass — 40 active cap; expired slots free | partial | partial | economic result **not probed** |

## Public tool surface touched by this entity

| Tool / action | Registration | Phase | Domain | Handler |
|---|---|---|---|---|
| `buy_sensor` | `tools/registry/info-economy.ts#infoEconomyToolEntries` order 79 | `*` | `observe` | same file |
| `get_sensors` | `tools/registry/info-economy.ts#infoEconomyToolEntries` order 79.5 | `*` | `observe` | same file |
| `list_sensors` | `tools/registry/info-value.ts#infoValueToolEntries` order 96 | `*` | `observe` | delegates to the `get_sensors` object |
| `recalibrate_sensor` | `tools/registry/machinery-repair.ts` order 46.75 | `M/A/E` | `observe` | `engine/sensor-irrigation.ts#sensorRecalibrationAction` |
| `scout_field_visit` | `tools/registry/info-economy.ts` order 81 | `*` | `observe` | same file |
| `scout_field` | `tools/registry/field-work.ts` order 17.5 | `*` | `field_work` | same file |
| `schedule_irrigation` | `tools/registry/crop-animal-expansion.ts` order 146.5 | `M/A/E` | `field_work` | same file |

## Engine call graph (source-verified)

```
SENSOR_CATALOG (info-sensors.ts)
  ├─ sensorDefinition ──┤
  ├─ createInstalledSensor ── buy_sensor (info-economy.ts 79)
  ├─ duplicateActiveSensor ── buy_sensor duplicate guard
  ├─ activeSensors ── get_sensors / informationNetworkSnapshot / observation
  ├─ sensorNoiseMultiplier ── scoutingSensorMultiplier ── scout_field ('pest')
  │                         ── scout_field_visit ('pest'|'weed'|'stand')
  │                         ── create_strip_trial (['field_sensor'])
  ├─ weatherSensorMultiplier ── get_advice / observation info slice
  ├─ marketSensorMultiplier ── get_advice / observation info slice
  ├─ publishedSensorNoiseMultiplier ── moistureNoiseMultiplier (sensor-irrigation)
  │                                ── recalibrateSensor
  └─ sensorResidualCents ── scoring.ts#sensorCapitalCents fallback
```

## Stage documents

- [stage-1-catalog-identity-and-acquisition.md](stage-1-catalog-identity-and-acquisition.md)
- [stage-2-install-and-binding.md](stage-2-install-and-binding.md)
- [stage-3-honest-error-band.md](stage-3-honest-error-band.md)
- [stage-4-decision-reach.md](stage-4-decision-reach.md)
- [stage-5-settlement-and-recurrence.md](stage-5-settlement-and-recurrence.md)
