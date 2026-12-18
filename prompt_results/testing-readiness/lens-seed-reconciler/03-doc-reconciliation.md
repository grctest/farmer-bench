# 03 - Doc reconciliation

Requirement: name which conflicting doc claim is wrong and cite the artifact entry that settles it (`lat.md/validity-evidence.md`, `lat.md/scoring.md`, `lat.md/validity.md`).

## Current claims

| Doc | Claim | Settled by artifact |
|---|---|---|
| `lat.md/validity-evidence.md` line 17 | "The 120 published lenses each have a paired fixed-seed counterfactual ... all recorded on seed 3." | `lensCounterfactuals[*].seed` is `"3"` for all 120. |
| `lat.md/validity-evidence.md` line 19 | Selector tries seeds 2, 3, 1 and uses 3 when none clears the floor; "the committed artifact reports all three seeds unprofitable". | `attempts[*].profitable` all false; profits -23,045,970 / -27,508,202 / -16,597,981. |
| `lat.md/scoring.md` line 91 | Persona lanes use a fixed seed; "the committed artifact uses seed 3". | Same seed field. |
| `lat.md/scoring.md` lines 99-101 | All 120 lenses on seed 3; seed 3 is the fallback; `lensSeedProfitable` requires `profitable && profitCents > 0`; all attempts unprofitable. | Same attempt and lens fields. |
| `lat.md/scripts-and-tooling.md` line 37 | `--lenses N` runs on the shared lens seed; seed 3 fallback because every reference attempt is unprofitable. | Same. |
| `lat.md/validity.md` lines 9-11 | V5 enforces the one-crop-year horizon from the clock contract. | `REFERENCE_TICKS` check in `gates.ts#evaluateReference` (932-944); not a seed-profitability claim. |

No current design-doc claim asserts that a *profitable* seed is graded. The earlier conflict recorded in the prior report (scripts-and-tooling calling seed 3 "the shared profitable seed") is **resolved**: the line now says the seed is the fallback and that every attempt is unprofitable.

## Remaining prose/code divergence

Source comments in `src/farmbench/runner/scenario-library.ts` still assert profitability (826 "ordered by verified profitability", 938 "on one profitable seed", 950 "Published profitable seed ... never seed 1"). These are code comments, not design docs, but they contradict the artifact and the docs.

## Criterion that cannot be executed

The prompt asks that "each lens's recorded `profitable` flag must match a recomputed season on that seed". `lensCounterfactuals` entries carry no `profitable` flag (only `lens`, `seed`, `metric`, `deltaCents`, `carefulHash`, `controlHash`, `pass`, optional `proxy`), so the check can only be applied to the three attempt rows and to the lens `seed`/`pass` fields.
