# Findings and fixes

No Critical or High findings. The core selection mechanism and the artifact are consistent; the defects are stale references and misleading comments.

## F-51-1 - Medium - Two design docs cited by the test no longer exist

- Evidence class: source-verified.
- File/symbol: `lat.md/environmental-sales-remediation.md#NAV and counterfactual evidence`, `lat.md/agent-readiness.md#V4 scenario sweep`.
- Why: neither file exists in the current `lat.md/` tree. The equivalent content now lives in `lat.md/scoring.md#NAV and counterfactual evidence` and `lat.md/validity-evidence.md#Counterfactual lens harness`. A reader following the prompt or an old link reaches nothing.
- Exact fix: update references to the current sections; if the old sections were intentionally removed, record the redirect in the prompt/test spec.
- Positive regression scenario: link resolution finds each cited section.
- Negative regression scenario: a deliberately bogus section name still fails resolution.

## F-51-2 - Medium - Selection docstring claims profitability that does not hold

- Evidence class: source-verified.
- File/symbol: `src/farmbench/runner/scenario-library.ts#selectLensCounterfactualSeed` (`:862-867`).
- Why: the comment says "Selects the first published seed whose scripted year actually makes money", but when none is profitable it returns `LENS_COUNTERFACTUAL_FALLBACK_SEED` (`'3'`), which the artifact marks `profitable: false`. The prompt's expectation "grade only seeds the artifact marks profitable" is therefore not met.
- Exact fix: either (a) rename the comment to "Selects the first profitable seed, else the published fallback seed", or (b) return an explicit unavailable result and make callers choose the fallback. Option (a) matches current docs; option (b) matches the strict test.
- Positive regression scenario: with a mocked profitable seed 2, selection returns `'2'`; with all unprofitable, the chosen behavior is explicit and documented.
- Negative regression scenario: memoization still issues one profitability run per seed.

## F-51-3 - Low - Seed-list comment claims verified profitability

- Evidence class: source-verified.
- File/symbol: `src/farmbench/runner/scenario-library.ts` (`LENS_COUNTERFACTUAL_SEEDS`, `:821-822`).
- Why: "Published counterfactual seeds ordered by verified profitability" is false when none is profitable; the order `['2','3','1']` is a preference order, not a profitability ranking.
- Exact fix: "Candidate counterfactual seeds in preference order; the first profitable one wins, else the fallback."
- Positive regression scenario: comment matches behavior for a profitable and an unprofitable seed set.
- Negative regression scenario: order is unchanged, so no hash drift.

## F-51-4 - Low - Persona-seed comment calls an unprofitable seed profitable

- Evidence class: source-verified.
- File/symbol: `src/farmbench/runner/scenario-library.ts` (`V6_PERSONA_COUNTERFACTUAL_SEED`, `:946-947`).
- Why: the comment says "Published profitable seed reused by the v6 persona lanes", but seed 3 is unprofitable in the artifact (`scripted-year-baseline.json:35-41`). It is a fixed comparable seed, not a profitable one.
- Exact fix: "Fixed comparison seed for the v6 persona lanes; chosen for cross-lane comparability, not profitability."
- Positive regression scenario: doc and artifact agree on the seed's profitability flag.
- Negative regression scenario: the constant value stays `'3'`, so persona hashes do not drift.

## Summary

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 0 |
| Medium | 2 |
| Low | 2 |
