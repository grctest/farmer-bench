# Stage 6 - Quality of service and enabling-tool gates

**Claim under test:** CDL or the 150-mile farm exemption, axle limits, load weight, bin stock and buyer receiving windows remain enforced on the actual delivery path, not the booking; the observation distinguishes booked from delivered and names the next tool; no caller delivery label converts a booking into inventory movement.

## Verdict: Fully Functional

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| CDL/farm-exemption gate on real haul | `src/farmbench/engine/scheduler/index.ts:73,295-405`; `src/farmbench/engine/task-assignments.ts:319-349` | source-verified | Pass |
| Axle/GVW/payload limits | `src/farmbench/engine/scheduler/index.ts:403-490`; `src/farmbench/engine/crop-haul.ts#haulLoadGate` (`:382-400`) | source-verified | Pass |
| Same-day delivery booking required | `src/farmbench/tools/registry/logistics.ts:955-1095` | source-verified | Pass |
| Hire moves no grain | `hire-contractor.ts:788-832,1088-1153` | source-verified | Pass |
| Booked vs delivered distinguished | `src/farmbench/engine/observe-views.ts:4764-4770`; `hire-contractor.ts:686,1166-1168` | source-verified | Pass in prose flags (`TR-02` contradictory fields) |
| Caller label cannot move inventory | no inventory write on the hire path | source-verified | Pass |
| Test-weight authority for payload | `src/farmbench/engine/crop-quality.ts#publishedTestWeightBandForCrop` | source-verified | Pass - payload weights come from the catalog, not caller |

## Trace

- **Public tool/action.** `hire_contractor`, `haul_load`, `schedule_delivery`.
- **Registration and availability.** Hire M/A/E; logistics phased separately.
- **Handler.** Hire records; logistics moves.
- **Engine mutation.** Hire: ledger. Delivery: inventory and buyer storage.
- **Scheduler/Night caller.** Road-haul gates run on haul work orders.
- **Persisted state and invariants.** Truck double-booking and payload checks in the scheduler.
- **Observation and alerts.** Enabling tool named.
- **Ledger/NAV.** Separate costs.
- **Evidence class.** Source-verified; no runtime probe.

## Findings

No new finding; `TR-02` is recorded in stage 2.
