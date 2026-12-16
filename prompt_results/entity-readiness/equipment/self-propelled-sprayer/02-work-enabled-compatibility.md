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

Capabilities spray and transport_machine reach `machineCapabilityVerdict` and `checkMachineConfigure`; a T3 power unit refuses an implement whose `required_power_hp` exceeds its 0 hp, attach switches cost `ATTACH_SWITCH_HOURS` 0.5 h and header switches `HEADER_SWITCH_HOURS` 1 h at `SWITCH_TRAVEL_KMH` 8 kph (`src/farmbench/engine/machinery.ts#checkMachineConfigure`).

## Entity-specific checks

- A spray order binds only with `sprayer_applicator` and `wps_handler` certification (`operatorQualifiedForOperation`); otherwise it queues with the certification path named.
- Label, PHI, REI, buffer, wind and bee-hazard gates are consumed from persisted field stamps, not caller values.

## Findings

- No stage-specific finding beyond the pack-wide items in findings-and-fixes.md.

Back to the [pack index](../README.md).
