# Market data terminal entity audit

- Prompt: `prompts/plan-prompt/sensor-05-market-data-terminal.md`
- Evidence frame: seed 1, `standard` ruleset, default opening scenario, 365-day horizon. Source-only; no dispatcher probe authorized or run.
- Claims are `source-verified`; prior audit text is `historical`. Stage sections are in [stages.md](stages.md).

## Overall verdict

**Partially functional** — the terminal is a priced farm-wide device whose 0.7 multiplier tightens market-advice error, and it is never a price authority; but like the other sensors it ignores drift, and its benefit is confined to advice noise.

- Technical support: core loop present; one Low/Medium fidelity inconsistency.
- Economic result: not established; 12,000c, 1,825-day life; no fixed-seed run.

Findings: [findings-and-fixes.md](findings-and-fixes.md) · Verification: [verification.md](verification.md)
