# Farm weather station entity audit

- Prompt: `prompts/plan-prompt/sensor-02-farm-weather-station.md`
- Evidence frame: seed 1, `standard` ruleset, default opening scenario, 365-day horizon. Source-only; no dispatcher probe authorized or run.
- Claims are `source-verified`; prior audit text is `historical`. Stage sections are in [stages.md](stages.md).

## Overall verdict

**Partially functional** — the on-farm station is a priced, farm-wide device whose 0.5 multiplier tightens weather-advice and forecast intervals, and it persists as a NAV residual; but the same drift/recalibration that is priced for the moisture probe is ignored by `weatherSensorMultiplier`.

- Technical support: core loop present; one Medium fidelity inconsistency.
- Economic result: not established; 65,000c purchase, 3,650-day life; no fixed-seed run.

Findings: [findings-and-fixes.md](findings-and-fixes.md) · Verification: [verification.md](verification.md)
