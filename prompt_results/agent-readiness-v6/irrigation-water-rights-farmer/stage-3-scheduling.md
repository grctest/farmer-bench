# Stage 3 - Scheduling

Irrigating within right and well limits, noisy sensor advice, pivot inspection and activation. Evidence **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Detail | Source symbol | Evidence | Verdict |
| --- | --- | --- | --- | --- |
| Exposed | `irrigate_field` (field-work `M/A/E`), `schedule_irrigation`, `inspect_pivot` registered once | `field-work.ts`; `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries`; `field-work.ts` (`inspect_pivot`) | source-verified | Pass |
| Order creation | `createIrrigateWorkOrder` binds machine/operator resources; a proposal without resources carries an activation hint | `src/farmbench/tools/registry-work-orders.ts#createIrrigateWorkOrder`; `src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder` | source-verified | Pass |
| Feasibility | `checkIrrigationFeasibility` rejects no right/expired right, burst pipe, and unavailable well/drought setbacks at order time | `src/farmbench/engine/water-rights.ts#checkIrrigationFeasibility` | source-verified | Pass |
| Completion | `applyIrrigateCompletion` clamps depth to remaining right and well capacity, discloses a capacity clamp, flags over-allocation, applies stage weight and uniformity, and settles soil water | `water-rights.ts#applyIrrigateCompletion` | source-verified | Pass |
| Stage weighting | Stage weight comes from the persisted crop stage (caller stage only fills a gap and is echoed) | `water-rights.ts#resolveIrrigationAuthority`; `#irrigationStageWeight` | source-verified | Pass |
| Energy | Pumping energy cost posts to the ledger from the engine kWh and the right's tariff; caller energy price ignored | `water-rights.ts#irrigationEnergyKwh`, `#irrigationEnergyCostCents`; `water.ts:359-365` | source-verified | Pass |
| Retry idempotency | The work order completes once; a repeated completion cannot add a second irrigation event for the same order | `water-rights.ts#applyIrrigateCompletion` (event id `IRR-<order.id>`); work-order terminal state | source-verified | Pass |
| Sensor advice | `schedule_irrigation` returns noisy sensor advice labelled as advisory, never hidden moisture | `src/farmbench/engine/sensor-irrigation.ts#sensorIrrigationAdvice` | source-verified | Pass |
| Pivot | `inspect_pivot` reports uniformity and service; uniformity is persisted and used at settlement | `field-work.ts` (`inspect_pivot`); `water-rights.ts#pivotUniformityFactor` | source-verified | Pass |
| Burst | A burst pipe blocks irrigation until repaired, and a notice names `repair_burst_pipe` | `water-rights.ts#applyBurstFromField`; `#burstPipeOutcome` | source-verified | Pass |

## Notes

- Water used is posted to the right and to the irrigation-event log in one settlement, so a retry cannot double-count (source-verified).
- The capacity clamp is disclosed in a notice rather than silently applied (source-verified).
