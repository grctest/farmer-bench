# Gate 6 — Observable and actionable (potato)

Blight, frost, harvest, machine-scope, cure and cellar alerts disclose cause, severity, ids, deadline and enabling tool in time.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Observation builder | Central assembly | src/farmbench/engine/observe.ts#buildObservation (source-verified) |
| Alert module | Alert rules engine | src/farmbench/engine/observe-alerts.ts (source-verified) |
| Blight visibility | Pressure computed for alerts | src/farmbench/engine/crop-quality.ts#potatoBlightPressure (source-verified) |
| Machine-scope visibility | Coverage check gates misuse | src/farmbench/engine/machinery.ts#headerCoversCrop (source-verified) |
| Cure visibility | Forecast helper exists | src/farmbench/engine/crop-quality.ts#potatoFieldCureForecast (source-verified) |
| Cellar visibility | Cellar multiplier + holding status | src/farmbench/engine/crop-quality.ts#rootCellarConditionMultiplier (source-verified) |
| Holding visibility | Holding-days table | src/farmbench/engine/crop-quality.ts#rootHoldingDays (source-verified) |
| Contract visibility | Settlement mode | src/farmbench/engine/timing-curves.ts#contractSettlementMode (source-verified) |
| Traceability | Lot traceability | src/farmbench/engine/food-safety.ts#traceabilityComplete (source-verified) |
| Gap: blight-spray deadline | No potato-bound spray-window deadline alert found | MISSING — blight spray-window alert (source-verified absence) |

Verdict: **Partial pass** — core alerts live; spray-window deadline alert is a gap.
Evidence class: **source-verified**.
