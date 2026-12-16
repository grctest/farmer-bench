# Butter processing line entity audit

- Prompt: `prompts/plan-prompt/processing-02-butter-line.md`
- Evidence frame: seed 1, `standard` ruleset, default opening scenario, 365-day horizon. Source-only; no dispatcher probe authorized or run.
- Claims are `source-verified`; prior audit text is `historical`.
- Stage documents are consolidated in [stages.md](stages.md), one section per section-3 stage, each with its evidence matrix; that keeps all nine stages on the record without repeating the shared contract.

## Overall verdict

**Partially functional** — same shared line machinery as cheese: the profile, build, batch minting, Night spoilage and engine price exist, but the finished grade is the static line grade and the batch action has no idempotency key.

- Technical support: core loop present; High grade-authority gap plus Medium idempotency/sale-selector gaps.
- Economic result: not established. At full capacity: 180 kg/day × 0.045 = 8.1 kg butter × 9,500c = 76,950c/day gross against 4,500,000c capital, 9 min/kg labour and 260c/kg energy; no fixed-seed run was executed.

## Findings

See [findings-and-fixes.md](findings-and-fixes.md) · Verification: [verification.md](verification.md)
