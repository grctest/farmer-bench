# Stage 2 - Work enabled and compatibility (payload, GVW, axle, CDL)

## Stage question

Does the truck carry `haul`/`unload_grain`/`transport_machine`, bind only to haul/unload work, and does a haul order check 25-short-ton payload, 80,000 lb GVW, the Feb-Apr 15,000 lb spring axle limit and the 150-mile CDL exemption before binding; and does a legal load move bushels while an over-weight or out-of-exemption order is refused?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | `haul_load` registered once (`registry/logistics.ts:939`). |
| Reachable | Pass | source-verified | Opening truck is delivered. |
| Executed | Pass | source-verified | `haulLoadGate` runs before the order; CDL check at activation. |
| Effective | Pass | source-verified | Payload/GVW/axle refusals are real; settlement moves grain. |
| Observable & recoverable | Pass | source-verified | `PAYLOAD_EXCEEDED`, `GVW_BREACH`, `SPRING_FROST_AXLE_LIMIT` are specific. |
| Settled & durable | Pass | source-verified | Deterministic receipt lot id. |
| Repeatable & economical | Pass (technical) | source-verified | Idempotent haul receipt. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| Payload 25 t | `equipment.json:263` | committed-artifact | Confirmed |
| Haul gate payload/GVW/axle | `src/farmbench/engine/crop-haul.ts:384-452` (`haulLoadGate`) | source-verified | Wired |
| GVW 80,000 lb | `MACHINERY_LIMITS.grossVehicleWeightLb` (`crop-haul.ts:417`) | source-verified | Wired |
| Feb-Apr axle 15,000 lb | `src/farmbench/engine/calibrated-livestock.ts:538,577-581` (`axleLimitLb`) | source-verified | Wired |
| CDL 150 miles | `src/farmbench/engine/task-assignments.ts:214` (`FARM_CDL_EXEMPT_MILES`); `registry-work-order-activation.ts:558`; `scheduler/index.ts:382` | source-verified | Wired |
| Haul settlement | `crop-haul.ts:464` (`applyHaulWorkOrder`) | source-verified | Wired |

## Full trace

- Public tool: `haul_load` (`registry/logistics.ts:939`).
- Handler: `haulLoadGate` (payload/GVW/axle) before booking; activation checks the CDL distance exemption.
- Engine mutation: `applyHaulWorkOrder` moves the lot and posts the handling fee; `applyHaulWorkOrder` in the elevator path settles grade/moisture.
- Scheduler/Night: distance/fuel posting on progress.
- Observation: ticket fields; refusal codes.
- Ledger/NAV: freight/handling; received lot.
- Invariants: lot quantity conserved.

## Source-verified specifics

- The axle check uses 3 axles and `ceil(loadLb / 3)` versus the seasonal limit.
- The CDL exemption is a distance check, not a license item.

## Gaps

- **T25-F02 (Medium)**: `loadLb = bushels * DEFAULT_BUSHEL_WEIGHT_LB` (56) for every crop, so a heavy grain is under-weighed.
