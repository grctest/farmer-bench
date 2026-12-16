# Yield monitor entity audit

- Prompt: `prompts/plan-prompt/sensor-04-yield-monitor.md`
- Evidence frame: seed 1, `standard` ruleset, default opening scenario, 365-day horizon. Source-only; no dispatcher probe authorized or run.
- Claims are `source-verified`; prior audit text is `historical`. Stage sections are in [stages.md](stages.md).

## Overall verdict

**Partially functional** — the monitor is a priced, field-bound sensor with a 0.6 noise band that lowers scouting noise and persists as a NAV residual; but the documented strip-trial precision benefit has no source coupling, and the canonical yield truth is unaffected.

- Technical support: core loop present; one Medium dead advertised capability.
- Economic result: not established; 42,000c, 3,650-day life; no fixed-seed run.

Findings: [findings-and-fixes.md](findings-and-fixes.md) · Verification: [verification.md](verification.md)
