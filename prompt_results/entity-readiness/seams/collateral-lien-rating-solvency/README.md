# Collateral → lien → rating → solvency seam audit

- Prompt: `prompts/plan-prompt/seams-09-collateral-lien-rating-solvency.md`
- Evidence frame: seed 1, `standard` ruleset, default opening scenario, 365-day horizon. Source-only; no dispatcher probe authorized or run.
- Claims are `source-verified`; prior audit text is `historical`.

## Overall verdict

**Partially functional** — pledge valuation, the shared lien query and the distress event exist, but two sale outlets bypass the lien guard, an operating-line draw ignores the credit rating, and the standing band collapses C and D.

- Technical support: one High outlet-bypass defect and Medium credit-authority gaps.
- Economic result: not established; no fixed-seed run was executed.

## Stage index

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Pledge authority | Pass | [stage-1-pledge-authority.md](stage-1-pledge-authority.md) |
| 2 | Sale gate | Partial | [stage-2-sale-gate.md](stage-2-sale-gate.md) |
| 3 | Rating event | Pass | [stage-3-rating-event.md](stage-3-rating-event.md) |
| 4 | Borrowing base | Partial | [stage-4-borrowing-base.md](stage-4-borrowing-base.md) |
| 5 | Solvency | Partial | [stage-5-solvency.md](stage-5-solvency.md) |

Findings: [findings-and-fixes.md](findings-and-fixes.md) · Verification record: [verification.md](verification.md)
