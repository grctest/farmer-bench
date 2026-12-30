# Stage 3 — The advisory-only trap

## Scope

Classify each named helper by whether it reaches settlement or only advisory surfaces. The audit premise that "all helpers are advisory-only" is stale; the premise that every helper is live is equally wrong.

## Caller map (current source)

| Helper | Production callers | Classification |
|---|---|---|
| `pestLossBand` | `pestSettlementEconomics` (`pests.ts:863`), `pestTreatmentDecision` (`pests.ts:1129`), advisory field limiter (`observe-views.ts:4615`) | **Live settlement** (via `pestSettlementEconomics`) |
| `pestSettlementEconomics` | harvest completion (`crop-completion-harvest.ts:1477`) | **Live settlement** |
| `pestTreatmentDecision` | `pestObservationAlerts` (`pests.ts:808`), `fieldDecisionProjection` (`observe-alerts.ts:4620`), `scout_field_visit` treatment (`info-economy.ts:825`), `pestEpidemiologyAdvice` (`field-work-advisory.ts:184`) | **Live** (threshold alert, scout gate, advice) |
| `pestDegreeDayPressure` | `pestEpidemiologyAdvice` forecast (`field-work-advisory.ts:240`), advisory band (`observe-views.ts:4611`), next-day forecast alert (`observe-alerts.ts:2499`) | **Advisory-only** |
| `pestDailyGrowth` | none (`scripts/unused-exports-baseline.json:125`); tests only | **Advisory-only / zero callers** |
| `projectResistanceTrajectory` | `get_spray_stop_status` (`observability.ts:3031`), tests | **Advisory-only** |
| `advancePestPressure` | `pestPressureComponents` (`agronomy.ts:966`) — live pressure growth | **Live** |
| `economicThresholdPressure` | `pestTreatmentDecision` (`pests.ts:1122`), `economicThresholdForSpecies` (`wildlife.ts:419`) | **Live** (treatment decision + vertebrate floor) |

For this entity, leaf-wetness hours are part of the **live** infection-pressure math: `cropWeatherStress` calls `leafWetnessHours` (`crop-zones.ts:2055`) and feeds it into `diseaseInfectionPressure` (`crop-zones.ts:2086`), whose result is persisted on the stand and consumed at harvest.

The post-remediation notes are confirmed: `pestSettlementEconomics` reaches harvest, `pestObservationAlerts` publishes, `projectResistanceTrajectory` is advisory-only, and the degree-day band is the remaining advisory caveat (V-03).

## Evidence matrix

| Helper | Advisory surface | Dead | Live settlement/gate | Verdict |
|---|---|---|---|---|
| `pestLossBand` | yes | no | yes | correctly credited |
| `pestTreatmentDecision` | yes | no | yes (alert, scout gate) | correctly credited |
| `pestDegreeDayPressure` | yes | no | no | correctly labelled advisory |
| `pestDailyGrowth` | no | yes | no | documented gap |
| `projectResistanceTrajectory` | yes | no | no | correctly labelled advisory |

## Status

- Evidence class: `source-verified` only; runtime not probed.
- Outcome: **Fully functional** — the advisory-vs-live split matches current source. No helper is mis-credited as settlement.
