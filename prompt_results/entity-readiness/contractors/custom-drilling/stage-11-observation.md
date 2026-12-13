# Stage 11 - Observation and the next enabling tool

Verdict: **Partially functional** (DRL-07: the structured next-tool for drill refusals and forfeitures is `spray_field`).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Eight-week quotes disclosed | contractor block builds 8-week quote arrays for spraying, combine harvest, drill, plant and till | source-verified: `src/farmbench/engine/observe-views.ts:4820-5010` |
| Booked share / remaining crew-days | each week row carries `bookedCrewDays`, `remainingCapacityPct`, `quotedRateCents`, and the till row adds `availableCrewDays` | source-verified: `observe-views.ts:4863-4975` |
| Booked week and field | booking rows carry `weekIndex` and `fieldId` (`supplierId`) | source-verified: `observe-views.ts:4787-4795` |
| Locked cost and penalty | booking rows carry `lockedCostCents` and `cancellationPenaltyCents` | source-verified: `observe-views.ts:4805-4820` |
| Next enabling tool per booking | `nextEnablingTool` is `plant_field` for `plant`/`drill`; `enablingApplied` is true only for a completed bound order | source-verified: `observe-views.ts:4758-4770,4816-4823` |
| Quote-level next action | drill/plant quotes carry `nextAction: 'plant_field'` | source-verified: `observe-views.ts:4980-4995` |
| External-labour policy disclosed | `allowExternalLabor` in the observation | source-verified: `src/farmbench/engine/observe.ts:3677` |
| Seed availability disclosed | not in the contractor block; no seed-inventory field was found in the observation views | source-verified: grep of `observe-views.ts`/`observe.ts` for `seedInventory` returned nothing |
| Soil temperature disclosed | field status publishes `soilTemperatureC`, but the contractor block does not carry it | source-verified: `observe-views.ts:2744,3065` |
| Rejection names `plant_field` | the refusal notice message says "book a window and call plant_field", and `ENABLING_TOOL_REQUIRED` data carries `enablingTool: 'plant_field'` | source-verified: `src/farmbench/tools/registry/machinery/hire-contractor.ts:250-276` |
| Structured alert next tool | `NOTICE_TOOL_BY_CODE.ENABLING_TOOL_REQUIRED = 'spray_field'` and `CONTRACTOR_BOOKING_FORFEITED = 'spray_field'`; the notice has no per-notice `enablingTool`, so a drill refusal/forfeiture surfaces `spray_field` | source-verified: `src/farmbench/engine/observe-alerts.ts:3799-3815,3954-3972` (DRL-07) |
| Standing observable | contractor block publishes `contractorScore` and `contractorBand` | source-verified: `observe-views.ts:5011-5021` |

## Notes

- The human-readable notice text is correct for drill; only the machine-readable `enablingTool` is wrong because the mapping is keyed by the shared code rather than the service.
- Seed availability and soil temperature are reachable through other reads (`get_inventory`, field status) but are not co-located with the booking decision, which is agent friction rather than a blocker.
