# Gate 6 — Observable and actionable (pumpkin)

Window, frost, pollination, holding and harvest alerts disclose cause, severity, field/lot ids, deadline and enabling tool before loss.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Observation builder | Central observation assembles status/alerts | src/farmbench/engine/observe.ts#buildObservation (source-verified) |
| Alert rules | Alert module computes frost/shatter/heat alerts | src/farmbench/engine/observe-alerts.ts (source-verified) |
| Frost alert | Frost-injury estimate surfaces pre-harvest | src/farmbench/engine/observe-alerts.ts (source-verified, calls `pumpkinFrostInjuryPct`) |
| Planting-deadline alert | Calibrated windows feed deadline alerts | src/farmbench/engine/timing-curves.ts#CALIBRATED_PLANTING_WINDOWS (source-verified) |
| Holding alert | Root/produce holding status helpers | src/farmbench/engine/crop-quality.ts#rootHoldingWindowStatus (source-verified) |
| Moisture/holding clock | Wet-holding clocks observable | src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks (source-verified) |
| Enabling-tool naming | Alerts name enabling tools | src/farmbench/engine/observe-alerts.ts (source-verified) |
| Traceability | Lot traceability observable | src/farmbench/engine/food-safety.ts#traceabilityComplete (source-verified) |
| Contract mode visibility | Contract vs fallback mode observable | src/farmbench/engine/timing-curves.ts#contractSettlementMode (source-verified) |
| Gap: handling/spray warning | No pumpkin bruise/spray early warning found | MISSING — handling/spray early warning (source-verified absence) |

Verdict: **Partial pass** — frost/window/holding alerts live; handling/spray warning is a gap.
Evidence class: **source-verified**.
