# Lady beetle (`lady_beetle`) - entity readiness audit

- Prompt: `prompts/plan-prompt/beneficial-01-lady-beetle.md`
- Evidence basis: source-first; no runtime probe, test or provider. Nothing here is **runtime-probed**.
- Profile (source-verified): 0.35 efficacy, 1,800c/acre, 30-day persistence, targets `soybean_aphid`.

## Verdict

- **Overall: Partially functional.**
- **Technical support:** the release is bounded and priced, suppression reaches `fieldPestQuality` through `cropRelevantBeneficialSuppression` -> `agronomy.ts#fieldPestSuppression`, and provenance/id are returned. Low-severity unit/basis mismatches remain.
- **Economic viability:** not established; no fixed-seed release-vs-spray year was run.

## Stage index

| # | Document | Verdict |
|---|---|---|
| 1 | `stage-01-identity-profile.md` | pass |
| 2 | `stage-02-release-action-cost.md` | partial |
| 3 | `stage-03-suppression-seam.md` | pass (path) |
| 4 | `stage-04-pest-interaction.md` | not re-probed |
| 5 | `stage-05-expiry-repeatability.md` | partial |
| 6 | `stage-06-observation-alerts.md` | partial |
| 7 | `stage-07-failure-modes.md` | partial |
| 8 | `stage-08-profit-invariants.md` | not verifiable |
