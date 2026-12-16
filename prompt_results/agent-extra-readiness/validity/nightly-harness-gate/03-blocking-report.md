# Stage 3 - Blocking report

## Fields in the emitted JSON (`kind: 'nightly_gate'`, validity-gates.ts:257-275)

| Field | Source | Notes |
|---|---|---|
| `blocked` | `report.blocked` | true on any failure class below |
| `exampleFailures` | `report.exampleFailures.slice(0,20)` | **truncated to 20** in the JSON; the artifact carries all |
| `metamorphicFailures` | all failing relation ids | |
| `exploitViolations` | flattened exploit sample violations | |
| `driverSamples` | per driver x seed rows | includes `deterministic`, `inBand`, `navCents` |
| `seedSetHash` | `canonicalHash({seeds, exploitSeeds})` | example seeds not included |
| `driversSampled` / `horizonsSampled` / `yearDriversIncluded` | scope disclosure | |
| `artifact` | `buildNightlyArtifact(masterSeed, report)` | schemaVersion 1 + `reportHash` |

## What `blocked` aggregates (nightly-harness.ts:335-343)

`examples === 0`, `driverSamples === 0`, below-minimums (when required), any
example failure, any metamorphic failure, any end-to-end failure, any exploit
sample with `marginHeld !== true`, or any driver sample non-deterministic or
out of band.

## Assessment

The report is complete and reviewable. Truncating `exampleFailures` in the
console envelope is fine because the full list is inside `artifact`, but a
reviewer reading only the top-level JSON sees 20 of possibly thousands.
