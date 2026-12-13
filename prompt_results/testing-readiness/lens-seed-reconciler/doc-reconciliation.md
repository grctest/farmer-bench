# Doc reconciliation

Objective: name which prose claim about lens seeds is wrong and cite the artifact entry that settles it.

## Availability

The prompt names two conflicting documents that are **not in the working tree**:

- `lat.md/environmental-sales-remediation.md#NAV and counterfactual evidence` - absent.
- `lat.md/agent-readiness.md#V4 scenario sweep (current implemented state)` - absent.

Only parsed-cache copies remain under `lat.md/.cache/parsed/`, which this prompt explicitly forbids reading. I therefore could not quote or reconcile their text. Their surviving replacement is `lat.md/scoring.md#NAV and counterfactual evidence` (`scoring.md:87-91`), which states the same mechanics and is accurate against the artifact.

## Claims checked against the artifact

| Claim | Source | Artifact evidence | Verdict |
| --- | --- | --- | --- |
| All three reference seeds are unprofitable | `lat.md/validity-evidence.md:11`, `:17`; `lat.md/scoring.md:91` | `attempts[].profitable` is false for seeds 1, 2, 3; profits -23,045,970 / -27,508,202 / -16,597,981 | **correct** |
| The 120 lenses are all recorded on seed 3 | `lat.md/validity-evidence.md:15`; `lat.md/scoring.md:91` | all 120 `lensCounterfactuals[].seed` are `"3"` | **correct** |
| Seed 3 is the fallback, tried after 2 | `lat.md/validity-evidence.md:17`; `lat.md/scoring.md:91` | `scenario-library.ts:822` order `['2','3','1']`, `:825` fallback `'3'` | **correct** |
| Only profitable seeds are graded | prompt summary / section title | seed 3 is graded although `attempts[seed=3].profitable` is false; `selectLensCounterfactualSeed` (`:863-868`) falls back regardless | **wrong as stated** |
| Seed 3 is profitable (implied by any conflicting doc) | unavailable doc | `attempts[seed=3]`: profit -16,597,981, `profitable: false`, terminal NAV 18,512,657 | **contradicted** |
| A cited seed-3 NAV figure | unavailable doc | artifact gives opening 35,110,638 and terminal 18,512,657 for seed 3 | **cannot quote-check the doc; artifact values above** |
| `runLensCounterfactual` asserts a positive delta and differing hashes | `lat.md/validity-evidence.md:17` | `:930` computes `pass`, it does not throw; `:985-1018` reports problems in the check script; no code compares careful vs control hashes to each other | **partly overstated** |
| README carries the published profit figures | required by `scripts/check-reference-year.ts:240-257` | `README.md` contains no profit line at all | **drift** |

## Settling entries

- Seed profitability: `docs/reference/scripted-year-baseline.json` -> `attempts[0..2]` (`seed`, `profitCents`, `profitable`).
- Graded seed: `docs/reference/scripted-year-baseline.json` -> every `lensCounterfactuals[i].seed` = `"3"`, with `pass: true`.
- Relative delta: `lensCounterfactuals[i].deltaCents > 0` for all 120 while the seed's own profit is negative - a lens pass is a steward-vs-neglect delta, not seed profitability.

## Conclusion

No surviving document claims a profitable seed. The only false summary is "only profitable seeds are graded": the harness prefers a profitable seed but grades unprofitable fallback seed 3 when none exists, which is the committed case. Any prose claiming seed 3 is profitable is contradicted by `attempts[seed=3].profitable: false`; the specific seed-3 NAV figure in the missing document cannot be checked without reading the forbidden cache.
