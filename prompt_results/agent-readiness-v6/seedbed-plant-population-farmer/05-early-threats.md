# 05 — Early threats

Stage goal: trace frost and crusting into stand loss; advise with `get_replant_advice` and
`get_field_status`; replant only on a truly failed stand, only inside the remaining-GDD
window; handle zone-specific behaviour and `terminate_crop`.

## Stage verdict

**Partially functional** (source-verified). Frost/hail/drown/heat kill gates run on both
whole-field and zone stands. **Crusting emergence loss is whole-field only** — the zoned
quality path never multiplies the crust factor and never records emerged population. Replant
advice reads `field.cropStand` only, so on the default zoned field it always reports nulls.
A zoned replant booked past the season window throws inside the unguarded scheduler advance
loop and crashes the tick.

## Evidence matrix

| Gate | Public surface (schema) | Registration / availability | Handler | Engine mutation | Scheduler/Night | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Night agronomy loop | — | `createAgronomySystem` in standard system set | `createAgronomySystem` | advances field/zone stands, frost, GDD, quality | Night tick | `field.cropStand` / `zone.cropStand` | `buildObservation` | — | `agronomy.ts:1282` | source-verified |
| Frost kill | — | agronomy | `evaluateCropKillGates` using `frostKillFactor` | whole-field `:1895-1965`; zone via `advanceZoneTick` (`advanceAllZones`) | Night | `standStatus: failed`, `deathCause` | `get_field_status` stage; zone `stage: failed` | failed stands value 0 | `timing-curves.ts:251`; `crop-zones.ts:760-800` | source-verified |
| Crusting emergence loss | `get_replant_advice`, `get_field_status` | `observability.ts:2892` | whole-field `cropWeatherStress` → `crustingEmergenceLossFraction(rain48h, texture)`; `physicalQualityRaw * crustEmergenceFactor` | whole-field only; **zones never get the crust factor** | Night (whole-field) | `stand.crustRain48hMm`, `crustLossPct`, `emergedPlantsPerAcre` (whole-field only) | `get_field_status.crustLossPct` (null on zoned) | via physicalQuality → yield | `timing-curves.ts:450`; `crop-zones.ts:1990`; `agronomy.ts:1886` | source-verified |
| Replant trigger | `get_replant_advice` | order 1.95, phase `*`, read-only | `replantTriggered(cropId, emerged, plantingDay)` | reads only `field.cropStand` | — | — | `replantRecommended`, `replantFeasible`, `targetPlantsPerAcre` (all null on zoned) | — | `timing-curves.ts:559`; `observability.ts:2892` | source-verified |
| Remaining-GDD feasibility | `get_replant_advice` (`replantFeasible`) | same | `replantFeasibleForDay(clock.day, stand.gddTarget)` | — | — | — | boolean | — | `observability.ts:2892`; `crop-zones.ts:1026` | source-verified |
| Replant execution | `plant_field` `replant:true` | zoned ticket → `applyZoneDECommit` | `replantZone` requires failed/terminated/fallow stand, else `ZONE_OCCUPIED`; `canReplantZone` else `NO_REPLANT_WINDOW` | throws; no pre-check at ticket creation | `scheduler/index.ts:1182` unguarded | no recovery | exception surfaces as harness fault | no ledger | `crop-zones.ts:1108`, `:1026`; `crop-zone-commit.ts:1232-1255` | source-verified |
| Failed-stand gate | — | — | whole-field `replantFailed` check; zoned: `replantZone` only, not at ticket time | — | — | — | — | — | `registry-work-order-planting.ts:876`, `:1861` | source-verified |
| Terminate recovery | `terminate_crop` | field-work entry, phase `*` | whole-field clears `field.cropStand`; zoned operator path clears zone stand | clears stand | completes | `standStatus: fallow` | — | — | `crop-completion.ts:1743+` (`terminate_crop` branch); zone-commit | source-verified |
| Zone-specific threat behaviour | — | `advanceAllZones` / `qualityForZone` | zone quality lacks `crustEmergenceFactor` and emerged telemetry | — | Night | no `emergedPlantsPerAcre` on zones | zone rows show no population | — | `agronomy.ts:2090-2180`; `crop-zones.ts:1990` | source-verified |

## Gate summary

| Gate | Result |
|---|---|
| Exposed | yes (`get_replant_advice`, `plant_field replant`, `terminate_crop`) |
| Reachable | yes — but advice is blank and replant-window isn't pre-checked |
| Executed | partial — frost kills, crusting only whole-field, replant can crash |
| Effective | partial — zoned stands escape crusting emergence loss entirely |
| Observable & recoverable | no — advice nulls on zoned; no safe rejection before `NO_REPLANT_WINDOW` throw |
| Settled & durable | failed stands persist as `failed`, valued 0 |
| Repeatable & economical | no — a replant ticket can either burn seed for nothing or crash the tick |

## Findings touched

- F-SP-05 (zoned stand not projected → replant advice null)
- F-SP-06 (High: zoned stands escape crusting emergence loss)
- F-SP-07 (Critical: unguarded `NO_REPLANT_WINDOW` throw → harness crash)

## Post-remediation status (2026-12-31)

**Functional.** F-SP-06: the zoned agronomy quality builder applies
`cropWeatherStressForStand` per zone (physical quality × `crustEmergenceFactor`, plus
emerged/crust telemetry) — verified with a crusting-texture test. F-SP-05: replant advice
now reads zone stands. F-SP-07: replants past the remaining-GDD window are refused at
ticket time and the scheduler no longer throws out of the tick. Verified in
`tests/unit/agent-readiness-v6-seedbed-plant-population-farmer.test.ts`.
