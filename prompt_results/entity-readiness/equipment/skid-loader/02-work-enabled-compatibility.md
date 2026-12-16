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

Capabilities construct reach `machineCapabilityVerdict` and `checkMachineConfigure`; a T1 power unit refuses an implement whose `required_power_hp` exceeds its 0 hp, attach switches cost `ATTACH_SWITCH_HOURS` 0.5 h and header switches `HEADER_SWITCH_HOURS` 1 h at `SWITCH_TRAVEL_KMH` 8 kph (`src/farmbench/engine/machinery.ts#checkMachineConfigure`).

## Entity-specific checks

- Attachment switch costs `ATTACH_SWITCH_HOURS` 0.5 h at `SWITCH_TRAVEL_KMH` 8 kph.
- `constructAttachmentGate` checks attachment/sub-task fit, overload wear, tip hazard and the operator safety gate.

## Findings

- `SKL-ATTACH-UNOWNED` **Medium** - Configure accepts a catalog attachment the farm does not own (Open)

Back to the [pack index](../README.md).
