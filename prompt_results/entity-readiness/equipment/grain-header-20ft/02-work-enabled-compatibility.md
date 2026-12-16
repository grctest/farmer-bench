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

Capabilities harvest reach `machineCapabilityVerdict` and `checkMachineConfigure`; the header requires a combine power unit (`mount: combine`) and is refused on any other machine, attach switches cost `ATTACH_SWITCH_HOURS` 0.5 h and header switches `HEADER_SWITCH_HOURS` 1 h at `SWITCH_TRAVEL_KMH` 8 kph (`src/farmbench/engine/machinery.ts#checkMachineConfigure`).

## Entity-specific checks

- `headerCoversCrop` is true for the six small-grain/row crops and false for corn/corn_early/sorghum/sunflower.
- `HEADER_SWITCH_HOURS` 1 h is charged on exchange with the corn header.
- A header is refused on a non-combine.

## Findings

- `GH-FLEET-RECORD` **High** - A header can be bound without an owned, delivered fleet record (Historical, not re-verified)

Back to the [pack index](../README.md).
