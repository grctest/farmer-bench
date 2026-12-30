# 6. Quality of service and enabling-tool gates

## Scope

Verify that the recorded-only booking does not bypass the real haul gates — CDL-or-farm-exemption, axle/weight limits, load weight, bin stock and buyer receiving windows — and that those gates live on the delivery path, not the hire; and that no caller-supplied delivery label converts a booking into inventory movement.

## Trace

| Gate | Trace | Evidence | Result |
|---|---|---|---|
| **Exposed** | `hire_contractor` description requires separate `schedule_delivery`/`haul_load` for hauling; the delivery tools are `haul_load` (`domain:'logistics', phase:'M/A/E'`), `schedule_delivery` and `settle_elevator`. | `machinery/hire-contractor.ts:237-240`; `logistics.ts:1019-1024,1371-1376,1486` | source-verified |
| **Reachable** | `haul_load` requires a same-day delivery booking covering bushels (`SLOT_REQUIRED`), a bushel lot, valid destination capacity; `schedule_delivery` uses `receivingCapacityBu` and `remainingReceivingBu`; scheduler binds operator via CDL gate. | `logistics.ts:1100-1165,1371-1420`; `scheduler/index.ts:275-395` | source-verified |
| **Executed** | The hauling hire does not call the delivery work-order path; probe verified immediate hire left inventory and elevator tickets unchanged and minted no received lot. `applyHaulWorkOrder` is the only lot-moving path and uses `haulReceiptLotId`/`hasHaulReceipt` idempotency. | probe `immediateHaul`; `crop-haul.ts:88-98,467-535` | runtime-probed + source-verified |
| **Effective** | `haulLoadGate` enforces truck capabilities, payload, GVW and 3-axle spring-frost limit; `haulComplianceVerdict` enforces GVW/axle/payload again at activation; `operatorQualifiedForOperation` enforces skill + `cdlGateForHaul` and the farm-exemption distance. `schedule_delivery`/`haul_load` enforce receiver capacity. None of those checks are skipped by the hire because the hire has no delivery effect. | `crop-haul.ts:391-452`; `scheduler/index.ts:275-395,431-500`; `logistics.ts:1019-1200` | source-verified |
| **Observable & recoverable** | Observation distinguishes "capacity booked" (`recordedOnly`, `nextEnablingTool:'haul_load'`) from "grain delivered" (delivery work-order/inventory state); settlement notice names the real delivery tools. `haul_load` failures carry specific codes (`SLOT_REQUIRED`, `PAYLOAD_EXCEEDED`, `GVW_BREACH`, `SPRING_FROST_AXLE_LIMIT`, `INSUFFICIENT_INVENTORY`). | `observe-views.ts:8112-8186`; `coop-system.ts:1542-1579`; `logistics.ts:1157-1200` | source-verified + runtime-probed |
| **Settled & durable** | The hire posts only contractor expense; the actual haul posts freight/ticket/inventory via `applyHaulWorkOrder` and `schedule_delivery`; no double-charge path from the hire. | `hire-contractor.ts:1450-1508`; `crop-haul.ts:467-535` | source-verified |
| **Repeatable & economical** | Immediate hire requires a `lotId`/`bushels` and echoes them even though it moves nothing (F-09 Low); this does not bypass any gate. No full delivery cycle was runtime-probed. | probe `immediateHaul`; `hire-contractor.ts:917-958,1534-1541` | runtime-probed + source-verified |

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Outcome |
|---|---|---|---|
| No grain movement from booking | `hire-contractor.ts` recorded-only path; probe | runtime-probed | pass |
| No receiver capacity bypass | `schedule_delivery`/`haul_load` gates | source-verified | pass |
| Truck payload/GVW/axle gates | `haulLoadGate`, `haulComplianceVerdict` | source-verified | pass |
| CDL/farm-exemption gate | `cdlGateForHaul` in `operatorQualifiedForOperation` | source-verified | pass |
| No caller delivery label converts hire | `hire-contractor.ts` does not read `dest` into inventory; probe | source-verified + runtime-probed | pass |
| Observation separates booked vs delivered | `recordedOnly`, `nextEnablingTool`, `CONTRACTOR_BOOKING_SETTLED` notice | source-verified + runtime-probed | pass |
| Immediate hire lot/bushels friction | `hire-contractor.ts:917-958,1534-1541` | runtime-probed | F-09 Low |

## Findings

- **F-09 (Low)** requires and echoes lot/bushels/distance fields on a recorded-only hire; no gate bypass was found.

## Stage verdict

**Fully functional.** The real delivery gates remain on the delivery path; a `hauling` booking has no hidden inventory effect and no caller-supplied label can convert it into delivery. (No delivered cargo was runtime-probed; gates are source-verified.)

