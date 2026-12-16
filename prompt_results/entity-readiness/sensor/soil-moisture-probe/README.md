# Soil-moisture probe entity audit

- Prompt: `prompts/plan-prompt/sensor-01-soil-moisture-probe.md`
- Evidence frame: seed 1, `standard` ruleset, default opening scenario, 365-day horizon. Source-only; no dispatcher probe authorized or run.
- Claims are `source-verified`; prior audit text is `historical`. Stage sections are in [stages.md](stages.md).

## Overall verdict

**Partially functional** — the probe is a priced catalog device that binds one field, reduces moisture-advice noise through its published 0.62 band, accumulates drift nightly and can be recalibrated for a fee; but drift affects only the irrigation advice path, while scouting/weather/market noise uses the static catalog multiplier.

- Technical support: core loop present; one Medium fidelity inconsistency and Low residual-mapping drift.
- Economic result: not established. Probe costs 24,000c, lifetime 1,460 days, saves water through a better deficit estimate; no fixed-seed run was executed.

Findings: [findings-and-fixes.md](findings-and-fixes.md) · Verification: [verification.md](verification.md)
