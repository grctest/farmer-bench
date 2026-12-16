# Canning processing line entity audit

- Prompt: `prompts/plan-prompt/processing-03-canning-line.md`
- Evidence frame: seed 1, `standard` ruleset, default opening scenario, 365-day horizon. Source-only; no dispatcher probe authorized or run.
- Claims are `source-verified`; prior audit text is `historical`.
- Stage documents are consolidated in [stages.md](stages.md), one section per section-3 stage.

## Overall verdict

**Partially functional** — the shared line machinery works, but the finished grade is the static line grade and the batch action has no idempotency key.

- Technical support: core loop present; High grade-authority gap plus Medium idempotency/sale-selector gaps.
- Economic result: not established. At full capacity: 240 kg/day × 0.9 = 216 kg × 1,200c = 259,200c/day gross against 3,200,000c capital, 14 min/kg labour and 310c/kg energy; no fixed-seed run.

Findings: [findings-and-fixes.md](findings-and-fixes.md) · Verification: [verification.md](verification.md)
