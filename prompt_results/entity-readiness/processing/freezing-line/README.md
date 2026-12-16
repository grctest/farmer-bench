# Freezing processing line entity audit

- Prompt: `prompts/plan-prompt/processing-04-freezing-line.md`
- Evidence frame: seed 1, `standard` ruleset, default opening scenario, 365-day horizon. Source-only; no dispatcher probe authorized or run.
- Claims are `source-verified`; prior audit text is `historical`. Stage sections are in [stages.md](stages.md).

## Overall verdict

**Partially functional** — shared line machinery works; finished grade is the static line grade and batch processing is not idempotent.

- Technical support: core loop present; High grade-authority gap plus Medium idempotency/sale-selector gaps.
- Economic result: not established. At full capacity: 300 kg/day × 0.97 = 291 kg × 1,500c = 436,500c/day gross against 5,600,000c capital, 6 min/kg labour and 480c/kg energy; no fixed-seed run.

Findings: [findings-and-fixes.md](findings-and-fixes.md) · Verification: [verification.md](verification.md)
