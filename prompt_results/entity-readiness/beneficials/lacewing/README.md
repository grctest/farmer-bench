# Lacewing (`lacewing`) - entity readiness audit

- Prompt: `prompts/plan-prompt/beneficial-02-lacewing.md`
- Evidence basis: source-first; no runtime probe, test or provider. Nothing here is **runtime-probed**.
- Profile (source-verified): 0.3 efficacy, 2,200c/acre, 35-day persistence, targets `soybean_aphid` and `corn_rootworm`.

## Verdict

- **Overall: Partially functional.**
- **Technical support:** bounded/priced release, live suppression seam, provenance and id are all at source. The release view reports only the first target for this two-target profile (Low).
- **Economic viability:** not established.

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
