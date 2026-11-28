# Stage 2 — Knob inventory

Every knob that changes observations (prices, rules, catalog, calibration) should be enumerated from a seeded run.

## What works

`FairnessModelEvidence` pins `seedSetHash`, `startStateHash`, `promptHash`, `rulesHash`, `toolsHash`, `settingsHash` and five explicit knobs: `inspectionProbability`, `stance`, `difficulty`, `observability`, `perturbation` (`gates.ts:45-58`). `evaluateFairness` requires all five non-null (`:308-332`). `assertFairnessSettings` pins the same set (`disclosure.ts:136-149`). `[runtime-probed]` pinned knobs pass V1 with a verifier; all-null knobs fail.

## What is broken or missing for an AI agent

Prices/catalog/calibration have no dedicated fields; they affect observations only indirectly through `rulesHash`/`settingsHash`/`startStateHash`. A change to a catalog value that is not reflected in those hashes would not be detected by V1.

## How to fix it

Add explicit `catalogHash` and `calibrationHash` fields to `FairnessModelEvidence`, pin them in `assertFairnessSettings`, and require them in `evaluateFairness` (with a backwards-compatible optional phase if needed).

## Evidence

[source-verified] `gates.ts:45-58,286-332`; `disclosure.ts:107-152`. [runtime-probed] nullKnobs V1 fail / pinned V1 pass.
