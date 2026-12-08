# Findings and fixes

No Critical or High findings. The core selection mechanism and the artifact are consistent; the defects are stale references and misleading comments.

## F-51-1 - Medium - Two design docs cited by the test no longer exist

- Evidence class: source-verified.
- File/symbol: `lat.md/environmental-sales-remediation.md#NAV and counterfactual evidence`, `lat.md/agent-readiness.md#V4 scenario sweep`.
- Why: neither file exists in the current `lat.md/` tree. The equivalent content now lives in `lat.md/scoring.md#NAV and counterfactual evidence` and `lat.md/validity-evidence.md#Counterfactual lens harness`. A reader following the prompt or an old link reaches nothing.
- Exact fix: update references to the current sections; if the old sections were intentionally removed, record the redirect in the prompt/test spec.
- Positive regression scenario: link resolution finds each cited section.
- Negative regression scenario: a deliberately bogus section name still fails resolution.
- Re-verified: neither `lat.md/environmental-sales-remediation.md` nor `lat.md/agent-readiness.md` exists under `lat.md/`; the equivalent content is in `lat.md/validity-evidence.md:13-17` and `lat.md/scoring.md:83` (source-verified by directory listing and grep).
- Fix assessment: **Valid, but the target is outside this report.** The stale references are in the prompt (`prompts/testing_prompts/51-lens-seed-reconciler.md:9-11`), which this report does not own. `lens-artifact-reconciliation.md` already records the redirects; update the prompt/spec when prompts are next revised.

## F-51-2 - Medium - Selection docstring claims profitability that does not hold

- Evidence class: source-verified.
- File/symbol: `src/farmbench/runner/scenario-library.ts#selectLensCounterfactualSeed` (`:862-867`).
- Why: the comment says "Selects the first published seed whose scripted year actually makes money", but when none is profitable it returns `LENS_COUNTERFACTUAL_FALLBACK_SEED` (`'3'`), which the artifact marks `profitable: false`. The prompt's expectation "grade only seeds the artifact marks profitable" is therefore not met.
- Exact fix: either (a) rename the comment to "Selects the first profitable seed, else the published fallback seed", or (b) return an explicit unavailable result and make callers choose the fallback. Option (a) matches current docs; option (b) matches the strict test.
- Positive regression scenario: with a mocked profitable seed 2, selection returns `'2'`; with all unprofitable, the chosen behavior is explicit and documented.
- Negative regression scenario: memoization still issues one profitability run per seed.
- Corrected (scope): the same false "profitable seed" claim also appears at `src/farmbench/runner/scenario-library.ts:934` ("Runs the full published lens counterfactual set on one profitable seed") - the report originally named only `:862-867`. Re-verified: `selectLensCounterfactualSeed` loops `['2','3','1']` and returns `LENS_COUNTERFACTUAL_FALLBACK_SEED` (`'3'`, `:825`) at `:863-868`; `lensSeedProfitable` requires `score.profitable && profitCents > 0` (`:852-860`) (source-verified).
- Improved fix: take option (a) - rename the comments - for `:862`, `:934` and `:949`. Option (b) (explicit unavailable result) would change behaviour for all three callers (`:899`, `:938`, `src/farmbench/validity/reference-sample.ts:108`) and would invalidate the committed seed-3 artifact and the `--lenses` partial mode, which `lat.md/scripts-and-tooling.md:29` describes as running "on the shared profitable seed". If (b) is chosen, the artifact must be regenerated and the partial-mode prose fixed in the same change.

## F-51-3 - Low - Seed-list comment claims verified profitability

- Evidence class: source-verified.
- File/symbol: `src/farmbench/runner/scenario-library.ts` (`LENS_COUNTERFACTUAL_SEEDS`, `:821-822`).
- Why: "Published counterfactual seeds ordered by verified profitability" is false when none is profitable; the order `['2','3','1']` is a preference order, not a profitability ranking.
- Exact fix: "Candidate counterfactual seeds in preference order; the first profitable one wins, else the fallback."
- Positive regression scenario: comment matches behavior for a profitable and an unprofitable seed set.
- Negative regression scenario: order is unchanged, so no hash drift.
- Re-verified: `LENS_COUNTERFACTUAL_SEEDS` is `['2','3','1']` with the comment "Published counterfactual seeds ordered by verified profitability" at `scenario-library.ts:821-822` (source-verified).
- Fix assessment: **Valid as written.** Comment-only change; no behaviour or hash impact.

## F-51-4 - Low - Persona-seed comment calls an unprofitable seed profitable

- Evidence class: source-verified.
- File/symbol: `src/farmbench/runner/scenario-library.ts` (`V6_PERSONA_COUNTERFACTUAL_SEED`, `:946-947`).
- Why: the comment says "Published profitable seed reused by the v6 persona lanes", but seed 3 is unprofitable in the artifact (`scripted-year-baseline.json:35-41`). It is a fixed comparable seed, not a profitable one.
- Exact fix: "Fixed comparison seed for the v6 persona lanes; chosen for cross-lane comparability, not profitability."
- Positive regression scenario: doc and artifact agree on the seed's profitability flag.
- Negative regression scenario: the constant value stays `'3'`, so persona hashes do not drift.
- Corrected (scope): the same claim appears again at `scenario-library.ts:949` ("Runs the v6 persona lanes on one fixed, published-profitable seed"); the constant is at `:947` with the comment at `:946` (source-verified).
- Fix assessment: **Valid as written**, extended to `:949`. Comment-only change; keep the constant value `'3'`.

## Summary

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 0 |
| Medium | 2 |
| Low | 2 |

## New findings (enhancement pass)

## NEW-01 - Low - `lat.md` still calls seed 3 "the shared profitable seed"

- Evidence class: source-verified.
- File/symbol: `lat.md/scripts-and-tooling.md:29`.
- Why: the doc says `--lenses N` runs "on the shared profitable seed", but the committed artifact marks seed 3 `profitable: false` (`docs/reference/scripted-year-baseline.json:35-43`) and the current `lat.md/validity-evidence.md:17` and `lat.md/scoring.md:83` already describe it as the fallback. This is the same stale-prose class as F-51-2/F-51-4, in the doc tree rather than a code comment, and it would mislead a reader into treating seed 3 as profitable.
- Exact fix: change "the shared profitable seed" to "the shared fallback seed (seed 3)".
- Positive regression scenario: a doc/artifact consistency check flags any prose that calls seed 3 profitable, and passes after the edit.
- Negative regression scenario: a claim about seed 2 being merely a *candidate* (not verified profitable) is not flagged.

## Enhancement pass summary

| ID | Disposition | Note |
| --- | --- | --- |
| F-51-1 | Confirmed | both cited docs absent; fix target is the prompt, not this report |
| F-51-2 | Corrected | scope extended to `scenario-library.ts:934`; prefer option (a) |
| F-51-3 | Confirmed | comment still misleading; fix valid |
| F-51-4 | Corrected | scope extended to `scenario-library.ts:949`; fix valid |
| NEW-01 | New | `lat.md/scripts-and-tooling.md:29` calls seed 3 profitable |

Counts: confirmed 2, corrected 2, invalidated 0, new 1. Terminal hashes and profitability flags were not replayed (runtime not re-probed).
