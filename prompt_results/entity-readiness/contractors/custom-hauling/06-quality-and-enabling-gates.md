# Stage 6 - Quality of service and enabling-tool gates

**Claim under test:** the recorded-only hire does not bypass real haul gates - CDL or farm exemption, axle limits, load weight, bin stock and buyer receiving windows remain enforced on the actual delivery path; the observation distinguishes "capacity booked" from "grain delivered" and names the next tool; and no caller label converts a booking into inventory movement.

## Verdict: Fully Functional

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| CDL/farm-exemption gate on real haul | `src/farmbench/engine/scheduler/index.ts:73,295-405`; `src/farmbench/engine/task-assignments.ts:319-349` (`cdlGateForHaul`) | source-verified | Pass - on the haul work-order path, not the hire |
| Axle/GVW/payload limits | `src/farmbench/engine/scheduler/index.ts:403-490` (`axleLimitLb`) | source-verified | Pass |
| Real delivery requires a booked lot and delivery path | `src/farmbench/tools/registry/logistics.ts:955-990` (`haul_load` requires a same-day delivery booking) | source-verified | Pass |
| Hire moves no grain | `hire-contractor.ts:788-832,1088-1153` | source-verified | Pass |
| Observation distinguishes booked vs delivered | `src/farmbench/engine/observe-views.ts:4764-4770` (`recordedOnly`, `nextEnablingTool: haul_load`); `hire-contractor.ts:686,1166-1168` | source-verified | Pass in prose flags (`HU-02` is the contradictory payload) |
| Caller label cannot move inventory | no inventory write on the hire path | source-verified | Pass |

## Trace

- **Public tool/action.** `hire_contractor`, `haul_load`, `schedule_delivery`.
- **Registration and availability.** Hire M/A/E; logistics tools phased separately.
- **Handler.** Hire records; logistics moves.
- **Engine mutation.** Hire: ledger only. Delivery: inventory/ buyer storage.
- **Scheduler/Night caller.** Haul work orders go through the scheduler's road-haul gates.
- **Persisted state and invariants.** Truck double-booking and payload checks live in the scheduler.
- **Observation and alerts.** Enabling tool named.
- **Ledger/NAV.** Separate costs.
- **Evidence class.** Source-verified; no runtime probe.

## Findings

No new finding; `HU-02` is recorded in stage 2.
