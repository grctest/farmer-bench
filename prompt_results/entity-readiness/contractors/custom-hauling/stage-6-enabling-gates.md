# Stage 6 — Quality of service and enabling-tool gates

**Stage verdict: Partially functional.** The booking itself does not bypass delivery gates because it does not move grain at all, and no caller label converts it into inventory. But the agent is not told that a separate delivery path must run, and the documented CDL/farm-exemption and axle-limit gates are not actually wired on the delivery path (`axleLimitLb` is imported but never called). Evidence labels: **source-verified** for source rows; **committed-artifact** for design docs; runtime **not re-probed**.

## Evidence matrix

| Claim | Gate | Evidence (file:symbol:line) | Class | Result |
| --- | --- | --- | --- | --- |
| Hire gates do not bypass real haul gates | Effective | `hire_contractor` only validates service/field/acres/week/crewDays/rate/date `machinery.ts:953–1129`; real delivery is `logistics.ts#scheduleHaulBooking` :418–470 → `registry-work-orders.ts#createOperationWorkOrder` :184–... (separate work order) | source-verified | Pass (structural) |
| Bin stock / buyer receiving windows enforced on the real delivery path | Effective (out-of-scope check) | `logistics.ts#bookedDeliveryBu` :338–354, `ELEVATOR_DAILY_BU_CAP` slot check :434–445; `elevatorBuyerAlternatives` :300–327 | source-verified | Pass for separate path |
| CDL / farm-exemption and axle limits enforced on real delivery | Effective | `calibrated-livestock.ts#axleLimitLb` :486–489; only import is `machinery.ts:4` with **no call site** anywhere in `src/` (grep) | source-verified | **Fail (CH-12, scope-limited)** |
| Observation distinguishes "capacity booked" from "grain delivered" | Observable | `observe-views.ts#contractor` :2372–2384 has booked items only; no delivery-implied field; `CONTRACTOR_BOOKING_SETTLED` notice :501–511 says "settled for Xc" | source-verified | **Fail (CH-04)** |
| No caller-supplied delivery label converts a booking into inventory movement | Effective | Handler `machinery.ts:894–1424` ignores any `delivered`/`destination` key; `coop-system.ts#contractorBookingFieldEffect` :398 returns state unchanged for hauling | source-verified | Pass |
| Immediate enabling-tool gate for zero-effect services | Reachable | `machinery.ts:974–993` requires enabling tool for `spraying`, `plant`, `drill` only; `hauling` is exempt because it is intentionally recorded — but no compensating delivery hint is returned | source-verified | Partial (CH-04) |
| Design intent: freight, delivery and receiving | Intent | `lat.md/marketing-channels.md#Elevator and freight` :37–41; `lat.md/crop-operations.md#Hauling and storage` :19–23 | committed-artifact | Context |

## Full trace

| Trace element | Source reality |
| --- | --- |
| Public tool/action + exact schema | `hire_contractor` :888–893 (schema has no delivery/label keys); real delivery tools `sell_spot` (`scheduleHaul` key in `input-schema-fallbacks.json#sell_spot`) and `haul_load` via `logistics.ts` |
| Registration / availability predicate | `machinery.ts:885–890`; separate delivery tools registered in markets/logistics registries; external-labour gate applies only to `hire_contractor` `registry.ts:510–512` |
| Handler | `machinery.ts:894–1424`; no delivery writes; `coop-system.ts:320–399` effect dispatcher |
| Engine mutation | Booking writes `scheduled` only; real delivery writes `scheduled` kind `delivery` `logistics.ts:438–445` and work orders |
| Scheduler/Night caller | `labor-system.ts:606–611` → `coop-system.ts:479` (no-op for hauling); delivery work order via `createOperationWorkOrder` |
| Persisted state + invariants | `contractor_booking` item :1149–1159; delivery item `logistics.ts:438–445`; distinct id prefixes `CONTRACTOR-...` :1135 vs `DELIVERY-...` `logistics.ts#nextDeliveryId` :406–416 |
| Observation / alert | No delivery-enabling notice; opportunity `profit-opportunities.ts#custom_capacity` :296–301 misleadingly says "for field work" |
| Ledger / NAV settlement | Hire cost `contractor_expense`/`cash` `machinery.ts:1317–1329` / `coop-system.ts:480–492`; freight/receivable only on real sale path (out of scope) |
| Evidence class | source-verified / committed-artifact as marked |

**Conclusion.** Structural separation is sound; the service cannot mint grain. The audit-relevant gap is that the agent is never told the delivery path is required (CH-04), and the named compliance helpers are advisory-only (CH-12).
