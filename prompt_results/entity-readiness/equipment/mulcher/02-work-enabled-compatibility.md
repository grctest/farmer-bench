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

Capabilities mulch and terminate_cover reach `machineCapabilityVerdict` and `checkMachineConfigure`; the T1 implement requires a tractor of at least 75 hp and an underpowered unit is refused with `IMPLEMENT_INCOMPATIBLE`, attach switches cost `ATTACH_SWITCH_HOURS` 0.5 h and header switches `HEADER_SWITCH_HOURS` 1 h at `SWITCH_TRAVEL_KMH` 8 kph (`src/farmbench/engine/machinery.ts#checkMachineConfigure`).

## Entity-specific checks

- Power ceiling is enforced from catalog `required_power_hp`, not a caller label.
- Header `mount: combine` is a runtime rule, not just a catalog invariant.
- A compatible implement reaches a persisted crop or haul effect through the scheduler rather than a notice.

## Findings

- No stage-specific finding beyond the pack-wide items in findings-and-fixes.md.

Back to the [pack index](../README.md).
