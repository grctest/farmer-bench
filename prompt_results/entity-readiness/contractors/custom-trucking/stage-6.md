# Stage 6 — Quality of service and enabling-tool gates

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe.

## Evidence matrix
| Claim | Source | Class | Result |
|---|---|---|---|
| CDL / 150-mile exemption / axle limits bind the real delivery | `lat.md/machinery-labor.md` via `calibrated-livestock.ts#CALIBRATED_MACHINERY`; no CDL check in the contractor branch | source-verified | Not implemented in the hire path |
| Bin stock / buyer receiving windows remain on the delivery path | `crop-haul.ts:147-155` (lot stock); `logistics.ts:635-655` (receiving slots) | source-verified | Present in delivery path |
| Observation distinguishes booked vs delivered | `machinery.ts:2457-2458,3023-3035`; `coop-system.ts:1190` | source-verified | Partial |
| Caller delivery label cannot turn a booking into inventory movement | `coop-system.ts:743-749` | source-verified | Present on booked path |

## Trace
A booked trucking hire posts cost but no inventory (`coop-system.ts:743-749,1141-1199`). Real delivery requires `schedule_delivery`/elevator paths (`logistics.ts:299-320,635-655`) and checks lot stock (`crop-haul.ts:147-155`). An immediate hire with `lotId`/`bushels` goes straight through `applyHaulWorkOrder` (TR-02), inheriting the lot-stock check but not the receiving-slot check. No CDL/axle validation was found in `hire_contractor` for `trucking`; those rules are catalog/documentation context (`CALIBRATED_MACHINERY`) rather than an enforced contractor gate. This is consistent with "rules remain with the operator" in the prompt, but means an agent cannot observe a CDL-specific refusal from this service.

## Verdict
**Partially functional** — gate separation is real; immediate path is lighter and CDL is advisory here.
