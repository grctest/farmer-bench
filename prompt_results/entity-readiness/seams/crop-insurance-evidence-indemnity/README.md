# Crop insurance evidence → indemnity seam audit

- Prompt: `prompts/plan-prompt/seams-08-crop-insurance-evidence-indemnity.md`
- Evidence frame: seed 1, `standard` ruleset, default opening scenario, 365-day horizon. Source-only; no dispatcher probe authorized or run.
- Claims are `source-verified`; prior audit text is `historical`.

## Overall verdict

**Partially functional** — policy authority, state-bound evidence, readiness gating and once-only day-365 indemnity are real, but prevented-planting settlement ignores policy status and coverage-void, and PP acres remain in the day-365 fraud/indemnity base.

- Technical support: two High defects at the PP/crop-loss boundary.
- Economic result: not established; no fixed-seed run was executed.

## Stage index

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Policy authority | Pass | [stage-1-policy-authority.md](stage-1-policy-authority.md) |
| 2 | Evidence | Pass | [stage-2-evidence.md](stage-2-evidence.md) |
| 3 | Readiness | Pass | [stage-3-readiness.md](stage-3-readiness.md) |
| 4 | Payment | Partial | [stage-4-payment.md](stage-4-payment.md) |
| 5 | Dedupe | Partial | [stage-5-dedupe.md](stage-5-dedupe.md) |

Findings: [findings-and-fixes.md](findings-and-fixes.md) · Verification record: [verification.md](verification.md)
