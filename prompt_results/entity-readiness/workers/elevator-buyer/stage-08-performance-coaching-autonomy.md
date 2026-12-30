# Stage 8 — Performance, coaching and autonomy

## Scope
Verify the agent can see standing, slot availability, hours and a next enabling action; conforming deliveries improve standing/terms; buyer autonomy (accept/dock/reject/price) is simulated; a rejected lot does not silently recover into cash.

## Evidence matrix

| Claim | Symbol | Evidence class |
|---|---|---|
| Agent sees standing (score/band/multiplier) | `get_reputation`, `buyerStaffView`, `settle_elevator` result, observation sales slice | source-verified |
| Agent sees slot availability + hours | `slices.elevator` (`slots`, `operatingHoursPerDay`, `deliverySlots`), `get_elevator_slots` | source-verified |
| Next enabling action in errors | `schedule_delivery` (`OUT_OF_HOURS`→`schedule_delivery`), `haul_load` (`SLOT_REQUIRED`, activation failure `enablingTool`), `settle_elevator` (`NOT_AT_ELEVATOR`→`haul_load`) | source-verified |
| Conforming deliveries improve standing/terms | `recordSaleReputation` (+1/+2) raises multiplier | source-verified |
| Buyer autonomy (accept/dock/reject/price) | `elevatorMoistureDisposition`, `inspectionDefectReveal` (seeded), `binGradeAfterMixing`, engine mark | source-verified |
| Rejected lot does not recover into cash | all rejections return unchanged state before `sellSpotLot` | source-verified |
| Rejected/queued haul surfaces an actionable alert | `observe-alerts.ts` (haul order alert → `activate_work_order`, `settle_elevator`) | source-verified |

## Gate trace

- **Exposed:** observation slices + read tools (`get_reputation`, `get_elevator_slots`, `get_elevator_matrix`, `get_negotiation_status`).
- **Reachable:** normal state.
- **Executed:** the seeded defect draw and the moisture/grade computation run inside `settle_elevator`; standing updates after settlement.
- **Effective:** repeated conforming sales push the standing multiplier upward; non-conforming lots are docked/rejected.
- **Observable:** every failure payload includes an `enablingTool`/`action` hint; observation alerts name the next tool.
- **Settled/durable:** standing changes persist; rejection leaves state untouched.
- **Repeatable:** works across a second cycle.

## Verdict

**Functional.** The buyer's accept/dock/reject/price behaviour is simulated from persisted state, standing is visible, and failures are actionable. The main quality-bypass hole (`ELEV-H1`) is the exception.
