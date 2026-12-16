# Manure management plan (`mmp`) entity audit

- Prompt: `prompts/plan-prompt/manure-05-manure-management-plan.md`
- Evidence frame: seed 1, `standard` ruleset, default opening scenario, 365-day horizon. Source-only; no dispatcher probe authorized or run.
- Claims are `source-verified`; prior audit text is `historical`. Stage sections are in [stages.md](stages.md).

## Overall verdict

**Partially functional** — MMP applicability, classification, fee quotes, cadence (P-Index, soil test, anniversary month), retention and late penalties are state-derived and live; but fees are explicitly provisional-simulation-only, filings are unverified local records with no external submission, and the threshold comparison is strict.

- Technical support: core loop present; the honest-disclosure fields (`feeCollection`, `filingWorkflow`, `externalSubmission`) mark the limits rather than hiding them.
- Economic result: not established; 15c/AU between 1,500c and 50,000c plus a 25,000c initial fee, no fixed-seed run.

Findings: [findings-and-fixes.md](findings-and-fixes.md) · Verification: [verification.md](verification.md)
