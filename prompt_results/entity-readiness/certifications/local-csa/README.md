# Local / CSA (`local_csa`) - entity readiness audit

- Prompt: `prompts/plan-prompt/certification-05-local-csa.md`
- Catalog row (committed-artifact): 12% premium, 800c/acre, 1 record, 10% audit; premium only on outlets that declare `requires_certification`.
- Evidence basis: source-first; no runtime probe, test or provider. Nothing here is **runtime-probed**.

## Verdict

- **Overall: Partially functional.**
- **Technical support:** real, gated, sale-affecting status; the premium is restricted to certification-requiring outlets. Two source-level gaps remain: the outlet resolver receives a boolean rather than the catalog certification id (CER-12), and premium proration is not published everywhere (CER-02).
- **Economic viability:** not established.

## Stage index

| # | Document | Verdict |
|---|---|---|
| 1 | `stage-01-identity-catalog.md` | pass |
| 2 | `stage-02-enrolment-eligibility.md` | partial |
| 3 | `stage-03-record-practice-duties.md` | partial |
| 4 | `stage-04-sale-resolution.md` | partial (CER-12) |
| 5 | `stage-05-live-vs-advisory.md` | pass |
| 6 | `stage-06-observation-alerts.md` | partial |
| 7 | `stage-07-failure-modes.md` | partial |
| 8 | `stage-08-profit-invariants.md` | not verifiable |
