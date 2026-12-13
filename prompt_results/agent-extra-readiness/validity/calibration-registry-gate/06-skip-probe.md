# Stage 6 - Skip probe

Omit the artifact one path consumes and see whether the other path still publishes.

## Probes (static)

| Omitted artifact | Registry path | Band path | Publication (`evaluatePublicationGate`) |
|---|---|---|---|
| `--calibration-evidence` (V8 file) | unaffected | V8 evidence absent -> `gates.ts:512-517` emits `missing()` -> V8 fails | **Blocked** |
| `v8.metrics` entries for red bands | unaffected | V8 passes on the remaining metrics (`gates.ts:906-927`) | **Publishes** while registry would block |
| `acceptanceGate` field in the V8 file | unaffected | ignored by `parseCalibrationEvidence` (`evidence.ts:521-562`) | **Publishes** even if the recorded gate was `ok: false` |
| registry claims (not an input to V8) | not run | unaffected | **Publishes** - registry verdict is never consulted |
| `--report-only` on a blocked calibration report | exits 0 | exits 0 | The `--evidence-out` file is still written (`scripts/calibration-report.ts:1387-1408`) and can be consumed later |

## What works

Omitting the V8 artifact entirely fails V8, because a missing mandatory evidence section is a failing gate (`src/farmbench/validity/gates.ts:512-517,1000-1002`).

## What is broken or missing for an agent

1. The registry verdict is skippable by construction: nothing in the publication path consumes it.
2. A recorded failing acceptance gate is discarded on parse, so a blocked artifact becomes publishable input.
3. `--report-only` plus `--evidence-out` yields exit 0 and a written artifact from a blocked report.

## How to fix

- Include both verdicts in the V8 evidence and reject a file whose recorded gate is not `ok`.
- Do not write `--evidence-out` when blocked, or mark and reject it.
- Remove or restrict `--report-only` for evidence-producing runs.

## Evidence class

Source-verified static probe. Runtime not re-probed.
