# Gate 6 — Observable and actionable (dry bean)

Disease, pod-set, harvest-moisture, dryer and bin-heat alerts disclose cause, severity, ids, deadline and enabling tool in time.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Observation builder | Central observation assembly | src/farmbench/engine/observe.ts#buildObservation (source-verified) |
| Alert module | Alert rules incl. shatter estimates | src/farmbench/engine/observe-alerts.ts (source-verified, calls `dryBeanPodShatterLb`) |
| Shatter alert | Pre-deadline shatter estimate surfaces | src/farmbench/engine/observe-alerts.ts (source-verified) |
| Disease alert | Sclerotinia pressure observable | src/farmbench/engine/pests.ts#sclerotiniaDiseasePressure (source-verified) |
| Dryer-temp visibility | Max-temp helper + batch planner | src/farmbench/engine/drying.ts#maxDryingAirTempCForCrop (source-verified) |
| Bin-heat visibility | Heating-risk helper | src/farmbench/engine/storage-logistics.ts#siloHeatingRisk (source-verified) |
| Holding clock visibility | Wet-holding clocks observable | src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks (source-verified) |
| Contract visibility | Settlement mode observable | src/farmbench/engine/timing-curves.ts#contractSettlementMode (source-verified) |
| Traceability | Lot traceability observable | src/farmbench/engine/food-safety.ts#traceabilityComplete (source-verified) |
| Gap: bean spray window | No bean-specific fungicide-window alert found | MISSING — bean fungicide-window alert (source-verified absence) |

Verdict: **Partial pass** — core alerts live; bean-specific spray-window alert is a gap.
Evidence class: **source-verified**.
