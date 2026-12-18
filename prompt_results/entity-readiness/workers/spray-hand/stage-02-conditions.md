# Spray-hand stage 2 — Best and worst working conditions and assignment

**Result: Partial.** Evidence: source-verified.

## Evidence matrix

| Condition read before binding | Source | Class |
|---|---|---|
| Product in stock + rate positive | `registry-work-orders.ts#createSprayWorkOrder` :1963–1998, 2153–2180 (`QUEUED` on shortage, `order_input`) | source-verified |
| Crop stage | `createSprayWorkOrder` :1999–2020; `work-order-label-checks.ts` :102, 148, 356, 401 | source-verified |
| Weather (wind/humidity/rain/inversion) | `application-constraints.ts#sprayDecisionWeather`, `work-order-label-checks.ts` :95–110, 349–362; `field-work.ts:391–416` pre-flight drift hold | source-verified |
| Neighbour sensitivity/downwind geometry | `community.ts#nearestSensitiveNeighbour` :1148; `windTowardSensitiveFromBearing` :68; `driftComplaintRisk` :981 | source-verified |
| Worker state (certs, skill floor, fatigue, specialty) | `scheduler/index.ts#operatorQualifiedForOperation` :299–372 | source-verified |
| Bad conditions rejected/penalised | strict policy default true (`work-order-label-checks.ts#strictLabelPolicy` :311–322) hard-blocks wind/rain/drift/pollinator/rate; standard books a priced violation | source-verified |
| Dry field / buffers respected | `weather.ts#workWindowGate` via `field-work.ts#closedWindowBlock` :385; **buffer overridable by caller** (`work-order-planning.ts:536`, `work-order-label-checks.ts:429–432`) | source-verified — **SPRAY-01** |

## Trace

`spray_field` (field_work, `M/A/E`) → `registry-work-orders.ts#createSprayWorkOrder` → `closedWindowBlock`, `sprayDriftDecision` hold, `sprayThresholdBlock` (scouting/resistance), inventory reservation, `sprayLegalContextWithBuffer`, `checkZoneSprayBlocks`/`checkStandardSprayBlocks`, `applySprayLabelChecks`, changeover gate (2026–2035), `createOperationWorkOrder`, `maybeActivateCropWorkOrder(requireRunnable:true)`. Bad wind/rain/no-scout/no-PPE/no-cert all refuse before chemistry is consumed; good conditions bind. Residual defect: a caller-supplied buffer value can make a real setback violation disappear (SPRAY-01).
