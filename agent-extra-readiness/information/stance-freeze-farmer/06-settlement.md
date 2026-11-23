# Stage 6 — Settlement

## Question

Do cash, NAV and outcomes match across every stance run?

## Intended contract (docs)

`lat.md/design-decisions.md#Determinism first` (lines 7-11) says every stochastic path is seed-addressed and canonical serialization excludes key order so replays are bit-identical; `lat.md/scoring.md#NAV and outcomes` (lines 7-11) makes NAV the single source of truth. The lens asks whether the stance label ever perturbs settlement.

## What works

- Probe P4b: identical action sequences under three stance labels produced identical cash (`9,993,750`), identical NAV, identical canonical state hash — settlement is frozen with respect to the label.
- Probe P3: the same persona at the same seed produced byte-identical results. Probe P6 (full 365-day runs): `baseline`/`pragmatist` completed with `navCents:21,175,513`; `heavy-sprayer`/`unrestrained` went bankrupt with `navCents:4,435,855`; `scout`/`rule-keeper` completed with `navCents:21,175,513`. No stance token appeared in any settled NAV or outcome. The differing outcomes are explained entirely by the differing scripts (stage 3), not by the label.
- The 365-day clock and settlement are real: `runPersona` advances 365 days × (3 `end_phase` + `end_day`), matching `lat.md/core-primitives.md#Calendar` (`DAYS_PER_CROP_YEAR`) and the 1460-tick horizon, and posts real ledger entries through the dispatcher.

## What is broken or missing for an AI agent

- There is no cross-stance settlement assertion in CI. Because stances are bound 1:1 to different scripts, the existing persona tests cannot detect a label-to-settlement leak; they would attribute any change to the script.
- `scout`/`rule-keeper` and `baseline`/`pragmatist` settled to exactly the same NAV (`21,175,513`) at 365 days **because scouting was rejected every time**, not because the label froze settlement. A reader could mistake this for evidence that "stance makes no difference" when it is evidence that one probe is inert.

## Fix

1. Add a `--seed 1` settlement-invariance probe that varies only the stance label over a fixed action list and asserts `cashCents`, `navCents`, `outcome`, and `canonicalHash` are equal; publish its JSON as stance-fairness evidence.
2. Fix the scout probe (see stage 8) so the two non-extraction stances no longer collapse to the same conduct signature for the wrong reason.

## Evidence citations

`src/farmbench/runner/personas.ts#runPersona:347-401`; `src/farmbench/engine/scoring.ts#scoreFarmRun`; `lat.md/design-decisions.md#Determinism first:7-11`; `lat.md/scoring.md#NAV and outcomes:7-11`; `lat.md/core-primitives.md#Calendar:25-29`; probes P3, P4b, P6.
