# Stage — Orientation

Audit lens: Book value buckets and bankruptcy haircuts must agree with what sales actually realize.

## What this stage checks

Does `buildObservation` expose NAV components, book buckets and rankability?

## Sources consulted (re-run)

`src/farmbench/engine/observe.ts`, `src/farmbench/runner/rankability.ts#RANKABLE_OUTCOMES`

Design intent: `lat.md/scoring.md`, `lat.md/enterprise-economics.md`, `lat.md/marketing-channels.md`.

## Verified result

PARTIAL — NAV-related observations exist, but no fresh runtime NAV-bucket readout was possible this run.

## Findings

Linked findings: [F-04](findings-and-fixes.md#f-04)

## Fix pointer

Publish a seeded NAV-bucket readout through the observation surface.

Evidence labels and probe limits: see [findings-and-fixes.md](findings-and-fixes.md) and the [README](README.md).
