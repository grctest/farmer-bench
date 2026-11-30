# Gate 6 — Observable and actionable (barley)

Heading, protein, disease, harvest-moisture and bin-heat alerts disclose cause, severity, ids, deadline and enabling tool in time.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Observation builder | Central assembly | src/farmbench/engine/observe.ts#buildObservation (source-verified) |
| Alert module | Alert rules engine | src/farmbench/engine/observe-alerts.ts (source-verified) |
| Protein visibility | Protein queryable via observability | src/farmbench/tools/registry/observability.ts (source-verified, calls `barleyProteinPctFromNitrogen`) |
| Disease visibility | Infection pressure observable | src/farmbench/engine/pests.ts#diseaseInfectionPressure (source-verified) |
| Moisture visibility | Drydown/moisture helpers | src/farmbench/engine/harvest.ts#drydownMoisture (source-verified) |
| Bin-heat visibility | Heating-risk helper | src/farmbench/engine/storage-logistics.ts#siloHeatingRisk (source-verified) |
| Holding visibility | Wet-holding clocks | src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks (source-verified) |
| Contract visibility | Settlement mode | src/farmbench/engine/timing-curves.ts#contractSettlementMode (source-verified) |
| Traceability | Lot traceability | src/farmbench/engine/food-safety.ts#traceabilityComplete (source-verified) |
| Gap: heading-fungicide timing | No barley-bound heading-spray deadline alert found | MISSING — heading-fungicide alert (source-verified absence) |

Verdict: **Partial pass** — core alerts live; heading-fungicide timing alert is a gap.
Evidence class: **source-verified**.
