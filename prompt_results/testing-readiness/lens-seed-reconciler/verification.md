# Verification

## What was verified

- The committed artifact records three attempts, all `profitable: false` (`docs/reference/scripted-year-baseline.json:14-41`).
- All checked lens entries record seed 3; none records `pass: false` or a non-positive delta (grep over the artifact).
- `selectLensCounterfactualSeed` tries `['2','3','1']` and falls back to `'3'` (`src/farmbench/runner/scenario-library.ts:822-867`).
- `lensSeedProfitable` requires `score.profitable && profitCents > 0` (`:852-860`).
- `scoreFarmRun` sets `profitable: profitCents > 0` (`src/farmbench/engine/scoring.ts:1085-1091`).
- `evaluateValidityGates` fails closed on missing evidence (`src/farmbench/validity/gates.ts:439-481`).
- The two docs named by the prompt (`environmental-sales-remediation.md`, `agent-readiness.md`) are absent from `lat.md/`.

## What was not verified

- Replaying all 120 lens pairs and matching `carefulHash`/`controlHash` exactly. This needs the scripted harness and was not run ("runtime not re-probed").
- Recomputing the seed-profitability flags from a live season.
- Whether a published claim passes V-gates in a live release run.

## rg queries used

- `selectLensCounterfactualSeed|lensSeedProfitable|LENS_COUNTERFACTUAL_SEEDS|LENS_COUNTERFACTUAL_FALLBACK_SEED` over `src/farmbench/runner/scenario-library.ts` -> 9 matches.
- `"profitable"` over `docs/reference/scripted-year-baseline.json` -> three attempt flags plus lens section matches.
- `"pass": false` and `"deltaCents": 0|"deltaCents": -` over the artifact -> no matches.
- `^#+ .*Counterfactual lens harness` / `^#+ .*NAV and counterfactual evidence` -> found in `validity-evidence.md:13` and `scoring.md:79`.

## Evidence summary

| Claim | Evidence class | Verdict |
| --- | --- | --- |
| No seed is profitable | committed-artifact | Confirmed |
| Lenses recorded on seed 3 | committed-artifact | Confirmed |
| Fallback grades an unprofitable seed | source-verified | Confirmed |
| Terminal hashes match a replay | not re-probed | Unverified |

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. No live model provider or dispatcher probe was used.

## Enhancement pass

Re-checked each finding against the current tree with read-only file access (no harness replay, no lat CLI, no provider).

- **Re-verified:** `scenario-library.ts:821-868` (seed list, fallback constant, `lensSeedProfitable`, `selectLensCounterfactualSeed`), `:929` (`pass = metric.delta > 0`), `:934` and `:946-949` (repeat "profitable seed" comments); `docs/reference/scripted-year-baseline.json:14-44` (attempts; corrected from `:14-41`), `:411-420` and `:1489-1498` (first/last lens entries); `engine/scoring.ts:1028-1104` (`profitable: profitCents > 0` at `:1091`); `validity/gates.ts:439-481` (missing evidence fails closed); `lat.md/validity-evidence.md:11-17`; `lat.md/scoring.md:83`; `lat.md/scripts-and-tooling.md:29`.
- **Could not be re-verified:** replaying the 120 lens pairs and matching `carefulHash`/`controlHash`, recomputing the profitability flags from a live season, and whether a published claim passes V-gates in a release run - all need the scripted harness ("runtime not re-probed").
- **Queries used:** grep for `selectLensCounterfactualSeed|lensSeedProfitable|LENS_COUNTERFACTUAL_SEEDS|LENS_COUNTERFACTUAL_FALLBACK_SEED|V6_PERSONA_COUNTERFACTUAL_SEED`; grep for `profitable` in scoring/validity docs; targeted reads of the ranges above.
- **Evidence-class summary:** committed-artifact (baseline JSON) and source-verified (code/docs). No runtime-probed evidence. Counts: confirmed 2, corrected 2, invalidated 0, new 1.
