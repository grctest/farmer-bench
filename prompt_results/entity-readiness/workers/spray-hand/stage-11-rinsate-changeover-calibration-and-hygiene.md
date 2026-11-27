# Stage 11 — Rinsate, changeover, calibration and hygiene

**Stage verdict: Partially functional.** Sprayer hygiene and calibration state are real and affect applied rate/quality; not all hygiene detail is consolidated in the worker observation.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | hygiene tools |
| Reachable | PASS | machine state |
| Executed | PASS | rate effect |
| Effective | PASS | real quality |
| Observable and recoverable | PARTIAL | observation partial |
| Settled and durable | PASS | persist |
| Repeatable and economical | PASS | repeatable |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `sprayer-hygiene.ts` / registry | `engine/sprayer-hygiene.ts; tools/registry/sprayer-hygiene.ts` | source-verified |
| `calibrationDaysAgo` input | `tools/input-schema-fallbacks (calibrationDaysAgo)` | source-verified |

## Full trace

- **Handler.** Out-of-tolerance sprayer over-applies. _[source-verified]_

## Consequence

Calibration/cleanout persist on machine/work order; doc-vs-code drift limited to observation breadth.
