# Stage 9 - Interaction with the enterprise it serves

**Verdict: Fully functional** (source-verified).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Irrigation run changes persisted field water | `src/farmbench/engine/crop-zone-commit.ts` (`case 'irrigate_run'`: `zoneSoils[zoneId].waterMm`, `saturation`) | source-verified |
| Water stress feeds yield | `src/farmbench/engine/yield.ts#waterStressFactor` (bounded 0..1 of water supply ratio) | source-verified |
| Run gated by rights/well capacity, not free | `src/farmbench/engine/water-rights.ts#checkIrrigationFeasibility`; `src/farmbench/tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates` | source-verified |
| Failed well/pump assets block | `assertIrrigationOrderGates` (`IRRIGATION_ASSET_FAILED`, enabling `repair_infrastructure_asset`) | source-verified |
| Setback/runoff compliance | `water-rights.ts#fieldWaterSetbackCheck`; `assertIrrigationOrderGates` (`recordViolation` on repeat) | source-verified |
| Contractor fallback | `src/farmbench/tools/registry/machinery.ts` (`get_contractor_market`); `src/farmbench/engine/equipment-acquisition.ts#contractorHireCents` | source-verified |

## Notes

- No yield benefit appears from an order that never ran: the zone water balance is written only by `irrigate_run` completion in `crop-zone-commit.ts`, and the feasibility gate refuses before booking.
- Water is debited through `checkIrrigationFeasibility` returning the updated `water` state; a depleted right or well capacity is a hard gate with an actionable rejection.
- Whether the marginal yield gain repays the water and capital is economic (stage 12).
