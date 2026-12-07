# Stage: publication gate

## Claim under test

"Two differently configured runs cannot land on the same ranked board."

## Evidence matrix

| Axis | Evidence |
| --- | --- |
| Tool/schema | `ValidityEvidence`, `ValidityGateId` (`src/farmbench/validity/gates.ts`). |
| Registration/availability | `evaluateValidityGates`, `evaluatePublicationGate` (`validity/gates.ts`, `validity/publish-gate.ts`). |
| Handler | `detectAdapterDrift` / `assertSameAdapterEntry` (`src/farmbench/validity/bundles.ts:86-128`). |
| Engine mutation | N/A (read/compare). |
| Scheduler/Night caller | N/A. |
| Persisted state/invariants | Provenance records are the compared inputs. |
| Observation/alert | `Error('adapter drift requires a separate leaderboard entry')` when drift is detected. |
| Ledger/NAV | N/A. |
| Source symbol | `src/farmbench/validity/bundles.ts#detectAdapterDrift`; `src/farmbench/runner/results.ts#adapterConfigDigest`. |
| Evidence class | source-verified |

## Trace

`detectAdapterDrift` compares provider, modelKey, modelSettingsJson, engineBuildHash,
cliRunnerIdentity, rulesHash, catalogHash and scoringHash. It does **not** compare stance,
inspectionProbability, difficulty, observability, perturbation, rulesetId, livestockDetail
or spatialCellM (`bundles.ts:92-115`). `adapterConfigDigest` likewise omits them
(`results.ts:680-694`).

Two runs that differ only in difficulty (which changes starting capital, parcel quality and
event frequency - `lat.md/design-decisions.md`) or in cell size would produce the same
adapter entry unless their `modelSettingsJson` happens to differ.

## Verdict

**Partially functional.** Core hashes are compared and force a separate entry, but several
behaviour-affecting knobs are outside the comparison. See MED-1 in
[findings-and-fixes.md](findings-and-fixes.md).
