# Soil test → nitrate credit → N recommendation seam audit

- Prompt: `prompts/plan-prompt/seams-04-soil-test-nitrate-credit-recommendation.md`
- Evidence frame: seed 1, `standard` ruleset, default opening scenario, 365-day horizon. Source-only; no dispatcher probe authorized or run.
- Claims are `source-verified`; prior audit text is `historical`.

## Overall verdict

**Partially functional** — the test result, freshness-weighted credit, one-shot settlement stamp and shared recommendation helper exist, but the same measured nitrate is credited into the soil pool and again into the recommendation, and freshness differs by caller.

- Technical support: one High double-credit defect and several Medium authority inconsistencies.
- Economic result: not established; no fixed-seed run was executed.

## Stage index

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Measurement authority | Pass | [stage-1-measurement-authority.md](stage-1-measurement-authority.md) |
| 2 | One-shot credit | Partial | [stage-2-one-shot-credit.md](stage-2-one-shot-credit.md) |
| 3 | Recommendation authority | Partial | [stage-3-recommendation-authority.md](stage-3-recommendation-authority.md) |
| 4 | Application | Partial | [stage-4-application.md](stage-4-application.md) |
| 5 | Quality and grade | Partial | [stage-5-quality-and-grade.md](stage-5-quality-and-grade.md) |

Findings: [findings-and-fixes.md](findings-and-fixes.md) · Verification record: [verification.md](verification.md)
