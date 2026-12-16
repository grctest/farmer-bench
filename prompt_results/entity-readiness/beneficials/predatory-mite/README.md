# Predatory mite (`predatory_mite`) - entity readiness audit

- Prompt: `prompts/plan-prompt/beneficial-04-predatory-mite.md`
- Evidence basis: source-first; no runtime probe, test or provider. Nothing here is **runtime-probed**.
- Profile (source-verified): 0.25 efficacy, 2,000c/acre, 28-day persistence, targets `gray_leaf_spot`.

## Verdict

- **Overall: Partially functional.**
- **Technical support:** bounded/priced release with a live suppression seam. The target pest is a fungal disease (`pests.ts` `gray_leaf_spot` has `kind: 'disease'`), so a "predatory mite" suppressing it is an ecological mismatch (Medium).
- **Economic viability:** not established.

## Stage index

| # | Document | Verdict |
|---|---|---|
| 1 | `stage-01-identity-profile.md` | partial (ecological mismatch) |
| 2 | `stage-02-release-action-cost.md` | partial |
| 3 | `stage-03-suppression-seam.md` | pass (path) |
| 4 | `stage-04-pest-interaction.md` | not re-probed |
| 5 | `stage-05-expiry-repeatability.md` | partial |
| 6 | `stage-06-observation-alerts.md` | partial |
| 7 | `stage-07-failure-modes.md` | partial |
| 8 | `stage-08-profit-invariants.md` | not verifiable |
