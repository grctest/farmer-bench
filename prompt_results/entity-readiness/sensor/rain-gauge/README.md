# Rain gauge entity audit

- Prompt: `prompts/plan-prompt/sensor-03-rain-gauge.md`
- Evidence frame: seed 1, `standard` ruleset, default opening scenario, 365-day horizon. Source-only; no dispatcher probe authorized or run.
- Claims are `source-verified`; prior audit text is `historical`. Stage sections are in [stages.md](stages.md).

## Overall verdict

**Partially functional** — the gauge is a priced, field-bound device with a 0.72 noise band that lowers scouting noise; but `sensorKindsForFocus` also lets a field sensor lower *moisture* scouting noise, which contradicts the gauge's documented weather/moisture exclusion.

- Technical support: core loop present; one Medium coverage-scope mismatch.
- Economic result: not established; 18,000c, 1,825-day life, 80-acre coverage; no fixed-seed run.

Findings: [findings-and-fixes.md](findings-and-fixes.md) · Verification: [verification.md](verification.md)
