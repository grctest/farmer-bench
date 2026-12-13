# Stage 1 - Orientation

From the docs, list every artifact field that must be recomputed: finalHash, outcome, NAV, profit and harvested-lot counts.

## Documented contract

- `lat.md/validity-evidence.md#Baselines`: `docs/reference/scripted-year-baseline.json` records the deterministic 365-day scripted result for three fixed seeds; `scripts/check-reference-year.ts` verifies committed opening/terminal NAVs, profit cents, harvested-lot counts and hashes against a fresh dispatcher run. `PUBLISHED_PROFITABILITY_FLOOR_CENTS` (1 cent) makes a published `profitable: true` flag fail closed if recomputed profit is below the floor, and also fails a recomputed profit at or above the floor published as unprofitable.
- `lat.md/validity.md#Publication gates`: V5 (`evaluateReference`) enforces the one-crop-year horizon (`REFERENCE_TICKS = 365 × phases`), and a policy claiming a different horizon, a non-finite NAV or an infeasible farm fails closed.
- `lat.md/scripts-and-tooling.md#Static type and module gates`: `check-reference-year.ts` recomputes the scripted 365-day reference and fails on hash, outcome or profitability drift; `bun run reference:year` regenerates the artifact.
- `lat.md/scripts-and-tooling.md#Calibration and release`: `runReleaseWorkflow` runs the reference-year drift step as part of `RELEASE_COMMANDS`.

## Recomputed-field inventory

| Artifact field | Source in artifact | Checked by `check-reference-year.ts`? |
|---|---|---|
| `attempts[].finalHash` | `reference-year-common.ts:55` | Yes (`check-reference-year.ts:176-183`) |
| `attempts[].outcome` | `reference-year-common.ts:49` | Yes (`check-reference-year.ts:191-199`) |
| `attempts[].openingNavCents` | `reference-year-common.ts:50` | Yes (`check-reference-year.ts:200-219`) |
| `attempts[].terminalNavCents` | `reference-year-common.ts:51` | Yes |
| `attempts[].profitCents` | `reference-year-common.ts:52` | Yes |
| `attempts[].harvestedCropLots` | `reference-year-common.ts:54` | Yes |
| `attempts[].profitable` | `reference-year-common.ts:53` | Yes, plus floor consistency (`check-reference-year.ts:159-173`) |
| `years` | `reference-year.ts:62` | Yes (`check-reference-year.ts:145-149`) |
| `mechanicScenarios[]` finalHash/outcome/ledger/target flow/core | `reference-year.ts:32-45` | Yes (`check-reference-year.ts:289-330`) |
| `mechanicScenarios[]` NAV/profit/seed/toolCodes/targetAccount | `reference-year.ts:34,38-42,44` | **No** |
| `mechanicBands[]` | `reference-year.ts:48-53` | Constants compared (`check-reference-year.ts:262-287`), band itself never applied |
| `lensCounterfactuals[]` | `reference-year.ts:68` | Yes (`assertLensCounterfactualDelta`, `scenario-library.ts:985-1019`) |
| `kind` | `reference-year.ts:56` | Yes (`check-reference-year.ts:142-144`) |
| `scenarioSeed` | `reference-year.ts:65` | Yes (`check-reference-year.ts:259-261`) |
| `schemaVersion`, `driver`, `ruleset`, `days`, `allFields`, `seeds` | `reference-year.ts:57-63` | **No** |

## What works

The documented numeric fields are exactly the ones the committed check compares; the list in the doc matches the code.

## What is broken or missing for an agent

1. Six artifact metadata fields that define what was measured (`driver`, `ruleset`, `days`, `allFields`, `seeds`, `schemaVersion`) are recorded but never compared.
2. The V5 gate is documented beside this evidence but is not fed by it (stage 8).

## How to fix

Validate the full artifact schema on read (stage 3) and emit V5 evidence from the same recomputation (stage 8).

## Evidence class

Source-verified. Runtime not re-probed.
