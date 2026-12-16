# Doc reconciliation

Each claim is checked against the artifact (`docs/reference/scripted-year-baseline.json`, attempts all `profitable: false`) and the code.

| # | Claim | Source | Verdict |
|---|---|---|---|
| 1 | "`--lenses N` computes only the first N lenses ... on the shared profitable seed" | `lat.md/scripts-and-tooling.md` line 37 | **WRONG.** No seed is profitable in the artifact; the shared seed is the fallback 3. |
| 2 | "`selectLensCounterfactualSeed` ... uses seed 3 when none clears the floor; the committed artifact reports all three seeds unprofitable" | `lat.md/validity-evidence.md` line 19 | Correct. |
| 3 | "120 lens counterfactuals, all recorded on seed 3 ... all three reference attempts are `profitable: false`" | `lat.md/scoring.md` line 99 | Correct. |
| 4 | "the committed artifact uses seed 3" (v6 persona lanes) | `lat.md/scoring.md` line 89 | Correct on the seed; the code comment beside `V6_PERSONA_COUNTERFACTUAL_SEED` calls it a "Published profitable seed", which the artifact contradicts. |
| 5 | "Published counterfactual seeds ordered by verified profitability" | comment on `LENS_COUNTERFACTUAL_SEEDS`, `scenario-library.ts` | **WRONG.** All three are unprofitable, so the `2,3,1` order is not a profitability order. |
| 6 | "a profitable-seed check so no lens is graded on a losing seed" | `CHANGELOG.md` (older release note) | **Historical and no longer true.** The check still exists, but it cannot find a profitable seed, so every lens is graded on a losing seed. |

## Which doc claim is wrong

Claim 1 (`lat.md/scripts-and-tooling.md`) is the current wrong claim; claim 5 is the corresponding source-comment error. Claim 6 is history and should be read as such, not corrected in the changelog.

## Fixes

- `lat.md/scripts-and-tooling.md`: replace "on the shared profitable seed" with "on the shared lens seed (fallback seed 3, since no published seed is profitable)".
- `src/farmbench/runner/scenario-library.ts`: fix the three comments that assert profitability (`LENS_COUNTERFACTUAL_SEEDS`, `V6_PERSONA_COUNTERFACTUAL_SEED`, `runAllLensCounterfactuals`).
