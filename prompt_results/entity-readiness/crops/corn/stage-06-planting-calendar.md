# Stage 6: Planting calendar — right, too early, too late

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified/source-derived; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | Plant work orders, `get_field_status`, insurance prevented-planting paths. |
| Exported schema | Crop id and planting day from clock; no caller-set yield factor. |
| Registration / availability | Work-order binding/queue live. |
| Handler / dispatcher | `timing-curves.ts#PLANTING_SLOPES:36-42` (corn optimum day 121, 0.004 early / 0.009 late), `#plantingDateYieldFactor`, `#calibratedPlantingYieldFactor`, `#soilTemperatureGate`, `#calibratedPlantingSoilTempGate`. |
| Engine mutation | Too-early cold soil → `crustingEmergenceLossFraction`, stand kill and replant cost (`replantTriggered`, `replantEconomics`); too-late → lost GDD and `FINAL_PLANTING_VOID_FACTOR=0.7` (:982). |
| Scheduler / Night caller | `finalPlantingCoverage`/`FINAL_PLANTING_DAYS:931-940`. |
| Persisted state / invariants | Stand, replant and coverage state persist. |
| Observation / alert | `get_field_status` publishes stage/stand and enabling tools. |
| Ledger / NAV settlement | Replant rebinds seed/labour/machine; guard paths charge once. |
| Exact source symbols | `timing-curves.ts#PLANTING_SLOPES#FINAL_PLANTING_VOID_FACTOR#replantTriggered`. |

## Stage-specific reality

The full window Apr 15–Jun 5 with optimum Apr 25–May 20 and RMA final planting day 151 is applied; too-early cold soil causes crusting/stand kill with a real replant work order, and too-late planting loses GDD and voids coverage. `plantingDateYieldFactor`, soil-temperature gates, `finalPlantingCoverage` and the 0.7 void factor are all live.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Slopes and gates live | `timing-curves.ts:36-42,982` | source-verified | full |
| Replant produces a new stand | `replantTriggered`, work-order binding | source-verified | full |
| Coverage void factor applied | `FINAL_PLANTING_DAYS#finalPlantingCoverage` | source-verified | full |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- None at this stage.

## Stage verdict

The planting calendar is fully live with real replant and coverage consequences.

Legend: **source-verified** = direct read; **source-derived** = consequence; **runtime-probed** = none.
