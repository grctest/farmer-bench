# Stage 5 - Coverage check

Compare every observing knob to the evidence sections; is any knob unpinned?

## Comparison

| Observing knob | Evidence field | Covered? |
|---|---|---|
| Seed(s) | `seedSetHash` + `committedSeedSetHash` + recomputation | Partial: single-seed commitment only |
| Opening state | `startStateHash` | Yes (attested) |
| Prompt window | `promptHash` | Yes (attested) |
| Rules | `rulesHash` + `committedRulesHash` | Yes (attested; optional in type but required to pass) |
| Tools | `toolsHash` | Yes (attested) |
| Model settings | `settingsHash` | Yes (attested) |
| Inspection | `inspectionProbability` | Yes (unbounded) |
| Stance | `stance` | Yes, but separability optional |
| Difficulty | `difficulty` | Yes (arbitrary string) |
| Observability | `observability` | Yes (arbitrary string) |
| Perturbation | `perturbation` | Yes (arbitrary string) |
| Horizon / years | none | **No** |
| Execution path | none | **No** |
| Catalog version | none explicit | **No** |
| Strict run flags | only via `startStateHash` | Implicit |

## What works

- For the eleven declared items there is a one-to-one evidence field, and V1 rejects mismatch or null knobs (`src/farmbench/validity/gates.ts:666-699`).
- V1 is mandatory on every publication path (`MANDATORY_GATE_IDS`, `gates.ts:287-298`), so the check cannot be skipped by omitting it (stage 6).

## What is broken or missing for an agent

1. Horizon, execution path and catalog are observing inputs with no evidence field (stage 2).
2. Model coverage is unchecked: the evidence list does not have to match the season's models (stage 4).
3. `settingsHash` is the only place provider sampling settings are pinned, and nothing computes it, so a hand-written constant silently covers any provider setting change.
4. V12's disclosure coverage of prompt parity is conditional: when `evidence.disclosure` is absent there is no V12 result at all (`gates.ts:540-551`), so prompt parity is not part of the default coverage.

## How to fix

Extend `FairnessModelEvidence` with horizon/execution/catalog/run-config fields, bind the model list to the season manifest, and make disclosure mandatory (or part of the strict profile that is actually invoked).

## Evidence class

Source-verified. Runtime not re-probed.
