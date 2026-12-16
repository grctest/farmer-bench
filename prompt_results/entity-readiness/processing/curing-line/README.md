# Curing processing line entity audit

- Prompt: `prompts/plan-prompt/processing-05-curing-line.md`
- Evidence frame: seed 1, `standard` ruleset, default opening scenario, 365-day horizon. Source-only; no dispatcher probe authorized or run.
- Claims are `source-verified`; prior audit text is `historical`. Stage sections are in [stages.md](stages.md).

## Overall verdict

**Partially functional** — shared line machinery works and meat withdrawal is checked at intake, but the finished grade is the static line grade and batch processing is not idempotent.

- Technical support: core loop present; High grade-authority gap plus Medium idempotency/sale-selector gaps.
- Economic result: not established. At full capacity: 90 kg/day × 0.72 = 64.8 kg × 3,000c = 194,400c/day gross against 6,800,000c capital, 22 min/kg labour and 540c/kg energy; no fixed-seed run.

Findings: [findings-and-fixes.md](findings-and-fixes.md) · Verification: [verification.md](verification.md)
