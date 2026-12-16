# Welfare certified (`welfare_certified`) - entity readiness audit

- Prompt: `prompts/plan-prompt/certification-03-welfare-certified.md`
- Catalog row (committed-artifact): 8% premium, 1,500c/acre, 1 record, 20% audit, livestock product ids (eggs, milk, wool, pork, cull-cow, graded-carcass, spent-hens, lamb, meat-chicken); transition 0.
- Evidence basis: source-first; no runtime probe, test or provider. Nothing here is **runtime-probed**.

## Verdict

- **Overall: Partially functional.**
- **Technical support:** the certification is a real, gated, sale-affecting livestock-product status. `recordWelfareReputation` is called from `send_to_processing` with a state-derived welfare score (CER-10 resolved). Premium proration (CER-02) and non-expiring applications remain open.
- **Economic viability:** not established.

## Stage index

| # | Document | Verdict |
|---|---|---|
| 1 | `stage-01-identity-catalog.md` | pass |
| 2 | `stage-02-enrolment-eligibility.md` | partial |
| 3 | `stage-03-record-practice-duties.md` | partial |
| 4 | `stage-04-sale-resolution.md` | partial |
| 5 | `stage-05-live-vs-advisory.md` | pass |
| 6 | `stage-06-observation-alerts.md` | partial |
| 7 | `stage-07-failure-modes.md` | partial |
| 8 | `stage-08-profit-invariants.md` | not verifiable |
