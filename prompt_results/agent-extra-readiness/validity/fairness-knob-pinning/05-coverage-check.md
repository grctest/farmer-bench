# 05 — Coverage check

## Question

Compare every observing knob to the evidence sections; is any knob unpinned?

## Coverage matrix

| Observing knob | V1 field | Recomputed from manifest? | Verdict |
|---|---|---|---|
| seed / seed set | `seedSetHash` | yes (different domain — see 04) | pinned but unsatisfiable |
| start state | `startStateHash` | no | **unpinned** (empty/fabricated passes) |
| prompt | `promptHash` | no | **unpinned** |
| rules / runConfig | `rulesHash` | yes (`attemptRunConfigIdentity.rulesHash`, `--rules-hash`) | pinned |
| tools | `toolsHash` | no | **unpinned** |
| model settings | `settingsHash` | no | **unpinned** |
| inspection probability | `inspectionProbability` | yes | pinned |
| stance | `stance` | yes | pinned |
| difficulty | `difficulty` | yes | pinned |
| observability | `observability` | yes | pinned |
| perturbation | `perturbation` | yes | pinned |
| catalog (prices/crops/calibration) | — (absent) | no | **unpinned** |
| scoring policy | section `committedScoringHash` | yes (`SCORING_POLICY_HASH`) | pinned (section-level) |
| horizon days | — (absent) | no | **unpinned** |
| session span / conversation mode | — (absent) | no | **unpinned** |

## Probe evidence

- `probes/probe-catalog-coverage.seed1.ts`: a catalog price change alters the seed-1 observation hash, but `FairnessModelEvidence` has no `catalogHash`; `attemptRunConfigIdentity` does carry `catalogHash`, so the fact exists but is not consumed by V1.
- `probes/probe-fairness-gate.seed1.ts`: V1 passes with all four hash pins set to `""` and with fabricated values.
- `probes/probe-orientation-inventory.seed1.ts`: `--observability missing` raises `RangeError: unknown observability level: missing`, so one declared observability level cannot be run or pinned at all.

## Is there a coverage check?

- No. There is no registry in `src/farmbench/validity/` that enumerates observation-affecting knobs and requires a V1 field per knob. `evaluateFairness` only inspects the fields that happen to exist on `FairnessModelEvidence`.
- `src/farmbench/validity/coverage-contract.ts#CoverageContractRow` covers exploit/metamorphic coverage (V13), not fairness knob coverage.

## What works

- Every scalar run knob is pinned and recomputed.
- Difficulty/observability/perturbation/seed/rules/scoring are pinned.

## What is broken or missing

- Four hash pins (start state, prompt, tools, settings) are not covered by any recomputation.
- Catalog, horizon and session-span knobs are not covered at all.
- No failing test or gate enumerates the knob set, so a new observing knob can ship unpinned.

## Fixes

- Add a `FAIRNESS_KNOB_COVERAGE` list in `src/farmbench/validity/` that names each observing knob and its V1 field, and fail V1 when one is missing (mirroring `CALIBRATION_SOURCE_EXCLUSIONS`).
- Add `catalogHash`, `horizonDays` and `sessionSpanDays` to the record and its verifier.
- Extend the attempts-manifest recomputation to the four hash pins.

## Status

- Evidence class: `runtime-probed` (seed 1) + `source-verified`
- Outcome: six observing-knob gaps found (four hash pins, catalog, horizon/span)

