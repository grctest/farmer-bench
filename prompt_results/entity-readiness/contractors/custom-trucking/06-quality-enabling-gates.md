# Stage 6 — Quality of service and enabling-tool gates

Audit record: seed `farmbench-audit-trucking-2026` · ruleset `realism_v1` · opening `standard` · horizon 365 days / 1,460 ticks · runtime not re-probed.

Stage question: does the trucking hire bypass any real trucking gate (CDL or 150-mile farm exemption, axle limits, load weight, bin stock, buyer receiving windows), and does observation distinguish "capacity booked" from "grain delivered" and name the next enabling tool?

**Stage result: Pass.** The hire performs no road work, so it cannot bypass a road gate; every gate remains on the separate delivery path. Observation and notices distinguish a booking from a delivery and name `haul_load`/`schedule_delivery`. The only ambiguity is the immediate path's echoed lot/bushels (TRK-L5), which the engine never treats as a delivery.

## Evidence matrix

| Claim | Evidence class | Source symbol | Verdict |
|---|---|---|---|
| CDL/150-mile exemption is enforced on the real haul path | source-verified | `tools/registry-work-order-activation.ts#activateOperationWorkOrder` (lines 533-577) → `engine/task-assignments.ts#cdlGateForHaul` (312-342), `#FARM_CDL_EXEMPT_MILES = 150` (line 210), `#haulWithinCdlExemption` (301-309), `#KM_PER_MILE = 1.609344` (212) | Pass |
| Haul distance is state-derived, not caller-supplied | source-verified | `regulatoryHaulDistanceKm(order)` (activation line 547); caller `distanceKm` echoed in `ignoredArgs` (541-546, 572-574) | Pass |
| Axle/gross-weight limits gate the real load | source-verified | `calibrated-livestock.ts#axleLimitLb` (line 710) read at activation (582-609) and in `crop-haul.ts#haulLoadGate` (387-455); `haulComplianceVerdict` (613-629) | Pass |
| `haul_load` requires bin stock and a same-day delivery booking | source-verified | `tools/registry/logistics.ts` `haul_load` (lines 943-1145): lot quantity/reservation checks, `SLOT_REQUIRED` (1075-1087) | Pass |
| Buyer receiving capacity and hours gate delivery | source-verified | `logistics.ts#scheduleHaulBooking` (lines 659-693); `schedule_delivery` (1295-1349) with `SLOT_FULL` and `OUT_OF_HOURS` | Pass |
| The trucking hire itself cannot bypass any of those gates | source-verified | `hireContractorToolEntry` trucking branch makes no road movement and calls no delivery gate; Night settlement skips field effect (`coop-system.ts` 982-1000) | Pass |
| A caller label cannot turn a booking into inventory movement | source-verified | `effectKind` is set from `RECORDED_ONLY_CONTRACTOR_SERVICES` (hire-contractor 628, 651), never from an argument; settlement branches on the persisted value (coop-system 1393-1398) | Pass |
| Observation distinguishes capacity booked from grain delivered | source-verified | `observe-views.ts` booking `recordedOnly`/`nextEnablingTool` (5445-5453); `enablingApplied` only for bound spray/plant orders (5496-5503); notice text (coop-system 1446) | Pass |
| The next enabling tool is named | source-verified | `contractor-capacity.ts#CONTRACTOR_SERVICE_ENABLING_TOOL.trucking = 'haul_load'` (line 66); hire response (hire-contractor 694-699, 1289-1294) | Pass |
| The immediate path's lot/bushel echo cannot be read as a delivery by the engine | source-verified | The synthetic order is `status: 'complete'` with no `effectData` (1232-1260); `haulOrderAlerts` skips completed orders (observe-alerts 2982-3000); `buildObservationTail` bound hauls require `effectData.kind === 'haul_grain'` (4623-4628) | Pass (engine), ambiguous to a reader (TRK-L5) |

## Full trace

- **Public tool/action and schema.** The hire and the delivery tools are separate entries: `hire_contractor` (`machinery`), `schedule_delivery`/`haul_load`/`settle_elevator` (`logistics`), `activate_work_order` / `resume_work_order` (`scheduler`).
- **Registration and availability predicate.** The hire is external-labour gated; the delivery tools are phase-gated (`M/A/E`).
- **Handler.** `hireContractorToolEntry`; `logisticsToolEntries`; `activateOperationWorkOrder`.
- **Engine mutation.** The hire writes a scheduled booking (or a recorded cost); the delivery writes a `delivery` booking, a `haul` work order, freight, and eventually elevator inventory.
- **Scheduler/Night caller.** The scheduler dispatches the real haul order and enforces CDL/axle at activation; the trucking booking settles in the labor Night pass.
- **Persisted state and invariants.** Delivery booking (`kind: 'delivery'`), haul work order (`effectData.kind: 'haul_grain'`), contractor booking (`kind: 'contractor_booking'`, `effectKind: 'recorded_only'`).
- **Observation/alert.** `recordedOnly`, `nextEnablingTool`, `standStage`, `enablingApplied`; pending haul alerts name `activate_work_order` then `settle_elevator`.
- **Ledger/NAV settlement.** Hire: `contractor_expense`; delivery: `marketing` freight then sale settlement.
- **Exact source symbols.** `FARM_CDL_EXEMPT_MILES`, `cdlGateForHaul`, `haulWithinCdlExemption`, `axleLimitLb`, `haulLoadGate`, `haulComplianceVerdict`, `regulatoryHaulDistanceKm`, `scheduleHaulBooking`, `haul_load`, `RECORDED_ONLY_CONTRACTOR_SERVICES`, `contractorBookingFieldEffect`.
- **Evidence class.** source-verified. No runtime probe.

## Stage findings

- **TRK-L5 (Low)** — the immediate trucking path echoes a lot and bushel count without reserving them.

## Stage verdict

No gate is bypassed. The recorded-only hire is correctly inert while the delivery path keeps the CDL, axle, load, stock and receiving rules.
