# Stages 4–5: Zone weather/soil and zone-scoped cut work orders

## Stage 4: Zone weather, soil and trafficability

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Microclimate | `crop-zones.ts:1461` `microclimateForField` | source-verified |
| WFPS | `crop-zones.ts:1448` `dynamicWaterFilledPoreSpace` | source-verified |
| Heat group | `crop-zones.ts:1473` `floweringHeatGroup` | source-verified |
| Hail intensity | `crop-zones.ts:1441` `HAIL_EVENT_INTENSITY` | source-verified |
| Zone yield factor | `field-zones.ts` `fieldZonesYieldFactor` | source-verified |
| Rollup | `field-zones.ts` `rollupZoneScalars` | source-verified |

Per-zone weather inputs exist and feed zone advance; whether each per-zone
difference reaches `buildObservation` rather than being averaged by
`rollupZoneScalars` was not exhaustively traced.

Stage 4 verdict: **partially functional** (not fully verified).

## Stage 5: Zone-scoped cut work orders

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Cut operation | `scheduler/work-orders.ts:93` `'cut_flowers'` in `WORK_ORDER_OPERATIONS` | source-verified |
| Specialty binding | `scheduler/index.ts:258` `cut_flowers: 'flower_cutter'` | source-verified |
| Crew/hours/cash binding | `scheduler/capacity.ts:177-190` flower capacity requirements | source-verified |
| Machine gate | `scheduler/machine-capability.ts:861` flower-cutter header rule | source-verified |
| Harvest fan-out | `zone-fanout.ts` `planHarvestFanout`, `parseZoneScope` | source-verified |
| Not-mature / no-cuts refusal | `crop-zones.ts:1023-1056` | source-verified |

The prompt's caveat "F-08 no flower-cut work order/crew binding" is **resolved**:
the operation, specialty, capacity and machine gates are present. Whether a
queued zone cut has an actionable activation path was not re-probed.

Stage 5 verdict: **fully functional** (source wiring); activation path not re-probed.
