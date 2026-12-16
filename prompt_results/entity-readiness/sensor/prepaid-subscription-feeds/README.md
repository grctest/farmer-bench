# Prepaid subscription feeds entity audit

- Prompt: `prompts/plan-prompt/sensor-06-prepaid-subscription-feeds.md`
- Evidence frame: seed 1, `standard` ruleset, default opening scenario, 365-day horizon. Source-only; no dispatcher probe authorized or run.
- Claims are `source-verified`; prior audit text is `historical`. Stage sections are in [stages.md](stages.md).

## Overall verdict

**Partially functional** — the four feeds are a closed catalog with prices, 365-day terms and covered source ids, and purchase/expiry/coverage-scoped multipliers and lag/fee waivers are state-bound; but the prepaid term is fully expensed at purchase with no residual, and coverage is only by source id.

- Technical support: core loop present; Medium/ Low accounting and coverage notes.
- Economic result: not established; 18,000–60,000c per year; no fixed-seed run.

Findings: [findings-and-fixes.md](findings-and-fixes.md) · Verification: [verification.md](verification.md)
