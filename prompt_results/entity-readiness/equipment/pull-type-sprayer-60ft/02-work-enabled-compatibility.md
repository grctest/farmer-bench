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

A `spray` order binds the implement to a tractor of at least 75 hp, an operator with spray credentials, a labelled chemical and a crop; `checkMachineConfigure` enforces the horsepower floor and capability, and attach switching costs 0.5 h at 8 kph.

## Entity-specific checks

- An underpowered tractor is refused with `IMPLEMENT_INCOMPATIBLE`.
- The 18.3 m boom cannot work unattached, without chemical or without a crop.

## Findings

- No stage-specific finding beyond the pack-wide items in findings-and-fixes.md.

Back to the [pack index](../README.md).
