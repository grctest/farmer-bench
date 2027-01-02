# Prepaid subscription feeds entity audit

- Prompt: `prompts/plan-prompt/sensor-06-prepaid-subscription-feeds.md`
- Evidence frame: seed 1, `standard` ruleset, default opening scenario, 365-day horizon. Source-only; no dispatcher probe authorized or run.
- Claims are `source-verified`; prior audit text is `historical`. Stage sections are in [stages.md](stages.md).

## Overall verdict

**Enforced** — the four feeds are a closed catalog with prices, 365-day terms and covered source ids; purchase/expiry/coverage-scoped multipliers and lag/fee waivers are state-bound; the prepaid term now carries an unexpired-value NAV residual that amortises daily and reaches zero on expiry or cancellation (F-01); and the purchase/listing readouts name both the covered and uncovered published advice sources (F-02).

- Technical support: core loop present; both Medium/Low findings implemented and covered by regressions in `tests/unit/entity-readiness/prepaid-subscription-feeds.test.ts`.
- Economic result: not established; 18,000–60,000c per year; no fixed-seed run. The daily amortisation means a year-long feed costs one year of NAV, not its full price on day 1.

Findings: [findings-and-fixes.md](findings-and-fixes.md) · Verification: [verification.md](verification.md)
