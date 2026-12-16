# Stage 2: Work enabled and compatibility (power, mount, crop scope, headers/options)

**Stage verdict: Fully functional** - evidence class **source-verified** (no runtime probe was performed in this audit).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | registered once, provider-visible |
| Reachable | PASS | availability predicate admits the action |
| Executed | PASS | handler routes to the engine writer |
| Effective | PARTIAL | engine variable changes but a dependent read is incomplete |
| Observable and recoverable | PARTIAL | status and codes exist; some next-step hint missing |
| Settled and durable | PASS | posting/invariant path present |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run was executed in this audit |

## Trace

Capabilities harvest and cut_flowers reach `machineCapabilityVerdict` and `checkMachineConfigure`; the T1 implement requires a tractor of at least 55 hp and an underpowered unit is refused with `IMPLEMENT_INCOMPATIBLE`, attach switches cost `ATTACH_SWITCH_HOURS` 0.5 h and header switches `HEADER_SWITCH_HOURS` 1 h at `SWITCH_TRAVEL_KMH` 8 kph (`src/farmbench/engine/machinery.ts#checkMachineConfigure`).

## Entity-specific checks

- `headerCoversCrop` enforces `[cut_flowers, sunflower_flowers]`; a cut on corn, soybean, potato or oilseed `sunflower` is refused, and a combine/corn header/generic mower is refused for a flower cut.
- `WORK_ORDER_OPERATIONS` admits the flower-cut operation and `SPECIALTY_FOR_OPERATION` maps it to a qualifying crew role.

## Findings

- `FC-CUT-SETTLEMENT` **High** - `cut_flowers` is an advertised work-order operation with no crop-scope gate and no settlement (Historical, not re-verified)

Back to the [pack index](../README.md).
